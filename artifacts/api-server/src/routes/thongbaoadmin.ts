import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { ThongBaoAdmin } from "@workspace/db";
import { eq, and, desc, sql, or, lte } from "drizzle-orm";
import { requireStaff } from "../middlewares/auth.js";

const router: IRouter = Router();

router.get("/", requireStaff, async (req, res) => {
  const { loai, da_doc, page = "1", limit = "30" } = req.query as Record<string, string>;
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const offset = (pageNum - 1) * limitNum;
  try {
    const conditions: any[] = [];
    if (loai) conditions.push(eq(ThongBaoAdmin.loai, loai));
    if (da_doc === "true") conditions.push(eq(ThongBaoAdmin.da_doc, true));
    if (da_doc === "false") conditions.push(eq(ThongBaoAdmin.da_doc, false));

    const where = conditions.length === 1 ? conditions[0] : conditions.length > 1 ? and(...conditions) : undefined;

    const [data, totalRes] = await Promise.all([
      db.select().from(ThongBaoAdmin)
        .where(where)
        .orderBy(desc(ThongBaoAdmin.thoi_gian))
        .limit(limitNum)
        .offset(offset),
      db.select({ count: sql<number>`count(*)` }).from(ThongBaoAdmin).where(where),
    ]);

    const total = Number(totalRes[0]?.count || 0);
    const chua_doc = await db.select({ count: sql<number>`count(*)` })
      .from(ThongBaoAdmin)
      .where(eq(ThongBaoAdmin.da_doc, false));

    res.json({ data, total, page: pageNum, chua_doc: Number(chua_doc[0]?.count || 0) });
  } catch (err) {
    req.log.error({ err }, "List thongbaoadmin error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/chua-doc", requireStaff, async (req, res) => {
  try {
    const [result] = await db.select({ count: sql<number>`count(*)` })
      .from(ThongBaoAdmin)
      .where(eq(ThongBaoAdmin.da_doc, false));
    res.json({ count: Number(result?.count || 0) });
  } catch (err) {
    res.status(500).json({ error: "Internal Error" });
  }
});

router.put("/:id/doc", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    await db.update(ThongBaoAdmin).set({ da_doc: true }).where(eq(ThongBaoAdmin.id_thongbao_admin, id));
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Internal Error" });
  }
});

router.put("/doc-tat-ca", requireStaff, async (req, res) => {
  try {
    await db.update(ThongBaoAdmin).set({ da_doc: true }).where(eq(ThongBaoAdmin.da_doc, false));
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Internal Error" });
  }
});

export default router;
