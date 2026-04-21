import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { PhuKien, Xe, HinhAnh } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { requireStaff } from "../middlewares/auth.js";

const router: IRouter = Router();

router.get("/public/:id_xe", async (req, res) => {
  const id_xe = parseInt(req.params.id_xe);
  try {
    const items = await db.select().from(PhuKien).where(eq(PhuKien.id_xe, id_xe));
    res.json({ data: items });
  } catch (err) {
    req.log.error({ err }, "List phukien public error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/", requireStaff, async (req, res) => {
  const { id_xe } = req.query as Record<string, string>;
  try {
    const query = db
      .select({
        id_phukien: PhuKien.id_phukien,
        id_xe: PhuKien.id_xe,
        ten_phu_kien: PhuKien.ten_phu_kien,
        trang_thai: PhuKien.trang_thai,
        gia: PhuKien.gia,
        ten_xe: Xe.ten_xe,
        bien_so: Xe.bien_so,
      })
      .from(PhuKien)
      .leftJoin(Xe, eq(PhuKien.id_xe, Xe.id_xe))
      .orderBy(PhuKien.id_xe, PhuKien.id_phukien);
    const all = id_xe
      ? await query.where(eq(PhuKien.id_xe, parseInt(id_xe)))
      : await query;
    res.json({ data: all, total: all.length });
  } catch (err) {
    req.log.error({ err }, "List phukien error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/by-xe/:id_xe", requireStaff, async (req, res) => {
  const id_xe = parseInt(req.params.id_xe);
  try {
    const items = await db.select().from(PhuKien).where(eq(PhuKien.id_xe, id_xe));
    const [xe] = await db.select().from(Xe).where(eq(Xe.id_xe, id_xe)).limit(1);
    res.json({ xe: xe || null, phu_kien: items });
  } catch (err) {
    req.log.error({ err }, "List phukien by xe error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/", requireStaff, async (req, res) => {
  const { id_xe, ten_phu_kien, trang_thai, gia } = req.body;
  if (!id_xe || !ten_phu_kien) {
    res.status(400).json({ error: "Bad Request", message: "Thiếu id_xe hoặc ten_phu_kien" });
    return;
  }
  try {
    const [pk] = await db.insert(PhuKien).values({ id_xe: parseInt(id_xe), ten_phu_kien, trang_thai, gia: gia != null ? String(gia) : null }).returning();
    res.status(201).json(pk);
  } catch (err) {
    req.log.error({ err }, "Create phukien error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.put("/:id", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  const { ten_phu_kien, trang_thai, gia } = req.body;
  try {
    const [pk] = await db.update(PhuKien).set({ ten_phu_kien, trang_thai, gia: gia != null ? String(gia) : null }).where(eq(PhuKien.id_phukien, id)).returning();
    if (!pk) { res.status(404).json({ error: "Not Found" }); return; }
    res.json(pk);
  } catch (err) {
    req.log.error({ err }, "Update phukien error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.delete("/:id", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    await db.delete(PhuKien).where(eq(PhuKien.id_phukien, id));
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Delete phukien error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/:id/hinhanh", requireStaff, async (req, res) => {
  const id_phukien = parseInt(req.params.id);
  try {
    const images = await db.select().from(HinhAnh).where(eq(HinhAnh.id_phukien, id_phukien)).orderBy(HinhAnh.thu_tu);
    res.json({ data: images });
  } catch (err) {
    req.log.error({ err }, "Get phukien hinh anh error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/:id/hinhanh", requireStaff, async (req, res) => {
  const id_phukien = parseInt(req.params.id);
  const { url, thu_tu, la_anh_chinh, id_xe } = req.body;
  if (!url || !id_xe) { res.status(400).json({ error: "Bad Request" }); return; }
  try {
    if (la_anh_chinh) {
      await db.update(HinhAnh).set({ la_anh_chinh: false }).where(eq(HinhAnh.id_phukien, id_phukien));
    }
    const [anh] = await db.insert(HinhAnh).values({ id_xe: parseInt(id_xe), id_phukien, url, thu_tu: thu_tu || 0, la_anh_chinh: !!la_anh_chinh }).returning();
    res.status(201).json(anh);
  } catch (err) {
    req.log.error({ err }, "Add phukien hinh anh error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.delete("/:id_pk/hinhanh/:id_anh", requireStaff, async (req, res) => {
  const id_anh = parseInt(req.params.id_anh);
  try {
    await db.delete(HinhAnh).where(eq(HinhAnh.id_anh, id_anh));
    res.json({ message: "Đã xóa hình ảnh" });
  } catch (err) {
    req.log.error({ err }, "Delete phukien hinh anh error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.put("/:id_pk/hinhanh/:id_anh/anh-chinh", requireStaff, async (req, res) => {
  const id_pk = parseInt(req.params.id_pk);
  const id_anh = parseInt(req.params.id_anh);
  try {
    await db.update(HinhAnh).set({ la_anh_chinh: false }).where(eq(HinhAnh.id_phukien, id_pk));
    const [anh] = await db.update(HinhAnh).set({ la_anh_chinh: true }).where(eq(HinhAnh.id_anh, id_anh)).returning();
    if (!anh) { res.status(404).json({ error: "Not Found" }); return; }
    res.json(anh);
  } catch (err) {
    req.log.error({ err }, "Set phukien anh chinh error");
    res.status(500).json({ error: "Internal Error" });
  }
});

export default router;

