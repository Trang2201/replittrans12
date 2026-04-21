import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { CauHinhBaoTri } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireStaff } from "../middlewares/auth.js";

const router: IRouter = Router();

router.get("/", requireStaff, async (req, res) => {
  try {
    const rows = await db.select().from(CauHinhBaoTri).orderBy(desc(CauHinhBaoTri.created_at));
    res.json({ data: rows });
  } catch (err) {
    req.log.error({ err }, "List cauhinh error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/", requireStaff, async (req, res) => {
  const { loai_nguong, gia_tri, mo_ta } = req.body;
  if (!loai_nguong || !gia_tri) {
    res.status(400).json({ error: "Bad Request", message: "Thiếu loai_nguong hoặc gia_tri" });
    return;
  }
  try {
    const now = new Date();
    const [row] = await db.insert(CauHinhBaoTri).values({
      loai_nguong,
      gia_tri: parseInt(gia_tri),
      mo_ta: mo_ta || null,
      created_at: now,
      updated_at: now,
    }).returning();
    res.status(201).json(row);
  } catch (err) {
    req.log.error({ err }, "Create cauhinh error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.put("/:id", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  const { loai_nguong, gia_tri, mo_ta } = req.body;
  try {
    const updates: any = { updated_at: new Date() };
    if (loai_nguong !== undefined) updates.loai_nguong = loai_nguong;
    if (gia_tri !== undefined) updates.gia_tri = parseInt(gia_tri);
    if (mo_ta !== undefined) updates.mo_ta = mo_ta;
    const [row] = await db.update(CauHinhBaoTri).set(updates).where(eq(CauHinhBaoTri.id_cauhinh, id)).returning();
    if (!row) { res.status(404).json({ error: "Not Found" }); return; }
    res.json(row);
  } catch (err) {
    req.log.error({ err }, "Update cauhinh error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.delete("/:id", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    await db.delete(CauHinhBaoTri).where(eq(CauHinhBaoTri.id_cauhinh, id));
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Delete cauhinh error");
    res.status(500).json({ error: "Internal Error" });
  }
});

export default router;
