import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { sql } from "drizzle-orm";
import { requireStaff } from "../middlewares/auth.js";
import { anthropic } from "@workspace/integrations-anthropic-ai";

const router: IRouter = Router();

const SCHEMA_DESCRIPTION = `
Bạn là AI phân tích dữ liệu cho hệ thống cho thuê xe máy MotoRent.
Hệ thống có các module và field sau:

Module "xe" (bảng Xe):
  - ten_xe: text (tên xe)
  - hang_xe: text (hãng xe: Honda, Yamaha, Suzuki, ...)
  - loai_xe: text (loại: "xe ga", "xe so", "xe con tay", "xe dien")
  - trang_thai: text (san_sang, da_dat, dang_thue, dang_bao_tri, ngung_hoat_dong)
  - gia_thue: numeric (giá thuê/ngày)
  - nam_san_xuat: integer (năm sản xuất)

Module "khachhang" (bảng KhachHang):
  - ten: text (tên khách hàng)
  - gioi_tinh: text (Nam/Nữ)
  - quoc_tich: text (quốc tịch)

Module "donthue" (bảng DonThue):
  - ngay_dat: timestamp (ngày đặt)
  - trang_thai: text (cho_xac_nhan, cho_ky_hop_dong, cho_nhan_xe, dang_thue, hoan_tat, huy)
  - tong_gia_thue: numeric (tổng tiền thuê = giá thuê + phụ kiện)

Module "chitietdonthue" (bảng ChiTietDonThue):
  - ngay_thue: timestamp (ngày thuê)
  - ngay_tra: timestamp (ngày trả)
  - gia_thue: numeric (doanh thu từ lần thuê này)

Quy tắc ghép bảng (JOIN):
  - donthue ↔ khachhang (qua id_khach)
  - donthue ↔ chitietdonthue (qua id_don)
  - chitietdonthue ↔ xe (qua id_xe)

Aggregation:
  - COUNT: đếm số lượng
  - SUM: tổng (chỉ cho field numeric)
  - AVG: trung bình (chỉ cho field numeric)

Chart types:
  - bar: cột (phù hợp so sánh nhiều danh mục)
  - line: đường (phù hợp xu hướng theo thời gian)
  - pie: tròn (phù hợp tỷ lệ phần trăm, tối đa 8 danh mục)

Hãy phân tích yêu cầu và trả về JSON với cấu trúc sau (chỉ JSON, không có gì khác):
{
  "title": "Tên biểu đồ bằng tiếng Việt",
  "chart_type": "bar|line|pie",
  "dim_module": "tên module cho chiều dimension",
  "dim_field": "tên field dimension",
  "measure_module": "tên module cho measure",
  "measure_field": "tên field measure",
  "aggregation": "COUNT|SUM|AVG",
  "sort_order": "desc|asc",
  "limit": 10
}

Ví dụ:
- "doanh thu theo hãng xe" → dim=xe.hang_xe, measure=chitietdonthue.gia_thue, agg=SUM
- "số đơn thuê theo trạng thái" → dim=donthue.trang_thai, measure=donthue.id_don, agg=COUNT
- "top xe được thuê nhiều nhất" → dim=xe.ten_xe, measure=chitietdonthue.id_ctdonthue, agg=COUNT, sort=desc
- "khách hàng theo quốc tịch" → dim=khachhang.quoc_tich, measure=khachhang.id_khach, agg=COUNT
`;

// ── Module / SQL helpers ──────────────────────────────────────────────────────

type ModuleKey = "xe" | "khachhang" | "donthue" | "chitietdonthue";

const MODULES: Record<ModuleKey, { table: string; alias: string }> = {
  xe:              { table: '"Xe"',              alias: "x"   },
  khachhang:       { table: '"KhachHang"',       alias: "kh"  },
  donthue:         { table: '"DonThue"',         alias: "dt"  },
  chitietdonthue:  { table: '"ChiTietDonThue"',  alias: "cdt" },
};

const EDGES: [ModuleKey, string, ModuleKey, string][] = [
  ["donthue",       "id_khach", "khachhang",      "id_khach"],
  ["donthue",       "id_don",   "chitietdonthue", "id_don"],
  ["chitietdonthue","id_xe",    "xe",             "id_xe"],
];

function buildGraph() {
  const g: Record<string, { to: string; colFrom: string; colTo: string }[]> = {};
  for (const k of Object.keys(MODULES)) g[k] = [];
  for (const [a, ca, b, cb] of EDGES) {
    g[a].push({ to: b, colFrom: ca, colTo: cb });
    g[b].push({ to: a, colFrom: cb, colTo: ca });
  }
  return g;
}

function findPath(from: string, to: string): { from: string; colFrom: string; to: string; colTo: string }[] | null {
  if (from === to) return [];
  const g = buildGraph();
  const visited = new Set([from]);
  const queue: { node: string; path: { from: string; colFrom: string; to: string; colTo: string }[] }[] = [{ node: from, path: [] }];
  while (queue.length) {
    const { node, path } = queue.shift()!;
    for (const e of g[node]) {
      if (visited.has(e.to)) continue;
      visited.add(e.to);
      const np = [...path, { from: node, colFrom: e.colFrom, to: e.to, colTo: e.colTo }];
      if (e.to === to) return np;
      queue.push({ node: e.to, path: np });
    }
  }
  return null;
}

function computeJoins(base: string, others: string[]) {
  const joined = new Set([base]);
  const joins: { from: string; colFrom: string; to: string; colTo: string }[] = [];
  for (const t of others) {
    if (joined.has(t)) continue;
    let found = false;
    for (const already of [...joined]) {
      const path = findPath(already, t);
      if (path !== null) {
        for (const j of path) if (!joined.has(j.to)) { joins.push(j); joined.add(j.to); }
        found = true; break;
      }
    }
    if (!found) return null;
  }
  return joins;
}

function buildAndRunQuery(params: {
  dim_module: string; dim_field: string;
  measure_module: string; measure_field: string;
  aggregation: string; sort_order: string; limit: number;
}) {
  const { dim_module, dim_field, measure_module, measure_field, aggregation, sort_order, limit } = params;
  const dimMod  = MODULES[dim_module as ModuleKey];
  const measMod = MODULES[measure_module as ModuleKey];
  if (!dimMod || !measMod) throw new Error("Module không hợp lệ");

  const dimCol     = `${dimMod.alias}.${dim_field}`;
  const measureCol = `${measMod.alias}.${measure_field}`;
  const agg        = aggregation.toUpperCase();
  const measureExpr = `${agg}(${measureCol})`;

  const tablesNeeded = new Set([dim_module, measure_module]);
  const base  = measure_module;
  const others = [...tablesNeeded].filter(t => t !== base);
  let joins = computeJoins(base, others);
  if (joins === null) {
    const alt = dim_module;
    const altOthers = [...tablesNeeded].filter(t => t !== alt);
    joins = computeJoins(alt, altOthers);
    if (joins === null) throw new Error("Không tìm được đường nối bảng");
    const joinClauses = joins.map(j => {
      const fm = MODULES[j.from as ModuleKey]; const tm = MODULES[j.to as ModuleKey];
      return `JOIN ${tm.table} ${tm.alias} ON ${tm.alias}.${j.colTo} = ${fm.alias}.${j.colFrom}`;
    });
    const querySql = `
      SELECT ${dimCol} AS dim_value, ${measureExpr} AS measure_value
      FROM ${MODULES[alt as ModuleKey].table} ${MODULES[alt as ModuleKey].alias}
      ${joinClauses.join(" ")}
      GROUP BY ${dimCol}
      ORDER BY measure_value ${sort_order === "asc" ? "ASC" : "DESC"}
      LIMIT ${limit}
    `;
    return db.execute(sql.raw(querySql));
  }

  const joinClauses = joins.map(j => {
    const fm = MODULES[j.from as ModuleKey]; const tm = MODULES[j.to as ModuleKey];
    return `JOIN ${tm.table} ${tm.alias} ON ${tm.alias}.${j.colTo} = ${fm.alias}.${j.colFrom}`;
  });

  const querySql = `
    SELECT ${dimCol} AS dim_value, ${measureExpr} AS measure_value
    FROM ${MODULES[base as ModuleKey].table} ${MODULES[base as ModuleKey].alias}
    ${joinClauses.join(" ")}
    GROUP BY ${dimCol}
    ORDER BY measure_value ${sort_order === "asc" ? "ASC" : "DESC"}
    LIMIT ${limit}
  `;
  return db.execute(sql.raw(querySql));
}

// ── POST /api/ai/chart ────────────────────────────────────────────────────────

router.post("/chart", requireStaff, async (req, res) => {
  const { prompt } = req.body as { prompt?: string };
  if (!prompt || typeof prompt !== "string" || prompt.trim().length < 3) {
    res.status(400).json({ error: "Vui lòng nhập yêu cầu cụ thể hơn" });
    return;
  }

  try {
    const message = await anthropic.messages.create({
      model: "claude-haiku-4-5",
      max_tokens: 512,
      messages: [
        { role: "user", content: `${SCHEMA_DESCRIPTION}\n\nYêu cầu: ${prompt.trim()}` },
      ],
    });

    const rawText = message.content.find(b => b.type === "text")?.text || "";
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      res.status(422).json({ error: "AI không thể phân tích yêu cầu, hãy thử diễn đạt khác" });
      return;
    }

    let params: {
      title: string; chart_type: string;
      dim_module: string; dim_field: string;
      measure_module: string; measure_field: string;
      aggregation: string; sort_order: string; limit: number;
    };
    try {
      params = JSON.parse(jsonMatch[0]);
    } catch {
      res.status(422).json({ error: "AI trả về dữ liệu không hợp lệ, hãy thử lại" });
      return;
    }

    params.sort_order = params.sort_order || "desc";
    params.limit      = Math.min(30, Math.max(5, params.limit || 10));
    params.chart_type = ["bar", "line", "pie"].includes(params.chart_type) ? params.chart_type : "bar";

    const rows = await buildAndRunQuery(params);

    const data = (rows.rows as any[]).map(r => ({
      name:  String(r.dim_value ?? "Khác"),
      value: Number(r.measure_value ?? 0),
    }));

    res.json({
      title:           params.title,
      chart_type:      params.chart_type,
      dim_module:      params.dim_module,
      dim_field:       params.dim_field,
      measure_module:  params.measure_module,
      measure_field:   params.measure_field,
      aggregation:     params.aggregation,
      sort_order:      params.sort_order,
      data,
    });
  } catch (err: any) {
    req.log.error({ err }, "AI chart error");
    res.status(500).json({ error: err?.message || "Lỗi hệ thống, hãy thử lại" });
  }
});

export default router;
