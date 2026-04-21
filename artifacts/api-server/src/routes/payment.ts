import { Router, type IRouter } from "express";
import PayOS from "@payos/node";
import { db } from "@workspace/db";
import { HoaDon, HopDong, DonThue, KhachHang } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth.js";
import { taoThongBao } from "../lib/thongbao.js";
import { taoThongBaoAdmin } from "../lib/thongbaoadmin.js";
import { emailThanhToanThanhCong } from "../lib/email.js";

const router: IRouter = Router();

function getPayOS() {
  const clientId = process.env.PAYOS_CLIENT_ID;
  const apiKey = process.env.PAYOS_API_KEY;
  const checksumKey = process.env.PAYOS_CHECKSUM_KEY;
  if (!clientId || !apiKey || !checksumKey) {
    throw new Error("PayOS credentials not configured");
  }
  return new PayOS(clientId, apiKey, checksumKey);
}

function fmtDon(id: number) {
  return "DH" + String(id).padStart(5, "0");
}

// POST /api/payment/create-link
router.post("/create-link", requireAuth, async (req, res) => {
  const { id_hopdong, id_hoadon } = req.body;
  if (!id_hopdong && !id_hoadon) {
    res.status(400).json({ error: "Bad Request", message: "Thiếu id_hopdong hoặc id_hoadon" });
    return;
  }
  try {
    const payos = getPayOS();

    let hopDong: any;
    let hoaDon: any;

    if (id_hoadon) {
      // Direct invoice payment (e.g. additional payment after settlement)
      [hoaDon] = await db.select().from(HoaDon).where(eq(HoaDon.id_hoadon, Number(id_hoadon))).limit(1);
      if (!hoaDon) {
        res.status(404).json({ error: "Not Found", message: "Hóa đơn không tồn tại" });
        return;
      }
      [hopDong] = await db.select().from(HopDong).where(eq(HopDong.id_hopdong, hoaDon.id_hopdong)).limit(1);
    } else {
      [hopDong] = await db
        .select()
        .from(HopDong)
        .where(eq(HopDong.id_hopdong, Number(id_hopdong)))
        .limit(1);
      if (!hopDong) {
        res.status(404).json({ error: "Not Found", message: "Hợp đồng không tồn tại" });
        return;
      }

      [hoaDon] = await db
        .select()
        .from(HoaDon)
        .where(eq(HoaDon.id_hopdong, Number(id_hopdong)))
        .limit(1);

      if (!hoaDon) {
        const tien_coc = hopDong.tien_coc ?? "0";
        [hoaDon] = await db
          .insert(HoaDon)
          .values({
            id_hopdong: Number(id_hopdong),
            tong_tien: tien_coc,
            loai: "tien_coc",
            loai_thanh_toan: "online",
            trang_thai: "cho_thanh_toan",
          })
          .returning();
      }
    }

    if (!hopDong) {
      res.status(404).json({ error: "Not Found", message: "Hợp đồng không tồn tại" });
      return;
    }

    if (hoaDon.trang_thai === "da_thanh_toan") {
      res.status(400).json({ error: "Bad Request", message: "Hóa đơn đã được thanh toán" });
      return;
    }

    const host = `${req.protocol}://${req.get("host")}`;

    const returnUrl = `${host}/don-thue/${hopDong.id_don}`;
    const cancelUrl = `${host}/don-thue/${hopDong.id_don}`;

    // Check if PayOS already has a link for this orderCode
    try {
      const existing = await payos.getPaymentLinkInformation(hoaDon.id_hoadon);
      if (existing) {
        if (existing.status === "PENDING" && existing.checkoutUrl) {
          // Reuse existing pending link
          res.json({ checkoutUrl: existing.checkoutUrl });
          return;
        }
        if (existing.status === "PAID") {
          await db.update(HoaDon).set({ trang_thai: "da_thanh_toan" }).where(eq(HoaDon.id_hoadon, hoaDon.id_hoadon));
          res.status(400).json({ error: "Bad Request", message: "Hóa đơn đã được thanh toán" });
          return;
        }
        // CANCELLED / EXPIRED — create a fresh HoaDon so we get a new orderCode
        const [newHD] = await db.insert(HoaDon).values({
          id_hopdong: hoaDon.id_hopdong,
          tong_tien: hoaDon.tong_tien,
          loai: hoaDon.loai as any,
          loai_thanh_toan: "online",
          trang_thai: "cho_thanh_toan",
        }).returning();
        hoaDon = newHD;
      }
    } catch {
      // PayOS has no link for this orderCode yet — proceed normally
    }

    const amount = Math.round(Number(hoaDon.tong_tien));
    const description = `Dat coc ${fmtDon(hopDong.id_don)}`;

    const paymentData = await payos.createPaymentLink({
      orderCode: hoaDon.id_hoadon,
      amount,
      description,
      returnUrl,
      cancelUrl,
    });

    res.json(paymentData);
  } catch (err: any) {
    req.log.error({ err }, "Payment create-link error");
    res.status(500).json({ error: "Internal Error", message: err.message });
  }
});

// POST /api/payment/verify/:orderCode — Frontend gọi sau khi redirect về từ PayOS
router.post("/verify/:orderCode", requireAuth, async (req, res) => {
  const orderCode = Number(req.params.orderCode);
  if (!orderCode) {
    res.status(400).json({ error: "Bad Request", message: "Thiếu orderCode" });
    return;
  }
  try {
    const payos = getPayOS();
    const info = await payos.getPaymentLinkInformation(orderCode);

    if (!info || info.status !== "PAID") {
      res.json({ paid: false, status: info?.status || "UNKNOWN" });
      return;
    }

    const [hoaDon] = await db
      .select()
      .from(HoaDon)
      .where(eq(HoaDon.id_hoadon, orderCode))
      .limit(1);

    if (!hoaDon) {
      res.json({ paid: true, updated: false });
      return;
    }

    if (hoaDon.trang_thai === "da_thanh_toan") {
      res.json({ paid: true, updated: false, already: true });
      return;
    }

    await db
      .update(HoaDon)
      .set({ trang_thai: "da_thanh_toan", loai_thanh_toan: "online" })
      .where(eq(HoaDon.id_hoadon, hoaDon.id_hoadon));

    const [hopDong] = await db
      .select()
      .from(HopDong)
      .where(eq(HopDong.id_hopdong, hoaDon.id_hopdong))
      .limit(1);

    const isDepositPayment = hoaDon.loai === "tien_coc";

    if (hopDong) {
      const tienFmt = Number(hoaDon.tong_tien).toLocaleString("vi-VN") + "đ";

      if (isDepositPayment) {
        // Deposit payment — advance order to "cho_nhan_xe"
        const [donThue] = await db
          .update(DonThue)
          .set({ trang_thai: "cho_nhan_xe" })
          .where(eq(DonThue.id_don, hopDong.id_don))
          .returning({ id_khach: DonThue.id_khach, id_don: DonThue.id_don });

        if (donThue) {
          await taoThongBao({
            id_khach: donThue.id_khach,
            tieu_de: "Đặt cọc thành công",
            noi_dung: `Đặt cọc ${tienFmt} thành công qua PayOS. Vui lòng đến nhận xe theo lịch hẹn.`,
            loai: "dat_coc",
            id_lien_ket: hopDong.id_don,
          });
          await taoThongBaoAdmin({
            loai: "dat_coc",
            tieu_de: "Khách vừa đặt cọc qua PayOS",
            noi_dung: `Đặt cọc ${tienFmt} cho đơn #${hopDong.id_don} thành công qua PayOS.`,
            id_don: hopDong.id_don,
            id_khach: donThue.id_khach,
          });
          if (donThue.id_khach) {
            const [kh] = await db.select().from(KhachHang).where(eq(KhachHang.id_khach, donThue.id_khach)).limit(1);
            if (kh?.email) {
              emailThanhToanThanhCong({
                email: kh.email,
                ten: kh.ten ?? "Quý khách",
                id_don: hopDong.id_don,
                so_tien: Number(hoaDon.tong_tien),
                loai: hoaDon.loai ?? "tien_coc",
              }).catch(() => {});
            }
          }
        }
      } else {
        // Additional payment (thanh_toan) — do NOT change order status, just notify
        const [don] = await db.select({ id_khach: DonThue.id_khach }).from(DonThue).where(eq(DonThue.id_don, hopDong.id_don)).limit(1);
        if (don) {
          await taoThongBao({
            id_khach: don.id_khach,
            tieu_de: "Thanh toán thêm thành công",
            noi_dung: `Thanh toán ${tienFmt} thành công qua PayOS cho đơn #${hopDong.id_don}.`,
            loai: "don_thue",
            id_lien_ket: hopDong.id_don,
          });
          await taoThongBaoAdmin({
            loai: "thanh_toan",
            tieu_de: "Khách vừa thanh toán thêm qua PayOS",
            noi_dung: `Khách thanh toán thêm ${tienFmt} cho đơn #${hopDong.id_don} thành công qua PayOS.`,
            id_don: hopDong.id_don,
            id_khach: don.id_khach,
          });
        }
      }
    }

    res.json({ paid: true, updated: true, loai: hoaDon.loai });
  } catch (err: any) {
    req.log.error({ err }, "Payment verify error");
    res.status(500).json({ error: "Internal Error", message: err.message });
  }
});

// POST /api/payment/webhook — PayOS gọi khi thanh toán xong
router.post("/webhook", async (req, res) => {
  try {
    const payos = getPayOS();
    const webhookData = payos.verifyPaymentWebhookData(req.body);

    if (!webhookData || webhookData.code !== "00") {
      res.json({ success: true });
      return;
    }

    const orderCode = Number(webhookData.orderCode);

    const [hoaDon] = await db
      .select()
      .from(HoaDon)
      .where(eq(HoaDon.id_hoadon, orderCode))
      .limit(1);

    if (!hoaDon) {
      res.json({ success: true });
      return;
    }

    if (hoaDon.trang_thai === "da_thanh_toan") {
      res.json({ success: true });
      return;
    }

    await db
      .update(HoaDon)
      .set({ trang_thai: "da_thanh_toan", loai_thanh_toan: "online" })
      .where(eq(HoaDon.id_hoadon, hoaDon.id_hoadon));

    const [hopDong] = await db
      .select()
      .from(HopDong)
      .where(eq(HopDong.id_hopdong, hoaDon.id_hopdong))
      .limit(1);

    if (hopDong) {
      const [donThue] = await db
        .update(DonThue)
        .set({ trang_thai: "cho_nhan_xe" })
        .where(eq(DonThue.id_don, hopDong.id_don))
        .returning({ id_khach: DonThue.id_khach, id_don: DonThue.id_don });

      if (donThue) {
        const tienCocFmt = Number(hoaDon.tong_tien).toLocaleString("vi-VN") + "đ";
        await taoThongBao({
          id_khach: donThue.id_khach,
          tieu_de: "Đặt cọc thành công",
          noi_dung: `Đặt cọc ${tienCocFmt} thành công qua PayOS. Vui lòng đến nhận xe theo lịch hẹn.`,
          loai: "dat_coc",
          id_lien_ket: hopDong.id_don,
        });
        await taoThongBaoAdmin({
          loai: "dat_coc",
          tieu_de: "Khách vừa đặt cọc qua PayOS",
          noi_dung: `Đặt cọc ${tienCocFmt} cho đơn #${hopDong.id_don} thành công qua PayOS.`,
          id_don: hopDong.id_don,
          id_khach: donThue.id_khach,
        });
        // Gửi email xác nhận thanh toán
        if (donThue.id_khach) {
          const [kh] = await db.select().from(KhachHang).where(eq(KhachHang.id_khach, donThue.id_khach)).limit(1);
          if (kh?.email) {
            emailThanhToanThanhCong({
              email: kh.email,
              ten: kh.ten ?? "Quý khách",
              id_don: hopDong.id_don,
              so_tien: Number(hoaDon.tong_tien),
              loai: hoaDon.loai ?? "tien_coc",
            }).catch(() => {});
          }
        }
      }
    }

    res.json({ success: true });
  } catch (err: any) {
    res.json({ success: false, message: err.message });
  }
});

export default router;
