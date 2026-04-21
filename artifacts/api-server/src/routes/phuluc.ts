import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { PhuLuc, HopDong, DonThue, TaiKhoan } from "@workspace/db";
import { eq, desc, and } from "drizzle-orm";
import { requireAuth, requireStaff } from "../middlewares/auth.js";

const router: IRouter = Router();

function fmtPL(id: number) { return "PL" + String(id).padStart(5, "0"); }

router.get("/", requireAuth, async (req, res) => {
  const user = req.user!;
  const id_hopdong = req.query.id_hopdong ? parseInt(req.query.id_hopdong as string) : null;
  try {
    let rows;
    if (user.vai_tro === "khach" && user.id_khach) {
      const cond = id_hopdong
        ? and(eq(DonThue.id_khach, user.id_khach), eq(PhuLuc.id_hopdong, id_hopdong))
        : eq(DonThue.id_khach, user.id_khach);
      rows = await db
        .select({
          id_phuluc: PhuLuc.id_phuluc,
          id_hopdong: PhuLuc.id_hopdong,
          loai_phu_luc: PhuLuc.loai_phu_luc,
          thoi_gian_thue_moi: PhuLuc.thoi_gian_thue_moi,
          ten_xe: PhuLuc.ten_xe,
          bien_so: PhuLuc.bien_so,
          tien_phat_sinh: PhuLuc.tien_phat_sinh,
          trang_thai: PhuLuc.trang_thai,
          thoi_gian_tao: PhuLuc.thoi_gian_tao,
          id_don: DonThue.id_don,
        })
        .from(PhuLuc)
        .innerJoin(HopDong, eq(HopDong.id_hopdong, PhuLuc.id_hopdong))
        .innerJoin(DonThue, eq(DonThue.id_don, HopDong.id_don))
        .where(cond)
        .orderBy(desc(PhuLuc.thoi_gian_tao));
    } else {
      const cond = id_hopdong ? eq(PhuLuc.id_hopdong, id_hopdong) : undefined;
      rows = await db
        .select({
          id_phuluc: PhuLuc.id_phuluc,
          id_hopdong: PhuLuc.id_hopdong,
          loai_phu_luc: PhuLuc.loai_phu_luc,
          thoi_gian_thue_moi: PhuLuc.thoi_gian_thue_moi,
          ten_xe: PhuLuc.ten_xe,
          bien_so: PhuLuc.bien_so,
          tien_phat_sinh: PhuLuc.tien_phat_sinh,
          trang_thai: PhuLuc.trang_thai,
          thoi_gian_tao: PhuLuc.thoi_gian_tao,
          id_don: DonThue.id_don,
        })
        .from(PhuLuc)
        .innerJoin(HopDong, eq(HopDong.id_hopdong, PhuLuc.id_hopdong))
        .innerJoin(DonThue, eq(DonThue.id_don, HopDong.id_don))
        .where(cond)
        .orderBy(desc(PhuLuc.thoi_gian_tao));
    }
    res.json(rows.map(r => ({ ...r, ma_phuluc: fmtPL(r.id_phuluc), tien_phat_sinh: Number(r.tien_phat_sinh) })));
  } catch (err) {
    req.log.error({ err }, "List phu luc error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    const [row] = await db.select().from(PhuLuc).where(eq(PhuLuc.id_phuluc, id)).limit(1);
    if (!row) { res.status(404).json({ error: "Not Found" }); return; }

    if (req.user!.vai_tro === "khach") {
      const [hopDong] = await db.select({ id_don: HopDong.id_don }).from(HopDong).where(eq(HopDong.id_hopdong, row.id_hopdong)).limit(1);
      if (hopDong) {
        const [don] = await db.select({ id_khach: DonThue.id_khach }).from(DonThue).where(eq(DonThue.id_don, hopDong.id_don)).limit(1);
        if (!don || don.id_khach !== req.user!.id_khach) {
          res.status(403).json({ error: "Forbidden" }); return;
        }
      }
    }

    res.json({ ...row, ma_phuluc: fmtPL(row.id_phuluc), tien_phat_sinh: Number(row.tien_phat_sinh) });
  } catch (err) {
    req.log.error({ err }, "Get phu luc error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/:id/ky", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    const [row] = await db.select().from(PhuLuc).where(eq(PhuLuc.id_phuluc, id)).limit(1);
    if (!row) { res.status(404).json({ error: "Not Found" }); return; }
    if (row.trang_thai !== "chua_ky") {
      res.status(400).json({ error: "Bad Request", message: "Phụ lục đã được ký hoặc hoàn thành" }); return;
    }

    const user = req.user!;
    if (user.vai_tro === "khach") {
      const [hopDong] = await db.select({ id_don: HopDong.id_don }).from(HopDong).where(eq(HopDong.id_hopdong, row.id_hopdong)).limit(1);
      if (hopDong) {
        const [don] = await db.select({ id_khach: DonThue.id_khach }).from(DonThue).where(eq(DonThue.id_don, hopDong.id_don)).limit(1);
        if (!don || don.id_khach !== user.id_khach) {
          res.status(403).json({ error: "Forbidden" }); return;
        }
      }
    }

    const [updated] = await db.update(PhuLuc).set({ trang_thai: "da_ky" }).where(eq(PhuLuc.id_phuluc, id)).returning();
    res.json({ ...updated, ma_phuluc: fmtPL(updated.id_phuluc), tien_phat_sinh: Number(updated.tien_phat_sinh) });
  } catch (err) {
    req.log.error({ err }, "Ky phu luc error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.put("/:id/trang-thai", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  const { trang_thai } = req.body;
  if (!trang_thai) { res.status(400).json({ error: "Bad Request" }); return; }
  try {
    const [updated] = await db.update(PhuLuc).set({ trang_thai }).where(eq(PhuLuc.id_phuluc, id)).returning();
    if (!updated) { res.status(404).json({ error: "Not Found" }); return; }
    res.json({ ...updated, ma_phuluc: fmtPL(updated.id_phuluc), tien_phat_sinh: Number(updated.tien_phat_sinh) });
  } catch (err) {
    req.log.error({ err }, "Update phu luc status error");
    res.status(500).json({ error: "Internal Error" });
  }
});

export default router;
