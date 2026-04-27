import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  DonThue, ChiTietDonThue, HopDong, HoaDon, KhachHang, Xe, NguoiLai, GiayTo,
  GioHang, ChiTietGioHang, LichSuDonThue, PhuKien, BaoTri, PhuLuc, XeHold
} from "@workspace/db";
import { eq, and, desc, sql, or, ilike, gte, lte, inArray, lt, gt, notInArray, ne } from "drizzle-orm";
import { requireAuth, requireStaff } from "../middlewares/auth.js";
import { taoThongBao } from "../lib/thongbao.js";
import { taoThongBaoAdmin } from "../lib/thongbaoadmin.js";
import { emailXacNhanDon } from "../lib/email.js";

function tinhTienCoc(tongTienThue: number): number {
  return (Math.floor(tongTienThue / 500_000) + 2) * 500_000;
}

const router: IRouter = Router();

async function logHistory(id_don: number, hanh_dong: string, noi_dung: string, nguoi: string) {
  try {
    await db.insert(LichSuDonThue).values({ id_don, hanh_dong, noi_dung, nguoi_thuc_hien: nguoi });
  } catch {}
}

function calculateCharge(start: Date, end: Date): number {
  const hours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
  if (hours <= 0) return 0;
  const fullDays = Math.floor(hours / 24);
  const remaining = hours % 24;
  if (remaining === 0) return fullDays;
  if (remaining < 8) return fullDays + 0.5;
  return fullDays + 1;
}

function calculatePrice(start: Date, end: Date, ratePerDay: number): number {
  return calculateCharge(start, end) * ratePerDay;
}

router.get("/", requireAuth, async (req, res) => {
  const user = req.user!;
  const { trang_thai, page = "1", limit = "10", search, tu_ngay, den_ngay } = req.query as Record<string, string>;
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const offset = (pageNum - 1) * limitNum;

  try {
    const conditions: any[] = [];
    if (user.vai_tro === "khach" && user.id_khach) {
      conditions.push(eq(DonThue.id_khach, user.id_khach));
    }
    if (trang_thai) conditions.push(eq(DonThue.trang_thai, trang_thai as any));
    if (tu_ngay) conditions.push(gte(DonThue.ngay_dat, new Date(tu_ngay)));
    if (den_ngay) {
      const end = new Date(den_ngay);
      end.setHours(23, 59, 59, 999);
      conditions.push(lte(DonThue.ngay_dat, end));
    }
    if (search) {
      const maDonMatch = search.match(/^DH(\d+)$/i);
      if (maDonMatch) {
        conditions.push(eq(DonThue.id_don, parseInt(maDonMatch[1])));
      } else {
        conditions.push(
          sql`EXISTS (SELECT 1 FROM "KhachHang" k WHERE k.id_khach = ${DonThue.id_khach} AND (k.ten ILIKE ${`%${search}%`} OR k.sdt ILIKE ${`%${search}%`}))`
        );
      }
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const all = await db
      .select({
        id_don: DonThue.id_don,
        id_khach: DonThue.id_khach,
        ngay_dat: DonThue.ngay_dat,
        han_ky_hop_dong: DonThue.han_ky_hop_dong,
        tong_gia_thue: DonThue.tong_gia_thue,
        tong_tien_thue: DonThue.tong_tien_thue,
        tien_coc: DonThue.tien_coc,
        trang_thai: DonThue.trang_thai,
        ten_khach: KhachHang.ten,
        sdt: KhachHang.sdt,
      })
      .from(DonThue)
      .leftJoin(KhachHang, eq(DonThue.id_khach, KhachHang.id_khach))
      .where(whereClause)
      .orderBy(desc(DonThue.ngay_dat))
      .limit(limitNum)
      .offset(offset);

    const totalResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(DonThue)
      .leftJoin(KhachHang, eq(DonThue.id_khach, KhachHang.id_khach))
      .where(whereClause);
    const total = Number(totalResult[0]?.count || 0);

    const ids = all.map(d => d.id_don);
    let xeMap: Record<number, string> = {};
    let xeIdMap: Record<number, number | null> = {};
    let bienSoMap: Record<number, string | null> = {};
    let ngayMap: Record<number, { ngay_thue: Date | null; ngay_tra: Date | null }> = {};
    let coThayDoiSet = new Set<number>();
    let hdMap: Record<number, number> = {};
    if (ids.length > 0) {
      const ctRows = await db
        .select({ id_don: ChiTietDonThue.id_don, id_xe: ChiTietDonThue.id_xe, ten_xe: Xe.ten_xe, bien_so: Xe.bien_so, ngay_thue: ChiTietDonThue.ngay_thue, ngay_tra: ChiTietDonThue.ngay_tra })
        .from(ChiTietDonThue)
        .leftJoin(Xe, eq(ChiTietDonThue.id_xe, Xe.id_xe))
        .where(inArray(ChiTietDonThue.id_don, ids));
      for (const r of ctRows) {
        if (!xeMap[r.id_don]) xeMap[r.id_don] = r.ten_xe || "";
        if (!xeIdMap[r.id_don]) { xeIdMap[r.id_don] = r.id_xe; bienSoMap[r.id_don] = r.bien_so || null; }
        if (!ngayMap[r.id_don]) {
          ngayMap[r.id_don] = { ngay_thue: r.ngay_thue, ngay_tra: r.ngay_tra };
        } else {
          // take earliest start, latest end across multiple vehicles
          if (r.ngay_thue && ngayMap[r.id_don].ngay_thue && r.ngay_thue < ngayMap[r.id_don].ngay_thue!) ngayMap[r.id_don].ngay_thue = r.ngay_thue;
          if (r.ngay_tra && ngayMap[r.id_don].ngay_tra && r.ngay_tra > ngayMap[r.id_don].ngay_tra!) ngayMap[r.id_don].ngay_tra = r.ngay_tra;
        }
      }
      // Fetch which orders have any PhuLuc (gia_han / doi_xe) — PhuLuc links via HopDong
      const plRows = await db
        .select({ id_don: HopDong.id_don })
        .from(PhuLuc)
        .innerJoin(HopDong, eq(HopDong.id_hopdong, PhuLuc.id_hopdong))
        .where(inArray(HopDong.id_don, ids));
      for (const r of plRows) if (r.id_don) coThayDoiSet.add(r.id_don);

      // Fetch id_hopdong for each order
      const hdRows = await db
        .select({ id_don: HopDong.id_don, id_hopdong: HopDong.id_hopdong })
        .from(HopDong)
        .where(inArray(HopDong.id_don, ids));
      for (const r of hdRows) hdMap[r.id_don!] = r.id_hopdong;
    }

    res.json({
      data: all.map(d => ({
        ...d,
        ten_xe: xeMap[d.id_don] || null,
        id_xe: xeIdMap[d.id_don] ?? null,
        bien_so: bienSoMap[d.id_don] ?? null,
        ngay_thue: ngayMap[d.id_don]?.ngay_thue ?? null,
        ngay_tra: ngayMap[d.id_don]?.ngay_tra ?? null,
        tong_gia_thue: Number(d.tong_gia_thue),
        tong_tien_thue: Number(d.tong_tien_thue),
        tien_coc: d.tien_coc ? Number(d.tien_coc) : 1000000,
        co_thay_doi: coThayDoiSet.has(d.id_don),
        id_hopdong: hdMap[d.id_don] ?? null,
      })),
      total, page: pageNum, limit: limitNum, total_pages: Math.ceil(total / limitNum)
    });
  } catch (err) {
    req.log.error({ err }, "List don thue error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/admin", requireStaff, async (req, res) => {
  const user = req.user!;
  const { id_khach, ngay_thue, ngay_tra, tong_tien, tien_coc: tien_coc_input, chi_tiet } = req.body;

  if (!id_khach) { res.status(400).json({ error: "Bad Request", message: "Thiếu thông tin khách hàng" }); return; }
  if (!ngay_thue || !ngay_tra) { res.status(400).json({ error: "Bad Request", message: "Thiếu ngày thuê hoặc ngày trả" }); return; }
  if (!Array.isArray(chi_tiet) || chi_tiet.length === 0) { res.status(400).json({ error: "Bad Request", message: "Phải chọn ít nhất 1 xe" }); return; }

  const startDT = new Date(ngay_thue);
  const endDT = new Date(ngay_tra);
  if (isNaN(startDT.getTime()) || isNaN(endDT.getTime())) {
    res.status(400).json({ error: "Bad Request", message: "Ngày thuê hoặc ngày trả không hợp lệ" }); return;
  }
  if (startDT >= endDT) {
    res.status(400).json({ error: "Bad Request", message: "Ngày thuê phải trước ngày trả" }); return;
  }

  const idKhach = parseInt(id_khach);
  if (isNaN(idKhach) || idKhach <= 0) { res.status(400).json({ error: "Bad Request", message: "id_khach không hợp lệ" }); return; }

  try {
    // ── Server-side overlap check (before transaction) ─────────────────
    const vehicleIds = chi_tiet.map((ct: { id_xe: unknown }) => parseInt(String(ct.id_xe))).filter((id: number) => !isNaN(id));
    const cancelledStatuses = ["huy", "hoan_tat"];
    for (const idXe of vehicleIds) {
      const conflicts = await db
        .select({ id_ctdonthue: ChiTietDonThue.id_ctdonthue })
        .from(ChiTietDonThue)
        .innerJoin(DonThue, eq(ChiTietDonThue.id_don, DonThue.id_don))
        .where(and(
          eq(ChiTietDonThue.id_xe, idXe),
          notInArray(DonThue.trang_thai, cancelledStatuses),
          lt(ChiTietDonThue.ngay_thue, endDT),
          gt(ChiTietDonThue.ngay_tra, startDT),
        ));
      if (conflicts.length > 0) {
        res.status(409).json({
          error: "Conflict",
          message: `Xe #${idXe} đã được đặt trong thời gian này. Vui lòng chọn thời gian khác.`,
        });
        return;
      }
    }
    // ──────────────────────────────────────────────────────────────────

    const donthue = await db.transaction(async (tx) => {
      const coc = tien_coc_input != null ? Number(tien_coc_input) : tinhTienCoc(Number(tong_tien || 0));
      const [don] = await tx.insert(DonThue).values({
        id_khach: idKhach,
        tong_gia_thue: String(tong_tien || 0),
        tong_tien_thue: String(Number(tong_tien || 0) + coc),
        tien_coc: String(coc),
      }).returning();

      if (!don?.id_don) throw new Error("Không thể tạo đơn thuê");

      for (const ct of chi_tiet) {
        const idXe = parseInt(ct.id_xe);
        if (isNaN(idXe) || idXe <= 0) throw new Error(`id_xe không hợp lệ: ${ct.id_xe}`);

        // Insert NguoiLai trước để có id_nguoilai
        let idNguoiLai: number | null = null;
        if (ct.ten_nguoi_lai) {
          const [nl] = await tx.insert(NguoiLai).values({
            ten: ct.ten_nguoi_lai,
          }).returning();
          idNguoiLai = nl.id_nguoilai;

          if (Array.isArray(ct.giay_to)) {
            for (const gt of ct.giay_to) {
              if (gt.url) {
                await tx.insert(GiayTo).values({
                  id_nguoilai: nl.id_nguoilai,
                  loai_giay_to: gt.loai || "khac",
                  file_anh: gt.url,
                  trang_thai: "cho_duyet",
                });
              }
            }
          }
        }

        await tx.insert(ChiTietDonThue).values({
          id_don: don.id_don,
          id_xe: idXe,
          id_nguoilai: idNguoiLai,
          gia_thue: String(ct.gia_thue || 0),
          ngay_thue: startDT,
          ngay_tra: endDT,
          noi_nhan_xe: ct.noi_nhan_xe || "",
          noi_tra_xe: ct.noi_tra_xe || "",
          phu_kien_ids: Array.isArray(ct.phu_kien) ? ct.phu_kien : [],
        });

        await tx.update(Xe).set({ trang_thai: "da_dat" }).where(eq(Xe.id_xe, idXe));
        // Set accessories chosen in this booking to dang_thue
        const pkIds: number[] = Array.isArray(ct.phu_kien) ? ct.phu_kien : [];
        if (pkIds.length > 0) {
          await tx.update(PhuKien).set({ trang_thai: "dang_thue" }).where(inArray(PhuKien.id_phukien, pkIds));
        }
      }

      return don;
    });

    const ten = user.ten_tai_khoan || `Staff#${user.id_taikhoan}`;
    await logHistory(donthue.id_don, "tao_don", `Đơn thuê được tạo bởi ${ten}`, ten);

    res.status(201).json({ ...donthue, tong_gia_thue: Number(donthue.tong_gia_thue), tong_tien_thue: Number(donthue.tong_tien_thue), tien_coc: Number(donthue.tien_coc) });
  } catch (err: any) {
    req.log.error({ err }, "Admin create don thue error");
    res.status(500).json({ error: "Internal Error", message: err?.message || "Lỗi tạo đơn" });
  }
});

router.post("/", requireAuth, async (req, res) => {
  const user = req.user!;
  if (!user.id_khach) { res.status(403).json({ error: "Forbidden", message: "Chỉ khách hàng mới có thể đặt xe" }); return; }

  const { ngay_thue, ngay_tra_du_kien, ghi_chu, chi_tiet, hold_id, session_token: holdSessionToken } = req.body;
  if (!ngay_thue || !ngay_tra_du_kien || !chi_tiet || !Array.isArray(chi_tiet) || chi_tiet.length === 0) {
    res.status(400).json({ error: "Bad Request", message: "Thiếu thông tin đặt xe" });
    return;
  }

  const startDT = new Date(ngay_thue);
  const endDT = new Date(ngay_tra_du_kien);
  if (isNaN(startDT.getTime()) || isNaN(endDT.getTime())) {
    res.status(400).json({ error: "Bad Request", message: "Ngày thuê hoặc ngày trả không hợp lệ" });
    return;
  }
  if (startDT >= endDT) {
    res.status(400).json({ error: "Bad Request", message: "Ngày thuê phải trước ngày trả" });
    return;
  }
  if (startDT <= new Date()) {
    res.status(400).json({ error: "Bad Request", message: "Ngày giờ thuê phải sau thời điểm hiện tại" });
    return;
  }

  for (const ct of chi_tiet) {
    const ctStart = ct.ngay_thue ? new Date(ct.ngay_thue) : startDT;
    const ctEnd = ct.ngay_tra ? new Date(ct.ngay_tra) : endDT;
    if (ctStart >= ctEnd) {
      res.status(400).json({ error: "Bad Request", message: "Thời gian thuê mỗi xe phải có ngày bắt đầu trước ngày kết thúc" });
      return;
    }
  }

  try {
    const cancelledStatuses = ["huy", "hoan_tat"];
    for (const ct of chi_tiet) {
      const ctStart = ct.ngay_thue ? new Date(ct.ngay_thue) : startDT;
      const ctEnd = ct.ngay_tra ? new Date(ct.ngay_tra) : endDT;
      const idXe = parseInt(ct.id_xe);

      const orderConflicts = await db
        .select({ id: ChiTietDonThue.id_ctdonthue })
        .from(ChiTietDonThue)
        .innerJoin(DonThue, eq(ChiTietDonThue.id_don, DonThue.id_don))
        .where(and(
          eq(ChiTietDonThue.id_xe, idXe),
          notInArray(DonThue.trang_thai, cancelledStatuses),
          lt(ChiTietDonThue.ngay_thue, ctEnd),
          gt(ChiTietDonThue.ngay_tra, ctStart),
        ));
      if (orderConflicts.length > 0) {
        res.status(409).json({ error: "Conflict", message: "Xe đã được đặt trong khoảng thời gian này. Vui lòng chọn thời gian khác." });
        return;
      }

      const maintenanceConflicts = await db
        .select({ id: BaoTri.id_baotri })
        .from(BaoTri)
        .where(and(
          eq(BaoTri.id_xe, idXe),
          notInArray(BaoTri.trang_thai, ["huy", "hoan_thanh"]),
          lt(sql`${BaoTri.ngay_bat_dau}::timestamp`, ctEnd),
          gt(sql`${BaoTri.ngay_ket_thuc}::timestamp`, ctStart),
        ));
      if (maintenanceConflicts.length > 0) {
        res.status(409).json({ error: "Conflict", message: "Xe đang trong thời gian bảo trì. Vui lòng chọn thời gian khác." });
        return;
      }

      const now = new Date();
      const excludeHoldId = hold_id ? parseInt(hold_id) : null;
      const holdWhere = excludeHoldId && !isNaN(excludeHoldId)
        ? and(eq(XeHold.id_xe, idXe), gt(XeHold.expires_at, now), lt(XeHold.ngay_thue, ctEnd), gt(XeHold.ngay_tra, ctStart), ne(XeHold.id_hold, excludeHoldId))
        : and(eq(XeHold.id_xe, idXe), gt(XeHold.expires_at, now), lt(XeHold.ngay_thue, ctEnd), gt(XeHold.ngay_tra, ctStart));
      const holdConflicts = await db.select({ id: XeHold.id_hold }).from(XeHold).where(holdWhere);
      if (holdConflicts.length > 0) {
        res.status(409).json({ error: "HoldConflict", message: "Xe đang được người khác giữ chỗ. Vui lòng thử lại sau ít phút." });
        return;
      }
    }

    const tong_tien = chi_tiet.reduce((sum: number, ct: { gia_thue: number }) => sum + Number(ct.gia_thue), 0);
    const tien_coc = tinhTienCoc(tong_tien);

    const [donthue] = await db.insert(DonThue).values({
      id_khach: user.id_khach,
      tong_gia_thue: tong_tien.toString(),
      tong_tien_thue: (tong_tien + tien_coc).toString(),
      tien_coc: tien_coc.toString(),
    }).returning();

    for (const ct of chi_tiet) {
      const ctStart = ct.ngay_thue ? new Date(ct.ngay_thue) : startDT;
      const ctEnd = ct.ngay_tra ? new Date(ct.ngay_tra) : endDT;
      await db.insert(ChiTietDonThue).values({
        id_don: donthue.id_don,
        id_xe: ct.id_xe,
        id_nguoilai: ct.id_nguoilai,
        gia_thue: ct.gia_thue?.toString(),
        ngay_thue: ctStart,
        ngay_tra: ctEnd,
        noi_nhan_xe: ct.noi_nhan_xe,
        noi_tra_xe: ct.noi_tra_xe,
        phu_kien_ids: Array.isArray(ct.phu_kien) ? ct.phu_kien : [],
      });
      await db.update(Xe).set({ trang_thai: "da_dat" }).where(eq(Xe.id_xe, ct.id_xe));
      // Set accessories chosen in this booking to dang_thue
      const pkIds: number[] = Array.isArray(ct.phu_kien) ? ct.phu_kien : [];
      if (pkIds.length > 0) {
        await db.update(PhuKien).set({ trang_thai: "dang_thue" }).where(inArray(PhuKien.id_phukien, pkIds));
      }
      const [cart] = await db.select().from(GioHang).where(eq(GioHang.id_khach, user.id_khach!)).limit(1);
      if (cart) {
        await db.delete(ChiTietGioHang).where(
          and(eq(ChiTietGioHang.id_giohang, cart.id_giohang), eq(ChiTietGioHang.id_xe, ct.id_xe))
        );
      }
    }

    const ten = user.ten_khach || `KH#${user.id_khach}`;
    await logHistory(donthue.id_don, "tao_don", `Khách hàng ${ten} đặt xe thành công`, ten);
    await taoThongBao({ id_khach: user.id_khach, tieu_de: "Đặt xe thành công", noi_dung: `Đơn thuê #${donthue.id_don} đã được tạo. Vui lòng chờ nhân viên xác nhận.`, loai: "don_thue", id_lien_ket: donthue.id_don });
    await taoThongBaoAdmin({ loai: "don_moi", tieu_de: "Đơn thuê mới", noi_dung: `Khách hàng ${user.ten_tai_khoan} vừa đặt đơn #${donthue.id_don}. Cần xác nhận và tạo hợp đồng.`, id_don: donthue.id_don, id_khach: user.id_khach });

    if (hold_id) {
      const hId = parseInt(hold_id);
      if (!isNaN(hId)) {
        await db.delete(XeHold).where(
          holdSessionToken
            ? and(eq(XeHold.id_hold, hId), eq(XeHold.session_token, String(holdSessionToken)))
            : eq(XeHold.id_hold, hId)
        ).catch(() => {});
      }
    }

    res.status(201).json({ ...donthue, tong_gia_thue: Number(donthue.tong_gia_thue), tong_tien_thue: Number(donthue.tong_tien_thue), tien_coc: Number(donthue.tien_coc) });
  } catch (err) {
    req.log.error({ err }, "Create don thue error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/:id/lich-su", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const user = req.user!;
  try {
    const [donthue] = await db.select().from(DonThue).where(eq(DonThue.id_don, id)).limit(1);
    if (!donthue) { res.status(404).json({ error: "Not Found" }); return; }
    if (user.vai_tro === "khach" && donthue.id_khach !== user.id_khach) {
      res.status(403).json({ error: "Forbidden" }); return;
    }
    const history = await db.select().from(LichSuDonThue).where(eq(LichSuDonThue.id_don, id)).orderBy(desc(LichSuDonThue.thoi_gian));
    res.json({ data: history });
  } catch (err) {
    req.log.error({ err }, "Get lich su error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/:id/lich-su", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  const user = req.user!;
  const { hanh_dong, noi_dung } = req.body;
  if (!hanh_dong) { res.status(400).json({ error: "Bad Request" }); return; }
  const ten = user.ten_tai_khoan || `User#${user.id_taikhoan}`;
  try {
    const [row] = await db.insert(LichSuDonThue).values({ id_don: id, hanh_dong, noi_dung, nguoi_thuc_hien: ten }).returning();
    res.status(201).json(row);
  } catch (err) {
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const user = req.user!;

  try {
    const [donthue] = await db.select().from(DonThue).where(eq(DonThue.id_don, id)).limit(1);
    if (!donthue) { res.status(404).json({ error: "Not Found" }); return; }

    if (user.vai_tro === "khach" && donthue.id_khach !== user.id_khach) {
      res.status(403).json({ error: "Forbidden" }); return;
    }

    const chiTiet = await db.select().from(ChiTietDonThue).where(eq(ChiTietDonThue.id_don, id));
    const hopDong = await db.select().from(HopDong).where(eq(HopDong.id_don, id)).limit(1);
    const khachHang = donthue.id_khach ? await db.select().from(KhachHang).where(eq(KhachHang.id_khach, donthue.id_khach)).limit(1) : [];

    const chiTietWithXe = await Promise.all(chiTiet.map(async (ct) => {
      const [xe] = await db.select().from(Xe).where(eq(Xe.id_xe, ct.id_xe)).limit(1);
      const nguoiLai = ct.id_nguoilai ? await db.select().from(NguoiLai).where(eq(NguoiLai.id_nguoilai, ct.id_nguoilai)).limit(1) : [];
      const savedIds: number[] = Array.isArray(ct.phu_kien_ids) ? ct.phu_kien_ids : [];
      const phuKienAll = await db.select().from(PhuKien).where(eq(PhuKien.id_xe, ct.id_xe));
      const phuKien = savedIds.length > 0 ? phuKienAll.filter(pk => savedIds.includes(pk.id_phukien)) : [];
      const giayTo = ct.id_nguoilai ? await db.select().from(GiayTo).where(eq(GiayTo.id_nguoilai, ct.id_nguoilai)) : [];
      return { ...ct, xe: xe ? { ...xe, gia_thue: Number(xe.gia_thue), hinh_anh: [] } : null, nguoi_lai: nguoiLai[0] || null, phu_kien: phuKien, giay_to: giayTo };
    }));

    const hoaDon = hopDong[0] ? await db.select().from(HoaDon).where(eq(HoaDon.id_hopdong, hopDong[0].id_hopdong)) : [];
    const phuLuc = hopDong[0] ? await db.select().from(PhuLuc).where(eq(PhuLuc.id_hopdong, hopDong[0].id_hopdong)) : [];

    res.json({
      ...donthue,
      tong_gia_thue: Number(donthue.tong_gia_thue),
      tong_tien_thue: Number(donthue.tong_tien_thue),
      tien_coc: donthue.tien_coc ? Number(donthue.tien_coc) : 1000000,
      chi_tiet: chiTietWithXe,
      hop_dong: hopDong[0] || null,
      hoa_don: hoaDon.map(h => ({ ...h, tong_tien: Number(h.tong_tien) })),
      phu_luc: phuLuc.map(pl => ({ ...pl, tien_phat_sinh: Number(pl.tien_phat_sinh) })),
      khach_hang: khachHang[0] || null,
    });
  } catch (err) {
    req.log.error({ err }, "Get don thue error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.put("/:id/trang-thai", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  const { trang_thai } = req.body;
  if (!trang_thai) { res.status(400).json({ error: "Bad Request" }); return; }

  const user = req.user!;
  const ten = user.ten_tai_khoan || `Staff#${user.id_taikhoan}`;

  try {
    const [existing] = await db.select().from(DonThue).where(eq(DonThue.id_don, id)).limit(1);
    if (!existing) { res.status(404).json({ error: "Not Found" }); return; }

    const updateData: Record<string, unknown> = { trang_thai };

    const STATUS_LABELS: Record<string, string> = {
      cho_xac_nhan: "Chờ xác nhận",
      cho_ky_hop_dong: "Chờ ký hợp đồng", cho_nhan_xe: "Chờ nhận xe",
      dang_thue: "Đang thuê", hoan_tat: "Hoàn tất", huy: "Đã hủy",
    };

    if (trang_thai === "cho_ky_hop_dong" && existing.trang_thai === "cho_xac_nhan") {
      const hopDongExists = await db.select().from(HopDong).where(eq(HopDong.id_don, id)).limit(1);
      if (hopDongExists.length === 0) {
        const [don] = await db.select().from(DonThue).where(eq(DonThue.id_don, id)).limit(1);
        const [chiTiet] = await db.select().from(ChiTietDonThue).where(eq(ChiTietDonThue.id_don, id)).limit(1);

        if (!don?.id_khach || !chiTiet) {
          res.status(400).json({ error: "Bad Request", message: "Thiếu thông tin khách hàng hoặc chi tiết đơn để tạo hợp đồng" });
          return;
        }

        const [xeSnap] = chiTiet.id_xe ? await db.select({ ten_xe: Xe.ten_xe, bien_so: Xe.bien_so }).from(Xe).where(eq(Xe.id_xe, chiTiet.id_xe)).limit(1) : [null];

        await db.insert(HopDong).values({
          id_don: id,
          ngay_thue: chiTiet.ngay_thue ?? null,
          ngay_tra: chiTiet.ngay_tra ?? null,
          tong_tien_du_kien: don.tong_gia_thue ?? null,
          tien_coc: don.tien_coc ?? null,
          ten_xe: xeSnap?.ten_xe ?? null,
          bien_so: xeSnap?.bien_so ?? null,
        });
      }
      updateData.han_ky_hop_dong = new Date(Date.now() + 24 * 60 * 60 * 1000);
    }

    if (trang_thai === "dang_thue") {
      const chiTiet = await db.select().from(ChiTietDonThue).where(eq(ChiTietDonThue.id_don, id));
      for (const ct of chiTiet) {
        await db.update(Xe).set({ trang_thai: "dang_thue" }).where(eq(Xe.id_xe, ct.id_xe));
      }
    }

    if (trang_thai === "hoan_tat") {
      const chiTiet = await db.select().from(ChiTietDonThue).where(eq(ChiTietDonThue.id_don, id));
      for (const ct of chiTiet) {
        await db.update(Xe).set({ trang_thai: "san_sang" }).where(eq(Xe.id_xe, ct.id_xe));
      }
      const hopDong = await db.select().from(HopDong).where(eq(HopDong.id_don, id)).limit(1);
      if (hopDong[0]) {
        await db.update(HopDong).set({ trang_thai: "da_hoan_thanh" }).where(eq(HopDong.id_hopdong, hopDong[0].id_hopdong));
      }
    }

    if (trang_thai === "huy") {
      const chiTiet = await db.select().from(ChiTietDonThue).where(eq(ChiTietDonThue.id_don, id));
      for (const ct of chiTiet) {
        await db.update(Xe).set({ trang_thai: "san_sang" }).where(eq(Xe.id_xe, ct.id_xe));
      }
      const nguoiLaiIds = chiTiet.filter(ct => ct.id_nguoilai).map(ct => ct.id_nguoilai as number);
      if (nguoiLaiIds.length > 0) {
        await db.delete(GiayTo).where(inArray(GiayTo.id_nguoilai, nguoiLaiIds));
      }
    }

    const [updated] = await db.update(DonThue).set(updateData).where(eq(DonThue.id_don, id)).returning();

    const finalStatus = String(updateData.trang_thai);
    await logHistory(id, "cap_nhat_trang_thai",
      `${ten} cập nhật trạng thái: ${STATUS_LABELS[existing.trang_thai] || existing.trang_thai} → ${STATUS_LABELS[finalStatus] || finalStatus}`,
      ten
    );
    if (existing.id_khach) {
      const statusMsg: Record<string, string> = {
        cho_ky_hop_dong: "Đơn thuê đã được xác nhận. Vui lòng ký hợp đồng.",
        cho_nhan_xe: "Đặt cọc thành công. Vui lòng đến nhận xe.",
        dang_thue: "Xe đã được bàn giao. Chúc bạn có chuyến đi vui vẻ!",
        hoan_tat: "Đơn thuê đã hoàn tất. Cảm ơn bạn đã sử dụng dịch vụ!",
        huy: "Đơn thuê đã bị hủy.",
      };
      const msg = statusMsg[finalStatus];
      if (msg) await taoThongBao({ id_khach: existing.id_khach, tieu_de: `Cập nhật đơn thuê #${id}`, noi_dung: msg, loai: "don_thue", id_lien_ket: id });
    }

    // Gửi email khi đơn được xác nhận (→ cho_ky_hop_dong)
    if (finalStatus === "cho_ky_hop_dong" && existing.id_khach) {
      const [kh] = await db.select().from(KhachHang).where(eq(KhachHang.id_khach, existing.id_khach)).limit(1);
      if (kh?.email) {
        const [ct] = await db.select().from(ChiTietDonThue).where(eq(ChiTietDonThue.id_don, id)).limit(1);
        emailXacNhanDon({
          email: kh.email,
          ten: kh.ten ?? "Quý khách",
          id_don: id,
          ngay_bat_dau: ct?.ngay_thue ?? null,
          ngay_ket_thuc: ct?.ngay_tra ?? null,
          tong_tien: Number(existing.tong_gia_thue ?? 0),
        }).catch(() => {});
      }
    }

    res.json({ ...updated, tong_gia_thue: Number(updated.tong_gia_thue), tong_tien_thue: Number(updated.tong_tien_thue) });
  } catch (err) {
    req.log.error({ err }, "Update don thue status error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/:id/huy", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const user = req.user!;

  try {
    const [existing] = await db.select().from(DonThue).where(eq(DonThue.id_don, id)).limit(1);
    if (!existing) { res.status(404).json({ error: "Not Found" }); return; }
    if (user.vai_tro === "khach" && existing.id_khach !== user.id_khach) {
      res.status(403).json({ error: "Forbidden" }); return;
    }
    if (!["cho_xac_nhan", "cho_ky_hop_dong"].includes(existing.trang_thai)) {
      res.status(400).json({ error: "Bad Request", message: "Không thể hủy đơn ở trạng thái này" }); return;
    }

    const chiTiet = await db.select().from(ChiTietDonThue).where(eq(ChiTietDonThue.id_don, id));
    for (const ct of chiTiet) {
      await db.update(Xe).set({ trang_thai: "san_sang" }).where(eq(Xe.id_xe, ct.id_xe));
    }

    const nguoiLaiIds = chiTiet.filter(ct => ct.id_nguoilai).map(ct => ct.id_nguoilai as number);
    if (nguoiLaiIds.length > 0) {
      await db.delete(GiayTo).where(inArray(GiayTo.id_nguoilai, nguoiLaiIds));
    }

    await db.update(DonThue).set({ trang_thai: "huy" }).where(eq(DonThue.id_don, id));

    const ten = user.ten_tai_khoan || `User#${user.id_taikhoan}`;
    await logHistory(id, "huy_don", `Đơn bị hủy bởi ${ten}`, ten);

    res.json({ message: "Đã hủy đơn thuê thành công" });
  } catch (err) {
    req.log.error({ err }, "Cancel don thue error");
    res.status(500).json({ error: "Internal Error" });
  }
});

// GET /xe/:id_xe/lich-dat — booked time ranges for a vehicle, optionally excluding an order
router.get("/xe/:id_xe/lich-dat", requireStaff, async (req, res) => {
  const idXe = parseInt(req.params.id_xe);
  const excludeDon = req.query.exclude_don ? parseInt(req.query.exclude_don as string) : null;

  if (isNaN(idXe)) { res.status(400).json({ error: "Bad Request" }); return; }

  try {
    const cancelledStatuses = ["huy", "hoan_tat"];
    let conditions: any[] = [
      eq(ChiTietDonThue.id_xe, idXe),
      notInArray(DonThue.trang_thai, cancelledStatuses),
    ];
    if (excludeDon) {
      conditions.push(ne(ChiTietDonThue.id_don, excludeDon));
    }

    const ranges = await db
      .select({
        id_don: ChiTietDonThue.id_don,
        ngay_thue: ChiTietDonThue.ngay_thue,
        ngay_tra: ChiTietDonThue.ngay_tra,
        trang_thai: DonThue.trang_thai,
      })
      .from(ChiTietDonThue)
      .innerJoin(DonThue, eq(ChiTietDonThue.id_don, DonThue.id_don))
      .where(and(...conditions))
      .orderBy(ChiTietDonThue.ngay_thue);

    const blocked = ranges
      .filter(r => r.ngay_thue && r.ngay_tra)
      .map(r => ({
        id_don: r.id_don,
        start: r.ngay_thue!.toISOString().split("T")[0],
        end: r.ngay_tra!.toISOString().split("T")[0],
        start_full: r.ngay_thue!.toISOString(),
        end_full: r.ngay_tra!.toISOString(),
        trang_thai: r.trang_thai,
      }));

    res.json({ blocked });
  } catch (err) {
    req.log.error({ err }, "Get lich dat error");
    res.status(500).json({ error: "Internal Error" });
  }
});

// PUT /:id/gia-han — extend rental end time (customer-accessible)
router.put("/:id/gia-han", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  const user = req.user!;
  const { ngay_tra_moi } = req.body;

  if (!ngay_tra_moi) {
    res.status(400).json({ error: "Bad Request", message: "Thiếu ngay_tra_moi" });
    return;
  }

  const newEndDT = new Date(ngay_tra_moi);
  if (isNaN(newEndDT.getTime())) {
    res.status(400).json({ error: "Bad Request", message: "Ngày trả không hợp lệ" }); return;
  }

  try {
    const [donthue] = await db.select().from(DonThue).where(eq(DonThue.id_don, id)).limit(1);
    if (!donthue) { res.status(404).json({ error: "Not Found" }); return; }

    // Customers can only extend their own orders
    if (user.vai_tro === "khach") {
      if (!user.id_khach || donthue.id_khach !== user.id_khach) {
        res.status(403).json({ error: "Forbidden", message: "Bạn không có quyền gia hạn đơn này" }); return;
      }
    }

    if (donthue.trang_thai !== "dang_thue") {
      res.status(400).json({ error: "Bad Request", message: "Chỉ có thể gia hạn đơn đang thuê" }); return;
    }

    const [chiTiet] = await db.select().from(ChiTietDonThue).where(eq(ChiTietDonThue.id_don, id)).limit(1);
    if (!chiTiet) { res.status(404).json({ error: "Not Found", message: "Không tìm thấy chi tiết đơn" }); return; }

    const oldNgayTra = chiTiet.ngay_tra ?? new Date();
    if (newEndDT <= oldNgayTra) {
      res.status(400).json({ error: "Bad Request", message: "Ngày trả mới phải sau ngày trả hiện tại" }); return;
    }

    // Check overlap for the extended period
    const cancelledStatuses = ["huy", "hoan_tat"];
    const conflicts = await db
      .select({ id_ctdonthue: ChiTietDonThue.id_ctdonthue })
      .from(ChiTietDonThue)
      .innerJoin(DonThue, eq(ChiTietDonThue.id_don, DonThue.id_don))
      .where(and(
        eq(ChiTietDonThue.id_xe, chiTiet.id_xe),
        notInArray(DonThue.trang_thai, cancelledStatuses),
        lt(ChiTietDonThue.ngay_thue, newEndDT),
        gt(ChiTietDonThue.ngay_tra, oldNgayTra),
        ne(ChiTietDonThue.id_don, id),
      ));
    if (conflicts.length > 0) {
      res.status(409).json({ error: "Conflict", message: "Xe đã được đặt trong khoảng thời gian gia hạn này." }); return;
    }

    const [xe] = await db.select().from(Xe).where(eq(Xe.id_xe, chiTiet.id_xe)).limit(1);
    const xeRate = Number(xe?.gia_thue || 0);
    const oldTotal = Number(donthue.tong_gia_thue || 0);
    const extraDays = calculateCharge(oldNgayTra, newEndDT);
    const extraPrice = extraDays * xeRate;
    const newTotal = oldTotal + extraPrice;
    const tienCoc = Number(donthue.tien_coc || 0);

    await db.update(ChiTietDonThue).set({ ngay_tra: newEndDT }).where(eq(ChiTietDonThue.id_ctdonthue, chiTiet.id_ctdonthue));
    await db.update(DonThue).set({ tong_gia_thue: String(newTotal), tong_tien_thue: String(newTotal + tienCoc) }).where(eq(DonThue.id_don, id));

    // Tạo phụ lục ghi nhận gia hạn (HopDong giữ nguyên thông tin gốc)
    const hopDongRow = await db.select().from(HopDong).where(eq(HopDong.id_don, id)).limit(1);
    if (hopDongRow[0]) {
      await db.insert(PhuLuc).values({
        id_hopdong: hopDongRow[0].id_hopdong,
        loai_phu_luc: "gia_han",
        thoi_gian_thue_moi: newEndDT,
        id_xe: chiTiet.id_xe,
        ten_xe: xe?.ten_xe ?? null,
        bien_so: xe?.bien_so ?? null,
        tien_phat_sinh: String(extraPrice),
        trang_thai: "chua_ky",
      });
    }

    const TZ = { timeZone: "Asia/Ho_Chi_Minh" };
    const fmtDT = (d: Date) => `${d.toLocaleDateString("vi-VN", TZ)} ${d.toLocaleTimeString("vi-VN", { ...TZ, hour: "2-digit", minute: "2-digit", hour12: false })}`;
    const fmtM = (n: number) => n.toLocaleString("vi-VN") + "đ";
    const actor = user.ten_tai_khoan || `User#${user.id_taikhoan}`;
    await logHistory(id, "gia_han",
      `${actor} gia hạn: ${fmtDT(oldNgayTra)} → ${fmtDT(newEndDT)} | Thêm ${extraDays} ngày × ${fmtM(xeRate)} = ${fmtM(extraPrice)} | Tổng mới: ${fmtM(newTotal)}`,
      actor
    );
    await taoThongBao({ id_khach: donthue.id_khach, tieu_de: "Gia hạn thành công", noi_dung: `Đơn thuê #${id} đã được gia hạn đến ${fmtDT(newEndDT)}. Phát sinh thêm ${fmtM(extraPrice)}.`, loai: "don_thue", id_lien_ket: id });
    await taoThongBaoAdmin({ loai: "gia_han", tieu_de: "Khách gia hạn thời gian", noi_dung: `Đơn #${id} được gia hạn đến ${fmtDT(newEndDT)}. Phát sinh thêm ${fmtM(extraPrice)}.`, id_don: id, id_khach: donthue.id_khach });

    res.json({
      success: true,
      message: "Gia hạn thành công",
      gia_tinh: newTotal,
      breakdown: { mode: "mo_rong", old_total: oldTotal, extra_days: extraDays, rate: xeRate, extra_price: extraPrice },
    });
  } catch (err: any) {
    req.log.error({ err }, "Gia han error");
    res.status(500).json({ error: "Internal Error", message: err?.message || "Lỗi gia hạn" });
  }
});

// PUT /:id/doi-xe — change vehicle and/or time of an order (price auto-calculated)
router.put("/:id/doi-xe", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  const user = req.user!;
  const { id_xe_moi, ngay_thue, ngay_tra, phu_kien_ids } = req.body;

  if (!id_xe_moi) {
    res.status(400).json({ error: "Bad Request", message: "Thiếu id_xe_moi" });
    return;
  }

  const idXeMoi = parseInt(id_xe_moi);
  const ten = user.ten_tai_khoan || `Staff#${user.id_taikhoan}`;

  try {
    const [donthue] = await db.select().from(DonThue).where(eq(DonThue.id_don, id)).limit(1);
    if (!donthue) { res.status(404).json({ error: "Not Found" }); return; }

    const [chiTiet] = await db.select().from(ChiTietDonThue).where(eq(ChiTietDonThue.id_don, id)).limit(1);
    if (!chiTiet) { res.status(404).json({ error: "Not Found", message: "Không tìm thấy chi tiết đơn" }); return; }

    const oldIdXe = chiTiet.id_xe;
    const oldNgayThue = chiTiet.ngay_thue ?? new Date();
    const oldNgayTra = chiTiet.ngay_tra ?? new Date();
    const oldTotalPrice = Number(donthue.tong_gia_thue || 0);

    // Resolve new times (fall back to existing if not provided)
    const newStartDT = ngay_thue ? new Date(ngay_thue) : oldNgayThue;
    const newEndDT = ngay_tra ? new Date(ngay_tra) : oldNgayTra;

    if (isNaN(newStartDT.getTime()) || isNaN(newEndDT.getTime())) {
      res.status(400).json({ error: "Bad Request", message: "Ngày không hợp lệ" }); return;
    }
    if (newStartDT >= newEndDT) {
      res.status(400).json({ error: "Bad Request", message: "Ngày thuê phải trước ngày trả" }); return;
    }

    const vehicleChanged = oldIdXe !== idXeMoi;
    const timeChanged =
      oldNgayThue.getTime() !== newStartDT.getTime() ||
      oldNgayTra.getTime() !== newEndDT.getTime();

    if (!vehicleChanged && !timeChanged) {
      res.json({ success: true, message: "Không có thay đổi nào", gia_tinh: oldTotalPrice });
      return;
    }

    // Overlap check for new vehicle, excluding current order
    const cancelledStatuses = ["huy", "hoan_tat"];
    const conflicts = await db
      .select({ id_ctdonthue: ChiTietDonThue.id_ctdonthue })
      .from(ChiTietDonThue)
      .innerJoin(DonThue, eq(ChiTietDonThue.id_don, DonThue.id_don))
      .where(and(
        eq(ChiTietDonThue.id_xe, idXeMoi),
        notInArray(DonThue.trang_thai, cancelledStatuses),
        lt(ChiTietDonThue.ngay_thue, newEndDT),
        gt(ChiTietDonThue.ngay_tra, newStartDT),
        ne(ChiTietDonThue.id_don, id),
      ));

    if (conflicts.length > 0) {
      res.status(409).json({ error: "Conflict", message: "Xe đã được đặt trong khoảng thời gian này." });
      return;
    }

    const [newXe] = await db.select().from(Xe).where(eq(Xe.id_xe, idXeMoi)).limit(1);
    if (!newXe) { res.status(404).json({ error: "Not Found", message: "Xe không tồn tại" }); return; }

    const [oldXe] = await db.select().from(Xe).where(eq(Xe.id_xe, oldIdXe)).limit(1);

    const newXeRate = Number(newXe.gia_thue || 0);
    const oldXeRate = Number(oldXe?.gia_thue || newXeRate);

    // ── Determine pricing mode ──────────────────────────────────────────────
    const isActiveLease = donthue.trang_thai === "dang_thue";
    const isExtension =
      !vehicleChanged &&
      newStartDT.getTime() === oldNgayThue.getTime() &&
      newEndDT > oldNgayTra;

    let newTotalPrice: number;
    let breakdown: Record<string, unknown>;

    if (vehicleChanged && ngay_thue) {
      // Split price: old vehicle (original start → swap date) + new vehicle (swap date → end)
      const daysOld = calculateCharge(oldNgayThue, newStartDT);
      const daysNew = calculateCharge(newStartDT, newEndDT);
      const priceOldVehicle = daysOld * oldXeRate;
      const priceNewVehicle = daysNew * newXeRate;
      newTotalPrice = priceOldVehicle + priceNewVehicle;
      breakdown = {
        mode: "doi_xe",
        days_old: daysOld,
        days_new: daysNew,
        old_rate: oldXeRate,
        new_rate: newXeRate,
        price_old_vehicle: priceOldVehicle,
        price_new_vehicle: priceNewVehicle,
      };
    } else if (isExtension) {
      // Extend: add cost of extra time to existing total
      const extraDays = calculateCharge(oldNgayTra, newEndDT);
      const extraPrice = extraDays * newXeRate;
      newTotalPrice = oldTotalPrice + extraPrice;
      breakdown = {
        mode: "mo_rong",
        old_total: oldTotalPrice,
        extra_days: extraDays,
        rate: newXeRate,
        extra_price: extraPrice,
      };
    } else {
      // Full recalculation (pre-rental edit or time reduction)
      const totalDays = calculateCharge(newStartDT, newEndDT);
      newTotalPrice = totalDays * newXeRate;
      breakdown = {
        mode: "sua_tong",
        total_days: totalDays,
        rate: newXeRate,
      };
    }

    // ── Update vehicle statuses if vehicle changed ──────────────────────────
    if (vehicleChanged) {
      const activeStatuses = ["cho_xac_nhan", "cho_ky_hop_dong", "cho_nhan_xe", "dang_thue"];
      if (activeStatuses.includes(donthue.trang_thai)) {
        await db.update(Xe).set({ trang_thai: "san_sang" }).where(eq(Xe.id_xe, oldIdXe));
        const newXeTrangThai = donthue.trang_thai === "dang_thue" ? "dang_thue" : "da_dat";
        await db.update(Xe).set({ trang_thai: newXeTrangThai }).where(eq(Xe.id_xe, idXeMoi));
      }
    }

    // ── Persist changes ────────────────────────────────────────────────────
    const ctUpdatePayload: Record<string, any> = {
      id_xe: idXeMoi,
      ngay_thue: newStartDT,
      ngay_tra: newEndDT,
      gia_thue: String(newXeRate),
    };
    // Save selected accessories for the new vehicle when provided
    if (vehicleChanged && Array.isArray(phu_kien_ids)) {
      ctUpdatePayload.phu_kien_ids = phu_kien_ids;
    }
    await db.update(ChiTietDonThue).set(ctUpdatePayload).where(eq(ChiTietDonThue.id_ctdonthue, chiTiet.id_ctdonthue));

    const tienCocDoi = Number(donthue.tien_coc || 0);
    await db.update(DonThue).set({ tong_gia_thue: String(newTotalPrice), tong_tien_thue: String(newTotalPrice + tienCocDoi) }).where(eq(DonThue.id_don, id));

    // Tạo phụ lục ghi nhận đổi xe (HopDong giữ nguyên thông tin gốc)
    const hopDongDoiRow = await db.select().from(HopDong).where(eq(HopDong.id_don, id)).limit(1);
    if (hopDongDoiRow[0]) {
      const phatSinh = newTotalPrice - oldTotalPrice;
      await db.insert(PhuLuc).values({
        id_hopdong: hopDongDoiRow[0].id_hopdong,
        loai_phu_luc: "doi_xe",
        thoi_gian_thue_moi: newEndDT,
        id_xe: idXeMoi,
        ten_xe: newXe.ten_xe ?? null,
        bien_so: newXe.bien_so ?? null,
        tien_phat_sinh: String(phatSinh),
        trang_thai: "chua_ky",
      });
    }

    // ── Log changes ────────────────────────────────────────────────────────
    const TZ = { timeZone: "Asia/Ho_Chi_Minh" };
    const fmtDT = (d: Date) => `${d.toLocaleDateString("vi-VN", TZ)} ${d.toLocaleTimeString("vi-VN", { ...TZ, hour: "2-digit", minute: "2-digit", hour12: false })}`;
    const fmtMoney = (n: number) => n.toLocaleString("vi-VN") + "đ";

    if (vehicleChanged) {
      const oldName = oldXe ? `${oldXe.ten_xe} (${oldXe.bien_so})` : `#${oldIdXe}`;
      const newName = `${newXe.ten_xe} (${newXe.bien_so})`;
      const modeLabel = breakdown.mode === "doi_xe"
        ? ` | Giá: ${fmtMoney(breakdown.price_old_vehicle as number)} (xe cũ ${breakdown.days_old} ngày) + ${fmtMoney(breakdown.price_new_vehicle as number)} (xe mới ${breakdown.days_new} ngày) = ${fmtMoney(newTotalPrice)}`
        : ` | Giá mới: ${fmtMoney(newTotalPrice)}`;
      await logHistory(id, "doi_xe", `${ten} đổi xe: ${oldName} → ${newName}${modeLabel}`, ten);
    }

    if (timeChanged) {
      const label = breakdown.mode === "mo_rong"
        ? `${ten} gia hạn: ${fmtDT(oldNgayTra)} → ${fmtDT(newEndDT)} | Thêm: ${fmtMoney(breakdown.extra_price as number)} | Tổng mới: ${fmtMoney(newTotalPrice)}`
        : `${ten} cập nhật thời gian: ${fmtDT(oldNgayThue)}–${fmtDT(oldNgayTra)} → ${fmtDT(newStartDT)}–${fmtDT(newEndDT)} | Tổng mới: ${fmtMoney(newTotalPrice)}`;
      await logHistory(id, breakdown.mode === "mo_rong" ? "gia_han" : "cap_nhat_thoi_gian", label, ten);
    }

    if (oldTotalPrice !== newTotalPrice) {
      await logHistory(id, "cap_nhat_gia", `${ten} cập nhật tổng tiền: ${fmtMoney(oldTotalPrice)} → ${fmtMoney(newTotalPrice)} (${breakdown.mode})`, ten);
    }

    if (donthue.id_khach) {
      const parts: string[] = [];
      if (vehicleChanged) parts.push(`đổi sang xe mới`);
      if (timeChanged) parts.push(`cập nhật thời gian thuê`);
      await taoThongBao({ id_khach: donthue.id_khach, tieu_de: `Cập nhật đơn thuê #${id}`, noi_dung: `Nhân viên đã ${parts.join(" và ")}. Tổng tiền mới: ${newTotalPrice.toLocaleString("vi-VN")}đ.`, loai: "don_thue", id_lien_ket: id });
    }
    res.json({ success: true, message: "Đã cập nhật thông tin đơn thuê thành công", gia_tinh: newTotalPrice, breakdown });
  } catch (err: any) {
    req.log.error({ err }, "Doi xe error");
    res.status(500).json({ error: "Internal Error", message: err?.message || "Lỗi cập nhật" });
  }
});

export default router;
