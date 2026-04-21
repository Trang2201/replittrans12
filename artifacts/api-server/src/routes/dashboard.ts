import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { Xe, DonThue, ChiTietDonThue, Ticket, HoaDon, HopDong, KhachHang, PhanKhuc, BaoTri, ChiPhiBaoTri, KhuyenMai, DanhGia, GiayTo, TinNhan, NguoiLai, PhiPhatSinh } from "@workspace/db";
import { eq, sql, and, gte, lte, desc, count, ne, isNull, isNotNull, lt, inArray, notInArray } from "drizzle-orm";
import { requireStaff } from "../middlewares/auth.js";

const router: IRouter = Router();

// ── helpers ──────────────────────────────────────────────────────────────────
function parseRange(query: Record<string, string>): { since: Date; until: Date } {
  const now = new Date();
  if (query.start && query.end) {
    const since = new Date(query.start); since.setHours(0, 0, 0, 0);
    const until = new Date(query.end); until.setHours(23, 59, 59, 999);
    return { since, until };
  }
  const days = Math.min(365, Math.max(1, parseInt(query.range || "30")));
  const since = new Date(now); since.setDate(now.getDate() - days); since.setHours(0, 0, 0, 0);
  return { since, until: now };
}

function shiftBack(d: Date, ms: number): Date {
  return new Date(d.getTime() - ms);
}

function buildBuckets(since: Date, until: Date) {
  const diffMs = until.getTime() - since.getTime();
  const diffDays = Math.ceil(diffMs / 86400000);
  const unit: "day" | "week" | "month" = diffDays <= 31 ? "day" : diffDays <= 92 ? "week" : "month";
  const n = unit === "day" ? diffDays : unit === "week" ? Math.ceil(diffDays / 7) : Math.ceil(diffDays / 30);
  const buckets: { label: string; start: Date; end: Date }[] = [];
  for (let i = 0; i < n; i++) {
    let start: Date, end: Date, label: string;
    if (unit === "day") {
      start = new Date(since); start.setDate(since.getDate() + i); start.setHours(0, 0, 0, 0);
      end = new Date(start); end.setDate(start.getDate() + 1);
      label = `${start.getDate()}/${start.getMonth() + 1}`;
    } else if (unit === "week") {
      start = new Date(since); start.setDate(since.getDate() + i * 7); start.setHours(0, 0, 0, 0);
      end = new Date(start); end.setDate(start.getDate() + 7); if (end > until) end = new Date(until);
      label = `T${start.getDate()}/${start.getMonth() + 1}`;
    } else {
      const m = new Date(since.getFullYear(), since.getMonth() + i, 1);
      start = m; end = new Date(m.getFullYear(), m.getMonth() + 1, 1);
      label = `T${m.getMonth() + 1}/${String(m.getFullYear()).slice(2)}`;
    }
    buckets.push({ label, start, end });
  }
  return buckets;
}

// ── /top-xe ───────────────────────────────────────────────────────────────────
router.get("/top-xe", requireStaff, async (req, res) => {
  const limit = Math.min(10, Math.max(3, parseInt((req.query.limit as string) || "5")));
  try {
    const rows = await db.select({
      id_xe: Xe.id_xe,
      ten_xe: Xe.ten_xe,
      bien_so: Xe.bien_so,
      hang_xe: Xe.hang_xe,
      so_luot: sql<number>`count(${ChiTietDonThue.id_don})`,
    }).from(Xe)
      .leftJoin(ChiTietDonThue, eq(ChiTietDonThue.id_xe, Xe.id_xe))
      .groupBy(Xe.id_xe, Xe.ten_xe, Xe.bien_so, Xe.hang_xe)
      .orderBy(desc(sql`count(${ChiTietDonThue.id_don})`))
      .limit(limit);
    res.json({ data: rows.map(r => ({ ...r, so_luot: Number(r.so_luot) })) });
  } catch (err) {
    req.log.error({ err }, "Top xe error");
    res.status(500).json({ error: "Internal Error" });
  }
});

// ── /stats ────────────────────────────────────────────────────────────────────
router.get("/stats", requireStaff, async (req, res) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    // Date range for "trong kỳ" metrics (from/to query params)
    const fromDate = req.query.from ? new Date(req.query.from as string) : startOfMonth;
    const toDate = req.query.to ? new Date(req.query.to as string) : new Date(now.getFullYear(), now.getMonth() + 1, 0);
    fromDate.setHours(0, 0, 0, 0);
    toDate.setHours(23, 59, 59, 999);

    const [tongXe] = await db.select({ count: sql<number>`count(*)` }).from(Xe);
    const [xeSanSang] = await db.select({ count: sql<number>`count(*)` }).from(Xe).where(eq(Xe.trang_thai, "san_sang"));
    const [xeDangSuDung] = await db.select({ count: sql<number>`count(*)` }).from(Xe).where(eq(Xe.trang_thai, "dang_thue"));
    const [xeDangBaoTri] = await db.select({ count: sql<number>`count(*)` }).from(Xe).where(eq(Xe.trang_thai, "dang_bao_tri"));
    const [donChoXacNhan] = await db.select({ count: sql<number>`count(*)` }).from(DonThue).where(eq(DonThue.trang_thai, "cho_xac_nhan"));
    const [donDangThue] = await db.select({ count: sql<number>`count(*)` }).from(DonThue).where(eq(DonThue.trang_thai, "dang_thue"));
    const [ticketChuaXuLy] = await db.select({ count: sql<number>`count(*)` }).from(Ticket).where(inArray(Ticket.trang_thai, ["cho_tiep_nhan", "dang_xu_ly"]));
    const [doanhThuThang] = await db.select({ total: sql<number>`coalesce(sum(${HoaDon.tong_tien}), 0)` })
      .from(HoaDon).where(and(eq(HoaDon.trang_thai, "da_thanh_toan"), gte(HoaDon.thoi_gian, startOfMonth)));
    const [tongKhach] = await db.select({ count: sql<number>`count(*)` }).from(KhachHang);
    const [tongDon] = await db.select({ count: sql<number>`count(*)` }).from(DonThue);
    const [donHoanTat] = await db.select({ count: sql<number>`count(*)` }).from(DonThue).where(eq(DonThue.trang_thai, "hoan_tat"));
    // Đơn thuê trong kỳ: mọi trạng thái trừ hủy và hoàn tất
    const [donThueThang] = await db.select({ count: sql<number>`count(*)` }).from(DonThue)
      .where(and(
        gte(DonThue.ngay_dat, fromDate),
        lte(DonThue.ngay_dat, toDate),
        notInArray(DonThue.trang_thai, ["huy", "hoan_tat"])
      ));
    res.json({
      tong_xe: Number(tongXe?.count || 0), xe_san_sang: Number(xeSanSang?.count || 0),
      xe_dang_su_dung: Number(xeDangSuDung?.count || 0), xe_dang_bao_tri: Number(xeDangBaoTri?.count || 0),
      don_cho_xac_nhan: Number(donChoXacNhan?.count || 0), don_dang_thue: Number(donDangThue?.count || 0),
      ticket_chua_xu_ly: Number(ticketChuaXuLy?.count || 0), doanh_thu_thang: Number(doanhThuThang?.total || 0),
      tong_khach: Number(tongKhach?.count || 0),
      tong_don: Number(tongDon?.count || 0), don_hoan_tat: Number(donHoanTat?.count || 0),
      don_thue_thang: Number(donThueThang?.count || 0),
    });
  } catch (err) {
    req.log.error({ err }, "Dashboard stats error");
    res.status(500).json({ error: "Internal Error" });
  }
});

// ── /analytics (legacy) ───────────────────────────────────────────────────────
router.get("/analytics", requireStaff, async (req, res) => {
  try {
    const now = new Date();
    const months: { thang: string; don: number; doanh_thu: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const start = new Date(d.getFullYear(), d.getMonth(), 1);
      const end = new Date(d.getFullYear(), d.getMonth() + 1, 1);
      const label = `T${d.getMonth() + 1}`;
      const [donCount] = await db.select({ count: sql<number>`count(*)` }).from(DonThue)
        .where(and(gte(DonThue.ngay_dat, start), lte(DonThue.ngay_dat, end)));
      const [dtResult] = await db.select({ total: sql<number>`coalesce(sum(${HoaDon.tong_tien}), 0)` }).from(HoaDon)
        .where(and(eq(HoaDon.trang_thai, "da_thanh_toan"), gte(HoaDon.thoi_gian, start), lte(HoaDon.thoi_gian, end)));
      months.push({ thang: label, don: Number(donCount?.count || 0), doanh_thu: Number(dtResult?.total || 0) });
    }
    const xeByStatus = await db.select({ trang_thai: Xe.trang_thai, count: sql<number>`count(*)` }).from(Xe).groupBy(Xe.trang_thai);
    const donByStatus = await db.select({ trang_thai: DonThue.trang_thai, count: sql<number>`count(*)` }).from(DonThue).groupBy(DonThue.trang_thai);
    res.json({ months, xe_by_status: xeByStatus.map(x => ({ ...x, count: Number(x.count) })), don_by_status: donByStatus.map(d => ({ ...d, count: Number(d.count) })) });
  } catch (err) {
    req.log.error({ err }, "Dashboard analytics error");
    res.status(500).json({ error: "Internal Error" });
  }
});

// ── /pending-items ────────────────────────────────────────────────────────────
router.get("/pending-items", requireStaff, async (req, res) => {
  try {
    // 1. Open tickets
    const openTickets = await db.select({
      id_ticket: Ticket.id_ticket, tieu_de: Ticket.tieu_de,
      trang_thai: Ticket.trang_thai, do_uu_tien: Ticket.do_uu_tien,
      ten_khach: KhachHang.ten,
      thoi_gian_tao: Ticket.thoi_gian_tao,
    }).from(Ticket).innerJoin(KhachHang, eq(KhachHang.id_khach, Ticket.id_khach))
      .where(inArray(Ticket.trang_thai, ["cho_tiep_nhan", "da_tiep_nhan", "dang_xu_ly"]))
      .orderBy(desc(Ticket.thoi_gian_tao)).limit(10);

    // 2. Unread conversations (last message in conv is from 'khach')
    const lastMsgs = await db.select({
      id_khach: TinNhan.id_khach,
      nguoi_gui: TinNhan.nguoi_gui,
      noi_dung: TinNhan.noi_dung,
      thoi_gian_gui: TinNhan.thoi_gian_gui,
      ten_khach: KhachHang.ten,
    }).from(TinNhan)
      .innerJoin(KhachHang, eq(KhachHang.id_khach, TinNhan.id_khach))
      .where(sql`(${TinNhan.id_khach}, ${TinNhan.thoi_gian_gui}) IN (
        SELECT id_khach, MAX(thoi_gian_gui) FROM "TinNhan" GROUP BY id_khach
      )`)
      .orderBy(desc(TinNhan.thoi_gian_gui));
    const unreadConvs = lastMsgs.filter(m => m.nguoi_gui === "khach");

    // 3. Pending giay to
    const pendingGiayTo = await db.select({
      id_giayto: GiayTo.id_giayto,
      loai_giay_to: GiayTo.loai_giay_to,
      thoi_gian_cap_nhat: GiayTo.thoi_gian_cap_nhat,
    }).from(GiayTo).where(eq(GiayTo.trang_thai, "cho_duyet"))
      .orderBy(desc(GiayTo.thoi_gian_cap_nhat)).limit(10);

    // 4. Unpaid invoices (HoaDon → HopDong → DonThue → KhachHang)
    const unpaidHoaDon = await db.select({
      id_hoadon: HoaDon.id_hoadon,
      id_don: HopDong.id_don,
      tong_tien: HoaDon.tong_tien,
      thoi_gian: HoaDon.thoi_gian,
      ten_khach: KhachHang.ten,
    }).from(HoaDon)
      .innerJoin(HopDong, eq(HopDong.id_hopdong, HoaDon.id_hopdong))
      .innerJoin(DonThue, eq(DonThue.id_don, HopDong.id_don))
      .innerJoin(KhachHang, eq(KhachHang.id_khach, DonThue.id_khach))
      .where(eq(HoaDon.trang_thai, "cho_thanh_toan"))
      .orderBy(desc(HoaDon.thoi_gian)).limit(10);
    const [tongNoChua] = await db.select({ s: sql<number>`coalesce(sum(${HoaDon.tong_tien}),0)` })
      .from(HoaDon).where(eq(HoaDon.trang_thai, "cho_thanh_toan"));

    // 5. Unsigned contracts
    const unsignedHopDong = await db.select({
      id_hopdong: HopDong.id_hopdong,
      id_don: HopDong.id_don,
      ngay_tao: HopDong.ngay_tao,
      ten_xe: HopDong.ten_xe,
      ten_khach: KhachHang.ten,
    }).from(HopDong)
      .innerJoin(DonThue, eq(DonThue.id_don, HopDong.id_don))
      .innerJoin(KhachHang, eq(KhachHang.id_khach, DonThue.id_khach))
      .where(eq(HopDong.trang_thai, "chua_ky"))
      .orderBy(desc(HopDong.ngay_tao)).limit(10);

    res.json({
      open_tickets: openTickets,
      open_tickets_count: openTickets.length,
      unread_convs: unreadConvs.slice(0, 8),
      unread_convs_count: unreadConvs.length,
      pending_giayto: pendingGiayTo,
      pending_giayto_count: pendingGiayTo.length,
      unpaid_hoadon: unpaidHoaDon.map(x => ({ ...x, tong_tien: Number(x.tong_tien) })),
      unpaid_hoadon_count: unpaidHoaDon.length,
      tong_no_chua_thu: Number(tongNoChua?.s || 0),
      unsigned_hopdong: unsignedHopDong,
      unsigned_hopdong_count: unsignedHopDong.length,
    });
  } catch (err) {
    req.log.error({ err }, "Pending items error");
    res.status(500).json({ error: "Internal Error" });
  }
});

// ── /report?tab=...&start=...&end=... ─────────────────────────────────────────
router.get("/report", requireStaff, async (req, res) => {
  const tab = (req.query.tab as string) || "tongquan";
  const topN = Math.min(50, Math.max(3, parseInt((req.query.topN as string) || "10")));
  const { since, until } = parseRange(req.query as Record<string, string>);
  const buckets = buildBuckets(since, until);
  const rangeMs = until.getTime() - since.getTime();
  const prevSince = shiftBack(since, rangeMs);
  const prevUntil = shiftBack(until, rangeMs);

  try {
    // ── TỔNG QUAN ──────────────────────────────────────────────────────────────
    if (tab === "tongquan") {
      const [tDon] = await db.select({ c: sql<number>`count(*)` }).from(DonThue).where(and(gte(DonThue.ngay_dat, since), lte(DonThue.ngay_dat, until)));
      const [tDt] = await db.select({ s: sql<number>`coalesce(sum(${HoaDon.tong_tien}),0)` }).from(HoaDon).where(and(eq(HoaDon.trang_thai, "da_thanh_toan"), gte(HoaDon.thoi_gian, since), lte(HoaDon.thoi_gian, until)));
      const [tKhach] = await db.select({ c: sql<number>`count(*)` }).from(KhachHang);
      const [tXe] = await db.select({ c: sql<number>`count(*)` }).from(Xe);
      const tChiPhi = { s: 0 };
      // Revenue trend
      const trend: { label: string; doanh_thu: number; don: number }[] = [];
      for (const b of buckets) {
        const [r] = await db.select({ s: sql<number>`coalesce(sum(${HoaDon.tong_tien}),0)` }).from(HoaDon)
          .where(and(eq(HoaDon.trang_thai, "da_thanh_toan"), gte(HoaDon.thoi_gian, b.start), lte(HoaDon.thoi_gian, b.end)));
        const [d] = await db.select({ c: sql<number>`count(*)` }).from(DonThue)
          .where(and(gte(DonThue.ngay_dat, b.start), lte(DonThue.ngay_dat, b.end)));
        trend.push({ label: b.label, doanh_thu: Number(r?.s || 0), don: Number(d?.c || 0) });
      }
      // Revenue by hang_xe
      const revByHang = await db.select({
        hang_xe: Xe.hang_xe,
        doanh_thu: sql<number>`coalesce(sum(${ChiTietDonThue.gia_thue}),0)`,
        so_luot: sql<number>`count(*)`,
      }).from(ChiTietDonThue).innerJoin(Xe, eq(Xe.id_xe, ChiTietDonThue.id_xe))
        .where(and(gte(ChiTietDonThue.ngay_thue, since), lte(ChiTietDonThue.ngay_thue, until)))
        .groupBy(Xe.hang_xe).orderBy(desc(sql`sum(${ChiTietDonThue.gia_thue})`)).limit(topN);
      // Revenue by khach
      const revByKhach = await db.select({
        ten: KhachHang.ten,
        doanh_thu: sql<number>`coalesce(sum(${DonThue.tong_gia_thue}),0)`,
        so_don: sql<number>`count(*)`,
      }).from(DonThue).innerJoin(KhachHang, eq(KhachHang.id_khach, DonThue.id_khach))
        .where(and(gte(DonThue.ngay_dat, since), lte(DonThue.ngay_dat, until)))
        .groupBy(DonThue.id_khach, KhachHang.ten)
        .orderBy(desc(sql`sum(${DonThue.tong_gia_thue})`)).limit(topN);
      // Xe by status
      const xeByStatus = await db.select({ trang_thai: Xe.trang_thai, value: sql<number>`count(*)` }).from(Xe).groupBy(Xe.trang_thai);
      // Don thue by status (in range)
      const donByStatus = await db.select({ trang_thai: DonThue.trang_thai, value: sql<number>`count(*)` }).from(DonThue)
        .where(and(gte(DonThue.ngay_dat, since), lte(DonThue.ngay_dat, until))).groupBy(DonThue.trang_thai);
      // Bao tri recent (last 6 upcoming/in-progress)
      const baotriRecent = await db.select({
        id_baotri: BaoTri.id_baotri, loai_bao_tri: BaoTri.loai_bao_tri,
        trang_thai: BaoTri.trang_thai, ngay_bat_dau: BaoTri.ngay_bat_dau,
        ten_xe: Xe.ten_xe, bien_so: Xe.bien_so,
      }).from(BaoTri).innerJoin(Xe, eq(Xe.id_xe, BaoTri.id_xe))
        .orderBy(desc(BaoTri.ngay_bat_dau)).limit(6);
      // Danh gia summary in range
      const [dgSum] = await db.select({
        avg_sao: sql<number>`coalesce(round(avg(${DanhGia.so_sao})::numeric,1),0)`,
        tong: sql<number>`count(*)`,
      }).from(DanhGia).where(and(gte(DanhGia.thoi_gian_tao, since), lte(DanhGia.thoi_gian_tao, until)));
      const danhGiaRecent = await db.select({
        id_danhgia: DanhGia.id_danhgia, so_sao: DanhGia.so_sao,
        noi_dung: DanhGia.noi_dung, thoi_gian_tao: DanhGia.thoi_gian_tao,
        ten_khach: KhachHang.ten,
      }).from(DanhGia).innerJoin(DonThue, eq(DonThue.id_don, DanhGia.id_don))
        .innerJoin(KhachHang, eq(KhachHang.id_khach, DonThue.id_khach))
        .orderBy(desc(DanhGia.thoi_gian_tao)).limit(4);
      // Khuyen mai active count
      const [kmActive] = await db.select({ c: sql<number>`count(*)` }).from(KhuyenMai)
        .where(eq(KhuyenMai.trang_thai, "hoat_dong"));

      res.json({
        summary: {
          don: Number(tDon?.c || 0), doanh_thu: Number(tDt?.s || 0),
          khach: Number(tKhach?.c || 0), xe: Number(tXe?.c || 0),
          chi_phi_baotri: Number(tChiPhi?.s || 0),
        },
        trend,
        revenue_by_hang: revByHang.map(x => ({ hang_xe: x.hang_xe || "Khác", doanh_thu: Number(x.doanh_thu), so_luot: Number(x.so_luot) })),
        revenue_by_khach: revByKhach.map(x => ({ ten: x.ten || "Ẩn danh", doanh_thu: Number(x.doanh_thu), so_don: Number(x.so_don) })),
        xe_by_status: xeByStatus.map(x => ({ trang_thai: x.trang_thai || "khac", value: Number(x.value) })),
        don_by_status: donByStatus.map(x => ({ trang_thai: x.trang_thai || "khac", value: Number(x.value) })),
        baotri_recent: baotriRecent,
        danhgia_summary: { avg_sao: Number(dgSum?.avg_sao || 0), tong: Number(dgSum?.tong || 0) },
        danhgia_recent: danhGiaRecent.map(x => ({ ...x, so_sao: Number(x.so_sao) })),
        khuyenmai_active_count: Number(kmActive?.c || 0),
      });

    // ── XE ────────────────────────────────────────────────────────────────────
    } else if (tab === "xe") {
      const byStatus = await db.select({ trang_thai: Xe.trang_thai, c: sql<number>`count(*)` }).from(Xe).groupBy(Xe.trang_thai);
      const byLoai = await db.select({ loai_xe: Xe.loai_xe, c: sql<number>`count(*)` }).from(Xe).groupBy(Xe.loai_xe);
      const byHang = await db.select({ hang_xe: Xe.hang_xe, c: sql<number>`count(*)` }).from(Xe).groupBy(Xe.hang_xe).orderBy(desc(sql`count(*)`)).limit(12);
      const giaByLoai = await db.select({ loai_xe: Xe.loai_xe, avg: sql<number>`avg(${Xe.gia_thue})`, min: sql<number>`min(${Xe.gia_thue})`, max: sql<number>`max(${Xe.gia_thue})` }).from(Xe).groupBy(Xe.loai_xe);
      // Utilization rate — count rentals that OVERLAP with the filter period
      // (ngay_thue <= until AND (ngay_tra >= since OR ngay_tra IS NULL))
      const allXe = await db.select({ id_xe: Xe.id_xe, ten_xe: Xe.ten_xe, bien_so: Xe.bien_so, loai_xe: Xe.loai_xe }).from(Xe);
      const rentals = await db.select({
        id_xe: ChiTietDonThue.id_xe,
        ngay_thue: ChiTietDonThue.ngay_thue,
        ngay_tra: ChiTietDonThue.ngay_tra,
      }).from(ChiTietDonThue).where(and(
        isNotNull(ChiTietDonThue.ngay_thue),
        lte(ChiTietDonThue.ngay_thue, until),
        sql`(${ChiTietDonThue.ngay_tra} >= ${since.toISOString()} OR ${ChiTietDonThue.ngay_tra} IS NULL)`,
      ));
      const rangeDays = Math.max(1, Math.ceil(rangeMs / 86400000));
      const utilizationMap: Record<number, number> = {};
      for (const r of rentals) {
        if (!r.id_xe) continue;
        const end = r.ngay_tra ? new Date(r.ngay_tra) : until;
        const days = Math.max(0, Math.ceil((Math.min(end.getTime(), until.getTime()) - Math.max(new Date(r.ngay_thue!).getTime(), since.getTime())) / 86400000));
        utilizationMap[r.id_xe] = (utilizationMap[r.id_xe] || 0) + days;
      }
      const utilization = allXe.map(x => ({
        id_xe: x.id_xe, ten_xe: x.ten_xe, bien_so: x.bien_so, loai_xe: x.loai_xe,
        ty_le: Math.min(100, Math.round(((utilizationMap[x.id_xe] || 0) / rangeDays) * 100)),
        so_ngay: utilizationMap[x.id_xe] || 0,
      })).sort((a, b) => b.ty_le - a.ty_le);
      const xeItThue = utilization.filter(x => x.ty_le === 0).slice(0, 10);

      // Top xe được thuê nhiều nhất — same overlap logic for consistency
      const topThueRaw = await db.select({
        id_xe: ChiTietDonThue.id_xe,
        ten_xe: Xe.ten_xe,
        bien_so: Xe.bien_so,
        loai_xe: Xe.loai_xe,
        hang_xe: Xe.hang_xe,
        so_luot: sql<number>`count(distinct ${ChiTietDonThue.id_don})`,
        doanh_thu: sql<number>`coalesce(sum(${ChiTietDonThue.gia_thue}),0)`,
      })
        .from(ChiTietDonThue)
        .innerJoin(Xe, eq(Xe.id_xe, ChiTietDonThue.id_xe))
        .where(and(
          isNotNull(ChiTietDonThue.ngay_thue),
          lte(ChiTietDonThue.ngay_thue, until),
          sql`(${ChiTietDonThue.ngay_tra} >= ${since.toISOString()} OR ${ChiTietDonThue.ngay_tra} IS NULL)`,
        ))
        .groupBy(ChiTietDonThue.id_xe, Xe.ten_xe, Xe.bien_so, Xe.loai_xe, Xe.hang_xe)
        .orderBy(desc(sql`count(distinct ${ChiTietDonThue.id_don})`))
        .limit(topN);

      res.json({
        by_status: byStatus.map(x => ({ trang_thai: x.trang_thai, value: Number(x.c) })),
        by_loai: byLoai.map(x => ({ loai_xe: x.loai_xe || "Khác", value: Number(x.c) })),
        by_hang: byHang.map(x => ({ hang_xe: x.hang_xe || "Khác", value: Number(x.c) })),
        gia_by_loai: giaByLoai.map(x => ({ loai_xe: x.loai_xe || "Khác", avg: Math.round(Number(x.avg || 0)), min: Number(x.min || 0), max: Number(x.max || 0) })),
        utilization,
        xe_it_thue: xeItThue,
        top_thue: topThueRaw.map(x => ({
          id_xe: x.id_xe, ten_xe: x.ten_xe, bien_so: x.bien_so, loai_xe: x.loai_xe, hang_xe: x.hang_xe,
          so_luot: Number(x.so_luot),
          doanh_thu: Number(x.doanh_thu),
          name: `${x.ten_xe} (${x.bien_so})`,
        })),
      });

    // ── ĐƠN THUÊ ──────────────────────────────────────────────────────────────
    } else if (tab === "donthue") {
      const [tstats] = await db.select({
        tong: sql<number>`count(*)`,
        dang_thue: sql<number>`count(*) filter (where ${DonThue.trang_thai} = 'dang_thue')`,
        hoan_tat: sql<number>`count(*) filter (where ${DonThue.trang_thai} = 'hoan_tat')`,
        huy: sql<number>`count(*) filter (where ${DonThue.trang_thai} = 'huy')`,
      }).from(DonThue).where(and(gte(DonThue.ngay_dat, since), lte(DonThue.ngay_dat, until)));
      const [prevStats] = await db.select({ tong: sql<number>`count(*)` }).from(DonThue).where(and(gte(DonThue.ngay_dat, prevSince), lte(DonThue.ngay_dat, prevUntil)));
      const prevTong = Number(prevStats?.tong || 0);
      const curTong = Number(tstats?.tong || 0);
      const growth = prevTong > 0 ? Math.round(((curTong - prevTong) / prevTong) * 100) : 0;

      const byStatus = await db.select({ trang_thai: DonThue.trang_thai, c: sql<number>`count(*)` }).from(DonThue)
        .where(and(gte(DonThue.ngay_dat, since), lte(DonThue.ngay_dat, until))).groupBy(DonThue.trang_thai);
      const trend: { label: string; don: number }[] = [];
      for (const b of buckets) {
        const [r] = await db.select({ c: sql<number>`count(*)` }).from(DonThue).where(and(gte(DonThue.ngay_dat, b.start), lte(DonThue.ngay_dat, b.end)));
        trend.push({ label: b.label, don: Number(r?.c || 0) });
      }
      // By hang xe
      const byHangXe = await db.select({
        hang_xe: Xe.hang_xe,
        so_don: sql<number>`count(distinct ${DonThue.id_don})`,
      }).from(ChiTietDonThue).innerJoin(Xe, eq(Xe.id_xe, ChiTietDonThue.id_xe))
        .innerJoin(DonThue, eq(DonThue.id_don, ChiTietDonThue.id_don))
        .where(and(gte(DonThue.ngay_dat, since), lte(DonThue.ngay_dat, until)))
        .groupBy(Xe.hang_xe).orderBy(desc(sql`count(distinct ${DonThue.id_don})`)).limit(topN);
      // By loai xe
      const byLoaiXe = await db.select({
        loai_xe: Xe.loai_xe,
        so_don: sql<number>`count(distinct ${DonThue.id_don})`,
      }).from(ChiTietDonThue).innerJoin(Xe, eq(Xe.id_xe, ChiTietDonThue.id_xe))
        .innerJoin(DonThue, eq(DonThue.id_don, ChiTietDonThue.id_don))
        .where(and(gte(DonThue.ngay_dat, since), lte(DonThue.ngay_dat, until)))
        .groupBy(Xe.loai_xe).orderBy(desc(sql`count(distinct ${DonThue.id_don})`));
      // By khach
      const byKhach = await db.select({
        ten: KhachHang.ten,
        so_don: sql<number>`count(*)`,
      }).from(DonThue).innerJoin(KhachHang, eq(KhachHang.id_khach, DonThue.id_khach))
        .where(and(gte(DonThue.ngay_dat, since), lte(DonThue.ngay_dat, until)))
        .groupBy(DonThue.id_khach, KhachHang.ten)
        .orderBy(desc(sql`count(*)`)).limit(topN);
      // By khung gio — dựa trên thời gian thuê thực tế (ngay_thue của chi tiết đơn)
      const byKhungGio = await db.select({
        gio: sql<number>`extract(hour from ${ChiTietDonThue.ngay_thue})`,
        c: sql<number>`count(*)`,
      }).from(ChiTietDonThue)
        .innerJoin(DonThue, eq(DonThue.id_don, ChiTietDonThue.id_don))
        .where(and(
          gte(DonThue.ngay_dat, since), lte(DonThue.ngay_dat, until),
          isNotNull(ChiTietDonThue.ngay_thue),
        ))
        .groupBy(sql`extract(hour from ${ChiTietDonThue.ngay_thue})`);
      const khungGioMap: Record<string, number> = { "0-6h": 0, "6-12h": 0, "12-18h": 0, "18-24h": 0 };
      for (const r of byKhungGio) {
        const h = Number(r.gio);
        if (h < 6) khungGioMap["0-6h"] += Number(r.c);
        else if (h < 12) khungGioMap["6-12h"] += Number(r.c);
        else if (h < 18) khungGioMap["12-18h"] += Number(r.c);
        else khungGioMap["18-24h"] += Number(r.c);
      }

      // Funnel: counts for each key status
      const funnelStatuses = ["cho_xac_nhan", "cho_ky_hop_dong", "cho_nhan_xe", "dang_thue", "hoan_tat"] as const;
      const funnelCounts: Record<string, number> = {};
      for (const st of funnelStatuses) {
        const [r] = await db.select({ c: sql<number>`count(*)` }).from(DonThue)
          .where(and(gte(DonThue.ngay_dat, since), lte(DonThue.ngay_dat, until), eq(DonThue.trang_thai, st)));
        funnelCounts[st] = Number(r?.c || 0);
      }
      const funnel = [
        { label: "Đặt đơn", value: curTong, stage: "dat" },
        { label: "Ký HĐ", value: funnelCounts["cho_ky_hop_dong"] + funnelCounts["cho_nhan_xe"] + funnelCounts["dang_thue"] + funnelCounts["hoan_tat"], stage: "ky" },
        { label: "Nhận xe", value: funnelCounts["cho_nhan_xe"] + funnelCounts["dang_thue"] + funnelCounts["hoan_tat"], stage: "nhan" },
        { label: "Hoàn thành", value: funnelCounts["hoan_tat"], stage: "hoan_thanh" },
      ];

      // Day of week distribution
      const byDow2 = await db.select({
        dow: sql<number>`extract(dow from ${DonThue.ngay_dat})`,
        c: sql<number>`count(*)`,
      }).from(DonThue).where(and(gte(DonThue.ngay_dat, since), lte(DonThue.ngay_dat, until)))
        .groupBy(sql`extract(dow from ${DonThue.ngay_dat})`);
      const dowLbls = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
      const byDowDon = dowLbls.map((label, i) => ({ label, so_don: Number(byDow2.find(r => Number(r.dow) === i)?.c || 0) }));

      res.json({
        tong: curTong, dang_thue: Number(tstats?.dang_thue || 0),
        hoan_tat: Number(tstats?.hoan_tat || 0), huy: Number(tstats?.huy || 0),
        growth,
        by_status: byStatus.map(x => ({ trang_thai: x.trang_thai, value: Number(x.c) })),
        trend,
        by_hang_xe: byHangXe.map(x => ({ hang_xe: x.hang_xe || "Khác", so_don: Number(x.so_don) })),
        by_loai_xe: byLoaiXe.map(x => ({ loai_xe: x.loai_xe || "Khác", so_don: Number(x.so_don) })),
        by_khach: byKhach.map(x => ({ ten: x.ten || "Ẩn danh", so_don: Number(x.so_don) })),
        by_khung_gio: Object.entries(khungGioMap).map(([khung, c]) => ({ khung, so_don: c })),
        funnel,
        by_dow: byDowDon,
      });

    // ── KHÁCH HÀNG ────────────────────────────────────────────────────────────
    } else if (tab === "khachhang") {
      const [tong] = await db.select({ c: sql<number>`count(*)` }).from(KhachHang);
      const [codon] = await db.select({ c: sql<number>`count(distinct ${DonThue.id_khach})` }).from(DonThue)
        .where(and(gte(DonThue.ngay_dat, since), lte(DonThue.ngay_dat, until)));
      // Newly registered in period (consistent with customer module)
      const [khachMoiReg] = await db.select({ c: sql<number>`count(*)` }).from(KhachHang)
        .where(and(gte(KhachHang.ngay_tao, since), lte(KhachHang.ngay_tao, until)));
      const khachMoi = Number(khachMoiReg?.c || 0);

      // Repeat buyers in period (ordered 2+ times)
      const khachInRange = await db.select({
        id_khach: DonThue.id_khach,
        so_don: sql<number>`count(*)`,
      }).from(DonThue).where(and(gte(DonThue.ngay_dat, since), lte(DonThue.ngay_dat, until)))
        .groupBy(DonThue.id_khach);
      const muaLanDau = khachInRange.filter(k => Number(k.so_don) === 1).length;
      const khachQuayLai = khachInRange.filter(k => Number(k.so_don) > 1).length;
      const tyLeQuayLai = khachInRange.length > 0 ? Math.round((khachQuayLai / khachInRange.length) * 100) : 0;

      const tongKhach = Number(tong?.c || 0);

      // Customer list — ALL customers, ALL-TIME stats (matching CRM module view)
      const list = await db.select({
        id_khach: KhachHang.id_khach,
        ten: KhachHang.ten,
        gioi_tinh: KhachHang.gioi_tinh,
        quoc_tich: KhachHang.quoc_tich,
        loai_khach: PhanKhuc.ten,
        so_don: sql<number>`count(case when ${DonThue.trang_thai} != 'huy' then 1 end)`,
        tong_chi: sql<number>`coalesce(sum(case when ${DonThue.trang_thai} != 'huy' then ${DonThue.tong_gia_thue} else 0 end),0)`,
        avg_don: sql<number>`case when count(case when ${DonThue.trang_thai} != 'huy' then 1 end) > 0 then coalesce(sum(case when ${DonThue.trang_thai} != 'huy' then ${DonThue.tong_gia_thue} else 0 end),0) / count(case when ${DonThue.trang_thai} != 'huy' then 1 end) else 0 end`,
      }).from(KhachHang)
        .leftJoin(DonThue, eq(DonThue.id_khach, KhachHang.id_khach))
        .leftJoin(PhanKhuc, eq(PhanKhuc.id_phankhuc, KhachHang.id_phankhuc))
        .groupBy(KhachHang.id_khach, KhachHang.ten, KhachHang.gioi_tinh, KhachHang.quoc_tich, PhanKhuc.ten)
        .orderBy(desc(sql`coalesce(sum(case when ${DonThue.trang_thai} != 'huy' then ${DonThue.tong_gia_thue} else 0 end),0)`)).limit(100);

      // Latest non-cancelled order date per customer (all-time)
      const latestOrders = await db.select({
        id_khach: DonThue.id_khach,
        lan_cuoi: sql<string>`max(${DonThue.ngay_dat})`,
      }).from(DonThue).where(ne(DonThue.trang_thai, "huy")).groupBy(DonThue.id_khach);
      const latestMap: Record<number, string> = {};
      for (const o of latestOrders) { if (o.id_khach) latestMap[o.id_khach] = o.lan_cuoi; }

      // Customers active in the selected period (non-cancelled orders)
      const activeInPeriodRows = await db.select({ id_khach: DonThue.id_khach })
        .from(DonThue)
        .where(and(gte(DonThue.ngay_dat, since), lte(DonThue.ngay_dat, until), ne(DonThue.trang_thai, "huy")))
        .groupBy(DonThue.id_khach);
      const activeInPeriodSet = new Set(activeInPeriodRows.map(r => r.id_khach));

      // Segment counts from DB — same source as CRM module
      const byPhanKhucDB = await db.select({
        phan_khuc: PhanKhuc.ten,
        value: sql<number>`count(${KhachHang.id_khach})`,
      }).from(PhanKhuc)
        .leftJoin(KhachHang, eq(KhachHang.id_phankhuc, PhanKhuc.id_phankhuc))
        .groupBy(PhanKhuc.id_phankhuc, PhanKhuc.ten)
        .orderBy(PhanKhuc.id_phankhuc);

      const byGioiTinh = await db.select({ gioi_tinh: KhachHang.gioi_tinh, c: sql<number>`count(*)` }).from(KhachHang).groupBy(KhachHang.gioi_tinh);
      const byQuocTich = await db.select({ quoc_tich: KhachHang.quoc_tich, c: sql<number>`count(*)` }).from(KhachHang).groupBy(KhachHang.quoc_tich).orderBy(desc(sql`count(*)`)).limit(10);

      // Revenue by khach (top)
      const revByKhach = await db.select({
        ten: KhachHang.ten,
        doanh_thu: sql<number>`coalesce(sum(${DonThue.tong_gia_thue}),0)`,
        so_don: sql<number>`count(*)`,
      }).from(DonThue).innerJoin(KhachHang, eq(KhachHang.id_khach, DonThue.id_khach))
        .where(and(gte(DonThue.ngay_dat, since), lte(DonThue.ngay_dat, until)))
        .groupBy(DonThue.id_khach, KhachHang.ten)
        .orderBy(desc(sql`sum(${DonThue.tong_gia_thue})`)).limit(topN);
      // Orders by khach
      const donByKhach = await db.select({
        ten: KhachHang.ten,
        so_don: sql<number>`count(*)`,
      }).from(DonThue).innerJoin(KhachHang, eq(KhachHang.id_khach, DonThue.id_khach))
        .where(and(gte(DonThue.ngay_dat, since), lte(DonThue.ngay_dat, until)))
        .groupBy(DonThue.id_khach, KhachHang.ten)
        .orderBy(desc(sql`count(*)`)).limit(topN);
      // New customers trend
      const newTrend: { label: string; moi: number }[] = [];
      for (const b of buckets) {
        const [r] = await db.select({ c: sql<number>`count(*)` }).from(KhachHang)
          .where(and(gte(KhachHang.ngay_tao, b.start), lte(KhachHang.ngay_tao, b.end)));
        newTrend.push({ label: b.label, moi: Number(r?.c || 0) });
      }

      // Monthly retention trend (last 6 months): new vs returning
      const retentionTrend: { thang: string; moi: number; quay_lai: number }[] = [];
      for (let i = 5; i >= 0; i--) {
        const d = new Date(new Date().getFullYear(), new Date().getMonth() - i, 1);
        const mStart = new Date(d.getFullYear(), d.getMonth(), 1);
        const mEnd = new Date(d.getFullYear(), d.getMonth() + 1, 1);
        const inMonth = await db.select({ id_khach: DonThue.id_khach, so_don: sql<number>`count(*)` })
          .from(DonThue).where(and(gte(DonThue.ngay_dat, mStart), lte(DonThue.ngay_dat, mEnd)))
          .groupBy(DonThue.id_khach);
        const thang = `T${d.getMonth() + 1}/${String(d.getFullYear()).slice(2)}`;
        const moiCount = inMonth.filter(k => Number(k.so_don) === 1).length;
        const returnCount = inMonth.filter(k => Number(k.so_don) > 1).length;
        retentionTrend.push({ thang, moi: moiCount, quay_lai: returnCount });
      }

      res.json({
        tong: tongKhach, co_don: Number(codon?.c || 0),
        khach_moi: khachMoi, mua_lan_dau: muaLanDau, khach_quay_lai: khachQuayLai, ty_le_quay_lai: tyLeQuayLai,
        by_phan_khuc: byPhanKhucDB.map(x => ({ phan_khuc: x.phan_khuc || "Chưa phân loại", value: Number(x.value) })),
        rev_by_khach: revByKhach.map(x => ({ ten: x.ten || "Ẩn danh", doanh_thu: Number(x.doanh_thu), so_don: Number(x.so_don) })),
        don_by_khach: donByKhach.map(x => ({ ten: x.ten || "Ẩn danh", so_don: Number(x.so_don) })),
        trend: newTrend,
        retention_trend: retentionTrend,
        by_gioi_tinh: byGioiTinh.map(x => ({ gioi_tinh: x.gioi_tinh || "Chưa rõ", value: Number(x.c) })),
        by_quoc_tich: byQuocTich.map(x => ({ quoc_tich: x.quoc_tich || "Chưa rõ", value: Number(x.c) })),
        list: list.map(x => ({
          id_khach: x.id_khach, ten: x.ten || "Ẩn danh",
          gioi_tinh: x.gioi_tinh || null,
          quoc_tich: x.quoc_tich || null,
          so_don: Number(x.so_don), tong_chi: Number(x.tong_chi),
          avg_don: Math.round(Number(x.avg_don)),
          lan_cuoi: latestMap[x.id_khach!] || null,
          loai_khach: x.loai_khach || "Low Value",
          active_in_ky: activeInPeriodSet.has(x.id_khach!),
        })),
      });

    // ── BẢO TRÌ ───────────────────────────────────────────────────────────────
    } else if (tab === "baotri") {
      const [tstats] = await db.select({
        tong: sql<number>`count(*)`,
        dang_thuc_hien: sql<number>`count(*) filter (where ${BaoTri.trang_thai} = 'dang_thuc_hien')`,
        hoan_thanh: sql<number>`count(*) filter (where ${BaoTri.trang_thai} = 'hoan_thanh')`,
        qua_han: sql<number>`count(*) filter (where ${BaoTri.trang_thai} = 'qua_han')`,
      }).from(BaoTri).where(and(gte(BaoTri.ngay_bat_dau, since), lte(BaoTri.ngay_bat_dau, until)));

      // Total chi phi from ChiPhiBaoTri for maintenance in period
      const [chiPhiTotal] = await db.select({
        tong: sql<number>`coalesce(sum(${ChiPhiBaoTri.so_tien}), 0)`,
      }).from(ChiPhiBaoTri).innerJoin(BaoTri, eq(BaoTri.id_baotri, ChiPhiBaoTri.id_baotri))
        .where(and(gte(BaoTri.ngay_bat_dau, since), lte(BaoTri.ngay_bat_dau, until)));

      const byStatus = await db.select({ trang_thai: BaoTri.trang_thai, c: sql<number>`count(*)` }).from(BaoTri)
        .where(and(gte(BaoTri.ngay_bat_dau, since), lte(BaoTri.ngay_bat_dau, until))).groupBy(BaoTri.trang_thai);
      const byLoai = await db.select({ loai: BaoTri.loai_bao_tri, c: sql<number>`count(*)` }).from(BaoTri)
        .where(and(gte(BaoTri.ngay_bat_dau, since), lte(BaoTri.ngay_bat_dau, until))).groupBy(BaoTri.loai_bao_tri);
      // Frequency by xe (times maintained)
      const tanSuatPerXe = await db.select({
        ten_xe: Xe.ten_xe, bien_so: Xe.bien_so,
        so_lan: sql<number>`count(*)`,
      }).from(BaoTri).innerJoin(Xe, eq(Xe.id_xe, BaoTri.id_xe))
        .where(and(gte(BaoTri.ngay_bat_dau, since), lte(BaoTri.ngay_bat_dau, until)))
        .groupBy(BaoTri.id_xe, Xe.ten_xe, Xe.bien_so)
        .orderBy(desc(sql`count(*)`)).limit(topN);
      // Chi phi per xe
      const chiPhiPerXe = await db.select({
        ten_xe: Xe.ten_xe, bien_so: Xe.bien_so,
        chi_phi: sql<number>`coalesce(sum(${ChiPhiBaoTri.so_tien}), 0)`,
      }).from(BaoTri).innerJoin(Xe, eq(Xe.id_xe, BaoTri.id_xe))
        .leftJoin(ChiPhiBaoTri, eq(ChiPhiBaoTri.id_baotri, BaoTri.id_baotri))
        .where(and(gte(BaoTri.ngay_bat_dau, since), lte(BaoTri.ngay_bat_dau, until)))
        .groupBy(BaoTri.id_xe, Xe.ten_xe, Xe.bien_so)
        .having(sql`coalesce(sum(${ChiPhiBaoTri.so_tien}), 0) > 0`)
        .orderBy(desc(sql`sum(${ChiPhiBaoTri.so_tien})`)).limit(topN);
      // Trend
      const trend: { label: string; so_lan: number }[] = [];
      for (const b of buckets) {
        const [r] = await db.select({ c: sql<number>`count(*)` })
          .from(BaoTri).where(and(gte(BaoTri.ngay_bat_dau, b.start), lte(BaoTri.ngay_bat_dau, b.end)));
        trend.push({ label: b.label, so_lan: Number(r?.c || 0) });
      }
      // Full list with chi_phi sum per record
      const list = await db.select({
        id_baotri: BaoTri.id_baotri,
        loai_bao_tri: BaoTri.loai_bao_tri,
        ngay_bat_dau: BaoTri.ngay_bat_dau,
        ngay_ket_thuc: BaoTri.ngay_ket_thuc,
        trang_thai: BaoTri.trang_thai,
        mo_ta: BaoTri.mo_ta_nguyen_nhan,
        ten_xe: Xe.ten_xe,
        bien_so: Xe.bien_so,
        chi_phi: sql<number>`coalesce(sum(${ChiPhiBaoTri.so_tien}), 0)`,
      }).from(BaoTri)
        .innerJoin(Xe, eq(Xe.id_xe, BaoTri.id_xe))
        .leftJoin(ChiPhiBaoTri, eq(ChiPhiBaoTri.id_baotri, BaoTri.id_baotri))
        .where(and(gte(BaoTri.ngay_bat_dau, since), lte(BaoTri.ngay_bat_dau, until)))
        .groupBy(BaoTri.id_baotri, Xe.ten_xe, Xe.bien_so)
        .orderBy(desc(BaoTri.ngay_bat_dau));

      res.json({
        tong: Number(tstats?.tong || 0),
        dang_thuc_hien: Number(tstats?.dang_thuc_hien || 0),
        hoan_thanh: Number(tstats?.hoan_thanh || 0),
        qua_han: Number(tstats?.qua_han || 0),
        tong_chi_phi: Number(chiPhiTotal?.tong || 0),
        by_status: byStatus.map(x => ({ trang_thai: x.trang_thai, value: Number(x.c) })),
        by_loai: byLoai.map(x => ({ loai: x.loai || "Khác", value: Number(x.c) })),
        chi_phi_per_xe: chiPhiPerXe.map(x => ({ ...x, chi_phi: Number(x.chi_phi) })),
        tan_suat_per_xe: tanSuatPerXe.map(x => ({ ...x, so_lan: Number(x.so_lan) })),
        trend,
        list: list.map(x => ({ ...x, chi_phi: Number(x.chi_phi) })),
      });

    // ── TICKET ────────────────────────────────────────────────────────────────
    } else if (tab === "ticket") {
      const [tstats] = await db.select({
        tong: sql<number>`count(*)`,
        dang_mo: sql<number>`count(*) filter (where ${Ticket.trang_thai} != 'da_dong')`,
        da_dong: sql<number>`count(*) filter (where ${Ticket.trang_thai} = 'da_dong')`,
        khan_cap: sql<number>`count(*) filter (where ${Ticket.do_uu_tien} = 'khan_cap')`,
      }).from(Ticket).where(and(gte(Ticket.thoi_gian_tao, since), lte(Ticket.thoi_gian_tao, until)));
      // Avg response time: avg(cap_nhat - tao) only for tickets actually updated after creation
      const [avgResp] = await db.select({
        avg_hours: sql<number>`coalesce(avg(extract(epoch from (${Ticket.thoi_gian_cap_nhat} - ${Ticket.thoi_gian_tao}))/3600) filter (where ${Ticket.thoi_gian_cap_nhat} > ${Ticket.thoi_gian_tao}), null)`,
      }).from(Ticket).where(and(gte(Ticket.thoi_gian_tao, since), lte(Ticket.thoi_gian_tao, until)));

      const byStatus = await db.select({ trang_thai: Ticket.trang_thai, c: sql<number>`count(*)` }).from(Ticket)
        .where(and(gte(Ticket.thoi_gian_tao, since), lte(Ticket.thoi_gian_tao, until))).groupBy(Ticket.trang_thai);
      const byPriority = await db.select({ do_uu_tien: Ticket.do_uu_tien, c: sql<number>`count(*)` }).from(Ticket)
        .where(and(gte(Ticket.thoi_gian_tao, since), lte(Ticket.thoi_gian_tao, until))).groupBy(Ticket.do_uu_tien);
      const trend: { label: string; ticket: number; dong: number }[] = [];
      for (const b of buckets) {
        const [r] = await db.select({ c: sql<number>`count(*)`, dong: sql<number>`count(*) filter (where ${Ticket.trang_thai} = 'da_dong')` }).from(Ticket)
          .where(and(gte(Ticket.thoi_gian_tao, b.start), lte(Ticket.thoi_gian_tao, b.end)));
        trend.push({ label: b.label, ticket: Number(r?.c || 0), dong: Number(r?.dong || 0) });
      }
      // Danh sách ticket gần đây (trong kỳ, tối đa 20)
      const recent = await db.select({
        id_ticket: Ticket.id_ticket,
        tieu_de: Ticket.tieu_de,
        do_uu_tien: Ticket.do_uu_tien,
        trang_thai: Ticket.trang_thai,
        thoi_gian_tao: Ticket.thoi_gian_tao,
        thoi_gian_cap_nhat: Ticket.thoi_gian_cap_nhat,
        ten_khach: KhachHang.ten,
        sdt_khach: KhachHang.sdt,
      }).from(Ticket).innerJoin(KhachHang, eq(KhachHang.id_khach, Ticket.id_khach))
        .where(and(gte(Ticket.thoi_gian_tao, since), lte(Ticket.thoi_gian_tao, until)))
        .orderBy(desc(Ticket.thoi_gian_tao)).limit(20);
      res.json({
        tong: Number(tstats?.tong || 0), dang_mo: Number(tstats?.dang_mo || 0),
        da_dong: Number(tstats?.da_dong || 0), khan_cap: Number(tstats?.khan_cap || 0),
        avg_response_hours: avgResp?.avg_hours != null ? Math.round(Number(avgResp.avg_hours) * 10) / 10 : null,
        by_status: byStatus.map(x => ({ trang_thai: x.trang_thai, value: Number(x.c) })),
        by_priority: byPriority.map(x => ({ do_uu_tien: x.do_uu_tien || "binh_thuong", value: Number(x.c) })),
        trend,
        recent,
      });

    // ── KHUYẾN MÃI ────────────────────────────────────────────────────────────
    } else if (tab === "khuyenmai") {
      const now = new Date();
      const all = await db.select().from(KhuyenMai);
      const active = all.filter(k => k.ngay_ap_dung <= now && k.ngay_ket_thuc >= now);
      const expired = all.filter(k => k.ngay_ket_thuc < now);
      const upcoming = all.filter(k => k.ngay_ap_dung > now);
      // Usage: orders with promo applied
      const [tongDon] = await db.select({ c: sql<number>`count(*)` }).from(DonThue).where(and(gte(DonThue.ngay_dat, since), lte(DonThue.ngay_dat, until)));
      const [donCoMa] = await db.select({ c: sql<number>`count(*)` }).from(DonThue)
        .where(and(gte(DonThue.ngay_dat, since), lte(DonThue.ngay_dat, until), isNotNull(DonThue.id_khuyenmai)));
      const tyLe = Number(tongDon?.c || 0) > 0 ? Math.round((Number(donCoMa?.c || 0) / Number(tongDon?.c || 0)) * 100) : 0;
      // By ma khuyen mai
      const byMa = await db.select({
        id_khuyenmai: DonThue.id_khuyenmai,
        so_don: sql<number>`count(*)`,
      }).from(DonThue).where(and(gte(DonThue.ngay_dat, since), lte(DonThue.ngay_dat, until), isNotNull(DonThue.id_khuyenmai)))
        .groupBy(DonThue.id_khuyenmai).orderBy(desc(sql`count(*)`));
      const maNames: Record<number, string> = {};
      for (const km of all) { maNames[km.id_khuyenmai] = km.ten_ma; }

      res.json({
        tong: all.length, dang_ap_dung: active.length, het_han: expired.length, sap_dien_ra: upcoming.length,
        tong_don: Number(tongDon?.c || 0), don_co_ma: Number(donCoMa?.c || 0), ty_le_su_dung: tyLe,
        by_ma: byMa.map(x => ({ ten: maNames[x.id_khuyenmai!] || `Mã #${x.id_khuyenmai}`, so_don: Number(x.so_don) })),
        list: all.map(k => ({ ...k, gia_tri: Number(k.gia_tri) })),
      });

    // ── ĐÁNH GIÁ ─────────────────────────────────────────────────────────────
    } else if (tab === "danhgia") {
      const byStar = await db.select({ so_sao: DanhGia.so_sao, c: sql<number>`count(*)` }).from(DanhGia)
        .where(and(gte(DanhGia.thoi_gian_tao, since), lte(DanhGia.thoi_gian_tao, until))).groupBy(DanhGia.so_sao).orderBy(DanhGia.so_sao);
      const [avg] = await db.select({ avg: sql<number>`coalesce(avg(${DanhGia.so_sao}),0)`, tong: sql<number>`count(*)` }).from(DanhGia);
      const [coPhanHoi] = await db.select({ c: sql<number>`count(*)` }).from(DanhGia).where(sql`${DanhGia.phan_hoi} is not null`);
      const trend: { label: string; danh_gia: number; avg_sao: number }[] = [];
      for (const b of buckets) {
        const [r] = await db.select({ c: sql<number>`count(*)`, avg: sql<number>`coalesce(avg(${DanhGia.so_sao}),0)` }).from(DanhGia)
          .where(and(gte(DanhGia.thoi_gian_tao, b.start), lte(DanhGia.thoi_gian_tao, b.end)));
        trend.push({ label: b.label, danh_gia: Number(r?.c || 0), avg_sao: Math.round(Number(r?.avg || 0) * 10) / 10 });
      }
      const recent = await db.select({ DanhGia, ten_khach: KhachHang.ten })
        .from(DanhGia).innerJoin(DonThue, eq(DonThue.id_don, DanhGia.id_don))
        .innerJoin(KhachHang, eq(KhachHang.id_khach, DonThue.id_khach))
        .orderBy(desc(DanhGia.thoi_gian_tao)).limit(5);
      const avgByXe = await db.select({
        ten_xe: Xe.ten_xe, loai_xe: Xe.loai_xe,
        avg_sao: sql<number>`round(avg(${DanhGia.so_sao})::numeric,1)`,
        so_danh_gia: sql<number>`count(*)`,
      }).from(DanhGia).innerJoin(DonThue, eq(DonThue.id_don, DanhGia.id_don))
        .innerJoin(ChiTietDonThue, eq(ChiTietDonThue.id_don, DonThue.id_don))
        .innerJoin(Xe, eq(Xe.id_xe, ChiTietDonThue.id_xe))
        .groupBy(ChiTietDonThue.id_xe, Xe.ten_xe, Xe.loai_xe)
        .having(sql`count(*) >= 1`)
        .orderBy(desc(sql`avg(${DanhGia.so_sao})`)).limit(8);
      res.json({
        by_star: [1, 2, 3, 4, 5].map(s => ({ so_sao: s, value: Number(byStar.find(b => b.so_sao === s)?.c || 0) })),
        avg_sao: Math.round(Number(avg?.avg || 0) * 10) / 10,
        tong: Number(avg?.tong || 0), co_phan_hoi: Number(coPhanHoi?.c || 0),
        trend, recent: recent.map(r => ({ ...r.DanhGia, ten_khach: r.ten_khach })),
        avg_by_xe: avgByXe.map(x => ({ ...x, avg_sao: Number(x.avg_sao), so_danh_gia: Number(x.so_danh_gia) })),
      });

    // ── DOANH THU ─────────────────────────────────────────────────────────────
    } else if (tab === "doanhthu") {
      const [cur] = await db.select({
        tong: sql<number>`coalesce(sum(${HoaDon.tong_tien}),0)`,
        so_don: sql<number>`count(distinct ${HopDong.id_don})`,
      }).from(HoaDon)
        .innerJoin(HopDong, eq(HopDong.id_hopdong, HoaDon.id_hopdong))
        .where(and(eq(HoaDon.trang_thai, "da_thanh_toan"), gte(HoaDon.thoi_gian, since), lte(HoaDon.thoi_gian, until)));
      const [prev] = await db.select({ tong: sql<number>`coalesce(sum(${HoaDon.tong_tien}),0)` }).from(HoaDon)
        .where(and(eq(HoaDon.trang_thai, "da_thanh_toan"), gte(HoaDon.thoi_gian, prevSince), lte(HoaDon.thoi_gian, prevUntil)));
      const curTong = Number(cur?.tong || 0);
      const prevTong = Number(prev?.tong || 0);
      const growth = prevTong > 0 ? Math.round(((curTong - prevTong) / prevTong) * 100) : 0;
      const soDon = Number(cur?.so_don || 0);
      const avgDon = soDon > 0 ? Math.round(curTong / soDon) : 0;

      // Trend current
      const trend: { label: string; doanh_thu: number }[] = [];
      for (const b of buckets) {
        const [r] = await db.select({ s: sql<number>`coalesce(sum(${HoaDon.tong_tien}),0)` })
          .from(HoaDon).where(and(eq(HoaDon.trang_thai, "da_thanh_toan"), gte(HoaDon.thoi_gian, b.start), lte(HoaDon.thoi_gian, b.end)));
        trend.push({ label: b.label, doanh_thu: Number(r?.s || 0) });
      }
      // Comparison trend (prev period, same bucket count)
      const prevBuckets = buildBuckets(prevSince, prevUntil);
      const comparison: { label: string; ky_nay: number; ky_truoc: number }[] = [];
      for (let i = 0; i < Math.min(trend.length, prevBuckets.length); i++) {
        const pb = prevBuckets[i];
        const [r] = await db.select({ s: sql<number>`coalesce(sum(${HoaDon.tong_tien}),0)` })
          .from(HoaDon).where(and(eq(HoaDon.trang_thai, "da_thanh_toan"), gte(HoaDon.thoi_gian, pb.start), lte(HoaDon.thoi_gian, pb.end)));
        comparison.push({ label: trend[i].label, ky_nay: trend[i].doanh_thu, ky_truoc: Number(r?.s || 0) });
      }

      // Revenue by hang xe (filter by order date, not rental date)
      const byHangXe = await db.select({
        hang_xe: Xe.hang_xe,
        doanh_thu: sql<number>`coalesce(sum(${ChiTietDonThue.gia_thue}),0)`,
        so_luot: sql<number>`count(*)`,
      }).from(DonThue)
        .innerJoin(ChiTietDonThue, eq(ChiTietDonThue.id_don, DonThue.id_don))
        .innerJoin(Xe, eq(Xe.id_xe, ChiTietDonThue.id_xe))
        .where(and(gte(DonThue.ngay_dat, since), lte(DonThue.ngay_dat, until)))
        .groupBy(Xe.hang_xe).orderBy(desc(sql`sum(${ChiTietDonThue.gia_thue})`));
      // Revenue by khach
      const byKhach = await db.select({
        ten: KhachHang.ten,
        doanh_thu: sql<number>`coalesce(sum(${DonThue.tong_gia_thue}),0)`,
        so_don: sql<number>`count(*)`,
      }).from(DonThue).innerJoin(KhachHang, eq(KhachHang.id_khach, DonThue.id_khach))
        .where(and(gte(DonThue.ngay_dat, since), lte(DonThue.ngay_dat, until)))
        .groupBy(DonThue.id_khach, KhachHang.ten)
        .orderBy(desc(sql`sum(${DonThue.tong_gia_thue})`));
      // By phuong thuc
      const byPMethod = await db.select({ loai_thanh_toan: HoaDon.loai_thanh_toan, s: sql<number>`coalesce(sum(${HoaDon.tong_tien}),0)`, c: sql<number>`count(*)` })
        .from(HoaDon).where(and(eq(HoaDon.trang_thai, "da_thanh_toan"), gte(HoaDon.thoi_gian, since), lte(HoaDon.thoi_gian, until)))
        .groupBy(HoaDon.loai_thanh_toan);
      // Transactions table (HoaDon → HopDong → DonThue → KhachHang)
      const transactions = await db.select({
        id_don: HopDong.id_don, id_hoadon: HoaDon.id_hoadon,
        ten_khach: KhachHang.ten, ngay_dat: DonThue.ngay_dat,
        so_tien: HoaDon.tong_tien, loai_tt: HoaDon.loai_thanh_toan,
        trang_thai: HoaDon.trang_thai,
      }).from(HoaDon)
        .innerJoin(HopDong, eq(HopDong.id_hopdong, HoaDon.id_hopdong))
        .innerJoin(DonThue, eq(DonThue.id_don, HopDong.id_don))
        .innerJoin(KhachHang, eq(KhachHang.id_khach, DonThue.id_khach))
        .where(and(gte(HoaDon.thoi_gian, since), lte(HoaDon.thoi_gian, until)))
        .orderBy(desc(HoaDon.thoi_gian)).limit(200);

      // Revenue by loai xe (filter by order date)
      const byLoaiXe = await db.select({
        loai_xe: Xe.loai_xe,
        doanh_thu: sql<number>`coalesce(sum(${ChiTietDonThue.gia_thue}),0)`,
        so_luot: sql<number>`count(*)`,
      }).from(DonThue)
        .innerJoin(ChiTietDonThue, eq(ChiTietDonThue.id_don, DonThue.id_don))
        .innerJoin(Xe, eq(Xe.id_xe, ChiTietDonThue.id_xe))
        .where(and(gte(DonThue.ngay_dat, since), lte(DonThue.ngay_dat, until)))
        .groupBy(Xe.loai_xe).orderBy(desc(sql`sum(${ChiTietDonThue.gia_thue})`));
      // Revenue by specific vehicle (filter by order date)
      const revByXe = await db.select({
        ten_xe: Xe.ten_xe, bien_so: Xe.bien_so, loai_xe: Xe.loai_xe,
        doanh_thu: sql<number>`coalesce(sum(${ChiTietDonThue.gia_thue}),0)`,
        so_luot: sql<number>`count(distinct ${ChiTietDonThue.id_don})`,
      }).from(DonThue)
        .innerJoin(ChiTietDonThue, eq(ChiTietDonThue.id_don, DonThue.id_don))
        .innerJoin(Xe, eq(Xe.id_xe, ChiTietDonThue.id_xe))
        .where(and(gte(DonThue.ngay_dat, since), lte(DonThue.ngay_dat, until)))
        .groupBy(ChiTietDonThue.id_xe, Xe.ten_xe, Xe.bien_so, Xe.loai_xe)
        .orderBy(desc(sql`sum(${ChiTietDonThue.gia_thue})`));
      // Full don thue list summary
      const donThueList = await db.select({
        id_don: DonThue.id_don, ten_khach: KhachHang.ten, sdt: KhachHang.sdt,
        ngay_dat: DonThue.ngay_dat, trang_thai: DonThue.trang_thai,
        tong_gia_thue: DonThue.tong_gia_thue, tong_tien_thue: DonThue.tong_tien_thue,
        ten_xe: Xe.ten_xe, bien_so: Xe.bien_so, loai_xe: Xe.loai_xe, hang_xe: Xe.hang_xe,
        ngay_thue: ChiTietDonThue.ngay_thue, ngay_tra: ChiTietDonThue.ngay_tra,
      }).from(DonThue)
        .innerJoin(KhachHang, eq(KhachHang.id_khach, DonThue.id_khach))
        .leftJoin(ChiTietDonThue, eq(ChiTietDonThue.id_don, DonThue.id_don))
        .leftJoin(Xe, eq(Xe.id_xe, ChiTietDonThue.id_xe))
        .where(and(gte(DonThue.ngay_dat, since), lte(DonThue.ngay_dat, until)))
        .orderBy(desc(DonThue.ngay_dat)).limit(500);

      // Outstanding invoices (công nợ chưa thu — HoaDon → HopDong → DonThue → KhachHang)
      const congNoList = await db.select({
        id_hoadon: HoaDon.id_hoadon, id_don: HopDong.id_don,
        tong_tien: HoaDon.tong_tien, thoi_gian: HoaDon.thoi_gian,
        ten_khach: KhachHang.ten,
      }).from(HoaDon)
        .innerJoin(HopDong, eq(HopDong.id_hopdong, HoaDon.id_hopdong))
        .innerJoin(DonThue, eq(DonThue.id_don, HopDong.id_don))
        .innerJoin(KhachHang, eq(KhachHang.id_khach, DonThue.id_khach))
        .where(eq(HoaDon.trang_thai, "cho_thanh_toan"))
        .orderBy(desc(HoaDon.thoi_gian)).limit(50);
      const [tongNoChua] = await db.select({ s: sql<number>`coalesce(sum(${HoaDon.tong_tien}),0)` })
        .from(HoaDon).where(eq(HoaDon.trang_thai, "cho_thanh_toan"));

      // Projected revenue from active orders (remaining value)
      const activeOrders = await db.select({
        id_don: DonThue.id_don, tong_gia_thue: DonThue.tong_gia_thue,
        ngay_tra: ChiTietDonThue.ngay_tra, ngay_thue: ChiTietDonThue.ngay_thue,
      }).from(DonThue)
        .leftJoin(ChiTietDonThue, eq(ChiTietDonThue.id_don, DonThue.id_don))
        .where(inArray(DonThue.trang_thai, ["dang_thue", "cho_nhan_xe", "cho_ky_hop_dong"]));
      const now2 = new Date();
      let duKienDoanhthu = 0;
      for (const o of activeOrders) {
        const tra = o.ngay_tra ? new Date(o.ngay_tra) : null;
        if (tra && tra > now2) {
          const days = Math.ceil((tra.getTime() - now2.getTime()) / 86400000);
          const total = Number(o.tong_gia_thue || 0);
          const thue = o.ngay_thue ? new Date(o.ngay_thue) : now2;
          const totalDays = Math.max(1, Math.ceil((tra.getTime() - thue.getTime()) / 86400000));
          duKienDoanhthu += Math.round((total / totalDays) * days);
        }
      }

      // Revenue by day of week — Vietnam timezone (UTC+7)
      const byThu = await db.select({
        dow: sql<number>`extract(dow from (${DonThue.ngay_dat}::timestamptz at time zone 'Asia/Ho_Chi_Minh')::date)`,
        doanh_thu: sql<number>`coalesce(sum(${DonThue.tong_gia_thue}), 0)`,
        so_don: sql<number>`count(*)`,
      }).from(DonThue)
        .where(and(gte(DonThue.ngay_dat, since), lte(DonThue.ngay_dat, until)))
        .groupBy(sql`extract(dow from (${DonThue.ngay_dat}::timestamptz at time zone 'Asia/Ho_Chi_Minh')::date)`)
        .orderBy(sql`extract(dow from (${DonThue.ngay_dat}::timestamptz at time zone 'Asia/Ho_Chi_Minh')::date)`);

      // Rental duration distribution (filter by order date)
      const byThoiLuong = await db.select({
        so_ngay: sql<number>`round(extract(epoch from (${ChiTietDonThue.ngay_tra}::timestamp - ${ChiTietDonThue.ngay_thue}::timestamp)) / 86400)`,
        so_don: sql<number>`count(*)`,
      }).from(DonThue)
        .innerJoin(ChiTietDonThue, eq(ChiTietDonThue.id_don, DonThue.id_don))
        .where(and(
          gte(DonThue.ngay_dat, since),
          lte(DonThue.ngay_dat, until),
          sql`${ChiTietDonThue.ngay_tra} is not null`,
          sql`${ChiTietDonThue.ngay_thue} is not null`,
        ))
        .groupBy(sql`round(extract(epoch from (${ChiTietDonThue.ngay_tra}::timestamp - ${ChiTietDonThue.ngay_thue}::timestamp)) / 86400)`)
        .orderBy(sql`round(extract(epoch from (${ChiTietDonThue.ngay_tra}::timestamp - ${ChiTietDonThue.ngay_thue}::timestamp)) / 86400)`);

      // Doanh thu theo loại phí phát sinh (kèm xe, phụ kiện)
      const byPhiPhatSinhRows = await db.execute(sql`
        SELECT
          pps.ten_chi_phi,
          coalesce(sum(pps.so_tien), 0)::numeric AS tong_tien,
          count(*)::int AS so_lan,
          coalesce(xe.ten_xe, xepk.ten_xe, hd.ten_xe) AS ten_xe,
          coalesce(xe.bien_so, xepk.bien_so, hd.bien_so) AS bien_so,
          pk.ten_phu_kien,
          xepk.ten_xe AS ten_xe_phukien,
          xepk.bien_so AS bien_so_phukien
        FROM "PhiPhatSinh" pps
        LEFT JOIN "Xe" xe ON xe.id_xe = pps.id_xe
        LEFT JOIN "PhuKien" pk ON pk.id_phukien = pps.id_phukien
        LEFT JOIN "Xe" xepk ON xepk.id_xe = pk.id_xe
        INNER JOIN "HopDong" hd ON hd.id_hopdong = pps.id_hopdong
        INNER JOIN "DonThue" dt ON dt.id_don = hd.id_don
        WHERE dt.ngay_dat >= ${since} AND dt.ngay_dat <= ${until}
          AND pps.ten_chi_phi NOT ILIKE '%vệ sinh%'
        GROUP BY pps.ten_chi_phi, pps.id_xe, pps.id_phukien,
                 xe.ten_xe, xe.bien_so,
                 pk.ten_phu_kien, xepk.ten_xe, xepk.bien_so,
                 hd.ten_xe, hd.bien_so
        ORDER BY tong_tien DESC
      `);
      const byPhiPhatSinh = byPhiPhatSinhRows.rows as any[];


      res.json({
        tong_doanh_thu: curTong, so_don: soDon, avg_don: avgDon, growth,
        trend,
        comparison,
        by_hang_xe: byHangXe.map(x => ({ hang_xe: x.hang_xe || "Khác", doanh_thu: Number(x.doanh_thu), so_luot: Number(x.so_luot) })),
        by_loai_xe: byLoaiXe.map(x => ({ loai_xe: x.loai_xe || "Khác", doanh_thu: Number(x.doanh_thu), so_luot: Number(x.so_luot) })),
        by_khach: byKhach.map(x => ({ ten: x.ten || "Ẩn danh", doanh_thu: Number(x.doanh_thu), so_don: Number(x.so_don) })),
        by_phuong_thuc: byPMethod.map(x => ({ phuong_thuc: x.loai_thanh_toan || "Khác", value: Number(x.s), count: Number(x.c) })),
        transactions: transactions.map(x => ({ ...x, so_tien: Number(x.so_tien) })),
        rev_by_xe: revByXe.map(x => ({ ten_xe: x.ten_xe || x.bien_so || "—", bien_so: x.bien_so, loai_xe: x.loai_xe, doanh_thu: Number(x.doanh_thu), so_luot: Number(x.so_luot) })),
        don_thue_list: donThueList.map(x => ({ ...x, tong_gia_thue: Number(x.tong_gia_thue || 0), tong_tien_thue: Number(x.tong_tien_thue || 0) })),
        cong_no_list: congNoList.map(x => ({ ...x, tong_tien: Number(x.tong_tien) })),
        tong_no_chua_thu: Number(tongNoChua?.s || 0),
        du_kien_doanh_thu: duKienDoanhthu,
        by_thu: byThu.map(x => ({ dow: Number(x.dow), doanh_thu: Number(x.doanh_thu), so_don: Number(x.so_don) })),
        by_thoiluong: byThoiLuong.map(x => ({ so_ngay: Number(x.so_ngay), so_don: Number(x.so_don) })),
        phi_phat_sinh: byPhiPhatSinh.map(x => ({
          ten_chi_phi: x.ten_chi_phi,
          tong_tien: Number(x.tong_tien),
          so_lan: Number(x.so_lan),
          ten_xe: x.ten_xe || null,
          bien_so: x.bien_so || null,
          ten_phukien: x.ten_phu_kien || null,
          ten_xe_phukien: x.ten_xe_phukien || null,
          bien_so_phukien: x.bien_so_phukien || null,
        })),
      });
    // ── VẬN HÀNH ──────────────────────────────────────────────────────────────
    } else if (tab === "vanhanh") {
      // Average rental duration by vehicle type
      const avgDuration = await db.select({
        loai_xe: Xe.loai_xe,
        avg_days: sql<number>`coalesce(avg(extract(epoch from (${ChiTietDonThue.ngay_tra} - ${ChiTietDonThue.ngay_thue}))/86400),0)`,
        so_luot: sql<number>`count(*)`,
      }).from(ChiTietDonThue).innerJoin(Xe, eq(Xe.id_xe, ChiTietDonThue.id_xe))
        .where(and(gte(ChiTietDonThue.ngay_thue, since), lte(ChiTietDonThue.ngay_thue, until), isNotNull(ChiTietDonThue.ngay_tra)))
        .groupBy(Xe.loai_xe).orderBy(desc(sql`avg(extract(epoch from (${ChiTietDonThue.ngay_tra} - ${ChiTietDonThue.ngay_thue})))`));

      // Last 12 months monthly trend
      const now12 = new Date();
      const monthly12m: { thang: string; don: number; doanh_thu: number }[] = [];
      for (let i = 11; i >= 0; i--) {
        const d = new Date(now12.getFullYear(), now12.getMonth() - i, 1);
        const mStart = new Date(d.getFullYear(), d.getMonth(), 1);
        const mEnd = new Date(d.getFullYear(), d.getMonth() + 1, 1);
        const [donR] = await db.select({ c: sql<number>`count(*)` }).from(DonThue)
          .where(and(gte(DonThue.ngay_dat, mStart), lte(DonThue.ngay_dat, mEnd)));
        const [dtR] = await db.select({ s: sql<number>`coalesce(sum(${HoaDon.tong_tien}),0)` }).from(HoaDon)
          .where(and(eq(HoaDon.trang_thai, "da_thanh_toan"), gte(HoaDon.thoi_gian, mStart), lte(HoaDon.thoi_gian, mEnd)));
        monthly12m.push({ thang: `T${d.getMonth() + 1}/${String(d.getFullYear()).slice(2)}`, don: Number(donR?.c || 0), doanh_thu: Number(dtR?.s || 0) });
      }

      // Day of week distribution
      const byDow = await db.select({
        dow: sql<number>`extract(dow from ${DonThue.ngay_dat})`,
        c: sql<number>`count(*)`,
      }).from(DonThue).where(and(gte(DonThue.ngay_dat, since), lte(DonThue.ngay_dat, until)))
        .groupBy(sql`extract(dow from ${DonThue.ngay_dat})`).orderBy(sql`extract(dow from ${DonThue.ngay_dat})`);
      const dowLabels = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
      const byDowFull = dowLabels.map((label, i) => ({
        label,
        so_don: Number(byDow.find(r => Number(r.dow) === i)?.c || 0),
      }));

      // Weekday vs Weekend
      const weekdayCount = byDowFull.filter((_, i) => i >= 1 && i <= 5).reduce((s, r) => s + r.so_don, 0);
      const weekendCount = byDowFull.filter((_, i) => i === 0 || i === 6).reduce((s, r) => s + r.so_don, 0);

      // Heatmap: orders per day in range (cap at 60 days for readability)
      const heatmapBuckets = buildBuckets(since, until);
      const heatmap: { label: string; don: number; doanh_thu: number }[] = [];
      for (const b of heatmapBuckets.slice(0, 60)) {
        const [r] = await db.select({ c: sql<number>`count(*)`, dt: sql<number>`coalesce(sum(${HoaDon.tong_tien}),0)` })
          .from(DonThue)
          .leftJoin(HoaDon, and(eq(HoaDon.id_don, DonThue.id_don), eq(HoaDon.trang_thai, "da_thanh_toan")))
          .where(and(gte(DonThue.ngay_dat, b.start), lte(DonThue.ngay_dat, b.end)));
        heatmap.push({ label: b.label, don: Number(r?.c || 0), doanh_thu: Number(r?.dt || 0) });
      }

      res.json({
        avg_duration_by_loai: avgDuration.map(x => ({ loai_xe: x.loai_xe || "Khác", avg_days: Math.round(Number(x.avg_days) * 10) / 10, so_luot: Number(x.so_luot) })),
        monthly_12m: monthly12m,
        by_dow: byDowFull,
        weekday_count: weekdayCount,
        weekend_count: weekendCount,
        heatmap,
      });

    } else {
      res.status(400).json({ error: "Invalid tab" });
    }
  } catch (err) {
    req.log.error({ err }, "Dashboard report error");
    res.status(500).json({ error: "Internal Error" });
  }
});

// ── /custom-chart (kept for compatibility) ────────────────────────────────────
router.get("/custom-chart", requireStaff, async (req, res) => {
  const { module, metric, group_by } = req.query as Record<string, string>;
  const { since, until } = parseRange(req.query as Record<string, string>);
  const buckets = buildBuckets(since, until);

  try {
    let data: { name: string; value: number }[] = [];

    if (module === "donthue") {
      if (group_by === "trang_thai") {
        const rows = await db.select({ trang_thai: DonThue.trang_thai, c: sql<number>`count(*)`, total: sql<number>`coalesce(sum(${DonThue.tong_gia_thue}),0)` })
          .from(DonThue).where(and(gte(DonThue.ngay_dat, since), lte(DonThue.ngay_dat, until))).groupBy(DonThue.trang_thai);
        const lbl: Record<string, string> = { cho_xac_nhan: "Chờ xác nhận", cho_ky_hop_dong: "Chờ ký hợp đồng", cho_nhan_xe: "Chờ nhận xe", dang_thue: "Đang thuê", hoan_tat: "Hoàn tất", huy: "Huỷ" };
        data = rows.map(r => ({ name: lbl[r.trang_thai] || r.trang_thai, value: metric === "doanh_thu" ? Number(r.total) : Number(r.c) }));
      } else {
        for (const b of buckets) {
          const [r] = await db.select({ c: sql<number>`count(*)`, total: sql<number>`coalesce(sum(${DonThue.tong_gia_thue}),0)` })
            .from(DonThue).where(and(gte(DonThue.ngay_dat, b.start), lte(DonThue.ngay_dat, b.end)));
          data.push({ name: b.label, value: metric === "doanh_thu" ? Number(r?.total || 0) : Number(r?.c || 0) });
        }
      }
    } else {
      data = [];
    }
    res.json({ data });
  } catch (err) {
    req.log.error({ err }, "Custom chart error");
    res.status(500).json({ error: "Internal Error" });
  }
});

export default router;
