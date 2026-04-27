import { db } from "@workspace/db";
import { DonThue, ChiTietDonThue, Xe, LichSuDonThue, BaoTri, CauHinhBaoTri, XeHold } from "@workspace/db";
import { eq, and, lt, isNotNull, isNull } from "drizzle-orm";
import { logger } from "./logger.js";
import { taoThongBao } from "./thongbao.js";

async function huyDonHetHan(): Promise<void> {
  try {
    const now = new Date();

    const donHetHan = await db
      .select()
      .from(DonThue)
      .where(
        and(
          eq(DonThue.trang_thai, "cho_ky_hop_dong"),
          isNotNull(DonThue.han_ky_hop_dong),
          lt(DonThue.han_ky_hop_dong, now),
        )
      );

    if (donHetHan.length === 0) return;

    logger.info({ count: donHetHan.length }, "Auto-cancelling expired contract deadline orders");

    for (const don of donHetHan) {
      try {
        const chiTiet = await db
          .select()
          .from(ChiTietDonThue)
          .where(eq(ChiTietDonThue.id_don, don.id_don));

        for (const ct of chiTiet) {
          await db.update(Xe).set({ trang_thai: "san_sang" }).where(eq(Xe.id_xe, ct.id_xe));
        }

        await db
          .update(DonThue)
          .set({ trang_thai: "huy" })
          .where(eq(DonThue.id_don, don.id_don));

        await db.insert(LichSuDonThue).values({
          id_don: don.id_don,
          hanh_dong: "huy_don",
          noi_dung: "Đơn thuê tự động hủy do quá hạn ký hợp đồng (24h)",
          nguoi_thuc_hien: "Hệ thống",
        });

        if (don.id_khach) {
          await taoThongBao({
            id_khach: don.id_khach,
            tieu_de: `Đơn thuê #${don.id_don} đã bị hủy tự động`,
            noi_dung: "Đơn thuê đã bị hủy do quá hạn ký hợp đồng (24 giờ kể từ khi được duyệt). Vui lòng đặt lại nếu bạn vẫn có nhu cầu thuê xe.",
            loai: "don_thue",
            id_lien_ket: don.id_don,
          });
        }

        logger.info({ id_don: don.id_don }, "Auto-cancelled order: contract deadline expired");
      } catch (err) {
        logger.error({ err, id_don: don.id_don }, "Failed to auto-cancel order");
      }
    }
  } catch (err) {
    logger.error({ err }, "Auto-cancel scheduler error");
  }
}

// Check time-based (thoi_gian) maintenance thresholds for all vehicles
async function checkThoiGianBaoTri(): Promise<void> {
  try {
    // Get all time-based configs (unit: months)
    const configs = await db.select().from(CauHinhBaoTri)
      .where(eq(CauHinhBaoTri.loai_nguong, "thoi_gian"));

    if (configs.length === 0) return;

    const now = new Date();
    const allXe = await db.select().from(Xe);

    for (const xe of allXe) {
      if (!xe.ngay_bao_tri_gan_nhat) continue;

      for (const cfg of configs) {
        const lastMaint = new Date(xe.ngay_bao_tri_gan_nhat);
        // Add gia_tri months to last maintenance date
        const nextMaintDate = new Date(lastMaint);
        nextMaintDate.setMonth(nextMaintDate.getMonth() + cfg.gia_tri);

        // If next maintenance date is this month or already passed, trigger
        const nextYear = nextMaintDate.getFullYear();
        const nextMonth = nextMaintDate.getMonth();
        const nowYear = now.getFullYear();
        const nowMonth = now.getMonth();

        const isDue = (nowYear > nextYear) || (nowYear === nextYear && nowMonth >= nextMonth);
        if (!isDue) continue;

        // Avoid duplicate: check no pending dinh_ky maintenance already exists for this vehicle
        const existing = await db.select({ id_baotri: BaoTri.id_baotri })
          .from(BaoTri)
          .where(and(
            eq(BaoTri.id_xe, xe.id_xe),
            eq(BaoTri.loai_bao_tri, "dinh_ky"),
            eq(BaoTri.trang_thai, "chua_bat_dau"),
          ))
          .limit(1);

        if (existing.length > 0) continue;

        await db.insert(BaoTri).values({
          id_xe: xe.id_xe,
          id_cauhinh: cfg.id_cauhinh,
          loai_bao_tri: "dinh_ky",
          mo_ta_nguyen_nhan: "Bảo trì định kỳ cho xe",
          trang_thai: "chua_bat_dau",
        });

        logger.info({ id_xe: xe.id_xe, cfg_id: cfg.id_cauhinh, gia_tri: cfg.gia_tri }, "Auto thoi_gian dinh_ky maintenance created");
      }
    }
  } catch (err) {
    logger.error({ err }, "Time-based maintenance scheduler error");
  }
}

async function cleanExpiredHolds(): Promise<void> {
  try {
    const now = new Date();
    const result = await db.delete(XeHold).where(lt(XeHold.expires_at, now));
    const count = (result as any).rowCount ?? (result as any).count ?? 0;
    if (count > 0) {
      logger.info({ count }, "Cleaned up expired XeHold records");
    }
  } catch (err) {
    logger.error({ err }, "Clean expired holds error");
  }
}

const INTERVAL_MS = 2 * 60 * 1000;

export function startScheduler(): void {
  logger.info("Contract deadline scheduler started (every 2 minutes)");
  setInterval(huyDonHetHan, INTERVAL_MS);
  huyDonHetHan();

  setInterval(cleanExpiredHolds, INTERVAL_MS);
  cleanExpiredHolds();

  // Time-based maintenance check runs every hour
  const HOUR_MS = 60 * 60 * 1000;
  setInterval(checkThoiGianBaoTri, HOUR_MS);
  checkThoiGianBaoTri();
}
