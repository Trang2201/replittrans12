import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { HopDong, HoaDon, DonThue, ChiTietDonThue, KhachHang, Xe, PhuKien, LichSuDonThue, PhuLuc, PhiPhatSinh } from "@workspace/db";
import { eq, desc, sql, and, inArray, gte, lte } from "drizzle-orm";
import { requireAuth, requireStaff } from "../middlewares/auth.js";
import { setOtp, verifyOtp } from "../lib/otp-store.js";
import { taoThongBao } from "../lib/thongbao.js";
import { taoThongBaoAdmin } from "../lib/thongbaoadmin.js";

const router: IRouter = Router();

function fmtHD(id: number) { return "HDD" + String(id).padStart(5, "0"); }
function fmtP(id: number) { return "P" + String(id).padStart(5, "0"); }

// ── LIST ─────────────────────────────────────────────────────────────────────
router.get("/", requireStaff, async (req, res) => {
  const { page = "1", limit = "15", trang_thai, from, to } = req.query as Record<string, string>;
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const offset = (pageNum - 1) * limitNum;
  try {
    const conditions: any[] = [];
    if (trang_thai) conditions.push(eq(HopDong.trang_thai, trang_thai as any));
    if (from) conditions.push(gte(HopDong.ngay_tao, new Date(from)));
    if (to) conditions.push(lte(HopDong.ngay_tao, new Date(to + "T23:59:59")));
    const cond = conditions.length > 0 ? and(...conditions) : undefined;

    const rows = await db
      .select({
        id_hopdong: HopDong.id_hopdong,
        id_don: HopDong.id_don,
        trang_thai: HopDong.trang_thai,
        ngay_tao: HopDong.ngay_tao,
        // Use original HopDong dates (contract info stays unchanged)
        ngay_thue: HopDong.ngay_thue,
        ngay_tra: HopDong.ngay_tra,
        // Use original HopDong total (contract info stays unchanged)
        tong_tien: HopDong.tong_tien_du_kien,
        tien_coc: HopDong.tien_coc,
        ten_khach: KhachHang.ten,
        sdt_khach: KhachHang.sdt,
        // Use original vehicle snapshot stored at contract creation
        ten_xe: HopDong.ten_xe,
        bien_so: HopDong.bien_so,
      })
      .from(HopDong)
      .leftJoin(DonThue, eq(DonThue.id_don, HopDong.id_don))
      .leftJoin(KhachHang, eq(KhachHang.id_khach, DonThue.id_khach))
      .where(cond)
      .orderBy(desc(HopDong.id_hopdong))
      .limit(limitNum)
      .offset(offset);

    const totalRes = await db.select({ count: sql<number>`count(*)` }).from(HopDong).where(cond);
    const total = Number(totalRes[0]?.count || 0);

    res.json({
      data: rows.map(r => ({
        ...r,
        ma_hopdong: fmtHD(r.id_hopdong),
        tong_tien: Number(r.tong_tien || 0),
        tien_coc: Number(r.tien_coc || 0),
      })),
      total,
      page: pageNum,
      total_pages: Math.ceil(total / limitNum),
    });
  } catch (err) {
    req.log.error({ err }, "List hop dong error");
    res.status(500).json({ error: "Internal Error" });
  }
});

// ── DETAIL ───────────────────────────────────────────────────────────────────
router.get("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    const [hopDong] = await db
      .select({
        id_hopdong: HopDong.id_hopdong,
        id_don: HopDong.id_don,
        id_xe: ChiTietDonThue.id_xe,
        trang_thai: HopDong.trang_thai,
        ngay_tao: HopDong.ngay_tao,
        ngay_thue: HopDong.ngay_thue,
        ngay_tra: HopDong.ngay_tra,
        tong_tien: HopDong.tong_tien_du_kien,
        tien_coc: HopDong.tien_coc,
        ten_khach: KhachHang.ten,
        sdt_khach: KhachHang.sdt,
        email_khach: KhachHang.email,
        cccd_khach: KhachHang.cccd,
        // Use original vehicle snapshot stored at contract creation
        ten_xe: HopDong.ten_xe,
        bien_so: HopDong.bien_so,
      })
      .from(HopDong)
      .leftJoin(DonThue, eq(DonThue.id_don, HopDong.id_don))
      .leftJoin(KhachHang, eq(KhachHang.id_khach, DonThue.id_khach))
      .leftJoin(ChiTietDonThue, eq(ChiTietDonThue.id_don, HopDong.id_don))
      .where(eq(HopDong.id_hopdong, id))
      .limit(1);

    if (!hopDong) { res.status(404).json({ error: "Not Found" }); return; }

    const [hoaDonList, chiTietList, giaHanHistory, lichSuThaydoi, donThue] = await Promise.all([
      db.select().from(HoaDon).where(eq(HoaDon.id_hopdong, id)).orderBy(desc(HoaDon.thoi_gian)),
      db.select().from(ChiTietDonThue).where(eq(ChiTietDonThue.id_don, hopDong.id_don)).orderBy(desc(ChiTietDonThue.id_ctdonthue)),
      db.select({ noi_dung: LichSuDonThue.noi_dung }).from(LichSuDonThue).where(and(eq(LichSuDonThue.id_don, hopDong.id_don), eq(LichSuDonThue.hanh_dong, "gia_han"))),
      db.select().from(LichSuDonThue).where(and(
        eq(LichSuDonThue.id_don, hopDong.id_don),
        sql`${LichSuDonThue.hanh_dong} IN ('doi_xe','cap_nhat_thoi_gian','cap_nhat_gia','gia_han')`,
      )).orderBy(desc(LichSuDonThue.thoi_gian)),
      db.select({ tong_gia_thue: DonThue.tong_gia_thue }).from(DonThue).where(eq(DonThue.id_don, hopDong.id_don)).limit(1),
    ]);

    const latestCT = chiTietList[0];
    const currentXeId = latestCT?.id_xe ?? null;
    // Extract saved accessory IDs from the booking (may belong to old vehicle after a swap)
    const savedIds: number[] = Array.isArray(latestCT?.phu_kien_ids) ? (latestCT.phu_kien_ids as number[]) : [];
    const co_doi_xe = lichSuThaydoi.some(e => e.hanh_dong === "doi_xe");
    // Parse old vehicle name from the first doi_xe history entry
    const doiXeEntry = lichSuThaydoi.find(e => e.hanh_dong === "doi_xe");
    const ten_xe_cu = (() => {
      if (!doiXeEntry?.noi_dung) return null;
      const m = (doiXeEntry.noi_dung as string).match(/đổi xe:\s*(.+?)\s*→/);
      return m ? m[1].trim() : null;
    })();

    const [phuKienList, currentXe, phuKienXeMoiRaw] = await Promise.all([
      // Old vehicle accessories: query by the IDs the customer selected at booking time
      savedIds.length > 0
        ? db.select().from(PhuKien).where(inArray(PhuKien.id_phukien, savedIds))
        : (currentXeId && !co_doi_xe) ? db.select().from(PhuKien).where(eq(PhuKien.id_xe, currentXeId)) : Promise.resolve([]),
      // Always fetch current vehicle info for display
      currentXeId
        ? db.select({ ten_xe: Xe.ten_xe, bien_so: Xe.bien_so, hang_xe: Xe.hang_xe, mau_xe: Xe.mau_xe }).from(Xe).where(eq(Xe.id_xe, currentXeId)).limit(1).then(r => r[0] ?? null)
        : Promise.resolve(null),
      // New vehicle accessories (all of them) — only fetched when a swap occurred
      co_doi_xe && currentXeId
        ? db.select().from(PhuKien).where(eq(PhuKien.id_xe, currentXeId))
        : Promise.resolve([]),
    ]);

    // Parse extension fee from each gia_han history entry (format: "... = 300.000đ | Tổng mới: ...")
    const phi_gia_han = giaHanHistory.reduce((sum, row) => {
      const match = (row.noi_dung || "").match(/=\s*([\d.]+)đ\s*\|\s*Tổng mới/);
      if (match) {
        const num = parseInt(match[1].replace(/\./g, ""), 10);
        return sum + (isNaN(num) ? 0 : num);
      }
      return sum;
    }, 0);
    const co_gia_han = giaHanHistory.length > 0;
    const gia_thue_hien_tai = Number(latestCT?.gia_thue || 0);
    const ngay_tra_hien_tai = latestCT?.ngay_tra ?? hopDong.ngay_tra;
    const ngay_thue_hien_tai = latestCT?.ngay_thue ?? hopDong.ngay_thue;
    // Use DonThue's tong_gia_thue as ground truth (always kept in sync); fall back to HopDong
    const tong_tien_hien_tai = Number(donThue[0]?.tong_gia_thue || hopDong.tong_tien || 0);

    res.json({
      ...hopDong,
      ...(currentXe ? currentXe : {}),
      ma_hopdong: fmtHD(hopDong.id_hopdong),
      tong_tien: tong_tien_hien_tai,
      tien_coc: Number(hopDong.tien_coc || 0),
      ngay_thue_hien_tai,
      hoa_don: hoaDonList.map(h => ({
        ...h,
        ma_hoadon: fmtP(h.id_hoadon),
        tong_tien: Number(h.tong_tien),
      })),
      phu_kien: phuKienList.map(pk => ({ ...pk, gia: Number(pk.gia || 0) })),
      phu_kien_xe_moi: (phuKienXeMoiRaw as any[]).map(pk => ({ ...pk, gia: Number(pk.gia || 0) })),
      co_doi_xe,
      ten_xe_cu,
      phi_gia_han,
      co_gia_han,
      gia_thue_hien_tai,
      ngay_tra_hien_tai,
      lich_su_thaydoi: lichSuThaydoi,
      id_ctdonthue: latestCT?.id_ctdonthue ?? null,
      anh_ban_giao: Array.isArray(latestCT?.anh_ban_giao) ? latestCT.anh_ban_giao : [],
    });
  } catch (err) {
    req.log.error({ err }, "Get hop dong error");
    res.status(500).json({ error: "Internal Error" });
  }
});

// ── BY ORDER ─────────────────────────────────────────────────────────────────
router.get("/by-don/:id_don", requireAuth, async (req, res) => {
  const id_don = parseInt(req.params.id_don);
  try {
    const [hopDong] = await db.select().from(HopDong).where(eq(HopDong.id_don, id_don)).limit(1);
    if (!hopDong) { res.status(404).json({ error: "Not Found" }); return; }
    const hoaDon = await db.select().from(HoaDon).where(eq(HoaDon.id_hopdong, hopDong.id_hopdong));
    res.json({ ...hopDong, hoa_don: hoaDon.map(h => ({ ...h, tong_tien: Number(h.tong_tien) })) });
  } catch (err) {
    req.log.error({ err }, "Get hop dong by don error");
    res.status(500).json({ error: "Internal Error" });
  }
});

// ── BAN GIAO ─────────────────────────────────────────────────────────────────
router.patch("/:id/ban-giao", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  const { anh_ban_giao = [] } = req.body;
  try {
    const [hopDong] = await db.select({ id_don: HopDong.id_don }).from(HopDong).where(eq(HopDong.id_hopdong, id)).limit(1);
    if (!hopDong) { res.status(404).json({ error: "Not Found" }); return; }
    const [ct] = await db.select({ id_ctdonthue: ChiTietDonThue.id_ctdonthue })
      .from(ChiTietDonThue).where(eq(ChiTietDonThue.id_don, hopDong.id_don))
      .orderBy(desc(ChiTietDonThue.id_ctdonthue)).limit(1);
    if (!ct) { res.status(404).json({ error: "Không tìm thấy chi tiết đơn" }); return; }
    await db.update(ChiTietDonThue).set({ anh_ban_giao }).where(eq(ChiTietDonThue.id_ctdonthue, ct.id_ctdonthue));
    res.json({ ok: true });
  } catch (err) {
    req.log.error({ err }, "Ban giao error");
    res.status(500).json({ error: "Internal Error" });
  }
});

// ── TINH TIEN ────────────────────────────────────────────────────────────────
router.post("/:id/tinh-tien", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  const {
    phu_kien_thieu = [],
    phu_kien_hu = [],
    thiet_hai_xe = 0,
    phi_tre_han = 0,
    loai_thanh_toan = "tien_mat",
    ghi_chu_thiet_hai,
  } = req.body;
  const phuongThucMap = (m: string) => m === "online" ? "online" : "tien_mat";

  try {
    const [hopDong] = await db
      .select({
        id_hopdong: HopDong.id_hopdong,
        id_don: HopDong.id_don,
        tien_coc: HopDong.tien_coc,
      })
      .from(HopDong)
      .where(eq(HopDong.id_hopdong, id))
      .limit(1);
    if (!hopDong) { res.status(404).json({ error: "Not Found" }); return; }

    const [donThue] = await db
      .select({ tong_gia_thue: DonThue.tong_gia_thue, id_khach: DonThue.id_khach })
      .from(DonThue)
      .where(eq(DonThue.id_don, hopDong.id_don))
      .limit(1);

    const tien_coc = Number(hopDong.tien_coc || 0);
    const base_rental_cost = Number(donThue?.tong_gia_thue || 0);

    const missing_cost = phu_kien_thieu.reduce((s: number, i: any) => s + Number(i.chi_phi || 0), 0);
    const damage_cost = phu_kien_hu.reduce((s: number, i: any) => s + Number(i.chi_phi || 0), 0);
    const vehicle_damage_cost = Number(thiet_hai_xe);
    const late_fee = Number(phi_tre_han);

    // Phí phụ lục (gia hạn / đổi xe) — trừ vào tiền cọc
    const phuLucRows = await db.select({ tien_phat_sinh: PhuLuc.tien_phat_sinh }).from(PhuLuc).where(eq(PhuLuc.id_hopdong, id));
    const phu_luc_phat_sinh = phuLucRows.reduce((s, r) => s + Number(r.tien_phat_sinh || 0), 0);

    // Phí phát sinh = tất cả chi phí ngoài tiền thuê
    const tong_phi_phat_sinh = late_fee + damage_cost + missing_cost + vehicle_damage_cost;
    // Hoàn tiền = tiền cọc - phí phát sinh - phí phụ lục (gia hạn/đổi xe)
    const remaining = tien_coc - tong_phi_phat_sinh - phu_luc_phat_sinh; // >0 = hoàn tiền, <0 = còn nợ

    const parts = [
      phu_luc_phat_sinh > 0 && `Phí phụ lục (gia hạn/đổi xe): ${fmtVND(phu_luc_phat_sinh)}`,
      late_fee > 0 && `Phí trễ hạn: ${fmtVND(late_fee)}`,
      damage_cost > 0 && `Phụ kiện hư: ${fmtVND(damage_cost)}`,
      missing_cost > 0 && `Phụ kiện thiếu: ${fmtVND(missing_cost)}`,
      vehicle_damage_cost > 0 && `Thiệt hại xe: ${fmtVND(vehicle_damage_cost)}`,
    ].filter(Boolean);
    const ghi_chu = parts.length > 0 ? parts.join("; ") : "Không có phí phát sinh";

    // Lấy chi tiết xe để tạo PhiPhatSinh
    const [chiTiet] = await db.select().from(ChiTietDonThue).where(eq(ChiTietDonThue.id_don, hopDong.id_don)).limit(1);

    // Tổng phí trừ vào tiền cọc = phí phát sinh tại trả xe + phí phụ lục (gia hạn/đổi xe)
    const tong_phi_tru_coc = tong_phi_phat_sinh + phu_luc_phat_sinh;
    // Tạo hóa đơn quyết toán
    let hoaDon: any;
    const hoadonAmount = Math.abs(remaining);
    if (remaining > 0) {
      [hoaDon] = await db.insert(HoaDon).values({
        id_hopdong: id,
        tong_tien: String(remaining),
        tong_phi_phat_sinh: String(tong_phi_tru_coc),
        loai: "hoan_tien",
        loai_thanh_toan: null,
        ghi_chu: `Hoàn tiền cho khách. ${ghi_chu}`,
        trang_thai: "cho_thanh_toan",
      }).returning();
    } else if (remaining < 0) {
      [hoaDon] = await db.insert(HoaDon).values({
        id_hopdong: id,
        tong_tien: String(hoadonAmount),
        tong_phi_phat_sinh: String(tong_phi_tru_coc),
        loai: "thanh_toan_them",
        loai_thanh_toan: phuongThucMap(loai_thanh_toan),
        ghi_chu: `Khách cần thanh toán thêm. ${ghi_chu}`,
        trang_thai: "cho_thanh_toan",
      }).returning();
    }

    // Tạo PhiPhatSinh cho từng loại phí
    if (hoaDon) {
      const id_hoadon = hoaDon.id_hoadon;
      if (vehicle_damage_cost > 0 && chiTiet?.id_xe) {
        await db.insert(PhiPhatSinh).values({
          id_hopdong: id,
          id_hoadon,
          id_xe: chiTiet.id_xe,
          ten_chi_phi: "Thiệt hại xe",
          so_tien: String(vehicle_damage_cost),
          ghi_chu: ghi_chu_thiet_hai || null,
        });
      }
      if (late_fee > 0) {
        await db.insert(PhiPhatSinh).values({
          id_hopdong: id,
          id_hoadon,
          ten_chi_phi: "Phí trễ hạn",
          so_tien: String(late_fee),
        });
      }
      for (const pk of phu_kien_hu) {
        if (Number(pk.chi_phi || 0) > 0) {
          await db.insert(PhiPhatSinh).values({
            id_hopdong: id,
            id_hoadon,
            id_phukien: pk.id_phukien ?? null,
            ten_chi_phi: `Phí hư hại phụ kiện: ${pk.ten || "Không rõ"}`,
            so_tien: String(pk.chi_phi),
          });
        }
      }
      for (const pk of phu_kien_thieu) {
        if (Number(pk.chi_phi || 0) > 0) {
          await db.insert(PhiPhatSinh).values({
            id_hopdong: id,
            id_hoadon,
            id_phukien: pk.id_phukien ?? null,
            ten_chi_phi: `Phí mất phụ kiện: ${pk.ten || "Không rõ"}`,
            so_tien: String(pk.chi_phi),
          });
        }
      }
    }

    res.json({
      breakdown: {
        base_rental_cost,
        late_fee,
        damage_cost,
        missing_cost,
        vehicle_damage_cost,
        phu_luc_phat_sinh,
        tong_phi_phat_sinh,
        tong_phi_tru_coc,
        tien_coc,
        remaining,
      },
      hoa_don: hoaDon ? { ...hoaDon, ma_hoadon: fmtP(hoaDon.id_hoadon), tong_tien: Number(hoaDon.tong_tien) } : null,
    });
  } catch (err) {
    req.log.error({ err }, "Tinh tien error");
    res.status(500).json({ error: "Internal Error" });
  }
});

function fmtVND(n: number) { return n.toLocaleString("vi-VN") + "đ"; }

// ── OTP / KY / DAT COC ───────────────────────────────────────────────────────
// ── KY KHACH (no OTP - customer self-sign) ───────────────────────────────────
router.post("/:id/ky-khach", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    const [hopDong] = await db.select().from(HopDong).where(eq(HopDong.id_hopdong, id)).limit(1);
    if (!hopDong) { res.status(404).json({ error: "Not Found" }); return; }
    if (hopDong.trang_thai !== "chua_ky") {
      res.status(400).json({ error: "Bad Request", message: "Hợp đồng đã được ký hoặc không hợp lệ" }); return;
    }
    if (req.user!.vai_tro === "khach") {
      const [don] = await db.select().from(DonThue).where(eq(DonThue.id_don, hopDong.id_don)).limit(1);
      if (!don || don.id_khach !== req.user!.id_khach) {
        res.status(403).json({ error: "Forbidden" }); return;
      }
    }
    const [updated] = await db.update(HopDong).set({ trang_thai: "da_ky" }).where(eq(HopDong.id_hopdong, id)).returning();
    const [donForNotif] = await db.select({ id_khach: DonThue.id_khach, tong_tien_thue: DonThue.tong_tien_thue }).from(DonThue).where(eq(DonThue.id_don, hopDong.id_don)).limit(1);
    const tong_tien_thue = donForNotif?.tong_tien_thue ?? hopDong.tien_coc;
    if (tong_tien_thue) {
      const existing = await db.select().from(HoaDon).where(eq(HoaDon.id_hopdong, id)).limit(1);
      if (existing.length === 0) {
        await db.insert(HoaDon).values({
          id_hopdong: id,
          tong_tien: tong_tien_thue,
          loai: "thanh_toan_don_thue",
          trang_thai: "cho_thanh_toan",
        });
      }
    }
    await taoThongBao({ id_khach: donForNotif?.id_khach, tieu_de: "Ký hợp đồng thành công", noi_dung: `Hợp đồng #${fmtHD(id)} đã được ký. Vui lòng tiến hành đặt cọc để nhận xe.`, loai: "hop_dong", id_lien_ket: hopDong.id_don });
    await taoThongBaoAdmin({ loai: "hop_dong_ky", tieu_de: "Khách vừa ký hợp đồng", noi_dung: `Hợp đồng #${fmtHD(id)} cho đơn #${hopDong.id_don} đã được ký. Chờ đặt cọc.`, id_don: hopDong.id_don, id_khach: donForNotif?.id_khach });
    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "Ky khach error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/:id/gui-otp", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    const [hopDong] = await db.select().from(HopDong).where(eq(HopDong.id_hopdong, id)).limit(1);
    if (!hopDong) { res.status(404).json({ error: "Not Found" }); return; }
    const [don] = await db.select().from(DonThue).where(eq(DonThue.id_don, hopDong.id_don)).limit(1);
    if (req.user!.vai_tro === "khach" && don?.id_khach !== req.user!.id_khach) {
      res.status(403).json({ error: "Forbidden" }); return;
    }
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    setOtp(req.user!.id_taikhoan, otp);
    res.json({ message: "OTP đã được tạo", otp });
  } catch (err) {
    req.log.error({ err }, "Send OTP error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/:id/dat-coc", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const { phuong_thuc } = req.body;
  try {
    const [hopDong] = await db.select().from(HopDong).where(eq(HopDong.id_hopdong, id)).limit(1);
    if (!hopDong) { res.status(404).json({ error: "Not Found" }); return; }
    if (hopDong.trang_thai !== "da_ky") {
      res.status(400).json({ error: "Bad Request", message: "Hợp đồng chưa được ký" }); return;
    }
    const [donForDatCoc] = await db.select({ id_khach: DonThue.id_khach, tong_tien_thue: DonThue.tong_tien_thue }).from(DonThue).where(eq(DonThue.id_don, hopDong.id_don)).limit(1);
    const tong_tien_thue_dc = donForDatCoc?.tong_tien_thue ?? hopDong.tien_coc ?? "0";
    const mappedPhuongThuc = phuong_thuc === "online" ? "online" : "tien_mat";
    const trangThaiHoaDon = phuong_thuc === "tien_mat" ? "cho_thanh_toan" : "da_thanh_toan";
    let [hoaDonCoc] = await db.select().from(HoaDon).where(eq(HoaDon.id_hopdong, id)).limit(1);
    if (!hoaDonCoc) {
      [hoaDonCoc] = await db.insert(HoaDon).values({
        id_hopdong: id,
        tong_tien: tong_tien_thue_dc,
        loai: "thanh_toan_don_thue",
        loai_thanh_toan: mappedPhuongThuc,
        trang_thai: trangThaiHoaDon,
      }).returning();
    } else {
      [hoaDonCoc] = await db.update(HoaDon)
        .set({ trang_thai: trangThaiHoaDon, loai: "thanh_toan_don_thue", loai_thanh_toan: mappedPhuongThuc })
        .where(eq(HoaDon.id_hoadon, hoaDonCoc.id_hoadon))
        .returning();
    }
    const [donForNotif2] = await db.update(DonThue).set({ trang_thai: "cho_nhan_xe" }).where(eq(DonThue.id_don, hopDong.id_don)).returning({ id_khach: DonThue.id_khach });
    const tienCocFmt = Number(hoaDonCoc.tong_tien).toLocaleString("vi-VN") + "đ";
    await taoThongBao({ id_khach: donForNotif2?.id_khach, tieu_de: "Thanh toán thành công", noi_dung: `Thanh toán ${tienCocFmt} thành công. Vui lòng đến nhận xe theo lịch hẹn.`, loai: "dat_coc", id_lien_ket: hopDong.id_don });
    await taoThongBaoAdmin({ loai: "dat_coc", tieu_de: "Khách vừa thanh toán đơn thuê", noi_dung: `Thanh toán ${tienCocFmt} cho đơn #${hopDong.id_don} thành công. Có thể giao xe.`, id_don: hopDong.id_don, id_khach: donForNotif2?.id_khach });
    res.json({ success: true, id_hopdong: id, tong_tien: Number(hoaDonCoc.tong_tien) });
  } catch (err) {
    req.log.error({ err }, "Dat coc error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/:id/ky", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const { otp } = req.body;
  if (!otp) { res.status(400).json({ error: "Bad Request", message: "Cần nhập OTP" }); return; }
  try {
    const [hopDong] = await db.select().from(HopDong).where(eq(HopDong.id_hopdong, id)).limit(1);
    if (!hopDong) { res.status(404).json({ error: "Not Found" }); return; }
    if (hopDong.trang_thai !== "chua_ky") {
      res.status(400).json({ error: "Bad Request", message: "Hợp đồng đã được ký hoặc không hợp lệ" }); return;
    }
    if (!verifyOtp(req.user!.id_taikhoan, otp)) {
      res.status(400).json({ error: "Bad Request", message: "OTP không đúng hoặc đã hết hạn" }); return;
    }
    const [updated] = await db.update(HopDong).set({ trang_thai: "da_ky" }).where(eq(HopDong.id_hopdong, id)).returning();
    const [donKy] = await db.select({ tong_tien_thue: DonThue.tong_tien_thue }).from(DonThue).where(eq(DonThue.id_don, hopDong.id_don)).limit(1);
    const tong_tien_thue_ky = donKy?.tong_tien_thue ?? hopDong.tien_coc;
    if (tong_tien_thue_ky) {
      const existing = await db.select().from(HoaDon).where(eq(HoaDon.id_hopdong, id)).limit(1);
      if (existing.length === 0) {
        await db.insert(HoaDon).values({
          id_hopdong: id,
          tong_tien: tong_tien_thue_ky,
          loai: "thanh_toan_don_thue",
          trang_thai: "cho_thanh_toan",
        });
      }
    }
    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "Ky hop dong error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.put("/:id/trang-thai", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  const { trang_thai } = req.body;
  if (!trang_thai) { res.status(400).json({ error: "Bad Request", message: "Thiếu trạng thái" }); return; }
  const allowed = ["chua_ky", "da_ky", "da_hoan_thanh"];
  if (!allowed.includes(trang_thai)) {
    res.status(400).json({ error: "Bad Request", message: "Trạng thái không hợp lệ" }); return;
  }
  try {
    const [updated] = await db.update(HopDong).set({ trang_thai }).where(eq(HopDong.id_hopdong, id)).returning();
    if (!updated) { res.status(404).json({ error: "Not Found" }); return; }
    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "Update hop dong status error");
    res.status(500).json({ error: "Internal Error" });
  }
});

export default router;
