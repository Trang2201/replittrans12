import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { KhuyenMai, KhuyenMaiXe, Xe } from "@workspace/db";
import { eq, and, lte, gte, inArray } from "drizzle-orm";
import { requireStaff } from "../middlewares/auth.js";

const router: IRouter = Router();

function formatKm(k: typeof KhuyenMai.$inferSelect) {
  return { ...k, gia_tri: Number(k.gia_tri) };
}

async function getXeIdsForSale(id_khuyenmai: number): Promise<number[]> {
  const rows = await db.select({ id_xe: KhuyenMaiXe.id_xe }).from(KhuyenMaiXe).where(eq(KhuyenMaiXe.id_khuyenmai, id_khuyenmai));
  return rows.map(r => r.id_xe);
}

router.get("/active-flash-sales", async (_req, res) => {
  try {
    const now = new Date();
    const sales = await db.select().from(KhuyenMai).where(
      and(
        eq(KhuyenMai.loai, "flash_sale"),
        eq(KhuyenMai.trang_thai, "hoat_dong"),
        lte(KhuyenMai.ngay_ap_dung, now),
        gte(KhuyenMai.ngay_ket_thuc, now),
      )
    );
    const result = await Promise.all(sales.map(async s => ({
      ...formatKm(s),
      id_xe_list: s.ap_dung_tat_ca ? [] : await getXeIdsForSale(s.id_khuyenmai),
    })));
    res.json({ data: result });
  } catch (err) {
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/", async (req, res) => {
  try {
    const now = new Date();
    const all = await db.select().from(KhuyenMai)
      .where(and(
        lte(KhuyenMai.ngay_ap_dung, now),
        gte(KhuyenMai.ngay_ket_thuc, now),
        eq(KhuyenMai.loai, "ma_giam_gia"),
        eq(KhuyenMai.trang_thai, "hoat_dong"),
      ));
    res.json({ data: all.map(formatKm) });
  } catch (err) {
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/all", requireStaff, async (_req, res) => {
  try {
    const all = await db.select().from(KhuyenMai).orderBy(KhuyenMai.ngay_ket_thuc);
    const result = await Promise.all(all.map(async k => ({
      ...formatKm(k),
      id_xe_list: k.ap_dung_tat_ca ? [] : await getXeIdsForSale(k.id_khuyenmai),
    })));
    res.json({ data: result });
  } catch (err) {
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/", requireStaff, async (req, res) => {
  const { ten_ma, gia_tri, mo_ta, ngay_ap_dung, ngay_ket_thuc, loai = "ma_giam_gia", loai_giam = "so_tien", ap_dung_tat_ca = false, id_xe_list = [] } = req.body;
  if (!ten_ma || gia_tri == null || !ngay_ap_dung || !ngay_ket_thuc) {
    res.status(400).json({ error: "Bad Request" }); return;
  }
  try {
    const [km] = await db.insert(KhuyenMai).values({
      ten_ma: loai === "flash_sale" ? ten_ma : ten_ma.toUpperCase(),
      gia_tri: gia_tri.toString(),
      mo_ta,
      ngay_ap_dung: new Date(ngay_ap_dung),
      ngay_ket_thuc: new Date(ngay_ket_thuc),
      loai,
      loai_giam,
      ap_dung_tat_ca: Boolean(ap_dung_tat_ca),
      trang_thai: "hoat_dong",
    }).returning();

    if (!km.ap_dung_tat_ca && id_xe_list.length > 0) {
      await db.insert(KhuyenMaiXe).values(
        id_xe_list.map((id_xe: number) => ({ id_khuyenmai: km.id_khuyenmai, id_xe }))
      );
    }

    res.status(201).json({ ...formatKm(km), id_xe_list: ap_dung_tat_ca ? [] : id_xe_list });
  } catch (err) {
    res.status(500).json({ error: "Internal Error" });
  }
});

router.put("/:id", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  const { ten_ma, gia_tri, mo_ta, ngay_ap_dung, ngay_ket_thuc, loai, loai_giam, ap_dung_tat_ca, id_xe_list = [] } = req.body;
  try {
    const [km] = await db.update(KhuyenMai).set({
      ...(ten_ma && { ten_ma }),
      ...(gia_tri != null && { gia_tri: gia_tri.toString() }),
      ...(mo_ta !== undefined && { mo_ta }),
      ...(ngay_ap_dung && { ngay_ap_dung: new Date(ngay_ap_dung) }),
      ...(ngay_ket_thuc && { ngay_ket_thuc: new Date(ngay_ket_thuc) }),
      ...(loai && { loai }),
      ...(loai_giam && { loai_giam }),
      ...(ap_dung_tat_ca !== undefined && { ap_dung_tat_ca: Boolean(ap_dung_tat_ca) }),
    }).where(eq(KhuyenMai.id_khuyenmai, id)).returning();

    if (!km) { res.status(404).json({ error: "Not Found" }); return; }

    if (!km.ap_dung_tat_ca) {
      await db.delete(KhuyenMaiXe).where(eq(KhuyenMaiXe.id_khuyenmai, id));
      if (id_xe_list.length > 0) {
        await db.insert(KhuyenMaiXe).values(id_xe_list.map((id_xe: number) => ({ id_khuyenmai: id, id_xe })));
      }
    }

    res.json({ ...formatKm(km), id_xe_list: km.ap_dung_tat_ca ? [] : id_xe_list });
  } catch (err) {
    res.status(500).json({ error: "Internal Error" });
  }
});

router.patch("/:id/trang-thai", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  const { trang_thai } = req.body;
  if (trang_thai !== "hoat_dong" && trang_thai !== "tam_dung") {
    res.status(400).json({ error: "Bad Request" }); return;
  }
  try {
    const [km] = await db.update(KhuyenMai).set({ trang_thai }).where(eq(KhuyenMai.id_khuyenmai, id)).returning();
    if (!km) { res.status(404).json({ error: "Not Found" }); return; }
    res.json(formatKm(km));
  } catch (err) {
    res.status(500).json({ error: "Internal Error" });
  }
});

router.delete("/:id", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    await db.delete(KhuyenMai).where(eq(KhuyenMai.id_khuyenmai, id));
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/apply", async (req, res) => {
  const { ten_ma, tong_tien } = req.body;
  if (!ten_ma || !tong_tien) { res.status(400).json({ error: "Bad Request" }); return; }

  try {
    const [km] = await db.select().from(KhuyenMai)
      .where(and(eq(KhuyenMai.ten_ma, ten_ma.toUpperCase()), eq(KhuyenMai.loai, "ma_giam_gia")))
      .limit(1);
    if (!km) { res.status(404).json({ error: "Not Found", message: "Mã khuyến mãi không tồn tại" }); return; }
    if (km.trang_thai === "tam_dung") { res.status(400).json({ error: "Bad Request", message: "Mã khuyến mãi đang tạm dừng" }); return; }
    const now = new Date();
    if (km.ngay_ket_thuc < now) { res.status(400).json({ error: "Bad Request", message: "Mã khuyến mãi đã hết hạn" }); return; }
    if (km.ngay_ap_dung > now) { res.status(400).json({ error: "Bad Request", message: "Mã khuyến mãi chưa có hiệu lực" }); return; }

    let so_tien_giam = 0;
    if (km.loai_giam === "phan_tram") {
      so_tien_giam = Math.round((tong_tien * Number(km.gia_tri)) / 100);
    } else {
      so_tien_giam = Math.min(Number(km.gia_tri), tong_tien);
    }
    res.json({ id_khuyenmai: km.id_khuyenmai, so_tien_giam, tong_tien_sau_giam: tong_tien - so_tien_giam, ten_ma: km.ten_ma });
  } catch (err) {
    res.status(500).json({ error: "Internal Error" });
  }
});

export default router;
