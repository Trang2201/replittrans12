import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { BaoTri, Xe, DuLieuXe } from "@workspace/db";
import { eq, desc, and } from "drizzle-orm";
import { requireStaff } from "../middlewares/auth.js";

const router: IRouter = Router();

// Auto mark qua_han: if now > ngay_bat_dau and not completed/cancelled
async function autoMarkQua_Han() {
  const now = new Date();
  try {
    const pending = await db
      .select({ id_baotri: BaoTri.id_baotri, ngay_bat_dau: BaoTri.ngay_bat_dau, trang_thai: BaoTri.trang_thai })
      .from(BaoTri);
    for (const b of pending) {
      if (
        b.ngay_bat_dau &&
        new Date(b.ngay_bat_dau) < now &&
        b.trang_thai === "chua_bat_dau"
      ) {
        await db.update(BaoTri).set({ trang_thai: "qua_han" }).where(eq(BaoTri.id_baotri, b.id_baotri));
      }
    }
  } catch {}
}

router.get("/", requireStaff, async (req, res) => {
  const { trang_thai, id_xe } = req.query as Record<string, string>;
  try {
    await autoMarkQua_Han();
    const conditions: any[] = [];
    if (trang_thai) conditions.push(eq(BaoTri.trang_thai, trang_thai as any));
    if (id_xe) conditions.push(eq(BaoTri.id_xe, parseInt(id_xe)));
    const whereClause = conditions.length > 0 ? (conditions.length === 1 ? conditions[0] : and(...conditions)) : undefined;
    const all = await db.select().from(BaoTri).where(whereClause).orderBy(desc(BaoTri.id_baotri));
    const withXe = await Promise.all(all.map(async (b) => {
      const [xe] = await db.select().from(Xe).where(eq(Xe.id_xe, b.id_xe)).limit(1);
      return {
        ...b,
        ten_xe: xe?.ten_xe || null,
        bien_so: xe?.bien_so || null,
        ma_bao_tri: `BT${String(b.id_baotri).padStart(5, "0")}`,
      };
    }));
    res.json({ data: withXe, total: withXe.length });
  } catch (err) {
    req.log.error({ err }, "List bao tri error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/", requireStaff, async (req, res) => {
  const { id_xe, loai_bao_tri, mo_ta_nguyen_nhan } = req.body;
  if (!id_xe) { res.status(400).json({ error: "Bad Request", message: "Thiếu id_xe" }); return; }

  try {
    const [baotri] = await db.insert(BaoTri).values({
      id_xe: parseInt(id_xe),
      loai_bao_tri: (loai_bao_tri as any) || "dinh_ky",
      mo_ta_nguyen_nhan: mo_ta_nguyen_nhan || null,
      trang_thai: "chua_bat_dau",
    }).returning();
    await db.update(Xe).set({ trang_thai: "dang_bao_tri" }).where(eq(Xe.id_xe, parseInt(id_xe)));
    res.status(201).json(baotri);
  } catch (err) {
    req.log.error({ err }, "Create bao tri error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.put("/:id", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  const { trang_thai, loai_bao_tri, ngay_bat_dau, ngay_ket_thuc, mo_ta_nguyen_nhan } = req.body;

  try {
    const [existing] = await db.select().from(BaoTri).where(eq(BaoTri.id_baotri, id)).limit(1);
    if (!existing) { res.status(404).json({ error: "Not Found" }); return; }

    const updateData: Record<string, unknown> = {};
    if (trang_thai !== undefined) updateData.trang_thai = trang_thai;
    if (loai_bao_tri !== undefined) updateData.loai_bao_tri = loai_bao_tri;
    if (ngay_bat_dau !== undefined) updateData.ngay_bat_dau = ngay_bat_dau ? new Date(ngay_bat_dau) : null;
    if (ngay_ket_thuc !== undefined) updateData.ngay_ket_thuc = ngay_ket_thuc ? new Date(ngay_ket_thuc) : null;
    if (mo_ta_nguyen_nhan !== undefined) updateData.mo_ta_nguyen_nhan = mo_ta_nguyen_nhan;

    const [updated] = await db.update(BaoTri).set(updateData).where(eq(BaoTri.id_baotri, id)).returning();

    if (trang_thai === "hoan_thanh" || trang_thai === "huy") {
      await db.update(Xe).set({ trang_thai: "san_sang" }).where(eq(Xe.id_xe, existing.id_xe));
    }

    // When dinh_ky maintenance completes: update both km_bao_tri_gan_nhat and ngay_bao_tri_gan_nhat
    if (trang_thai === "hoan_thanh") {
      const loai = loai_bao_tri ?? existing.loai_bao_tri;
      if (loai === "dinh_ky" || loai === "khac") {
        const xeUpdate: Record<string, unknown> = {};

        // Get latest km_ket_thuc from DuLieuXe for this vehicle
        const [latestDl] = await db.select({ km_ket_thuc: DuLieuXe.km_ket_thuc })
          .from(DuLieuXe)
          .where(eq(DuLieuXe.id_xe, existing.id_xe))
          .orderBy(desc(DuLieuXe.thoi_gian_tao))
          .limit(1);
        if (latestDl?.km_ket_thuc != null) {
          xeUpdate.km_bao_tri_gan_nhat = Math.round(Number(latestDl.km_ket_thuc));
        }

        // Update ngay_bao_tri_gan_nhat from this BaoTri's ngay_ket_thuc
        const ketThuc = ngay_ket_thuc ?? updated.ngay_ket_thuc;
        if (ketThuc) {
          xeUpdate.ngay_bao_tri_gan_nhat = new Date(ketThuc);
        }

        if (Object.keys(xeUpdate).length > 0) {
          await db.update(Xe).set(xeUpdate).where(eq(Xe.id_xe, existing.id_xe));
        }
      }
    }

    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "Update bao tri error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.delete("/:id", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    const [existing] = await db.select().from(BaoTri).where(eq(BaoTri.id_baotri, id)).limit(1);
    if (!existing) { res.status(404).json({ error: "Not Found" }); return; }
    await db.delete(BaoTri).where(eq(BaoTri.id_baotri, id));
    await db.update(Xe).set({ trang_thai: "san_sang" }).where(eq(Xe.id_xe, existing.id_xe));
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Delete bao tri error");
    res.status(500).json({ error: "Internal Error" });
  }
});

export default router;
