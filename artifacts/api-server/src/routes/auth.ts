import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import { TaiKhoan, KhachHang } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, generateToken } from "../middlewares/auth.js";
import { setOtp, verifyOtp } from "../lib/otp-store.js";
import { createResetToken, consumeResetToken } from "../lib/reset-store.js";
import { emailQuenMatKhau } from "../lib/email.js";

const router: IRouter = Router();

router.post("/register", async (req, res) => {
  const { ten_tai_khoan, mat_khau, ten, sdt, email } = req.body;

  if (!ten_tai_khoan || !mat_khau || !ten) {
    res.status(400).json({ error: "Bad Request", message: "Thiếu thông tin bắt buộc" });
    return;
  }

  try {
    const existing = await db.select().from(TaiKhoan).where(eq(TaiKhoan.ten_tai_khoan, ten_tai_khoan)).limit(1);
    if (existing.length > 0) {
      res.status(400).json({ error: "Bad Request", message: "Tên tài khoản đã tồn tại" });
      return;
    }

    const hashedPassword = await bcrypt.hash(mat_khau, 10);

    const [kh] = await db.insert(KhachHang).values({ ten, sdt, email }).returning();
    const id_khach = kh.id_khach;

    const [taikhoan] = await db.insert(TaiKhoan).values({
      ten_tai_khoan,
      mat_khau: hashedPassword,
      vai_tro: "khach",
      id_khach,
      trang_thai: "active",
    }).returning();

    const userPayload = {
      id_taikhoan: taikhoan.id_taikhoan,
      ten_tai_khoan: taikhoan.ten_tai_khoan,
      vai_tro: taikhoan.vai_tro,
      id_khach,
    };

    const token = generateToken(userPayload);
    res.status(201).json({
      token,
      user: { ...userPayload, ten, sdt, email },
    });
  } catch (err) {
    req.log.error({ err }, "Register error");
    res.status(500).json({ error: "Internal Error", message: "Đăng ký thất bại" });
  }
});

router.post("/login", async (req, res) => {
  const { ten_tai_khoan, mat_khau } = req.body;
  if (!ten_tai_khoan || !mat_khau) {
    res.status(400).json({ error: "Bad Request", message: "Thiếu thông tin đăng nhập" });
    return;
  }

  try {
    const [taikhoan] = await db.select().from(TaiKhoan).where(eq(TaiKhoan.ten_tai_khoan, ten_tai_khoan)).limit(1);
    if (!taikhoan) {
      res.status(401).json({ error: "Unauthorized", message: "Tên tài khoản hoặc mật khẩu không đúng" });
      return;
    }

    if (taikhoan.trang_thai === "inactive") {
      res.status(401).json({ error: "Unauthorized", message: "Tài khoản đã bị vô hiệu hóa" });
      return;
    }

    const ok = await bcrypt.compare(mat_khau, taikhoan.mat_khau);
    if (!ok) {
      res.status(401).json({ error: "Unauthorized", message: "Tên tài khoản hoặc mật khẩu không đúng" });
      return;
    }

    let ten = "";
    let sdt = "";
    let email: string | null = null;

    if (taikhoan.id_khach) {
      const [kh] = await db.select().from(KhachHang).where(eq(KhachHang.id_khach, taikhoan.id_khach)).limit(1);
      if (kh) { ten = kh.ten; sdt = kh.sdt || ""; email = kh.email || null; }
    } else {
      ten = taikhoan.ten_tai_khoan;
    }

    const userPayload = {
      id_taikhoan: taikhoan.id_taikhoan,
      ten_tai_khoan: taikhoan.ten_tai_khoan,
      vai_tro: taikhoan.vai_tro,
      id_khach: taikhoan.id_khach || undefined,
    };
    const token = generateToken(userPayload);
    res.json({ token, user: { ...userPayload, ten, sdt, email } });
  } catch (err) {
    req.log.error({ err }, "Login error");
    res.status(500).json({ error: "Internal Error", message: "Đăng nhập thất bại" });
  }
});

router.get("/me", requireAuth, async (req, res) => {
  const user = req.user!;
  try {
    let ten = "";
    let sdt = "";
    let email: string | null = null;

    if (user.id_khach) {
      const [kh] = await db.select().from(KhachHang).where(eq(KhachHang.id_khach, user.id_khach)).limit(1);
      if (kh) { ten = kh.ten; sdt = kh.sdt || ""; email = kh.email || null; }
    } else {
      ten = user.ten_tai_khoan;
    }

    res.json({ ...user, ten, sdt, email });
  } catch (err) {
    req.log.error({ err }, "Get me error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/forgot-password", async (req, res) => {
  const { input } = req.body;
  if (!input) {
    res.status(400).json({ message: "Vui lòng nhập email hoặc tên tài khoản" });
    return;
  }
  try {
    let taikhoan: typeof TaiKhoan.$inferSelect | undefined;
    let email: string | null = null;
    let ten = "";

    const isEmail = String(input).includes("@");
    if (isEmail) {
      const [kh] = await db.select().from(KhachHang).where(eq(KhachHang.email, input.trim())).limit(1);
      if (kh) {
        const [tk] = await db.select().from(TaiKhoan).where(eq(TaiKhoan.id_khach, kh.id_khach)).limit(1);
        if (tk) { taikhoan = tk; email = kh.email; ten = kh.ten; }
      }
    } else {
      const [tk] = await db.select().from(TaiKhoan).where(eq(TaiKhoan.ten_tai_khoan, input.trim())).limit(1);
      if (tk) {
        taikhoan = tk;
        if (tk.id_khach) {
          const [kh] = await db.select().from(KhachHang).where(eq(KhachHang.id_khach, tk.id_khach)).limit(1);
          if (kh) { email = kh.email; ten = kh.ten; }
        }
      }
    }

    if (taikhoan && email) {
      const token = createResetToken(taikhoan.id_taikhoan);
      const frontendUrl = process.env.FRONTEND_URL ||
        (process.env.REPLIT_DEV_DOMAIN ? `https://${process.env.REPLIT_DEV_DOMAIN}` : "");
      const resetUrl = `${frontendUrl}/dat-lai-mat-khau?token=${token}`;
      await emailQuenMatKhau({ email, ten, resetUrl });
    }

    res.json({ message: "Nếu email khớp, chúng tôi đã gửi đường dẫn đặt lại." });
  } catch (err) {
    req.log.error({ err }, "Forgot password error");
    res.status(500).json({ message: "Có lỗi xảy ra, vui lòng thử lại" });
  }
});

router.post("/reset-password", async (req, res) => {
  const { token, mat_khau_moi } = req.body;
  if (!token || !mat_khau_moi) {
    res.status(400).json({ message: "Thiếu thông tin" });
    return;
  }
  if (String(mat_khau_moi).length < 6) {
    res.status(400).json({ message: "Mật khẩu phải có ít nhất 6 ký tự" });
    return;
  }
  const id_taikhoan = consumeResetToken(token);
  if (!id_taikhoan) {
    res.status(400).json({ message: "Đường dẫn đặt lại mật khẩu đã hết hạn hoặc không hợp lệ" });
    return;
  }
  try {
    const hashed = await bcrypt.hash(mat_khau_moi, 10);
    await db.update(TaiKhoan).set({ mat_khau: hashed }).where(eq(TaiKhoan.id_taikhoan, id_taikhoan));
    res.json({ message: "Đặt lại mật khẩu thành công" });
  } catch (err) {
    req.log.error({ err }, "Reset password error");
    res.status(500).json({ message: "Có lỗi xảy ra, vui lòng thử lại" });
  }
});

router.post("/otp/send", requireAuth, async (req, res) => {
  const { sdt } = req.body;
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  setOtp(req.user!.id_taikhoan, otp);
  req.log.info({ otp, sdt }, "OTP sent (development mode - check logs)");
  res.json({ message: `OTP đã được gửi. (Dev mode: ${otp})` });
});

router.post("/otp/verify", requireAuth, async (req, res) => {
  const { otp } = req.body;
  if (!verifyOtp(req.user!.id_taikhoan, otp)) {
    res.status(400).json({ error: "Bad Request", message: "OTP không đúng hoặc đã hết hạn" });
    return;
  }
  res.json({ message: "Xác thực OTP thành công" });
});

export default router;
