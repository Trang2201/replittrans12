import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { TinNhan, KhachHang, DonThue } from "@workspace/db";
import { eq, desc, sql, and } from "drizzle-orm";
import { requireAuth, requireStaff } from "../middlewares/auth.js";
import { taoThongBao } from "../lib/thongbao.js";
import { taoThongBaoAdmin } from "../lib/thongbaoadmin.js";

const router: IRouter = Router();

router.get("/", requireStaff, async (req, res) => {
  const { id_khach, page = "1", limit = "50" } = req.query as Record<string, string>;
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const offset = (pageNum - 1) * limitNum;
  try {
    const conditions: any[] = [];
    if (id_khach) conditions.push(eq(TinNhan.id_khach, parseInt(id_khach)));

    const all = await db.select({
      id_chat: TinNhan.id_chat,
      id_khach: TinNhan.id_khach,
      noi_dung: TinNhan.noi_dung,
      nguoi_gui: TinNhan.nguoi_gui,
      thoi_gian_gui: TinNhan.thoi_gian_gui,
      ten_khach: KhachHang.ten,
    })
      .from(TinNhan)
      .leftJoin(KhachHang, eq(KhachHang.id_khach, TinNhan.id_khach))
      .where(conditions.length ? conditions[0] : undefined)
      .orderBy(desc(TinNhan.thoi_gian_gui))
      .limit(limitNum)
      .offset(offset);

    const totalResult = await db.select({ count: sql<number>`count(*)` }).from(TinNhan)
      .where(conditions.length ? conditions[0] : undefined);
    const total = Number(totalResult[0]?.count || 0);

    res.json({ data: all, total, page: pageNum });
  } catch (err) {
    req.log.error({ err }, "List tinnhan error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/conversations", requireStaff, async (req, res) => {
  try {
    const convs = await db.select({
      id_khach: TinNhan.id_khach,
      ten_khach: KhachHang.ten,
      tin_nhan_cuoi: sql<string>`(array_agg(${TinNhan.noi_dung} ORDER BY ${TinNhan.thoi_gian_gui} DESC))[1]`,
      nguoi_gui_cuoi: sql<string>`(array_agg(${TinNhan.nguoi_gui} ORDER BY ${TinNhan.thoi_gian_gui} DESC))[1]`,
      thoi_gian_cuoi: sql<string>`MAX(${TinNhan.thoi_gian_gui})`,
      so_tin: sql<number>`count(${TinNhan.id_chat})`,
    })
      .from(TinNhan)
      .leftJoin(KhachHang, eq(KhachHang.id_khach, TinNhan.id_khach))
      .groupBy(TinNhan.id_khach, KhachHang.ten)
      .orderBy(desc(sql`MAX(${TinNhan.thoi_gian_gui})`))
      .limit(50);
    res.json({ data: convs });
  } catch (err) {
    req.log.error({ err }, "List conversations error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/khach-summary/:id_khach", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id_khach);
  if (isNaN(id)) { res.status(400).json({ error: "Bad Request" }); return; }
  try {
    const [khach] = await db.select({
      id_khach: KhachHang.id_khach,
      ten: KhachHang.ten,
      sdt: KhachHang.sdt,
      email: KhachHang.email,
      dia_chi: KhachHang.dia_chi,
    }).from(KhachHang).where(eq(KhachHang.id_khach, id)).limit(1);

    if (!khach) { res.status(404).json({ error: "Not Found" }); return; }

    const donResult = await db.select({ count: sql<number>`count(*)` })
      .from(DonThue)
      .where(eq(DonThue.id_khach, id));
    const so_don = Number(donResult[0]?.count || 0);

    const activeDon = await db.select({ count: sql<number>`count(*)` })
      .from(DonThue)
      .where(and(eq(DonThue.id_khach, id), sql`${DonThue.trang_thai} IN ('cho_xac_nhan','dang_thue')`));
    const don_active = Number(activeDon[0]?.count || 0);

    res.json({ ...khach, so_don, don_active });
  } catch (err) {
    req.log.error({ err }, "Khach summary error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/", requireAuth, async (req, res) => {
  const user = req.user!;
  const { id_khach, noi_dung } = req.body;
  if (!noi_dung) { res.status(400).json({ error: "Bad Request", message: "Thiếu noi_dung" }); return; }
  try {
    const targetKhach = (user.vai_tro === "khach") ? user.id_khach : (id_khach ? parseInt(id_khach) : null);
    const nguoi_gui: "khach" | "admin" = user.vai_tro === "khach" ? "khach" : "admin";
    const [msg] = await db.insert(TinNhan).values({
      id_khach: targetKhach,
      nguoi_gui,
      noi_dung,
    }).returning();
    if (nguoi_gui === "admin" && targetKhach) {
      const preview = noi_dung.length > 60 ? noi_dung.slice(0, 60) + "..." : noi_dung;
      await taoThongBao({ id_khach: targetKhach, tieu_de: "Tin nhắn mới từ admin", noi_dung: preview, loai: "tin_nhan" });
    }
    if (nguoi_gui === "khach" && targetKhach) {
      const preview = noi_dung.length > 80 ? noi_dung.slice(0, 80) + "..." : noi_dung;
      await taoThongBaoAdmin({ loai: "tin_nhan_moi", tieu_de: "Tin nhắn mới từ khách hàng", noi_dung: `KH#${targetKhach}: "${preview}"`, id_khach: targetKhach });
    }
    res.status(201).json(msg);
  } catch (err) {
    req.log.error({ err }, "Create tinnhan error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/mine", requireAuth, async (req, res) => {
  const user = req.user!;
  if (!user.id_khach) { res.status(403).json({ error: "Forbidden" }); return; }
  try {
    const msgs = await db.select({
      id_chat: TinNhan.id_chat,
      id_khach: TinNhan.id_khach,
      noi_dung: TinNhan.noi_dung,
      nguoi_gui: TinNhan.nguoi_gui,
      thoi_gian_gui: TinNhan.thoi_gian_gui,
    })
      .from(TinNhan)
      .where(eq(TinNhan.id_khach, user.id_khach))
      .orderBy(TinNhan.thoi_gian_gui)
      .limit(100);
    res.json({ data: msgs });
  } catch (err) {
    req.log.error({ err }, "Get my messages error");
    res.status(500).json({ error: "Internal Error" });
  }
});

export default router;
