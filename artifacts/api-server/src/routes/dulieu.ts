import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { DuLieuXe, Xe, BaoTri, CauHinhBaoTri, ChiTietDonThue, DonThue, KhachHang } from "@workspace/db";
import { eq, desc, sql, and } from "drizzle-orm";
import { requireStaff } from "../middlewares/auth.js";

const router: IRouter = Router();

// ── GET /dulieu ─────────────────────────────────────────────────────────────
router.get("/", requireStaff, async (req, res) => {
  const { id_xe, page = "1", limit = "20" } = req.query as Record<string, string>;
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const offset = (pageNum - 1) * limitNum;
  try {
    const conditions: any[] = [];
    if (id_xe) conditions.push(eq(DuLieuXe.id_xe, parseInt(id_xe)));

    const all = await db.select({
      id_dulieu: DuLieuXe.id_dulieu,
      id_xe: DuLieuXe.id_xe,
      id_don: DuLieuXe.id_don,
      km_ban_dau: DuLieuXe.km_ban_dau,
      km_ket_thuc: DuLieuXe.km_ket_thuc,
      tong_quang_duong: DuLieuXe.tong_quang_duong,
      thoi_gian_tao: DuLieuXe.thoi_gian_tao,
      ten_xe: Xe.ten_xe,
      bien_so: Xe.bien_so,
    })
      .from(DuLieuXe)
      .leftJoin(Xe, eq(Xe.id_xe, DuLieuXe.id_xe))
      .where(conditions.length ? conditions[0] : undefined)
      .orderBy(desc(DuLieuXe.thoi_gian_tao))
      .limit(limitNum)
      .offset(offset);

    const totalResult = await db.select({ count: sql<number>`count(*)` }).from(DuLieuXe)
      .where(conditions.length ? conditions[0] : undefined);
    const total = Number(totalResult[0]?.count || 0);

    res.json({
      data: all.map(d => ({
        ...d,
        km_ban_dau: d.km_ban_dau ? Number(d.km_ban_dau) : null,
        km_ket_thuc: d.km_ket_thuc ? Number(d.km_ket_thuc) : null,
        tong_quang_duong: d.tong_quang_duong ? Number(d.tong_quang_duong) : null,
      })),
      total, page: pageNum,
    });
  } catch (err) {
    req.log.error({ err }, "List dulieu error");
    res.status(500).json({ error: "Internal Error" });
  }
});

// ── GET /dulieu/don-theo-xe/:id_xe — orders linked to a vehicle ──────────────
router.get("/don-theo-xe/:id_xe", requireStaff, async (req, res) => {
  const id_xe = parseInt(req.params.id_xe);
  if (isNaN(id_xe)) { res.status(400).json({ error: "Bad Request" }); return; }
  try {
    const rows = await db.select({
      id_don: DonThue.id_don,
      trang_thai: DonThue.trang_thai,
      ten_khach: KhachHang.ten,
    })
      .from(ChiTietDonThue)
      .innerJoin(DonThue, eq(DonThue.id_don, ChiTietDonThue.id_don))
      .innerJoin(KhachHang, eq(KhachHang.id_khach, DonThue.id_khach))
      .where(eq(ChiTietDonThue.id_xe, id_xe))
      .orderBy(desc(DonThue.id_don));
    res.json({ data: rows });
  } catch (err) {
    req.log.error({ err }, "Get don theo xe error");
    res.status(500).json({ error: "Internal Error" });
  }
});

// ── POST /dulieu ─────────────────────────────────────────────────────────────
router.post("/", requireStaff, async (req, res) => {
  const { id_xe, id_don, km_ban_dau, km_ket_thuc } = req.body;
  if (!id_xe) { res.status(400).json({ error: "Bad Request", message: "Thiếu id_xe" }); return; }
  try {
    const tongSo = km_ket_thuc && km_ban_dau ? (Number(km_ket_thuc) - Number(km_ban_dau)) : null;
    const tong = tongSo !== null ? tongSo.toString() : null;
    const [dl] = await db.insert(DuLieuXe).values({
      id_xe: parseInt(id_xe),
      id_don: id_don ? parseInt(id_don) : null,
      km_ban_dau: km_ban_dau?.toString(),
      km_ket_thuc: km_ket_thuc?.toString(),
      tong_quang_duong: tong,
    }).returning();

    // Update odo_hien_tai and check km-based maintenance threshold
    if (km_ket_thuc) {
      try {
        const kmCurrent = Number(km_ket_thuc);
        const [xe] = await db.select().from(Xe).where(eq(Xe.id_xe, parseInt(id_xe))).limit(1);
        if (xe) {
          const prevOdo = xe.odo_hien_tai ?? 0;
          // Update odo_hien_tai
          await db.update(Xe).set({ odo_hien_tai: kmCurrent }).where(eq(Xe.id_xe, parseInt(id_xe)));

          // Check km threshold: get all km-based configs
          const kmConfigs = await db.select().from(CauHinhBaoTri)
            .where(eq(CauHinhBaoTri.loai_nguong, "km"));

          for (const cfg of kmConfigs) {
            const lastMaintKm = Number(xe.km_bao_tri_gan_nhat ?? 0);
            const kmSinceLast = kmCurrent - lastMaintKm;
            if (kmSinceLast >= cfg.gia_tri) {
              const existing = await db.select({ id_baotri: BaoTri.id_baotri })
                .from(BaoTri)
                .where(and(
                  eq(BaoTri.id_xe, parseInt(id_xe)),
                  eq(BaoTri.loai_bao_tri, "dinh_ky"),
                  eq(BaoTri.trang_thai, "chua_bat_dau"),
                ))
                .limit(1);
              if (existing.length > 0) continue;
              await db.insert(BaoTri).values({
                id_xe: parseInt(id_xe),
                id_cauhinh: cfg.id_cauhinh,
                loai_bao_tri: "dinh_ky",
                mo_ta_nguyen_nhan: "Bảo trì định kỳ cho xe",
                trang_thai: "chua_bat_dau",
              });
              req.log.info({ id_xe, kmCurrent, threshold: cfg.gia_tri }, "Auto dinh_ky maintenance created");
            }
          }

          req.log.info({ prevOdo, kmCurrent }, "odo_hien_tai updated");
        }
      } catch (maintErr) {
        req.log.error({ err: maintErr }, "Maintenance auto-create error");
      }
    }

    res.status(201).json(dl);
  } catch (err) {
    req.log.error({ err }, "Create dulieu error");
    res.status(500).json({ error: "Internal Error" });
  }
});

// ── PUT /dulieu/:id ──────────────────────────────────────────────────────────
router.put("/:id", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Bad Request" }); return; }
  const { id_don, km_ban_dau, km_ket_thuc } = req.body;
  try {
    const tong = km_ket_thuc && km_ban_dau ? (Number(km_ket_thuc) - Number(km_ban_dau)).toString() : null;
    const [updated] = await db.update(DuLieuXe).set({
      id_don: id_don ? parseInt(id_don) : null,
      km_ban_dau: km_ban_dau?.toString() ?? null,
      km_ket_thuc: km_ket_thuc?.toString() ?? null,
      tong_quang_duong: tong,
    }).where(eq(DuLieuXe.id_dulieu, id)).returning();
    if (!updated) { res.status(404).json({ error: "Not Found" }); return; }
    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "Update dulieu error");
    res.status(500).json({ error: "Internal Error" });
  }
});

// ── DELETE /dulieu/:id ───────────────────────────────────────────────────────
router.delete("/:id", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Bad Request" }); return; }
  try {
    const [deleted] = await db.delete(DuLieuXe).where(eq(DuLieuXe.id_dulieu, id)).returning();
    if (!deleted) { res.status(404).json({ error: "Not Found" }); return; }
    res.json({ ok: true });
  } catch (err) {
    req.log.error({ err }, "Delete dulieu error");
    res.status(500).json({ error: "Internal Error" });
  }
});

export default router;
