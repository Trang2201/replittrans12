import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { ChiPhiBaoTri, BaoTri, Xe } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireStaff } from "../middlewares/auth.js";

const router: IRouter = Router();

router.get("/", requireStaff, async (req, res) => {
  const { id_baotri } = req.query as Record<string, string>;
  try {
    const all = await db.select().from(ChiPhiBaoTri)
      .where(id_baotri ? eq(ChiPhiBaoTri.id_baotri, parseInt(id_baotri)) : undefined)
      .orderBy(desc(ChiPhiBaoTri.id_chiphi));

    const withDetails = await Promise.all(all.map(async (cp) => {
      const [bt] = await db.select({ ngay_bat_dau: BaoTri.ngay_bat_dau, id_xe: BaoTri.id_xe })
        .from(BaoTri).where(eq(BaoTri.id_baotri, cp.id_baotri)).limit(1);
      const [xe] = bt?.id_xe
        ? await db.select({ ten_xe: Xe.ten_xe, bien_so: Xe.bien_so })
            .from(Xe).where(eq(Xe.id_xe, bt.id_xe)).limit(1)
        : [null];
      return {
        ...cp,
        ma_bao_tri: `BT${String(cp.id_baotri).padStart(5, "0")}`,
        ngay_bat_dau: bt?.ngay_bat_dau || null,
        ten_xe: xe?.ten_xe || null,
        bien_so: xe?.bien_so || null,
      };
    }));

    res.json({ data: withDetails, total: withDetails.length });
  } catch (err) {
    req.log.error({ err }, "List chiphibaotri error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/", requireStaff, async (req, res) => {
  const { id_baotri, loai_chi_phi, hang_muc, noi_dung, so_tien, hoa_don } = req.body;
  if (!id_baotri || !loai_chi_phi || !hang_muc || so_tien === undefined || so_tien === "") {
    res.status(400).json({ error: "Bad Request", message: "Thiếu thông tin bắt buộc" }); return;
  }
  try {
    const [cp] = await db.insert(ChiPhiBaoTri).values({
      id_baotri: parseInt(id_baotri),
      loai_chi_phi: loai_chi_phi as any,
      hang_muc: hang_muc as any,
      noi_dung: noi_dung || null,
      so_tien: String(so_tien),
      hoa_don: hoa_don || null,
    }).returning();
    res.status(201).json(cp);
  } catch (err) {
    req.log.error({ err }, "Create chiphibaotri error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.delete("/:id", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    await db.delete(ChiPhiBaoTri).where(eq(ChiPhiBaoTri.id_chiphi, id));
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Delete chiphibaotri error");
    res.status(500).json({ error: "Internal Error" });
  }
});

export default router;
