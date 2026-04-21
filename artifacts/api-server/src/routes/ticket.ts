import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { Ticket, PhanHoiTicket, KhachHang } from "@workspace/db";
import { eq, and, desc, sql, asc } from "drizzle-orm";
import { requireAuth, requireStaff } from "../middlewares/auth.js";
import { taoThongBao } from "../lib/thongbao.js";
import { taoThongBaoAdmin } from "../lib/thongbaoadmin.js";

const router: IRouter = Router();

router.get("/", requireAuth, async (req, res) => {
  const user = req.user!;
  const { trang_thai, page = "1", limit = "10" } = req.query as Record<string, string>;
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const offset = (pageNum - 1) * limitNum;

  try {
    const conditions: any[] = [];
    if (user.vai_tro === "khach" && user.id_khach) {
      conditions.push(eq(Ticket.id_khach, user.id_khach));
    }
    if (trang_thai) conditions.push(eq(Ticket.trang_thai, trang_thai as any));

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const all = await db
      .select({
        id_ticket: Ticket.id_ticket,
        id_khach: Ticket.id_khach,
        tieu_de: Ticket.tieu_de,
        noi_dung: Ticket.noi_dung,
        trang_thai: Ticket.trang_thai,
        do_uu_tien: Ticket.do_uu_tien,
        thoi_gian_tao: Ticket.thoi_gian_tao,
        ten_khach: KhachHang.ten,
        sdt_khach: KhachHang.sdt,
      })
      .from(Ticket)
      .leftJoin(KhachHang, eq(KhachHang.id_khach, Ticket.id_khach))
      .where(whereClause)
      .orderBy(desc(Ticket.thoi_gian_tao))
      .limit(limitNum)
      .offset(offset);
    const totalResult = await db.select({ count: sql<number>`count(*)` }).from(Ticket).where(whereClause);
    const total = Number(totalResult[0]?.count || 0);

    res.json({ data: all.map(t => ({ ...t, thoi_gian_tao: t.thoi_gian_tao?.toISOString() })), total, page: pageNum, limit: limitNum, total_pages: Math.ceil(total / limitNum) });
  } catch (err) {
    req.log.error({ err }, "List ticket error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/", requireAuth, async (req, res) => {
  const user = req.user!;
  if (!user.id_khach) { res.status(403).json({ error: "Forbidden", message: "Chỉ khách hàng mới có thể tạo ticket" }); return; }

  const { tieu_de, noi_dung, do_uu_tien } = req.body;
  if (!tieu_de || !noi_dung) { res.status(400).json({ error: "Bad Request" }); return; }

  try {
    const [ticket] = await db.insert(Ticket).values({
      id_khach: user.id_khach,
      tieu_de,
      noi_dung,
      do_uu_tien: do_uu_tien || "binh_thuong",
    }).returning();
    await taoThongBaoAdmin({ loai: "ticket_moi", tieu_de: "Ticket hỗ trợ mới", noi_dung: `KH#${user.id_khach} gửi ticket: "${tieu_de}"`, id_khach: user.id_khach, id_lien_ket: ticket.id_ticket });
    res.status(201).json({ ...ticket, thoi_gian_tao: ticket.thoi_gian_tao?.toISOString() });
  } catch (err) {
    req.log.error({ err }, "Create ticket error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    const [ticket] = await db.select().from(Ticket).where(eq(Ticket.id_ticket, id)).limit(1);
    if (!ticket) { res.status(404).json({ error: "Not Found" }); return; }

    const phanHoi = await db.select().from(PhanHoiTicket).where(eq(PhanHoiTicket.id_ticket, id)).orderBy(PhanHoiTicket.thoi_gian_gui);

    const phanHoiWithName = await Promise.all(phanHoi.map(async (p) => {
      const ten_nguoi = p.nguoi_gui === "admin"
        ? "Admin"
        : p.id_khach
          ? (await db.select().from(KhachHang).where(eq(KhachHang.id_khach, p.id_khach)).limit(1))[0]?.ten ?? null
          : null;
      return { ...p, ten_nguoi };
    }));

    res.json({ ...ticket, thoi_gian_tao: ticket.thoi_gian_tao?.toISOString(), phan_hoi: phanHoiWithName });
  } catch (err) {
    req.log.error({ err }, "Get ticket error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.put("/:id", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  const { trang_thai } = req.body;
  if (!trang_thai) { res.status(400).json({ error: "Bad Request" }); return; }

  try {
    const [before] = await db.select({ id_khach: Ticket.id_khach, tieu_de: Ticket.tieu_de }).from(Ticket).where(eq(Ticket.id_ticket, id)).limit(1);
    const [updated] = await db.update(Ticket).set({ trang_thai }).where(eq(Ticket.id_ticket, id)).returning();
    if (!updated) { res.status(404).json({ error: "Not Found" }); return; }

    if (before) {
      const STATUS_MSG: Record<string, string> = {
        da_tiep_nhan: "Ticket của bạn đã được tiếp nhận và sẽ được xử lý sớm.",
        dang_xu_ly: "Ticket của bạn đang được xử lý.",
        da_dong: "Ticket của bạn đã được đóng.",
      };
      const msg = STATUS_MSG[trang_thai];
      if (msg) {
        await taoThongBao({ id_khach: before.id_khach, tieu_de: `Cập nhật ticket: ${before.tieu_de}`, noi_dung: msg, loai: "ticket", id_lien_ket: id });
      }
    }

    res.json({ ...updated, thoi_gian_tao: updated.thoi_gian_tao?.toISOString() });
  } catch (err) {
    req.log.error({ err }, "Update ticket error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/:id/reply", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const user = req.user!;
  const { noi_dung } = req.body;
  if (!noi_dung) { res.status(400).json({ error: "Bad Request" }); return; }

  try {
    const nguoi_gui: "admin" | "khach" = user.vai_tro === "khach" ? "khach" : "admin";
    const [phanhoi] = await db.insert(PhanHoiTicket).values({
      id_ticket: id,
      id_khach: nguoi_gui === "khach" ? user.id_khach : undefined,
      nguoi_gui,
      noi_dung,
    }).returning();

    const [ticketForNotif] = await db.select({ id_khach: Ticket.id_khach, tieu_de: Ticket.tieu_de }).from(Ticket).where(eq(Ticket.id_ticket, id)).limit(1);
    const preview = noi_dung.length > 60 ? noi_dung.slice(0, 60) + "..." : noi_dung;

    if (nguoi_gui === "admin") {
      await db.update(Ticket).set({ trang_thai: "dang_xu_ly" }).where(eq(Ticket.id_ticket, id));
      if (ticketForNotif) {
        await taoThongBao({ id_khach: ticketForNotif.id_khach, tieu_de: `Phản hồi ticket: ${ticketForNotif.tieu_de}`, noi_dung: preview, loai: "ticket", id_lien_ket: id });
      }
    } else if (nguoi_gui === "khach" && ticketForNotif) {
      await taoThongBaoAdmin({ loai: "ticket_moi", tieu_de: `Khách phản hồi ticket: ${ticketForNotif.tieu_de}`, noi_dung: preview, id_khach: ticketForNotif.id_khach, id_lien_ket: id });
    }

    res.status(201).json({ ...phanhoi });
  } catch (err) {
    req.log.error({ err }, "Reply ticket error");
    res.status(500).json({ error: "Internal Error" });
  }
});

export default router;
