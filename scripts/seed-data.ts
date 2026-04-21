import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import bcrypt from "bcryptjs";
import {
  KhachHang,
  TaiKhoan,
  NguoiLai,
  GiayTo,
  CauHinhBaoTri,
  KhuyenMai,
  KhuyenMaiXe,
  Xe,
  HinhAnh,
  PhuKien,
  DonThue,
  ChiTietDonThue,
  HopDong,
  HoaDon,
  PhuLuc,
  BaoTri,
  ChiPhiBaoTri,
  Ticket,
  PhanHoiTicket,
  TinNhan,
  DanhGia,
} from "@workspace/db/schema";

const { Pool } = pg;

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool);

async function main() {
  console.log("🌱 Bắt đầu seed dữ liệu...");

  // ── 1. KhachHang ──────────────────────────────────────────────
  console.log("→ KhachHang...");
  const khachHangData = await db
    .insert(KhachHang)
    .values([
      { ten: "Nguyễn Văn An", sdt: "0901234567", email: "an.nguyen@gmail.com", gioi_tinh: "Nam", quoc_tich: "Việt Nam", dia_chi: "12 Lê Lợi, Q.1, TP.HCM", cccd: "079201012345", bang_lai_xe: "B2-012345", id_phankhuc: 1 },
      { ten: "Trần Thị Bích", sdt: "0912345678", email: "bich.tran@gmail.com", gioi_tinh: "Nữ", quoc_tich: "Việt Nam", dia_chi: "45 Nguyễn Huệ, Q.1, TP.HCM", cccd: "079201023456", bang_lai_xe: "A1-023456", id_phankhuc: 2 },
      { ten: "Lê Minh Khoa", sdt: "0923456789", email: "khoa.le@gmail.com", gioi_tinh: "Nam", quoc_tich: "Việt Nam", dia_chi: "78 Trần Hưng Đạo, Q.5, TP.HCM", cccd: "079201034567", bang_lai_xe: "B1-034567", id_phankhuc: 1 },
      { ten: "Phạm Thị Dung", sdt: "0934567890", email: "dung.pham@gmail.com", gioi_tinh: "Nữ", quoc_tich: "Việt Nam", dia_chi: "33 Võ Thị Sáu, Q.3, TP.HCM", cccd: "079201045678", bang_lai_xe: "A1-045678", id_phankhuc: 3 },
      { ten: "Hoàng Đức Huy", sdt: "0945678901", email: "huy.hoang@gmail.com", gioi_tinh: "Nam", quoc_tich: "Việt Nam", dia_chi: "19 Đinh Tiên Hoàng, Q.Bình Thạnh, TP.HCM", cccd: "079201056789", bang_lai_xe: "B2-056789", id_phankhuc: 2 },
      { ten: "Vũ Thị Lan", sdt: "0956789012", email: "lan.vu@gmail.com", gioi_tinh: "Nữ", quoc_tich: "Việt Nam", dia_chi: "56 Cách Mạng Tháng 8, Q.3, TP.HCM", cccd: "079201067890", bang_lai_xe: "A2-067890", id_phankhuc: 4 },
    ])
    .returning({ id_khach: KhachHang.id_khach });

  const [k1, k2, k3, k4, k5, k6] = khachHangData;

  // ── 2. TaiKhoan ───────────────────────────────────────────────
  console.log("→ TaiKhoan...");
  const hash = (pw: string) => bcrypt.hashSync(pw, 10);
  await db.insert(TaiKhoan).values([
    { ten_tai_khoan: "nguyen.van.an", mat_khau: hash("123456"), vai_tro: "khach", id_khach: k1.id_khach },
    { ten_tai_khoan: "tran.thi.bich", mat_khau: hash("123456"), vai_tro: "khach", id_khach: k2.id_khach },
    { ten_tai_khoan: "le.minh.khoa", mat_khau: hash("123456"), vai_tro: "khach", id_khach: k3.id_khach },
    { ten_tai_khoan: "pham.thi.dung", mat_khau: hash("123456"), vai_tro: "khach", id_khach: k4.id_khach },
    { ten_tai_khoan: "hoang.duc.huy", mat_khau: hash("123456"), vai_tro: "khach", id_khach: k5.id_khach },
    { ten_tai_khoan: "vu.thi.lan", mat_khau: hash("123456"), vai_tro: "khach", id_khach: k6.id_khach },
  ]);

  // ── 3. NguoiLai ───────────────────────────────────────────────
  console.log("→ NguoiLai...");
  const nguoiLaiData = await db
    .insert(NguoiLai)
    .values([
      { ten: "Nguyễn Văn An", sdt: "0901234567" },
      { ten: "Lê Minh Khoa", sdt: "0923456789" },
      { ten: "Hoàng Đức Huy", sdt: "0945678901" },
      { ten: "Trần Văn Nam", sdt: "0967890123" },
    ])
    .returning({ id_nguoilai: NguoiLai.id_nguoilai });

  const [nl1, nl2, nl3, nl4] = nguoiLaiData;

  // ── 4. GiayTo ─────────────────────────────────────────────────
  console.log("→ GiayTo...");
  await db.insert(GiayTo).values([
    { id_nguoilai: nl1.id_nguoilai, loai_giay_to: "CCCD", file_anh: "https://placehold.co/800x500/1a73e8/white?text=CCCD+Nguyen+Van+An", trang_thai: "hop_le" },
    { id_nguoilai: nl1.id_nguoilai, loai_giay_to: "Bằng lái xe", file_anh: "https://placehold.co/800x500/34a853/white?text=Bang+Lai+B2", trang_thai: "hop_le" },
    { id_nguoilai: nl2.id_nguoilai, loai_giay_to: "CCCD", file_anh: "https://placehold.co/800x500/1a73e8/white?text=CCCD+Le+Minh+Khoa", trang_thai: "hop_le" },
    { id_nguoilai: nl2.id_nguoilai, loai_giay_to: "Bằng lái xe", file_anh: "https://placehold.co/800x500/34a853/white?text=Bang+Lai+B1", trang_thai: "hop_le" },
    { id_nguoilai: nl3.id_nguoilai, loai_giay_to: "CCCD", file_anh: "https://placehold.co/800x500/1a73e8/white?text=CCCD+Hoang+Duc+Huy", trang_thai: "cho_duyet" },
    { id_nguoilai: nl3.id_nguoilai, loai_giay_to: "Hộ chiếu", file_anh: "https://placehold.co/800x500/ea4335/white?text=Ho+Chieu", trang_thai: "cho_duyet" },
    { id_nguoilai: nl4.id_nguoilai, loai_giay_to: "CCCD", file_anh: "https://placehold.co/800x500/1a73e8/white?text=CCCD+Tran+Van+Nam", trang_thai: "hop_le" },
    { id_nguoilai: nl4.id_nguoilai, loai_giay_to: "Bằng lái xe", file_anh: "https://placehold.co/800x500/34a853/white?text=Bang+Lai+A2", trang_thai: "khong_hop_le", ghi_chu: "Bằng hết hạn ngày 15/01/2025" },
  ]);

  // ── 5. CauHinhBaoTri ──────────────────────────────────────────
  console.log("→ CauHinhBaoTri...");
  const cauHinhData = await db
    .insert(CauHinhBaoTri)
    .values([
      { loai_nguong: "km", gia_tri: 3000, mo_ta: "Bảo dưỡng định kỳ mỗi 3,000 km" },
      { loai_nguong: "km", gia_tri: 10000, mo_ta: "Đại bảo dưỡng mỗi 10,000 km" },
      { loai_nguong: "thoi_gian", gia_tri: 90, mo_ta: "Kiểm tra định kỳ mỗi 90 ngày" },
      { loai_nguong: "thoi_gian", gia_tri: 365, mo_ta: "Bảo dưỡng tổng thể mỗi năm" },
    ])
    .returning({ id_cauhinh: CauHinhBaoTri.id_cauhinh });

  const [ch1, ch2, ch3] = cauHinhData;

  // ── 6. KhuyenMai ──────────────────────────────────────────────
  console.log("→ KhuyenMai...");
  const kmData = await db
    .insert(KhuyenMai)
    .values([
      {
        ten_ma: "WELCOME20",
        gia_tri: "20",
        mo_ta: "Giảm 20% cho khách hàng đặt xe lần đầu",
        ngay_ap_dung: new Date("2025-01-01"),
        ngay_ket_thuc: new Date("2026-12-31"),
        loai: "ma_giam_gia",
        loai_giam: "phan_tram",
        ap_dung_tat_ca: true,
        trang_thai: "hoat_dong",
      },
      {
        ten_ma: "SUMMER50K",
        gia_tri: "50000",
        mo_ta: "Giảm 50,000₫ cho đơn thuê từ 3 ngày trở lên",
        ngay_ap_dung: new Date("2025-06-01"),
        ngay_ket_thuc: new Date("2025-08-31"),
        loai: "ma_giam_gia",
        loai_giam: "so_tien",
        ap_dung_tat_ca: false,
        trang_thai: "hoat_dong",
      },
      {
        ten_ma: "FLASHSALE30",
        gia_tri: "30",
        mo_ta: "Flash sale cuối tuần – giảm 30%",
        ngay_ap_dung: new Date("2025-04-12"),
        ngay_ket_thuc: new Date("2025-04-13"),
        loai: "flash_sale",
        loai_giam: "phan_tram",
        ap_dung_tat_ca: true,
        trang_thai: "tam_dung",
      },
      {
        ten_ma: "VIP100K",
        gia_tri: "100000",
        mo_ta: "Ưu đãi 100,000₫ dành riêng cho khách VIP",
        ngay_ap_dung: new Date("2025-01-01"),
        ngay_ket_thuc: new Date("2026-12-31"),
        loai: "ma_giam_gia",
        loai_giam: "so_tien",
        ap_dung_tat_ca: false,
        trang_thai: "hoat_dong",
      },
    ])
    .returning({ id_khuyenmai: KhuyenMai.id_khuyenmai });

  const [km1, km2, km3, km4] = kmData;

  // ── 7. Xe (6 chiếc) ───────────────────────────────────────────
  console.log("→ Xe...");
  const xeData = await db
    .insert(Xe)
    .values([
      {
        ten_xe: "Honda Wave Alpha 110",
        hang_xe: "Honda",
        loai_xe: "xe so",
        bien_so: "59-B1 12345",
        gia_thue: "120000",
        mo_ta: "Xe số cổ điển tiết kiệm nhiên liệu, phù hợp đi phố và đi chợ hàng ngày. Động cơ 110cc bền bỉ, dễ vận hành.",
        trang_thai: "san_sang",
        mau_xe: "Đỏ Đen",
        nam_san_xuat: 2022,
        odo_hien_tai: 8500,
        km_bao_tri_gan_nhat: 6000,
        trong_luong: 98,
        muc_dich: "di_pho",
        dung_tich_cc: 110,
        hien_thi: true,
      },
      {
        ten_xe: "Yamaha Exciter 155 VVA",
        hang_xe: "Yamaha",
        loai_xe: "xe con tay",
        bien_so: "59-C2 23456",
        gia_thue: "200000",
        mo_ta: "Xe côn tay thể thao, mạnh mẽ và cá tính. Phù hợp cho những chuyến đi phượt dài hoặc người yêu thích tốc độ.",
        trang_thai: "san_sang",
        mau_xe: "Xanh Đen",
        nam_san_xuat: 2023,
        odo_hien_tai: 12000,
        km_bao_tri_gan_nhat: 10000,
        trong_luong: 118,
        muc_dich: "di_phuot",
        dung_tich_cc: 155,
        hien_thi: true,
      },
      {
        ten_xe: "Honda Air Blade 125 ABS",
        hang_xe: "Honda",
        loai_xe: "xe ga",
        bien_so: "59-D3 34567",
        gia_thue: "150000",
        mo_ta: "Xe ga cao cấp với phanh ABS, cốp rộng, thiết kế hiện đại. Lý tưởng cho di chuyển đô thị thoải mái.",
        trang_thai: "dang_thue",
        mau_xe: "Trắng Xanh",
        nam_san_xuat: 2023,
        odo_hien_tai: 5200,
        km_bao_tri_gan_nhat: 3000,
        trong_luong: 111,
        muc_dich: "di_pho",
        dung_tich_cc: 125,
        hien_thi: true,
      },
      {
        ten_xe: "Yamaha Grande 125 Hybrid",
        hang_xe: "Yamaha",
        loai_xe: "xe ga",
        bien_so: "59-E4 45678",
        gia_thue: "180000",
        mo_ta: "Xe ga Hybrid tiết kiệm xăng vượt trội, hệ thống xe tay ga cao cấp tích hợp công nghệ Smart Motor Generator.",
        trang_thai: "san_sang",
        mau_xe: "Nâu Vàng",
        nam_san_xuat: 2024,
        odo_hien_tai: 3100,
        km_bao_tri_gan_nhat: 3000,
        trong_luong: 108,
        muc_dich: "di_pho",
        dung_tich_cc: 125,
        hien_thi: true,
      },
      {
        ten_xe: "Honda Winner X 150",
        hang_xe: "Honda",
        loai_xe: "xe con tay",
        bien_so: "59-F5 56789",
        gia_thue: "220000",
        mo_ta: "Xe côn tay đua phong cách, thiết kế khí động học, phù hợp cho chuyến phượt núi rừng và đường dài.",
        trang_thai: "san_sang",
        mau_xe: "Đỏ Đen Nhôm",
        nam_san_xuat: 2023,
        odo_hien_tai: 9800,
        km_bao_tri_gan_nhat: 9000,
        trong_luong: 120,
        muc_dich: "di_phuot",
        dung_tich_cc: 150,
        hien_thi: true,
      },
      {
        ten_xe: "VinFast Evo 200 Neo",
        hang_xe: "VinFast",
        loai_xe: "xe dien",
        bien_so: "59-G6 67890",
        gia_thue: "250000",
        mo_ta: "Xe điện thế hệ mới hoàn toàn không khói thải, phạm vi hoạt động 200km/sạc, sạc nhanh 60 phút.",
        trang_thai: "dang_bao_tri",
        mau_xe: "Trắng Bạc",
        nam_san_xuat: 2024,
        odo_hien_tai: 2300,
        km_bao_tri_gan_nhat: 2000,
        trong_luong: 95,
        muc_dich: "di_xa",
        dung_tich_cc: 0,
        hien_thi: true,
      },
    ])
    .returning({ id_xe: Xe.id_xe });

  const [xe1, xe2, xe3, xe4, xe5, xe6] = xeData;

  // ── 8. HinhAnh cho Xe ─────────────────────────────────────────
  console.log("→ HinhAnh cho Xe...");
  // Dùng ảnh thực tế từ Unsplash (xe máy / scooter)
  const bikeImages: { id_xe: number; url: string; thu_tu: number; la_anh_chinh: boolean }[] = [
    // Honda Wave Alpha 110 – xe số đỏ đen
    { id_xe: xe1.id_xe, url: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80", thu_tu: 1, la_anh_chinh: true },
    { id_xe: xe1.id_xe, url: "https://images.unsplash.com/photo-1449426468159-d96dbf08f19f?w=800&q=80", thu_tu: 2, la_anh_chinh: false },
    { id_xe: xe1.id_xe, url: "https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?w=800&q=80", thu_tu: 3, la_anh_chinh: false },
    { id_xe: xe1.id_xe, url: "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=800&q=80", thu_tu: 4, la_anh_chinh: false },
    { id_xe: xe1.id_xe, url: "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=800&q=80", thu_tu: 5, la_anh_chinh: false },
    // Yamaha Exciter 155 – côn tay thể thao
    { id_xe: xe2.id_xe, url: "https://images.unsplash.com/photo-1609630875171-b1321377ee65?w=800&q=80", thu_tu: 1, la_anh_chinh: true },
    { id_xe: xe2.id_xe, url: "https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?w=800&q=80", thu_tu: 2, la_anh_chinh: false },
    { id_xe: xe2.id_xe, url: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80", thu_tu: 3, la_anh_chinh: false },
    { id_xe: xe2.id_xe, url: "https://images.unsplash.com/photo-1515569067071-ec3b51335dd0?w=800&q=80", thu_tu: 4, la_anh_chinh: false },
    { id_xe: xe2.id_xe, url: "https://images.unsplash.com/photo-1449426468159-d96dbf08f19f?w=800&q=80", thu_tu: 5, la_anh_chinh: false },
    { id_xe: xe2.id_xe, url: "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=800&q=80", thu_tu: 6, la_anh_chinh: false },
    // Honda Air Blade 125 – xe ga trắng xanh
    { id_xe: xe3.id_xe, url: "https://images.unsplash.com/photo-1601650685439-5e8c27b7d9b5?w=800&q=80", thu_tu: 1, la_anh_chinh: true },
    { id_xe: xe3.id_xe, url: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80", thu_tu: 2, la_anh_chinh: false },
    { id_xe: xe3.id_xe, url: "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=800&q=80", thu_tu: 3, la_anh_chinh: false },
    { id_xe: xe3.id_xe, url: "https://images.unsplash.com/photo-1515569067071-ec3b51335dd0?w=800&q=80", thu_tu: 4, la_anh_chinh: false },
    { id_xe: xe3.id_xe, url: "https://images.unsplash.com/photo-1609630875171-b1321377ee65?w=800&q=80", thu_tu: 5, la_anh_chinh: false },
    // Yamaha Grande 125 – xe ga hybrid nâu vàng
    { id_xe: xe4.id_xe, url: "https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?w=800&q=80", thu_tu: 1, la_anh_chinh: true },
    { id_xe: xe4.id_xe, url: "https://images.unsplash.com/photo-1601650685439-5e8c27b7d9b5?w=800&q=80", thu_tu: 2, la_anh_chinh: false },
    { id_xe: xe4.id_xe, url: "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=800&q=80", thu_tu: 3, la_anh_chinh: false },
    { id_xe: xe4.id_xe, url: "https://images.unsplash.com/photo-1449426468159-d96dbf08f19f?w=800&q=80", thu_tu: 4, la_anh_chinh: false },
    { id_xe: xe4.id_xe, url: "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=800&q=80", thu_tu: 5, la_anh_chinh: false },
    { id_xe: xe4.id_xe, url: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80", thu_tu: 6, la_anh_chinh: false },
    // Honda Winner X 150 – côn tay đua
    { id_xe: xe5.id_xe, url: "https://images.unsplash.com/photo-1515569067071-ec3b51335dd0?w=800&q=80", thu_tu: 1, la_anh_chinh: true },
    { id_xe: xe5.id_xe, url: "https://images.unsplash.com/photo-1609630875171-b1321377ee65?w=800&q=80", thu_tu: 2, la_anh_chinh: false },
    { id_xe: xe5.id_xe, url: "https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?w=800&q=80", thu_tu: 3, la_anh_chinh: false },
    { id_xe: xe5.id_xe, url: "https://images.unsplash.com/photo-1449426468159-d96dbf08f19f?w=800&q=80", thu_tu: 4, la_anh_chinh: false },
    { id_xe: xe5.id_xe, url: "https://images.unsplash.com/photo-1601650685439-5e8c27b7d9b5?w=800&q=80", thu_tu: 5, la_anh_chinh: false },
    // VinFast Evo 200 – xe điện trắng bạc
    { id_xe: xe6.id_xe, url: "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=800&q=80", thu_tu: 1, la_anh_chinh: true },
    { id_xe: xe6.id_xe, url: "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=800&q=80", thu_tu: 2, la_anh_chinh: false },
    { id_xe: xe6.id_xe, url: "https://images.unsplash.com/photo-1515569067071-ec3b51335dd0?w=800&q=80", thu_tu: 3, la_anh_chinh: false },
    { id_xe: xe6.id_xe, url: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80", thu_tu: 4, la_anh_chinh: false },
    { id_xe: xe6.id_xe, url: "https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?w=800&q=80", thu_tu: 5, la_anh_chinh: false },
    { id_xe: xe6.id_xe, url: "https://images.unsplash.com/photo-1609630875171-b1321377ee65?w=800&q=80", thu_tu: 6, la_anh_chinh: false },
  ];
  await db.insert(HinhAnh).values(bikeImages);

  // ── 9. PhuKien (kèm ảnh) ──────────────────────────────────────
  console.log("→ PhuKien...");
  const phuKienData = await db
    .insert(PhuKien)
    .values([
      { id_xe: xe1.id_xe, ten_phu_kien: "Mũ bảo hiểm fullface", trang_thai: "san_sang", gia: "50000" },
      { id_xe: xe1.id_xe, ten_phu_kien: "Áo mưa đôi", trang_thai: "san_sang", gia: "20000" },
      { id_xe: xe2.id_xe, ten_phu_kien: "Mũ bảo hiểm fullface thể thao", trang_thai: "dang_thue", gia: "60000" },
      { id_xe: xe2.id_xe, ten_phu_kien: "Baga gắn cốp sau 40L", trang_thai: "san_sang", gia: "30000" },
      { id_xe: xe3.id_xe, ten_phu_kien: "Mũ bảo hiểm ½ đầu", trang_thai: "san_sang", gia: "30000" },
      { id_xe: xe3.id_xe, ten_phu_kien: "Khóa chống trộm chữ U", trang_thai: "san_sang", gia: "15000" },
      { id_xe: xe4.id_xe, ten_phu_kien: "Baga + túi treo yên sau", trang_thai: "san_sang", gia: "25000" },
      { id_xe: xe5.id_xe, ten_phu_kien: "Túi tank baga trước", trang_thai: "san_sang", gia: "30000" },
      { id_xe: xe5.id_xe, ten_phu_kien: "Mũ bảo hiểm fullface touring", trang_thai: "san_sang", gia: "70000" },
      { id_xe: xe6.id_xe, ten_phu_kien: "Cáp sạc dự phòng", trang_thai: "san_sang", gia: "20000" },
      { id_xe: xe6.id_xe, ten_phu_kien: "Túi đuôi xe điện", trang_thai: "san_sang", gia: "25000" },
    ])
    .returning({ id_phukien: PhuKien.id_phukien });

  // Ảnh phụ kiện
  const phuKienImages = [
    { id_xe: xe1.id_xe, id_phukien: phuKienData[0].id_phukien, url: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&q=80", thu_tu: 1, la_anh_chinh: true },
    { id_xe: xe1.id_xe, id_phukien: phuKienData[1].id_phukien, url: "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=600&q=80", thu_tu: 1, la_anh_chinh: true },
    { id_xe: xe2.id_xe, id_phukien: phuKienData[2].id_phukien, url: "https://images.unsplash.com/photo-1609630875171-b1321377ee65?w=600&q=80", thu_tu: 1, la_anh_chinh: true },
    { id_xe: xe2.id_xe, id_phukien: phuKienData[3].id_phukien, url: "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=600&q=80", thu_tu: 1, la_anh_chinh: true },
    { id_xe: xe3.id_xe, id_phukien: phuKienData[4].id_phukien, url: "https://images.unsplash.com/photo-1601650685439-5e8c27b7d9b5?w=600&q=80", thu_tu: 1, la_anh_chinh: true },
    { id_xe: xe3.id_xe, id_phukien: phuKienData[5].id_phukien, url: "https://images.unsplash.com/photo-1515569067071-ec3b51335dd0?w=600&q=80", thu_tu: 1, la_anh_chinh: true },
    { id_xe: xe4.id_xe, id_phukien: phuKienData[6].id_phukien, url: "https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?w=600&q=80", thu_tu: 1, la_anh_chinh: true },
    { id_xe: xe5.id_xe, id_phukien: phuKienData[7].id_phukien, url: "https://images.unsplash.com/photo-1449426468159-d96dbf08f19f?w=600&q=80", thu_tu: 1, la_anh_chinh: true },
    { id_xe: xe5.id_xe, id_phukien: phuKienData[8].id_phukien, url: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&q=80", thu_tu: 1, la_anh_chinh: true },
    { id_xe: xe6.id_xe, id_phukien: phuKienData[9].id_phukien, url: "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=600&q=80", thu_tu: 1, la_anh_chinh: true },
    { id_xe: xe6.id_xe, id_phukien: phuKienData[10].id_phukien, url: "https://images.unsplash.com/photo-1609630875171-b1321377ee65?w=600&q=80", thu_tu: 1, la_anh_chinh: true },
  ];
  await db.insert(HinhAnh).values(phuKienImages);

  // ── 10. DonThue ───────────────────────────────────────────────
  console.log("→ DonThue...");
  const donThueData = await db
    .insert(DonThue)
    .values([
      { id_khach: k1.id_khach, tong_gia_thue: "360000", tong_tien_thue: "360000", tien_coc: "500000", trang_thai: "hoan_tat", id_khuyenmai: km1.id_khuyenmai },
      { id_khach: k2.id_khach, tong_gia_thue: "600000", tong_tien_thue: "550000", tien_coc: "500000", trang_thai: "dang_thue" },
      { id_khach: k3.id_khach, tong_gia_thue: "440000", tong_tien_thue: "390000", tien_coc: "500000", trang_thai: "cho_ky_hop_dong", id_khuyenmai: km4.id_khuyenmai },
      { id_khach: k4.id_khach, tong_gia_thue: "900000", tong_tien_thue: "900000", tien_coc: "500000", trang_thai: "hoan_tat" },
      { id_khach: k5.id_khach, tong_gia_thue: "660000", tong_tien_thue: "610000", tien_coc: "500000", trang_thai: "cho_xac_nhan", id_khuyenmai: km2.id_khuyenmai },
      { id_khach: k6.id_khach, tong_gia_thue: "500000", tong_tien_thue: "500000", tien_coc: "500000", trang_thai: "huy" },
      { id_khach: k1.id_khach, tong_gia_thue: "750000", tong_tien_thue: "750000", tien_coc: "500000", trang_thai: "cho_nhan_xe" },
    ])
    .returning({ id_don: DonThue.id_don });

  const [d1, d2, d3, d4, d5, d6, d7] = donThueData;

  // ── 11. ChiTietDonThue ────────────────────────────────────────
  console.log("→ ChiTietDonThue...");
  await db.insert(ChiTietDonThue).values([
    { id_don: d1.id_don, id_xe: xe1.id_xe, id_nguoilai: nl1.id_nguoilai, gia_thue: "120000", ngay_thue: new Date("2025-03-01"), ngay_tra: new Date("2025-03-04"), noi_nhan_xe: "132 Đinh Tiên Hoàng, Q.1", noi_tra_xe: "132 Đinh Tiên Hoàng, Q.1", phu_kien_ids: [phuKienData[0].id_phukien], anh_ban_giao: [] },
    { id_don: d2.id_don, id_xe: xe3.id_xe, id_nguoilai: nl2.id_nguoilai, gia_thue: "150000", ngay_thue: new Date("2025-04-10"), ngay_tra: new Date("2025-04-14"), noi_nhan_xe: "Sân bay Tân Sơn Nhất", noi_tra_xe: "132 Đinh Tiên Hoàng, Q.1", phu_kien_ids: [], anh_ban_giao: [] },
    { id_don: d3.id_don, id_xe: xe4.id_xe, id_nguoilai: nl3.id_nguoilai, gia_thue: "180000", ngay_thue: new Date("2025-04-20"), ngay_tra: new Date("2025-04-23"), noi_nhan_xe: "132 Đinh Tiên Hoàng, Q.1", noi_tra_xe: "132 Đinh Tiên Hoàng, Q.1", phu_kien_ids: [phuKienData[6].id_phukien], anh_ban_giao: [] },
    { id_don: d4.id_don, id_xe: xe2.id_xe, id_nguoilai: nl2.id_nguoilai, gia_thue: "200000", ngay_thue: new Date("2025-02-15"), ngay_tra: new Date("2025-02-20"), noi_nhan_xe: "132 Đinh Tiên Hoàng, Q.1", noi_tra_xe: "Đà Lạt", phu_kien_ids: [phuKienData[2].id_phukien, phuKienData[3].id_phukien], anh_ban_giao: [] },
    { id_don: d5.id_don, id_xe: xe5.id_xe, id_nguoilai: nl4.id_nguoilai, gia_thue: "220000", ngay_thue: new Date("2025-04-25"), ngay_tra: new Date("2025-04-28"), noi_nhan_xe: "132 Đinh Tiên Hoàng, Q.1", noi_tra_xe: "132 Đinh Tiên Hoàng, Q.1", phu_kien_ids: [phuKienData[7].id_phukien, phuKienData[8].id_phukien], anh_ban_giao: [] },
    { id_don: d7.id_don, id_xe: xe1.id_xe, id_nguoilai: nl1.id_nguoilai, gia_thue: "120000", ngay_thue: new Date("2025-04-18"), ngay_tra: new Date("2025-04-25"), noi_nhan_xe: "132 Đinh Tiên Hoàng, Q.1", noi_tra_xe: "132 Đinh Tiên Hoàng, Q.1", phu_kien_ids: [], anh_ban_giao: [] },
  ]);

  // ── 12. HopDong ───────────────────────────────────────────────
  console.log("→ HopDong...");
  const hopDongData = await db
    .insert(HopDong)
    .values([
      { id_don: d1.id_don, trang_thai: "da_hoan_thanh", ngay_thue: new Date("2025-03-01"), ngay_tra: new Date("2025-03-04"), tong_tien_du_kien: "360000", tien_coc: "500000", ten_xe: "Honda Wave Alpha 110", bien_so: "59-B1 12345" },
      { id_don: d2.id_don, trang_thai: "da_ky", ngay_thue: new Date("2025-04-10"), ngay_tra: new Date("2025-04-14"), tong_tien_du_kien: "600000", tien_coc: "500000", ten_xe: "Honda Air Blade 125 ABS", bien_so: "59-D3 34567" },
      { id_don: d3.id_don, trang_thai: "chua_ky", ngay_thue: new Date("2025-04-20"), ngay_tra: new Date("2025-04-23"), tong_tien_du_kien: "540000", tien_coc: "500000", ten_xe: "Yamaha Grande 125 Hybrid", bien_so: "59-E4 45678" },
      { id_don: d4.id_don, trang_thai: "da_hoan_thanh", ngay_thue: new Date("2025-02-15"), ngay_tra: new Date("2025-02-20"), tong_tien_du_kien: "1000000", tien_coc: "500000", ten_xe: "Yamaha Exciter 155 VVA", bien_so: "59-C2 23456" },
      { id_don: d7.id_don, trang_thai: "da_ky", ngay_thue: new Date("2025-04-18"), ngay_tra: new Date("2025-04-25"), tong_tien_du_kien: "840000", tien_coc: "500000", ten_xe: "Honda Wave Alpha 110", bien_so: "59-B1 12345" },
    ])
    .returning({ id_hopdong: HopDong.id_hopdong });

  const [hd1, hd2, hd3, hd4, hd5] = hopDongData;

  // ── 13. HoaDon ────────────────────────────────────────────────
  console.log("→ HoaDon...");
  await db.insert(HoaDon).values([
    { id_hopdong: hd1.id_hopdong, tong_tien: "360000", tong_phi_phat_sinh: "0", loai: "tien_thue", loai_thanh_toan: "Tiền mặt", trang_thai: "da_thanh_toan", ghi_chu: "Thanh toán đầy đủ khi trả xe" },
    { id_hopdong: hd2.id_hopdong, tong_tien: "600000", tong_phi_phat_sinh: "0", loai: "tien_thue", loai_thanh_toan: "Chuyển khoản", trang_thai: "cho_thanh_toan" },
    { id_hopdong: hd4.id_hopdong, tong_tien: "900000", tong_phi_phat_sinh: "50000", loai: "tien_thue", loai_thanh_toan: "Tiền mặt", trang_thai: "da_thanh_toan", ghi_chu: "Phụ phí trả xe muộn 1 giờ" },
    { id_hopdong: hd5.id_hopdong, tong_tien: "750000", tong_phi_phat_sinh: "0", loai: "tien_thue", loai_thanh_toan: "Chuyển khoản", trang_thai: "cho_thanh_toan" },
  ]);

  // ── 14. PhuLuc ────────────────────────────────────────────────
  console.log("→ PhuLuc...");
  await db.insert(PhuLuc).values([
    { id_hopdong: hd2.id_hopdong, loai_phu_luc: "gia_han", thoi_gian_thue_moi: new Date("2025-04-16"), tien_phat_sinh: "300000", trang_thai: "da_ky", ten_xe: "Honda Air Blade 125 ABS", bien_so: "59-D3 34567" },
    { id_hopdong: hd4.id_hopdong, loai_phu_luc: "doi_xe", id_xe: xe1.id_xe, ten_xe: "Honda Wave Alpha 110", bien_so: "59-B1 12345", tien_phat_sinh: "0", trang_thai: "da_hoan_thanh" },
  ]);

  // ── 15. BaoTri ────────────────────────────────────────────────
  console.log("→ BaoTri...");
  const baoTriData = await db
    .insert(BaoTri)
    .values([
      { id_xe: xe1.id_xe, id_cauhinh: ch1.id_cauhinh, loai_bao_tri: "dinh_ky", mo_ta_nguyen_nhan: "Thay nhớt, lọc gió định kỳ 3,000 km", ngay_bat_dau: new Date("2025-02-01"), ngay_ket_thuc: new Date("2025-02-01"), trang_thai: "hoan_thanh" },
      { id_xe: xe2.id_xe, id_cauhinh: ch2.id_cauhinh, loai_bao_tri: "dinh_ky", mo_ta_nguyen_nhan: "Đại bảo dưỡng 10,000 km: thay nhớt, kiểm tra toàn bộ", ngay_bat_dau: new Date("2025-03-10"), ngay_ket_thuc: new Date("2025-03-11"), trang_thai: "hoan_thanh" },
      { id_xe: xe3.id_xe, id_cauhinh: ch1.id_cauhinh, loai_bao_tri: "dinh_ky", mo_ta_nguyen_nhan: "Thay nhớt + vệ sinh bộ chế hòa khí", ngay_bat_dau: new Date("2025-01-15"), ngay_ket_thuc: new Date("2025-01-15"), trang_thai: "hoan_thanh" },
      { id_xe: xe6.id_xe, loai_bao_tri: "khac", mo_ta_nguyen_nhan: "Cập nhật firmware pin, kiểm tra cụm điều khiển điện tử", ngay_bat_dau: new Date("2025-04-14"), ngay_ket_thuc: new Date("2025-04-16"), trang_thai: "dang_thuc_hien" },
      { id_xe: xe4.id_xe, id_cauhinh: ch3.id_cauhinh, loai_bao_tri: "dinh_ky", mo_ta_nguyen_nhan: "Kiểm tra định kỳ 90 ngày: lốp, phanh, đèn", ngay_bat_dau: new Date("2025-04-01"), ngay_ket_thuc: new Date("2025-04-01"), trang_thai: "hoan_thanh" },
    ])
    .returning({ id_baotri: BaoTri.id_baotri });

  // ── 16. ChiPhiBaoTri ──────────────────────────────────────────
  console.log("→ ChiPhiBaoTri...");
  await db.insert(ChiPhiBaoTri).values([
    { id_baotri: baoTriData[0].id_baotri, loai_chi_phi: "bao_duong", hang_muc: "dong_co", noi_dung: "Thay nhớt Castrol 10W-40 0.8L", so_tien: "80000" },
    { id_baotri: baoTriData[0].id_baotri, loai_chi_phi: "thay_the", hang_muc: "dong_co", noi_dung: "Thay lọc gió chính hãng Honda", so_tien: "45000" },
    { id_baotri: baoTriData[1].id_baotri, loai_chi_phi: "bao_duong", hang_muc: "dong_co", noi_dung: "Thay nhớt Yamalube 0.9L", so_tien: "90000" },
    { id_baotri: baoTriData[1].id_baotri, loai_chi_phi: "thay_the", hang_muc: "truyen_dong", noi_dung: "Thay nhông sên dĩa bộ", so_tien: "350000" },
    { id_baotri: baoTriData[1].id_baotri, loai_chi_phi: "sua_chua", hang_muc: "phanh", noi_dung: "Thay má phanh trước sau", so_tien: "120000" },
    { id_baotri: baoTriData[2].id_baotri, loai_chi_phi: "bao_duong", hang_muc: "dong_co", noi_dung: "Thay nhớt Honda Ultra 0.8L", so_tien: "80000" },
    { id_baotri: baoTriData[3].id_baotri, loai_chi_phi: "sua_chua", hang_muc: "dien", noi_dung: "Cập nhật firmware BMS và kiểm tra pin cell", so_tien: "200000" },
    { id_baotri: baoTriData[4].id_baotri, loai_chi_phi: "rua_xe", hang_muc: "ve_sinh", noi_dung: "Rửa xe + vệ sinh tổng thể", so_tien: "50000" },
    { id_baotri: baoTriData[4].id_baotri, loai_chi_phi: "bao_duong", hang_muc: "banh_xe", noi_dung: "Bơm lốp, kiểm tra độ mòn", so_tien: "20000" },
  ]);

  // ── 17. Ticket ────────────────────────────────────────────────
  console.log("→ Ticket...");
  const ticketData = await db
    .insert(Ticket)
    .values([
      { id_khach: k2.id_khach, tieu_de: "Xe bị trầy sơn khi trả", noi_dung: "Khi tôi nhận xe, xe đã có vết trầy nhỏ phía trước. Tôi muốn xác nhận không bị tính phí.", do_uu_tien: "cao", trang_thai: "da_tiep_nhan" },
      { id_khach: k4.id_khach, tieu_de: "Hỏi về chính sách gia hạn thuê", noi_dung: "Tôi muốn gia hạn thêm 2 ngày, phí tính thế nào? Có áp dụng khuyến mãi không?", do_uu_tien: "binh_thuong", trang_thai: "da_dong" },
      { id_khach: k5.id_khach, tieu_de: "Chưa nhận được xác nhận đặt xe", noi_dung: "Tôi đã đặt xe từ hôm qua nhưng chưa có email xác nhận nào. Vui lòng kiểm tra giúp tôi.", do_uu_tien: "khan_cap", trang_thai: "dang_xu_ly" },
      { id_khach: k1.id_khach, tieu_de: "Đề xuất thêm xe điện", noi_dung: "Tôi thấy dịch vụ rất tốt! Mong đơn vị bổ sung thêm xe điện cho thuê, tôi sẵn sàng thuê.", do_uu_tien: "binh_thuong", trang_thai: "cho_tiep_nhan" },
      { id_khach: k3.id_khach, tieu_de: "Xe bị hỏng đèn pha giữa chuyến", noi_dung: "Trong lúc đang thuê, đèn pha xe đột ngột tắt vào ban đêm. Rất nguy hiểm. Tôi cần được hỗ trợ.", do_uu_tien: "khan_cap", trang_thai: "dang_xu_ly" },
    ])
    .returning({ id_ticket: Ticket.id_ticket });

  // ── 18. PhanHoiTicket ─────────────────────────────────────────
  console.log("→ PhanHoiTicket...");
  await db.insert(PhanHoiTicket).values([
    { id_ticket: ticketData[0].id_ticket, nguoi_gui: "admin", noi_dung: "Chào chị Bích! Chúng tôi đã ghi nhận. Sẽ kiểm tra ảnh bàn giao và phản hồi trong 24h." },
    { id_ticket: ticketData[0].id_ticket, id_khach: k2.id_khach, nguoi_gui: "khach", noi_dung: "Vâng, tôi có chụp ảnh lại trước khi nhận xe. Xin kiểm tra giúp ạ." },
    { id_ticket: ticketData[1].id_ticket, nguoi_gui: "admin", noi_dung: "Anh có thể gia hạn trực tiếp qua app hoặc liên hệ hotline 1800-1234. Phí tính theo ngày thuê, có áp dụng mã WELCOME20." },
    { id_ticket: ticketData[1].id_ticket, id_khach: k4.id_khach, nguoi_gui: "khach", noi_dung: "Dạ cảm ơn, tôi sẽ gia hạn qua app ạ." },
    { id_ticket: ticketData[2].id_ticket, nguoi_gui: "admin", noi_dung: "Xin lỗi vì sự bất tiện. Chúng tôi đang kiểm tra hệ thống email. Email xác nhận sẽ đến trong 15 phút." },
    { id_ticket: ticketData[4].id_ticket, nguoi_gui: "admin", noi_dung: "Rất xin lỗi vì sự cố này! Vui lòng dừng xe an toàn, chúng tôi sẽ cử kỹ thuật viên đến hỗ trợ trong 30 phút." },
  ]);

  // ── 19. TinNhan ───────────────────────────────────────────────
  console.log("→ TinNhan...");
  await db.insert(TinNhan).values([
    { id_khach: k1.id_khach, noi_dung: "Chào shop! Tôi muốn hỏi xe Honda Wave còn trống không ạ?", nguoi_gui: "khach" },
    { id_khach: k1.id_khach, noi_dung: "Chào anh An! Honda Wave Alpha hiện còn trống từ ngày 18/4. Anh muốn đặt ngày nào ạ?", nguoi_gui: "admin" },
    { id_khach: k1.id_khach, noi_dung: "Cho tôi đặt từ 18/4 đến 25/4 được không?", nguoi_gui: "khach" },
    { id_khach: k1.id_khach, noi_dung: "Được ạ! Anh vào trang đặt xe và điền thông tin. Chúng tôi sẽ xác nhận trong 30 phút.", nguoi_gui: "admin" },
    { id_khach: k3.id_khach, noi_dung: "Shop có cung cấp mũ bảo hiểm kèm xe không?", nguoi_gui: "khach" },
    { id_khach: k3.id_khach, noi_dung: "Có ạ! Tất cả xe đều có mũ fullface đi kèm miễn phí. Phụ kiện khác (áo mưa, cốp sau) thuê thêm với giá ưu đãi.", nguoi_gui: "admin" },
    { id_khach: k5.id_khach, noi_dung: "Tôi đặt xe Exciter đi Đà Lạt, cần chú ý gì không shop?", nguoi_gui: "khach" },
    { id_khach: k5.id_khach, noi_dung: "Xe Exciter rất phù hợp đường đèo Đà Lạt! Anh nhớ mang theo bằng lái B2, kiểm tra lốp trước khi đi và liên hệ hotline nếu cần hỗ trợ.", nguoi_gui: "admin" },
  ]);

  // ── 20. KhuyenMaiXe ───────────────────────────────────────────
  console.log("→ KhuyenMaiXe...");
  await db.insert(KhuyenMaiXe).values([
    { id_khuyenmai: km2.id_khuyenmai, id_xe: xe2.id_xe },
    { id_khuyenmai: km2.id_khuyenmai, id_xe: xe5.id_xe },
    { id_khuyenmai: km4.id_khuyenmai, id_xe: xe4.id_xe },
    { id_khuyenmai: km4.id_khuyenmai, id_xe: xe6.id_xe },
  ]);

  // ── 21. DanhGia ───────────────────────────────────────────────
  console.log("→ DanhGia...");
  await db.insert(DanhGia).values([
    { id_khach: k1.id_khach, id_don: d1.id_don, so_sao: 5, noi_dung: "Xe sạch đẹp, nhân viên thân thiện. Sẽ quay lại lần sau!", phan_hoi: "Cảm ơn anh An đã tin tưởng! Chúng tôi luôn chào đón anh.", thoi_gian_phan_hoi: new Date("2025-03-06") },
    { id_khach: k4.id_khach, id_don: d4.id_don, so_sao: 4, noi_dung: "Xe đi khỏe, chạy Sài Gòn – Đà Lạt mượt. Chỉ tiếc hệ thống đặt xe đôi lúc hơi chậm.", phan_hoi: "Cảm ơn anh! Chúng tôi đang cải thiện hệ thống booking. Hẹn gặp lại!", thoi_gian_phan_hoi: new Date("2025-02-22") },
    { id_khach: k2.id_khach, id_don: d2.id_don, so_sao: 3, noi_dung: "Xe còn ổn nhưng cốp xe hơi chật. Nhân viên nhiệt tình, giải thích rõ ràng." },
  ]);

  console.log("✅ Seed dữ liệu hoàn tất!");
  await pool.end();
}

main().catch((err) => {
  console.error("❌ Lỗi seed:", err);
  process.exit(1);
});
