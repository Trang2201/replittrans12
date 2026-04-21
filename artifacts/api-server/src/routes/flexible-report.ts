import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { sql } from "drizzle-orm";
import { requireStaff } from "../middlewares/auth.js";

const router: IRouter = Router();

// ─── Data Model ──────────────────────────────────────────────────────────────

type FieldType = "integer" | "numeric" | "text" | "timestamp";

interface FieldDef {
  label: string;
  type: FieldType;
}

interface ModuleDef {
  label: string;
  table: string;   // actual SQL table name (quoted)
  alias: string;
  fields: Record<string, FieldDef>;
}

const MODULES: Record<string, ModuleDef> = {
  xe: {
    label: "Xe",
    table: '"Xe"',
    alias: "x",
    fields: {
      id_xe:          { label: "ID Xe",          type: "integer" },
      ten_xe:         { label: "Tên xe",          type: "text" },
      hang_xe:        { label: "Hãng xe",         type: "text" },
      loai_xe:        { label: "Loại xe",         type: "text" },
      trang_thai:     { label: "Trạng thái",      type: "text" },
      gia_thue:       { label: "Giá thuê/ngày",   type: "numeric" },
      nam_san_xuat:   { label: "Năm sản xuất",    type: "integer" },
    },
  },
  khachhang: {
    label: "Khách hàng",
    table: '"KhachHang"',
    alias: "kh",
    fields: {
      id_khach:  { label: "ID Khách",       type: "integer" },
      ten:       { label: "Tên khách hàng", type: "text" },
      email:     { label: "Email",          type: "text" },
      gioi_tinh: { label: "Giới tính",      type: "text" },
      quoc_tich: { label: "Quốc tịch",      type: "text" },
    },
  },
  donthue: {
    label: "Đơn thuê",
    table: '"DonThue"',
    alias: "dt",
    fields: {
      id_don:             { label: "ID Đơn",            type: "integer" },
      ngay_dat:           { label: "Ngày đặt",          type: "timestamp" },
      trang_thai:         { label: "Trạng thái đơn",    type: "text" },
      tong_gia_thue:      { label: "Tổng tiền thuê",    type: "numeric" },
      tong_tien_thue:     { label: "Tổng thanh toán",   type: "numeric" },
    },
  },
  chitietdonthue: {
    label: "Chi tiết đơn",
    table: '"ChiTietDonThue"',
    alias: "cdt",
    fields: {
      id_ctdonthue: { label: "ID Chi tiết", type: "integer" },
      ngay_thue:    { label: "Ngày thuê",   type: "timestamp" },
      ngay_tra:     { label: "Ngày trả",    type: "timestamp" },
      gia_thue:     { label: "Doanh thu",   type: "numeric" },
    },
  },
};

// Edges: [moduleA, colA, moduleB, colB]  — undirected
const EDGES: [string, string, string, string][] = [
  ["donthue",       "id_khach", "khachhang",      "id_khach"],
  ["donthue",       "id_don",   "chitietdonthue", "id_don"],
  ["chitietdonthue","id_xe",    "xe",             "id_xe"],
];

// Default date-filter column per module (used when date_from/date_to supplied)
const DATE_COL: Record<string, string> = {
  donthue:       "ngay_dat",
  chitietdonthue:"ngay_thue",
};

// ─── Path Finding (BFS) ───────────────────────────────────────────────────────

interface Edge { to: string; colFrom: string; colTo: string; }

function buildGraph(): Record<string, Edge[]> {
  const g: Record<string, Edge[]> = {};
  for (const mod of Object.keys(MODULES)) g[mod] = [];
  for (const [a, ca, b, cb] of EDGES) {
    g[a].push({ to: b, colFrom: ca, colTo: cb });
    g[b].push({ to: a, colFrom: cb, colTo: ca });
  }
  return g;
}

interface JoinInfo { from: string; colFrom: string; to: string; colTo: string; }

function findJoinPath(from: string, to: string): JoinInfo[] | null {
  if (from === to) return [];
  const g = buildGraph();
  const visited = new Set<string>([from]);
  const queue: { node: string; path: JoinInfo[] }[] = [{ node: from, path: [] }];
  while (queue.length) {
    const { node, path } = queue.shift()!;
    for (const edge of g[node]) {
      if (visited.has(edge.to)) continue;
      visited.add(edge.to);
      const newPath: JoinInfo[] = [
        ...path,
        { from: node, colFrom: edge.colFrom, to: edge.to, colTo: edge.colTo },
      ];
      if (edge.to === to) return newPath;
      queue.push({ node: edge.to, path: newPath });
    }
  }
  return null;
}

// Given a set of needed tables, find all join infos starting from a base
function computeJoins(base: string, others: string[]): JoinInfo[] | null {
  const joined = new Set<string>([base]);
  const joins: JoinInfo[] = [];
  for (const target of others) {
    if (joined.has(target)) continue;
    let found = false;
    for (const already of [...joined]) {
      const path = findJoinPath(already, target);
      if (path !== null) {
        for (const j of path) {
          if (!joined.has(j.to)) {
            joins.push(j);
            joined.add(j.to);
          }
        }
        found = true;
        break;
      }
    }
    if (!found) return null;
  }
  return joins;
}

// ─── Query Builder ────────────────────────────────────────────────────────────

function colRef(modKey: string, field: string) {
  const m = MODULES[modKey];
  return `${m.alias}.${field}`;
}

function tableRef(modKey: string) {
  const m = MODULES[modKey];
  return `${m.table} ${m.alias}`;
}

function joinClause(j: JoinInfo) {
  const fromAlias = MODULES[j.from].alias;
  const toTable   = MODULES[j.to].table;
  const toAlias   = MODULES[j.to].alias;
  return `JOIN ${toTable} ${toAlias} ON ${toAlias}.${j.colTo} = ${fromAlias}.${j.colFrom}`;
}

// ─── Handler ─────────────────────────────────────────────────────────────────

router.get("/", requireStaff, async (req, res) => {
  const {
    dim_module,   dim_field,
    dim2_module,  dim2_field,
    measure_module, measure_field, aggregation = "COUNT",
    date_from, date_to,
    sort_order = "desc",
  } = req.query as Record<string, string>;

  // ── Validate inputs ──
  if (!dim_module || !dim_field || !measure_module || !measure_field) {
    res.status(400).json({ error: "Thiếu tham số: dim_module, dim_field, measure_module, measure_field" });
    return;
  }
  if (!MODULES[dim_module]) { res.status(400).json({ error: `Module không hợp lệ: ${dim_module}` }); return; }
  if (!MODULES[dim_module].fields[dim_field]) { res.status(400).json({ error: `Field không hợp lệ: ${dim_module}.${dim_field}` }); return; }
  if (!MODULES[measure_module]) { res.status(400).json({ error: `Module không hợp lệ: ${measure_module}` }); return; }
  if (!MODULES[measure_module].fields[measure_field]) { res.status(400).json({ error: `Field không hợp lệ: ${measure_module}.${measure_field}` }); return; }

  const agg = aggregation.toUpperCase();
  if (!["COUNT", "SUM", "AVG"].includes(agg)) {
    res.status(400).json({ error: "Aggregation phải là COUNT, SUM hoặc AVG" }); return;
  }
  const measureFieldDef = MODULES[measure_module].fields[measure_field];
  if ((agg === "SUM" || agg === "AVG") && !["integer", "numeric"].includes(measureFieldDef.type)) {
    res.status(400).json({ error: `SUM/AVG chỉ áp dụng cho trường số. Field '${measure_field}' là kiểu ${measureFieldDef.type}` });
    return;
  }

  const hasDim2 = !!(dim2_module && dim2_field);
  if (hasDim2) {
    if (!MODULES[dim2_module!]) { res.status(400).json({ error: `Module không hợp lệ: ${dim2_module}` }); return; }
    if (!MODULES[dim2_module!].fields[dim2_field!]) { res.status(400).json({ error: `Field không hợp lệ: ${dim2_module}.${dim2_field}` }); return; }
  }

  // ── Determine tables needed ──
  const tablesNeeded = new Set<string>([dim_module, measure_module]);
  if (hasDim2) tablesNeeded.add(dim2_module!);

  // Date filter: if date_from/date_to given, need a table with a date column
  let dateFilterMod: string | null = null;
  if (date_from || date_to) {
    for (const m of ["donthue", "chitietdonthue"]) {
      if (tablesNeeded.has(m)) { dateFilterMod = m; break; }
    }
    if (!dateFilterMod) {
      // Find closest table via join
      for (const m of ["donthue", "chitietdonthue"]) {
        if (findJoinPath(dim_module, m) !== null) { dateFilterMod = m; tablesNeeded.add(m); break; }
        if (findJoinPath(measure_module, m) !== null) { dateFilterMod = m; tablesNeeded.add(m); break; }
      }
    }
  }

  // ── Choose base table ──
  // Priority: measure's table, then dimension's table
  let base = measure_module;
  const others = [...tablesNeeded].filter(t => t !== base);

  // ── Compute joins ──
  let joins = computeJoins(base, others);
  if (joins === null) {
    // Try alternative bases
    for (const alt of [...tablesNeeded]) {
      const altOthers = [...tablesNeeded].filter(t => t !== alt);
      const altJoins = computeJoins(alt, altOthers);
      if (altJoins !== null) { base = alt; joins = altJoins; break; }
    }
  }
  if (joins === null) {
    res.status(400).json({ error: "Không tìm được đường nối giữa các bảng đã chọn" });
    return;
  }

  // ── Build SELECT columns ──
  const dimCol    = colRef(dim_module, dim_field);
  const dim2Col   = hasDim2 ? colRef(dim2_module!, dim2_field!) : null;
  const measureCol = colRef(measure_module, measure_field);
  const measureExpr = `${agg}(${measureCol})`;

  const selectCols = [dimCol];
  if (dim2Col) selectCols.push(dim2Col);
  selectCols.push(`${measureExpr} AS measure_value`);

  // ── Build GROUP BY ──
  const groupByCols = [dimCol];
  if (dim2Col) groupByCols.push(dim2Col);

  // ── Build WHERE ──
  const whereClauses: string[] = [];
  if (date_from && dateFilterMod) {
    whereClauses.push(`${MODULES[dateFilterMod].alias}.${DATE_COL[dateFilterMod]} >= '${date_from}'`);
  }
  if (date_to && dateFilterMod) {
    whereClauses.push(`${MODULES[dateFilterMod].alias}.${DATE_COL[dateFilterMod]} <= '${date_to}'`);
  }

  // ── Build ORDER BY ──
  const orderDir = sort_order === "asc" ? "ASC" : "DESC";

  // ── Assemble SQL ──
  const fromClause = tableRef(base);
  const joinClauses = joins.map(j => joinClause(j)).join("\n  ");
  const whereStr = whereClauses.length ? `WHERE ${whereClauses.join(" AND ")}` : "";

  const querySQL = [
    `SELECT`,
    `  ${selectCols.join(",\n  ")}`,
    `FROM ${fromClause}`,
    joinClauses ? `  ${joinClauses}` : "",
    whereStr,
    `GROUP BY ${groupByCols.join(", ")}`,
    `ORDER BY measure_value ${orderDir}`,
    `LIMIT 100`,
  ].filter(Boolean).join("\n");

  try {
    const result = await db.execute(sql.raw(querySQL));
    const rows = result.rows as Record<string, any>[];

    // ── Build label metadata for frontend ──
    const dimLabel   = `${MODULES[dim_module].label} › ${MODULES[dim_module].fields[dim_field].label}`;
    const dim2Label  = hasDim2 ? `${MODULES[dim2_module!].label} › ${MODULES[dim2_module!].fields[dim2_field!].label}` : null;
    const measureLabel = `${agg}(${MODULES[measure_module].label} › ${MODULES[measure_module].fields[measure_field].label})`;

    res.json({
      data: rows,
      sql: querySQL,
      meta: {
        dim_col: dimCol,
        dim2_col: dim2Col,
        measure_col: "measure_value",
        dim_label: dimLabel,
        dim2_label: dim2Label,
        measure_label: measureLabel,
        aggregation: agg,
        measure_type: measureFieldDef.type,
      },
    });
  } catch (err: any) {
    req.log.error({ err }, "Flexible report query error");
    res.status(500).json({ error: "Lỗi truy vấn", detail: err?.message });
  }
});

// ── Return module/field definitions for frontend ──
router.get("/schema", requireStaff, (_req, res) => {
  res.json({ modules: MODULES });
});

export default router;
