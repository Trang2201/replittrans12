import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { Xe, HinhAnh, PhuKien, ChiTietDonThue, DanhGia, DonThue, HopDong, BaoTri, KhachHang, KhuyenMai, KhuyenMaiXe, XeHold } from "@workspace/db";
import { eq, and, gte, lte, ilike, or, sql, lt, gt, notInArray, inArray, isNull, ne } from "drizzle-orm";
import { requireStaff } from "../middlewares/auth.js";

async function getActiveFlashSales() {
  const now = new Date();
  return db.select().from(KhuyenMai).where(
    and(
      eq(KhuyenMai.loai, "flash_sale"),
      eq(KhuyenMai.trang_thai, "hoat_dong"),
      lte(KhuyenMai.ngay_ap_dung, now),
      gte(KhuyenMai.ngay_ket_thuc, now),
    )
  );
}

async function attachFlashSale(xe: any, sales: Awaited<ReturnType<typeof getActiveFlashSales>>, xeIdsMap: Map<number, number[]>) {
  for (const sale of sales) {
    const appliesToThis = sale.ap_dung_tat_ca || (xeIdsMap.get(sale.id_khuyenmai) || []).includes(xe.id_xe);
    if (appliesToThis) {
      const pct = Number(sale.gia_tri);
      const gia_goc = Number(xe.gia_thue);
      const gia_sau_giam = sale.loai_giam === "phan_tram"
        ? Math.round(gia_goc * (1 - pct / 100))
        : Math.max(0, gia_goc - pct);
      return {
        ...xe,
        flash_sale: {
          id_khuyenmai: sale.id_khuyenmai,
          ten_ma: sale.ten_ma,
          loai_giam: sale.loai_giam,
          gia_tri: pct,
          ngay_ket_thuc: sale.ngay_ket_thuc,
        },
        gia_sau_giam,
      };
    }
  }
  return xe;
}

const router: IRouter = Router();

router.get("/meta", async (_req, res) => {
  try {
    const hangXeRows = await db.selectDistinct({ hang_xe: Xe.hang_xe }).from(Xe).where(eq(Xe.hien_thi, true));
    const loaiXeRows = await db.selectDistinct({ loai_xe: Xe.loai_xe }).from(Xe).where(eq(Xe.hien_thi, true));
    res.json({
      hang_xe: hangXeRows.map(r => r.hang_xe).filter(Boolean).sort(),
      loai_xe: loaiXeRows.map(r => r.loai_xe).filter(Boolean).sort(),
    });
  } catch (err) {
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/", async (req, res) => {
  const { trang_thai, gia_thue_min, gia_thue_max, hang_xe, loai_xe, danh_gia_min, ngay_bat_dau, ngay_ket_thuc, search, muc_dich, trong_luong_min, trong_luong_max, cc_min, cc_max, page = "1", limit = "12" } = req.query as Record<string, string>;
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const offset = (pageNum - 1) * limitNum;

  try {
    const conditions = [eq(Xe.hien_thi, true)];
    if (trang_thai) conditions.push(eq(Xe.trang_thai, trang_thai as "san_sang" | "da_dat" | "dang_su_dung" | "dang_bao_tri" | "ngung_hoat_dong"));
    if (hang_xe) conditions.push(ilike(Xe.hang_xe, `%${hang_xe}%`));
    if (loai_xe) conditions.push(eq(Xe.loai_xe, loai_xe as any));
    if (gia_thue_min) conditions.push(gte(Xe.gia_thue, gia_thue_min));
    if (gia_thue_max) conditions.push(lte(Xe.gia_thue, gia_thue_max));
    if (danh_gia_min) {
      const minStar = parseInt(danh_gia_min);
      conditions.push(sql`${Xe.id_xe} IN (
        SELECT cdt.id_xe FROM "ChiTietDonThue" cdt
        INNER JOIN "DanhGia" dg ON dg.id_don = cdt.id_don
        GROUP BY cdt.id_xe
        HAVING avg(dg.so_sao) >= ${minStar}
      )`);
    }
    if (ngay_bat_dau && ngay_ket_thuc) {
      const startDT = new Date(ngay_bat_dau);
      const endDT = new Date(ngay_ket_thuc);
      if (!isNaN(startDT.getTime()) && !isNaN(endDT.getTime())) {
        // Loại trừ xe có đơn thuê chưa hủy / hoàn tất trùng khoảng thời gian
        conditions.push(sql`${Xe.id_xe} NOT IN (
          SELECT cdt.id_xe FROM "ChiTietDonThue" cdt
          INNER JOIN "DonThue" dt ON dt.id_don = cdt.id_don
          WHERE dt.trang_thai NOT IN ('huy', 'hoan_tat')
            AND cdt.ngay_thue < ${endDT.toISOString()}
            AND cdt.ngay_tra > ${startDT.toISOString()}
        )`);
        // Loại trừ xe đang có lịch bảo trì trùng khoảng thời gian
        conditions.push(sql`${Xe.id_xe} NOT IN (
          SELECT bt.id_xe FROM "BaoTri" bt
          WHERE bt.trang_thai IN ('chua_bat_dau', 'dang_thuc_hien')
            AND bt.ngay_bat_dau < ${endDT.toISOString()}
            AND bt.ngay_ket_thuc > ${startDT.toISOString()}
        )`);
      }
    }
    if (search) conditions.push(or(ilike(Xe.ten_xe, `%${search}%`), ilike(Xe.hang_xe, `%${search}%`), ilike(Xe.bien_so, `%${search}%`))!);
    if (muc_dich) conditions.push(eq(Xe.muc_dich, muc_dich as any));
    if (trong_luong_min) conditions.push(gte(Xe.trong_luong, parseInt(trong_luong_min)));
    if (trong_luong_max) conditions.push(lte(Xe.trong_luong, parseInt(trong_luong_max)));
    if (cc_min) conditions.push(gte(Xe.dung_tich_cc, parseInt(cc_min)));
    if (cc_max) conditions.push(lte(Xe.dung_tich_cc, parseInt(cc_max)));

    const whereClause = and(...conditions);
    const allXe = await db.select().from(Xe).where(whereClause).limit(limitNum).offset(offset);
    const totalResult = await db.select({ count: sql<number>`count(*)` }).from(Xe).where(whereClause);
    const total = Number(totalResult[0]?.count || 0);

    const activeSales = await getActiveFlashSales();
    const xeIdsMap = new Map<number, number[]>();
    for (const sale of activeSales) {
      if (!sale.ap_dung_tat_ca) {
        const rows = await db.select({ id_xe: KhuyenMaiXe.id_xe }).from(KhuyenMaiXe).where(eq(KhuyenMaiXe.id_khuyenmai, sale.id_khuyenmai));
        xeIdsMap.set(sale.id_khuyenmai, rows.map(r => r.id_xe));
      }
    }

    const xeWithImages = await Promise.all(allXe.map(async (xe) => {
      const images = await db.select().from(HinhAnh).where(and(eq(HinhAnh.id_xe, xe.id_xe), isNull(HinhAnh.id_phukien)));
      const soLuotThue = await db.select({ count: sql<number>`count(*)` }).from(ChiTietDonThue).where(eq(ChiTietDonThue.id_xe, xe.id_xe));
      const avgDanhGia = await db.select({ avg: sql<number>`avg(${DanhGia.so_sao})` })
        .from(DanhGia)
        .innerJoin(ChiTietDonThue, eq(ChiTietDonThue.id_don, DanhGia.id_don))
        .where(eq(ChiTietDonThue.id_xe, xe.id_xe));

      const base = {
        ...xe,
        gia_thue: Number(xe.gia_thue),
        hinh_anh: images.map(i => i.url),
        anh_chinh: images.find(i => i.la_anh_chinh)?.url || images[0]?.url || null,
        danh_gia_avg: avgDanhGia[0]?.avg ? Math.round(Number(avgDanhGia[0].avg) * 10) / 10 : null,
        so_luot_thue: Number(soLuotThue[0]?.count || 0),
      };
      return attachFlashSale(base, activeSales, xeIdsMap);
    }));

    res.json({ data: xeWithImages, total, page: pageNum, limit: limitNum, total_pages: Math.ceil(total / limitNum) });
  } catch (err) {
    req.log.error({ err }, "List xe error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/all", requireStaff, async (req, res) => {
  const { trang_thai, search, page = "1", limit = "12" } = req.query as Record<string, string>;
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const offset = (pageNum - 1) * limitNum;

  try {
    const conditions: any[] = [];
    if (trang_thai) conditions.push(eq(Xe.trang_thai, trang_thai as "san_sang" | "da_dat" | "dang_su_dung" | "dang_bao_tri" | "ngung_hoat_dong"));
    if (search) conditions.push(or(ilike(Xe.ten_xe, `%${search}%`), ilike(Xe.hang_xe, `%${search}%`), ilike(Xe.bien_so, `%${search}%`))!);

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const allXe = await db.select().from(Xe).where(whereClause).limit(limitNum).offset(offset);
    const totalResult = await db.select({ count: sql<number>`count(*)` }).from(Xe).where(whereClause);
    const total = Number(totalResult[0]?.count || 0);

    const xeWithImages = await Promise.all(allXe.map(async (xe) => {
      const images = await db.select().from(HinhAnh).where(and(eq(HinhAnh.id_xe, xe.id_xe), isNull(HinhAnh.id_phukien)));
      return { ...xe, gia_thue: Number(xe.gia_thue), hinh_anh: images.map(i => i.url), anh_chinh: images.find(i => i.la_anh_chinh)?.url || images[0]?.url || null };
    }));

    res.json({ data: xeWithImages, total, page: pageNum, limit: limitNum, total_pages: Math.ceil(total / limitNum) });
  } catch (err) {
    req.log.error({ err }, "List all xe error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/booked", async (req, res) => {
  const { ngay_thue, ngay_tra, exclude_hold_id } = req.query as Record<string, string>;
  if (!ngay_thue || !ngay_tra) {
    res.status(400).json({ error: "Bad Request", message: "Thiếu ngày thuê hoặc ngày trả" }); return;
  }
  const startDT = new Date(ngay_thue);
  const endDT = new Date(ngay_tra);
  if (isNaN(startDT.getTime()) || isNaN(endDT.getTime())) {
    res.status(400).json({ error: "Bad Request", message: "Ngày không hợp lệ" }); return;
  }
  try {
    const now = new Date();
    const cancelledStatuses: string[] = ["huy", "hoan_tat"];
    const conflicts = await db
      .select({ id_xe: ChiTietDonThue.id_xe })
      .from(ChiTietDonThue)
      .innerJoin(DonThue, eq(ChiTietDonThue.id_don, DonThue.id_don))
      .where(
        and(
          notInArray(DonThue.trang_thai, cancelledStatuses),
          lt(ChiTietDonThue.ngay_thue, endDT),
          gt(ChiTietDonThue.ngay_tra, startDT),
        )
      );
    const excludeId = exclude_hold_id ? parseInt(exclude_hold_id) : null;
    const holdConflictWhere = excludeId && !isNaN(excludeId)
      ? and(gt(XeHold.expires_at, now), lt(XeHold.ngay_thue, endDT), gt(XeHold.ngay_tra, startDT), ne(XeHold.id_hold, excludeId))
      : and(gt(XeHold.expires_at, now), lt(XeHold.ngay_thue, endDT), gt(XeHold.ngay_tra, startDT));
    const holdConflicts = await db.select({ id_xe: XeHold.id_xe }).from(XeHold).where(holdConflictWhere);
    const booked_ids = [...new Set([...conflicts.map(c => c.id_xe), ...holdConflicts.map(h => h.id_xe)])];
    res.json({ booked_ids });
  } catch (err) {
    req.log.error({ err }, "Check booked xe error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/booked-ranges", async (req, res) => {
  const { vehicleIds } = req.query as Record<string, string>;
  if (!vehicleIds) { res.json({ ranges: [] }); return; }
  const ids = String(vehicleIds).split(",").map(id => parseInt(id.trim())).filter(id => !isNaN(id) && id > 0);
  if (ids.length === 0) { res.json({ ranges: [] }); return; }
  try {
    const cancelledStatuses = ["huy", "hoan_tat"];
    const ranges = await db
      .select({
        id_xe: ChiTietDonThue.id_xe,
        ngay_thue: ChiTietDonThue.ngay_thue,
        ngay_tra: ChiTietDonThue.ngay_tra,
        id_don: ChiTietDonThue.id_don,
      })
      .from(ChiTietDonThue)
      .innerJoin(DonThue, eq(ChiTietDonThue.id_don, DonThue.id_don))
      .where(and(
        inArray(ChiTietDonThue.id_xe, ids),
        notInArray(DonThue.trang_thai, cancelledStatuses),
      ))
      .orderBy(ChiTietDonThue.ngay_thue);
    res.json({ ranges });
  } catch (err) {
    req.log.error({ err }, "Booked ranges error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/:id/availability", async (req, res) => {
  const id = parseInt(req.params.id);
  const { ngay_thue, ngay_tra, exclude_hold_id } = req.query as Record<string, string>;
  if (!ngay_thue || !ngay_tra) {
    res.status(400).json({ error: "Bad Request", message: "Thiếu ngày thuê hoặc ngày trả" }); return;
  }
  const startDT = new Date(ngay_thue);
  const endDT = new Date(ngay_tra);
  if (isNaN(startDT.getTime()) || isNaN(endDT.getTime())) {
    res.status(400).json({ error: "Bad Request", message: "Ngày không hợp lệ" }); return;
  }
  try {
    const now = new Date();
    const cancelledStatuses: string[] = ["huy", "hoan_tat"];
    const orderConflicts = await db
      .select({ id_ctdonthue: ChiTietDonThue.id_ctdonthue })
      .from(ChiTietDonThue)
      .innerJoin(DonThue, eq(ChiTietDonThue.id_don, DonThue.id_don))
      .where(and(
        eq(ChiTietDonThue.id_xe, id),
        notInArray(DonThue.trang_thai, cancelledStatuses),
        lt(ChiTietDonThue.ngay_thue, endDT),
        gt(ChiTietDonThue.ngay_tra, startDT),
      ));

    const maintenanceConflicts = await db
      .select({ id_baotri: BaoTri.id_baotri })
      .from(BaoTri)
      .where(and(
        eq(BaoTri.id_xe, id),
        notInArray(BaoTri.trang_thai, ["huy", "hoan_thanh"]),
        lt(sql`${BaoTri.ngay_bat_dau}::timestamp`, endDT),
        gt(sql`${BaoTri.ngay_ket_thuc}::timestamp`, startDT),
      ));

    const excludeId = exclude_hold_id ? parseInt(exclude_hold_id) : null;
    const holdWhere = excludeId && !isNaN(excludeId)
      ? and(eq(XeHold.id_xe, id), gt(XeHold.expires_at, now), lt(XeHold.ngay_thue, endDT), gt(XeHold.ngay_tra, startDT), ne(XeHold.id_hold, excludeId))
      : and(eq(XeHold.id_xe, id), gt(XeHold.expires_at, now), lt(XeHold.ngay_thue, endDT), gt(XeHold.ngay_tra, startDT));
    const holdConflicts = await db.select({ id_hold: XeHold.id_hold }).from(XeHold).where(holdWhere);

    const conflicts = orderConflicts.length + maintenanceConflicts.length + holdConflicts.length;
    res.json({ available: conflicts === 0, conflicts });
  } catch (err) {
    req.log.error({ err }, "Check xe availability error");
    res.status(500).json({ error: "Internal Error" });
  }
});

const HOLD_MINUTES = 30;

router.post("/hold", async (req, res) => {
  const { id_xe, ngay_thue, ngay_tra, session_token, id_khach } = req.body;
  if (!id_xe || !ngay_thue || !ngay_tra || !session_token) {
    res.status(400).json({ error: "Bad Request", message: "Thiếu thông tin giữ chỗ" }); return;
  }
  const startDT = new Date(ngay_thue);
  const endDT = new Date(ngay_tra);
  if (isNaN(startDT.getTime()) || isNaN(endDT.getTime()) || startDT >= endDT) {
    res.status(400).json({ error: "Bad Request", message: "Ngày thuê/trả không hợp lệ" }); return;
  }
  const idXe = parseInt(id_xe);
  if (isNaN(idXe)) { res.status(400).json({ error: "Bad Request", message: "id_xe không hợp lệ" }); return; }

  try {
    const now = new Date();
    const cancelledStatuses = ["huy", "hoan_tat"];

    const orderConflicts = await db
      .select({ id_ctdonthue: ChiTietDonThue.id_ctdonthue })
      .from(ChiTietDonThue)
      .innerJoin(DonThue, eq(ChiTietDonThue.id_don, DonThue.id_don))
      .where(and(
        eq(ChiTietDonThue.id_xe, idXe),
        notInArray(DonThue.trang_thai, cancelledStatuses),
        lt(ChiTietDonThue.ngay_thue, endDT),
        gt(ChiTietDonThue.ngay_tra, startDT),
      ));
    if (orderConflicts.length > 0) {
      res.status(409).json({ error: "Conflict", message: "Xe đã được đặt trong khoảng thời gian này" }); return;
    }

    const holdConflicts = await db.select({ id_hold: XeHold.id_hold }).from(XeHold)
      .where(and(
        eq(XeHold.id_xe, idXe),
        gt(XeHold.expires_at, now),
        lt(XeHold.ngay_thue, endDT),
        gt(XeHold.ngay_tra, startDT),
      ));
    if (holdConflicts.length > 0) {
      res.status(409).json({ error: "HoldConflict", message: "Xe đang được người khác giữ chỗ trong khoảng thời gian này. Vui lòng thử lại sau ít phút hoặc chọn ngày khác." }); return;
    }

    const maintenanceConflicts = await db.select({ id_baotri: BaoTri.id_baotri }).from(BaoTri)
      .where(and(
        eq(BaoTri.id_xe, idXe),
        notInArray(BaoTri.trang_thai, ["huy", "hoan_thanh"]),
        lt(sql`${BaoTri.ngay_bat_dau}::timestamp`, endDT),
        gt(sql`${BaoTri.ngay_ket_thuc}::timestamp`, startDT),
      ));
    if (maintenanceConflicts.length > 0) {
      res.status(409).json({ error: "Conflict", message: "Xe đang trong lịch bảo trì trong khoảng thời gian này" }); return;
    }

    const expiresAt = new Date(now.getTime() + HOLD_MINUTES * 60 * 1000);
    const [hold] = await db.insert(XeHold).values({
      id_xe: idXe,
      ngay_thue: startDT,
      ngay_tra: endDT,
      session_token: String(session_token).slice(0, 100),
      expires_at: expiresAt,
      id_khach: id_khach ? parseInt(id_khach) || null : null,
    }).returning();

    res.json({ id_hold: hold.id_hold, expires_at: hold.expires_at, hold_minutes: HOLD_MINUTES });
  } catch (err) {
    req.log.error({ err }, "Create hold error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.delete("/hold/:hold_id", async (req, res) => {
  const holdId = parseInt(req.params.hold_id);
  const { session_token } = req.body;
  if (isNaN(holdId)) { res.status(400).json({ error: "Bad Request" }); return; }
  try {
    await db.delete(XeHold).where(
      session_token
        ? and(eq(XeHold.id_hold, holdId), eq(XeHold.session_token, String(session_token)))
        : eq(XeHold.id_hold, holdId)
    );
    res.json({ success: true });
  } catch (err) {
    req.log.error({ err }, "Delete hold error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/:id/blocked-dates", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Bad Request" }); return; }
  try {
    const toISO = (d: string | Date | null | undefined): string => {
      if (!d) return "";
      const date = typeof d === "string" ? new Date(d) : d;
      return isNaN(date.getTime()) ? "" : date.toISOString();
    };

    const orderRanges = await db
      .select({ ngay_thue: ChiTietDonThue.ngay_thue, ngay_tra: ChiTietDonThue.ngay_tra })
      .from(ChiTietDonThue)
      .innerJoin(DonThue, eq(ChiTietDonThue.id_don, DonThue.id_don))
      .where(and(
        eq(ChiTietDonThue.id_xe, id),
        notInArray(DonThue.trang_thai, ["huy"]),
      ));

    const contractRanges = await db
      .select({ ngay_thue: HopDong.ngay_thue, ngay_tra: HopDong.ngay_tra })
      .from(HopDong)
      .innerJoin(ChiTietDonThue, eq(ChiTietDonThue.id_don, HopDong.id_don))
      .where(and(
        eq(ChiTietDonThue.id_xe, id),
        notInArray(HopDong.trang_thai, ["da_hoan_thanh"] as any),
      ));

    const maintenanceRanges = await db
      .select({ ngay_bat_dau: BaoTri.ngay_bat_dau, ngay_ket_thuc: BaoTri.ngay_ket_thuc })
      .from(BaoTri)
      .where(and(
        eq(BaoTri.id_xe, id),
        notInArray(BaoTri.trang_thai, ["huy", "hoan_thanh"]),
      ));

    const blocked: { start: string; end: string }[] = [];

    for (const r of orderRanges) {
      const s = toISO(r.ngay_thue);
      const e = toISO(r.ngay_tra);
      if (s && e) blocked.push({ start: s, end: e });
    }

    for (const r of contractRanges) {
      const s = toISO(r.ngay_thue);
      const e = toISO(r.ngay_tra);
      if (s && e) blocked.push({ start: s, end: e });
    }

    for (const m of maintenanceRanges) {
      const s = toISO(m.ngay_bat_dau);
      const e = toISO(m.ngay_ket_thuc);
      if (s && e) blocked.push({ start: s, end: e });
    }

    res.json({ blocked });
  } catch (err) {
    req.log.error({ err }, "Get xe blocked dates error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    const [xe] = await db.select().from(Xe).where(eq(Xe.id_xe, id)).limit(1);
    if (!xe) { res.status(404).json({ error: "Not Found", message: "Xe không tồn tại" }); return; }

    const images = await db.select().from(HinhAnh).where(and(eq(HinhAnh.id_xe, id), isNull(HinhAnh.id_phukien)));
    const phuKien = await db.select().from(PhuKien).where(eq(PhuKien.id_xe, id));

    const activeSales = await getActiveFlashSales();
    const xeIdsMap = new Map<number, number[]>();
    for (const sale of activeSales) {
      if (!sale.ap_dung_tat_ca) {
        const rows = await db.select({ id_xe: KhuyenMaiXe.id_xe }).from(KhuyenMaiXe).where(eq(KhuyenMaiXe.id_khuyenmai, sale.id_khuyenmai));
        xeIdsMap.set(sale.id_khuyenmai, rows.map(r => r.id_xe));
      }
    }

    const base = {
      ...xe,
      gia_thue: Number(xe.gia_thue),
      hinh_anh: images.map(i => i.url),
      anh_chinh: images.find(i => i.la_anh_chinh)?.url || images[0]?.url || null,
      phu_kien: phuKien,
    };
    const result = await attachFlashSale(base, activeSales, xeIdsMap);
    res.json(result);
  } catch (err) {
    req.log.error({ err }, "Get xe error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/:id/calendar", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    const bookings = await db
      .select({
        id: ChiTietDonThue.id_ctdonthue,
        id_don: ChiTietDonThue.id_don,
        ngay_thue: ChiTietDonThue.ngay_thue,
        ngay_tra: ChiTietDonThue.ngay_tra,
        trang_thai: DonThue.trang_thai,
        ten_khach: KhachHang.ten,
        sdt_khach: KhachHang.sdt,
      })
      .from(ChiTietDonThue)
      .innerJoin(DonThue, eq(ChiTietDonThue.id_don, DonThue.id_don))
      .innerJoin(KhachHang, eq(DonThue.id_khach, KhachHang.id_khach))
      .where(and(eq(ChiTietDonThue.id_xe, id), notInArray(DonThue.trang_thai, ["huy"])));

    const contracts = await db
      .select({
        id: HopDong.id_hopdong,
        id_don: HopDong.id_don,
        ngay_thue: HopDong.ngay_thue,
        ngay_tra: HopDong.ngay_tra,
        trang_thai: HopDong.trang_thai,
      })
      .from(HopDong)
      .innerJoin(ChiTietDonThue, eq(ChiTietDonThue.id_don, HopDong.id_don))
      .where(and(eq(ChiTietDonThue.id_xe, id), notInArray(HopDong.trang_thai, ["da_hoan_thanh"] as any)));

    const maintenance = await db
      .select()
      .from(BaoTri)
      .where(and(eq(BaoTri.id_xe, id), notInArray(BaoTri.trang_thai, ["huy"])));

    res.json({
      bookings: bookings.map(b => ({
        ...b,
        ma_don: `DH${String(b.id_don).padStart(5, "0")}`,
        loai: "dat_xe",
      })),
      contracts: contracts.map(c => ({
        ...c,
        ma_don: `HD${String(c.id).padStart(5, "0")}`,
        loai: "hop_dong",
      })),
      maintenance: maintenance.map(m => ({ ...m, loai: "bao_tri" })),
    });
  } catch (err) {
    req.log.error({ err }, "Get xe calendar error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/", requireStaff, async (req, res) => {
  const { bien_so, hang_xe, ten_xe, loai_xe, gia_thue, mo_ta, giay_to_xe, mau_xe, nam_san_xuat } = req.body;
  if (!bien_so || !hang_xe || !ten_xe || !gia_thue) {
    res.status(400).json({ error: "Bad Request", message: "Thiếu thông tin bắt buộc" });
    return;
  }
  try {
    const [xe] = await db.insert(Xe).values({
      bien_so, hang_xe, ten_xe, loai_xe,
      gia_thue: gia_thue.toString(),
      mo_ta, giay_to_xe,
      mau_xe: mau_xe || null,
      nam_san_xuat: nam_san_xuat ? parseInt(nam_san_xuat) : null,
    }).returning();
    res.status(201).json({ ...xe, gia_thue: Number(xe.gia_thue), hinh_anh: [] });
  } catch (err) {
    req.log.error({ err }, "Create xe error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.put("/:id", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  const { hang_xe, ten_xe, loai_xe, gia_thue, trang_thai, mo_ta, hien_thi, giay_to_xe, mau_xe, nam_san_xuat } = req.body;
  try {
    const updateData: Record<string, unknown> = {};
    if (hang_xe !== undefined) updateData.hang_xe = hang_xe;
    if (ten_xe !== undefined) updateData.ten_xe = ten_xe;
    if (loai_xe !== undefined) updateData.loai_xe = loai_xe;
    if (gia_thue !== undefined) updateData.gia_thue = gia_thue.toString();
    if (trang_thai !== undefined) updateData.trang_thai = trang_thai;
    if (mo_ta !== undefined) updateData.mo_ta = mo_ta;
    if (hien_thi !== undefined) updateData.hien_thi = hien_thi;
    if (giay_to_xe !== undefined) updateData.giay_to_xe = giay_to_xe;
    if (mau_xe !== undefined) updateData.mau_xe = mau_xe;
    if (nam_san_xuat !== undefined) updateData.nam_san_xuat = nam_san_xuat ? parseInt(nam_san_xuat) : null;

    const [xe] = await db.update(Xe).set(updateData).where(eq(Xe.id_xe, id)).returning();
    if (!xe) { res.status(404).json({ error: "Not Found" }); return; }
    res.json({ ...xe, gia_thue: Number(xe.gia_thue), hinh_anh: [] });
  } catch (err) {
    req.log.error({ err }, "Update xe error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.delete("/:id", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    await db.update(Xe).set({ trang_thai: "ngung_hoat_dong", hien_thi: false }).where(eq(Xe.id_xe, id));
    res.json({ message: "Đã ngừng hoạt động xe" });
  } catch (err) {
    req.log.error({ err }, "Delete xe error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/:id/hinhanh", requireStaff, async (req, res) => {
  const id_xe = parseInt(req.params.id);
  const { url, thu_tu, la_anh_chinh } = req.body;
  if (!url) { res.status(400).json({ error: "Bad Request" }); return; }
  try {
    if (la_anh_chinh) {
      await db.update(HinhAnh).set({ la_anh_chinh: false }).where(and(eq(HinhAnh.id_xe, id_xe), isNull(HinhAnh.id_phukien)));
    }
    const [anh] = await db.insert(HinhAnh).values({ id_xe, url, thu_tu: thu_tu || 0, la_anh_chinh: !!la_anh_chinh }).returning();
    res.status(201).json(anh);
  } catch (err) {
    req.log.error({ err }, "Add hinh anh error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.delete("/:id_xe/hinhanh/:id_anh", requireStaff, async (req, res) => {
  const id_anh = parseInt(req.params.id_anh);
  try {
    await db.delete(HinhAnh).where(eq(HinhAnh.id_anh, id_anh));
    res.json({ message: "Đã xóa hình ảnh" });
  } catch (err) {
    req.log.error({ err }, "Delete hinh anh error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.put("/:id_xe/hinhanh/:id_anh/anh-chinh", requireStaff, async (req, res) => {
  const id_xe = parseInt(req.params.id_xe);
  const id_anh = parseInt(req.params.id_anh);
  try {
    await db.update(HinhAnh).set({ la_anh_chinh: false }).where(and(eq(HinhAnh.id_xe, id_xe), isNull(HinhAnh.id_phukien)));
    const [anh] = await db.update(HinhAnh).set({ la_anh_chinh: true }).where(eq(HinhAnh.id_anh, id_anh)).returning();
    if (!anh) { res.status(404).json({ error: "Not Found" }); return; }
    res.json(anh);
  } catch (err) {
    req.log.error({ err }, "Set anh chinh error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/:id/hinhanh", requireStaff, async (req, res) => {
  const id_xe = parseInt(req.params.id);
  try {
    const images = await db.select().from(HinhAnh).where(and(eq(HinhAnh.id_xe, id_xe), isNull(HinhAnh.id_phukien))).orderBy(HinhAnh.thu_tu);
    res.json({ data: images });
  } catch (err) {
    req.log.error({ err }, "Get hinh anh error");
    res.status(500).json({ error: "Internal Error" });
  }
});

export default router;
