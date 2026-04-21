import { Router, type IRouter } from "express";
import { spawn } from "child_process";
import path from "path";
import { fileURLToPath } from "url";
import { db } from "@workspace/db";
import { KhachHang, DonThue, TaiKhoan, PhanKhuc, ChiTietDonThue, HopDong, HoaDon } from "@workspace/db";
import { eq, ilike, or, sql, and, desc, count, sum, ne, gte, lte } from "drizzle-orm";
import { requireStaff } from "../middlewares/auth.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router: IRouter = Router();

// ── GET /khachhang ─────────────────────────────────────────────────────────
router.get("/", requireStaff, async (req, res) => {
  const { search, page = "1", limit = "20", from, to } = req.query as Record<string, string>;
  const pageNum = Math.max(1, parseInt(page));
  const limitNum = Math.min(100, parseInt(limit));
  const offset = (pageNum - 1) * limitNum;

  try {
    const conditions: any[] = [];
    if (search) {
      conditions.push(
        or(
          ilike(KhachHang.ten, `%${search}%`),
          ilike(KhachHang.sdt, `%${search}%`),
          ilike(KhachHang.email, `%${search}%`),
        )!,
      );
    }
    if (from) conditions.push(gte(KhachHang.ngay_tao, new Date(from)));
    if (to) conditions.push(lte(KhachHang.ngay_tao, new Date(to + "T23:59:59")));
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [rows, totalResult] = await Promise.all([
      db.select().from(KhachHang).where(whereClause).orderBy(desc(KhachHang.id_khach)).limit(limitNum).offset(offset),
      db.select({ count: sql<number>`count(*)` }).from(KhachHang).where(whereClause),
    ]);
    const total = Number(totalResult[0]?.count || 0);

    const enriched = await Promise.all(
      rows.map(async (kh) => {
        const [stats] = await db
          .select({
            so_don: sql<number>`count(*)`,
            tong_chi_tieu: sql<string>`coalesce(sum(case when ${DonThue.trang_thai} != 'huy' then cast(${DonThue.tong_gia_thue} as numeric) else 0 end), 0)`,
          })
          .from(DonThue)
          .where(eq(DonThue.id_khach, kh.id_khach));
        return {
          ...kh,
          so_don: Number(stats?.so_don || 0),
          tong_chi_tieu: Number(stats?.tong_chi_tieu || 0),
        };
      }),
    );

    // Stats for top cards
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const [totalCount, newThisMonth, revenueResult] = await Promise.all([
      db.select({ count: sql<number>`count(*)` }).from(KhachHang),
      db.select({ count: sql<number>`count(*)` }).from(KhachHang).where(sql`${KhachHang.ngay_tao} >= ${startOfMonth}`),
      db.select({ total: sql<string>`coalesce(sum(cast(${DonThue.tong_gia_thue} as numeric)), 0)` }).from(DonThue).where(ne(DonThue.trang_thai, "huy")),
    ]);

    res.json({
      data: enriched,
      total,
      page: pageNum,
      limit: limitNum,
      total_pages: Math.ceil(total / limitNum),
      stats: {
        tong_khach: Number(totalCount[0]?.count || 0),
        khach_moi_thang: Number(newThisMonth[0]?.count || 0),
        tong_doanh_thu: Number(revenueResult[0]?.total || 0),
      },
    });
  } catch (err) {
    req.log.error({ err }, "List khach hang error");
    res.status(500).json({ error: "Internal Error" });
  }
});

// ── GET /khachhang/:id ─────────────────────────────────────────────────────
router.get("/:id", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Bad Request" }); return; }
  try {
    const [kh] = await db.select().from(KhachHang).where(eq(KhachHang.id_khach, id)).limit(1);
    if (!kh) { res.status(404).json({ error: "Not Found" }); return; }

    const [stats, orders] = await Promise.all([
      db.select({
        so_don: sql<number>`count(*)`,
        tong_chi_tieu: sql<string>`coalesce(sum(case when ${DonThue.trang_thai} != 'huy' then cast(${DonThue.tong_gia_thue} as numeric) else 0 end), 0)`,
      }).from(DonThue).where(eq(DonThue.id_khach, id)),
      db.select({
        id_don: DonThue.id_don,
        ngay_dat: DonThue.ngay_dat,
        tong_gia_thue: DonThue.tong_gia_thue,
        trang_thai: DonThue.trang_thai,
        han_ky_hop_dong: DonThue.han_ky_hop_dong,
        da_thanh_toan: sql<string>`coalesce((
          select sum(cast(h.tong_tien as numeric))
          from "HopDong" hd
          join "HoaDon" h on h.id_hopdong = hd.id_hopdong
          where hd.id_don = ${DonThue.id_don} and h.trang_thai = 'da_thanh_toan'
        ), 0)`,
      }).from(DonThue).where(eq(DonThue.id_khach, id)).orderBy(desc(DonThue.id_don)).limit(50),
    ]);

    res.json({
      ...kh,
      so_don: Number(stats[0]?.so_don || 0),
      tong_chi_tieu: Number(stats[0]?.tong_chi_tieu || 0),
      don_thue: orders.map(o => ({ ...o, da_thanh_toan: Number(o.da_thanh_toan || 0) })),
    });
  } catch (err) {
    req.log.error({ err }, "Get khach hang error");
    res.status(500).json({ error: "Internal Error" });
  }
});

// ── POST /khachhang ────────────────────────────────────────────────────────
router.post("/", requireStaff, async (req, res) => {
  const { ten, sdt, email, dia_chi, gioi_tinh, quoc_tich, ngay_tao } = req.body;
  if (!ten || !ten.trim()) {
    res.status(400).json({ error: "Bad Request", message: "Họ tên khách hàng là bắt buộc" }); return;
  }
  try {
    const [kh] = await db.insert(KhachHang).values({
      ten: ten.trim(),
      sdt: sdt || null,
      email: email || null,
      dia_chi: dia_chi || null,
      gioi_tinh: gioi_tinh || null,
      quoc_tich: quoc_tich || null,
      ngay_tao: ngay_tao ? new Date(ngay_tao) : new Date(),
    }).returning();
    res.status(201).json(kh);
  } catch (err) {
    req.log.error({ err }, "Create khach hang error");
    res.status(500).json({ error: "Internal Error" });
  }
});

// ── PATCH /khachhang/:id ───────────────────────────────────────────────────
router.patch("/:id", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Bad Request" }); return; }
  const { ten, sdt, email, dia_chi, gioi_tinh, quoc_tich } = req.body;
  try {
    const updates: Record<string, unknown> = {};
    if (ten !== undefined) updates.ten = ten?.trim() || undefined;
    if (sdt !== undefined) updates.sdt = sdt || null;
    if (email !== undefined) updates.email = email || null;
    if (dia_chi !== undefined) updates.dia_chi = dia_chi || null;
    if (gioi_tinh !== undefined) updates.gioi_tinh = gioi_tinh || null;
    if (quoc_tich !== undefined) updates.quoc_tich = quoc_tich || null;
    const [updated] = await db.update(KhachHang).set(updates).where(eq(KhachHang.id_khach, id)).returning();
    if (!updated) { res.status(404).json({ error: "Not Found" }); return; }
    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "Update khach hang error");
    res.status(500).json({ error: "Internal Error" });
  }
});

// ── DELETE /khachhang/:id ──────────────────────────────────────────────────
router.delete("/:id", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Bad Request" }); return; }
  try {
    const existing = await db.select({ id_khach: KhachHang.id_khach }).from(KhachHang).where(eq(KhachHang.id_khach, id)).limit(1);
    if (existing.length === 0) { res.status(404).json({ error: "Not Found" }); return; }
    await db.delete(KhachHang).where(eq(KhachHang.id_khach, id));
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Delete khach hang error");
    res.status(500).json({ error: "Internal Error" });
  }
});

// ── GET /khachhang/phankhuc ────────────────────────────────────────────────
router.get("/phankhuc/list", requireStaff, async (req, res) => {
  try {
    const segments = await db.select().from(PhanKhuc).orderBy(PhanKhuc.id_phankhuc);
    const enriched = await Promise.all(
      segments.map(async (pk) => {
        const [cnt] = await db
          .select({ count: sql<number>`count(*)` })
          .from(KhachHang)
          .where(eq(KhachHang.id_phankhuc, pk.id_phankhuc));
        return { ...pk, so_khach: Number(cnt?.count || 0) };
      }),
    );
    res.json({ data: enriched });
  } catch (err) {
    req.log.error({ err }, "List phan khuc error");
    res.status(500).json({ error: "Internal Error" });
  }
});

// ── POST /khachhang/phankhuc ───────────────────────────────────────────────
router.post("/phankhuc/create", requireStaff, async (req, res) => {
  const { ten, mo_ta } = req.body;
  if (!ten || !ten.trim()) {
    res.status(400).json({ error: "Bad Request", message: "Tên phân khúc là bắt buộc" }); return;
  }
  try {
    const [pk] = await db.insert(PhanKhuc).values({
      ten: ten.trim(),
      mo_ta: mo_ta || null,
    }).returning();
    res.status(201).json(pk);
  } catch (err) {
    req.log.error({ err }, "Create phan khuc error");
    res.status(500).json({ error: "Internal Error" });
  }
});

// ── POST /khachhang/phankhuc/run ──────────────────────────────────────────
router.post("/phankhuc/run", requireStaff, async (req, res) => {
  try {
    const scriptPath = path.resolve(__dirname, "..", "scripts", "rfm_segmentation.py");
    const result = await new Promise<{ success?: boolean; assigned?: number; total?: number; error?: string }>(
      (resolve, reject) => {
        const proc = spawn("python3", [scriptPath], {
          env: { ...process.env },
        });

        let stdout = "";
        let stderr = "";

        proc.stdout.on("data", (chunk: Buffer) => { stdout += chunk.toString(); });
        proc.stderr.on("data", (chunk: Buffer) => { stderr += chunk.toString(); });

        const timeout = setTimeout(() => {
          proc.kill();
          reject(new Error("RFM segmentation timed out after 120s"));
        }, 120_000);

        proc.on("close", (code) => {
          clearTimeout(timeout);
          if (code !== 0) {
            reject(new Error(stderr || `Process exited with code ${code}`));
            return;
          }
          try {
            resolve(JSON.parse(stdout.trim()));
          } catch {
            reject(new Error(`Invalid output from segmentation script: ${stdout}`));
          }
        });

        proc.on("error", (err) => {
          clearTimeout(timeout);
          reject(err);
        });
      }
    );

    if (result.error) {
      res.status(500).json({ error: result.error });
      return;
    }

    res.json({ success: true, assigned: result.assigned ?? 0, total: result.total ?? 0 });
  } catch (err: any) {
    req.log.error({ err }, "Run phan khuc error");
    res.status(500).json({ error: err?.message ?? "Internal Error" });
  }
});

// ── GET /khachhang/phankhuc/:id/khach ─────────────────────────────────────
router.get("/phankhuc/:id/khach", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Bad Request" }); return; }
  try {
    const rows = await db.select().from(KhachHang).where(eq(KhachHang.id_phankhuc, id)).orderBy(desc(KhachHang.id_khach));
    res.json({ data: rows });
  } catch (err) {
    req.log.error({ err }, "Get khach by phan khuc error");
    res.status(500).json({ error: "Internal Error" });
  }
});

// ── POST /khachhang/phankhuc/:id/mailchimp-sync ────────────────────────
router.post("/phankhuc/:id/mailchimp-sync", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Bad Request" }); return; }

  const [segment] = await db.select().from(PhanKhuc).where(eq(PhanKhuc.id_phankhuc, id)).limit(1);
  if (!segment) { res.status(404).json({ error: "Segment not found" }); return; }

  const { audience_name = "MotoRent" } = req.body;
  const scriptPath = path.resolve(__dirname, "..", "scripts", "mailchimp_sync.py");
  const payload = JSON.stringify({
    segment_id: id,
    segment_name: segment.ten,
    audience_name,
  });

  try {
    const result = await new Promise<Record<string, unknown>>((resolve, reject) => {
      const proc = spawn("python3", [scriptPath, payload], { env: { ...process.env } });
      let stdout = "";
      let stderr = "";
      proc.stdout.on("data", (chunk: Buffer) => { stdout += chunk.toString(); });
      proc.stderr.on("data", (chunk: Buffer) => { stderr += chunk.toString(); });
      const timeout = setTimeout(() => { proc.kill(); reject(new Error("Mailchimp sync timed out")); }, 60_000);
      proc.on("close", (code) => {
        clearTimeout(timeout);
        if (code !== 0) { reject(new Error(stderr || `Exit code ${code}`)); return; }
        try { resolve(JSON.parse(stdout.trim())); }
        catch { reject(new Error(`Invalid script output: ${stdout}`)); }
      });
      proc.on("error", (err) => { clearTimeout(timeout); reject(err); });
    });

    if ((result as any).error) { res.status(500).json({ error: (result as any).error }); return; }
    res.json(result);
  } catch (err: any) {
    req.log.error({ err }, "Mailchimp sync error");
    res.status(500).json({ error: err?.message ?? "Internal Error" });
  }
});

export default router;
