import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { ThongBaoKhach } from "@workspace/db";
import { eq, and, desc, sql } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth.js";

const router: IRouter = Router();

router.get("/mine", requireAuth, async (req, res) => {
  const user = req.user!;
  if (!user.id_khach) { res.status(403).json({ error: "Forbidden" }); return; }
  try {
    const { page = "1", limit = "30" } = req.query as Record<string, string>;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const offset = (pageNum - 1) * limitNum;

    const [data, totalResult] = await Promise.all([
      db.select()
        .from(ThongBaoKhach)
        .where(eq(ThongBaoKhach.id_khach, user.id_khach))
        .orderBy(desc(ThongBaoKhach.thoi_gian))
        .limit(limitNum)
        .offset(offset),
      db.select({ count: sql<number>`count(*)` })
        .from(ThongBaoKhach)
        .where(eq(ThongBaoKhach.id_khach, user.id_khach)),
    ]);

    const unread = await db.select({ count: sql<number>`count(*)` })
      .from(ThongBaoKhach)
      .where(and(eq(ThongBaoKhach.id_khach, user.id_khach), eq(ThongBaoKhach.da_doc, false)));

    res.json({
      data,
      total: Number(totalResult[0]?.count || 0),
      unread: Number(unread[0]?.count || 0),
      page: pageNum,
    });
  } catch (err) {
    req.log.error({ err }, "List thongbao error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/unread-count", requireAuth, async (req, res) => {
  const user = req.user!;
  if (!user.id_khach) { res.json({ count: 0 }); return; }
  try {
    const [result] = await db.select({ count: sql<number>`count(*)` })
      .from(ThongBaoKhach)
      .where(and(eq(ThongBaoKhach.id_khach, user.id_khach), eq(ThongBaoKhach.da_doc, false)));
    res.json({ count: Number(result?.count || 0) });
  } catch {
    res.json({ count: 0 });
  }
});

router.put("/:id/doc", requireAuth, async (req, res) => {
  const user = req.user!;
  if (!user.id_khach) { res.status(403).json({ error: "Forbidden" }); return; }
  const id = parseInt(req.params.id);
  try {
    await db.update(ThongBaoKhach)
      .set({ da_doc: true })
      .where(and(eq(ThongBaoKhach.id_thongbao, id), eq(ThongBaoKhach.id_khach, user.id_khach)));
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Mark read error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.put("/doc-tat-ca", requireAuth, async (req, res) => {
  const user = req.user!;
  if (!user.id_khach) { res.status(403).json({ error: "Forbidden" }); return; }
  try {
    await db.update(ThongBaoKhach)
      .set({ da_doc: true })
      .where(and(eq(ThongBaoKhach.id_khach, user.id_khach), eq(ThongBaoKhach.da_doc, false)));
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Mark all read error");
    res.status(500).json({ error: "Internal Error" });
  }
});

export default router;
