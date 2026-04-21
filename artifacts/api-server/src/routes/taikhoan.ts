import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { TaiKhoan, KhachHang } from "@workspace/db";
import { eq, ilike, sql, and } from "drizzle-orm";
import { requireAdmin, requireAuth } from "../middlewares/auth.js";
import bcrypt from "bcryptjs";

const router: IRouter = Router();

router.get("/", requireAdmin, async (req, res) => {
  const { vai_tro, trang_thai, search, page = "1", limit = "20" } = req.query as Record<string, string>;
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const offset = (pageNum - 1) * limitNum;
  try {
    const conditions: any[] = [];
    if (vai_tro) conditions.push(eq(TaiKhoan.vai_tro, vai_tro as "khach" | "admin"));
    if (trang_thai) conditions.push(eq(TaiKhoan.trang_thai, trang_thai as "active" | "inactive"));
    if (search) conditions.push(ilike(TaiKhoan.ten_tai_khoan, `%${search}%`));

    const whereClause = conditions.length ? and(...conditions) : undefined;

    const all = await db.select({
      id_taikhoan: TaiKhoan.id_taikhoan,
      ten_tai_khoan: TaiKhoan.ten_tai_khoan,
      vai_tro: TaiKhoan.vai_tro,
      trang_thai: TaiKhoan.trang_thai,
      id_khach: TaiKhoan.id_khach,
      ten_khach: KhachHang.ten,
    })
      .from(TaiKhoan)
      .leftJoin(KhachHang, eq(KhachHang.id_khach, TaiKhoan.id_khach))
      .where(whereClause)
      .limit(limitNum)
      .offset(offset);

    const totalResult = await db.select({ count: sql<number>`count(*)` }).from(TaiKhoan).where(whereClause);
    const total = Number(totalResult[0]?.count || 0);

    const safe = all.map(tk => ({ ...tk, mat_khau: undefined }));
    res.json({ data: safe, total, page: pageNum });
  } catch (err) {
    req.log.error({ err }, "List taikhoan error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.put("/:id/trang-thai", requireAdmin, async (req, res) => {
  const id = parseInt(req.params.id);
  const { trang_thai } = req.body;
  if (!trang_thai) { res.status(400).json({ error: "Bad Request" }); return; }
  try {
    const [tk] = await db.update(TaiKhoan)
      .set({ trang_thai })
      .where(eq(TaiKhoan.id_taikhoan, id))
      .returning();
    if (!tk) { res.status(404).json({ error: "Not Found" }); return; }
    res.json({ ...tk, mat_khau: undefined });
  } catch (err) {
    req.log.error({ err }, "Update taikhoan error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/ho-so", requireAuth, async (req, res) => {
  const user = req.user!;
  try {
    if (user.id_khach) {
      const [kh] = await db.select().from(KhachHang).where(eq(KhachHang.id_khach, user.id_khach)).limit(1);
      if (!kh) { res.status(404).json({ error: "Not Found" }); return; }
      res.json({ type: "khach", data: kh });
    } else {
      res.json({ type: "admin", data: { ten_tai_khoan: user.ten_tai_khoan, vai_tro: user.vai_tro } });
    }
  } catch (err) {
    req.log.error({ err }, "Get ho so error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.put("/ho-so", requireAuth, async (req, res) => {
  const user = req.user!;
  const { ten, sdt, email, dia_chi, gioi_tinh, quoc_tich, cccd, ho_chieu, bang_lai_xe } = req.body;
  try {
    if (user.id_khach) {
      const updates: Record<string, unknown> = {};
      if (ten !== undefined) updates.ten = ten;
      if (sdt !== undefined) updates.sdt = sdt || null;
      if (email !== undefined) updates.email = email || null;
      if (dia_chi !== undefined) updates.dia_chi = dia_chi || null;
      if (gioi_tinh !== undefined) updates.gioi_tinh = gioi_tinh || null;
      if (quoc_tich !== undefined) updates.quoc_tich = quoc_tich || null;
      if (cccd !== undefined) updates.cccd = cccd || null;
      if (ho_chieu !== undefined) updates.ho_chieu = ho_chieu || null;
      if (bang_lai_xe !== undefined) updates.bang_lai_xe = bang_lai_xe || null;
      const [updated] = await db.update(KhachHang)
        .set(updates)
        .where(eq(KhachHang.id_khach, user.id_khach))
        .returning();
      res.json({ ok: true, khach_hang: updated });
    } else {
      res.status(400).json({ error: "Admin không thể cập nhật hồ sơ qua endpoint này" });
    }
  } catch (err) {
    req.log.error({ err }, "Update ho so error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/doi-mat-khau", requireAuth, async (req, res) => {
  const user = req.user!;
  const { mat_khau_cu, mat_khau_moi } = req.body;
  if (!mat_khau_cu || !mat_khau_moi) { res.status(400).json({ error: "Bad Request", message: "Cần nhập đầy đủ thông tin" }); return; }
  if (mat_khau_moi.length < 6) { res.status(400).json({ error: "Bad Request", message: "Mật khẩu mới cần ít nhất 6 ký tự" }); return; }
  try {
    const [tk] = await db.select().from(TaiKhoan).where(eq(TaiKhoan.id_taikhoan, user.id_taikhoan)).limit(1);
    if (!tk) { res.status(404).json({ error: "Not Found" }); return; }
    const ok = await bcrypt.compare(mat_khau_cu, tk.mat_khau);
    if (!ok) { res.status(400).json({ error: "Bad Request", message: "Mật khẩu hiện tại không đúng" }); return; }
    const hashed = await bcrypt.hash(mat_khau_moi, 10);
    await db.update(TaiKhoan).set({ mat_khau: hashed }).where(eq(TaiKhoan.id_taikhoan, user.id_taikhoan));
    res.json({ ok: true, message: "Đổi mật khẩu thành công" });
  } catch (err) {
    req.log.error({ err }, "Change password error");
    res.status(500).json({ error: "Internal Error" });
  }
});

export default router;
