import bcrypt from "bcryptjs";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import {
  Xe, HinhAnh, PhuKien,
  KhachHang, TaiKhoan, NguoiLai, GiayTo,
  CauHinhBaoTri, KhuyenMai, KhuyenMaiXe,
  DonThue, ChiTietDonThue, HopDong, HoaDon, PhuLuc, PhiPhatSinh,
  BaoTri, ChiPhiBaoTri, DuLieuXe,
  Ticket, PhanHoiTicket, TinNhan, DanhGia,
  LichSuDonThue, ThongBaoAdmin,
} from "@workspace/db/schema";

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool);

const hash = (pw: string) => bcrypt.hashSync(pw, 10);

async function main() {
  console.log("🌱 Bắt đầu seed dữ liệu đầy đủ...\n");

  // ── 1. CauHinhBaoTri (1 dòng) ─────────────────────────────────
  console.log("→ CauHinhBaoTri (1 dòng)...");
  const [ch1] = await db.insert(CauHinhBaoTri).values({
    loai_nguong: "km", gia_tri: 3000, mo_ta: "Bảo dưỡng định kỳ mỗi 3,000 km",
  }).returning({ id_cauhinh: CauHinhBaoTri.id_cauhinh });

  // ── 2. KhachHang (20 dòng) ────────────────────────────────────
  console.log("→ KhachHang (20 dòng)...");
  const khData = await db.insert(KhachHang).values([
    { ten: "Nguyễn Văn An",     sdt: "0901234001", email: "an.nguyen@gmail.com",   gioi_tinh: "Nam", quoc_tich: "Việt Nam", dia_chi: "12 Lê Lợi, Q.1, TP.HCM",           id_phankhuc: 1 },
    { ten: "Trần Thị Bích",     sdt: "0901234002", email: "bich.tran@gmail.com",  gioi_tinh: "Nữ",  quoc_tich: "Việt Nam", dia_chi: "45 Nguyễn Huệ, Q.1, TP.HCM",        id_phankhuc: 1 },
    { ten: "Lê Minh Khoa",      sdt: "0901234003", email: "khoa.le@gmail.com",    gioi_tinh: "Nam", quoc_tich: "Việt Nam", dia_chi: "78 Trần Hưng Đạo, Q.5, TP.HCM",     id_phankhuc: 2 },
    { ten: "Phạm Thu Dung",     sdt: "0901234004", email: "dung.pham@gmail.com",  gioi_tinh: "Nữ",  quoc_tich: "Việt Nam", dia_chi: "33 Võ Thị Sáu, Q.3, TP.HCM",        id_phankhuc: 2 },
    { ten: "Hoàng Đức Huy",     sdt: "0901234005", email: "huy.hoang@gmail.com",  gioi_tinh: "Nam", quoc_tich: "Việt Nam", dia_chi: "19 Đinh Tiên Hoàng, Q. Bình Thạnh", id_phankhuc: 1 },
    { ten: "Vũ Thị Lan",        sdt: "0901234006", email: "lan.vu@gmail.com",     gioi_tinh: "Nữ",  quoc_tich: "Việt Nam", dia_chi: "56 CMT8, Q.3, TP.HCM",               id_phankhuc: 3 },
    { ten: "Đặng Văn Mạnh",     sdt: "0901234007", email: "manh.dang@gmail.com",  gioi_tinh: "Nam", quoc_tich: "Việt Nam", dia_chi: "102 Lạc Long Quân, Q.11",            id_phankhuc: 2 },
    { ten: "Bùi Thị Ngọc",      sdt: "0901234008", email: "ngoc.bui@gmail.com",   gioi_tinh: "Nữ",  quoc_tich: "Việt Nam", dia_chi: "7 Phan Đình Phùng, Q. PN",           id_phankhuc: 4 },
    { ten: "Trương Minh Quân",   sdt: "0901234009", email: "quan.truong@gmail.com",gioi_tinh: "Nam", quoc_tich: "Việt Nam", dia_chi: "24 Hoàng Diệu, Q.4, TP.HCM",        id_phankhuc: 3 },
    { ten: "Đinh Thị Phương",   sdt: "0901234010", email: "phuong.dinh@gmail.com",gioi_tinh: "Nữ",  quoc_tich: "Việt Nam", dia_chi: "88 Đinh Bộ Lĩnh, Q. Bình Thạnh",   id_phankhuc: 4 },
    { ten: "Lý Văn Rong",       sdt: "0901234011", email: "rong.ly@gmail.com",    gioi_tinh: "Nam", quoc_tich: "Việt Nam", dia_chi: "15 Trần Phú, Q.5, TP.HCM",           id_phankhuc: 2 },
    { ten: "Ngô Thị Sương",     sdt: "0901234012", email: "suong.ngo@gmail.com",  gioi_tinh: "Nữ",  quoc_tich: "Việt Nam", dia_chi: "37 Nguyễn Thái Học, Q.1",            id_phankhuc: 1 },
    { ten: "Phan Văn Tài",      sdt: "0901234013", email: "tai.phan@gmail.com",   gioi_tinh: "Nam", quoc_tich: "Việt Nam", dia_chi: "61 Lý Thường Kiệt, Q.10",            id_phankhuc: 3 },
    { ten: "Huỳnh Thị Uyên",    sdt: "0901234014", email: "uyen.huynh@gmail.com", gioi_tinh: "Nữ",  quoc_tich: "Việt Nam", dia_chi: "9 Hai Bà Trưng, Q.1, TP.HCM",       id_phankhuc: 1 },
    { ten: "Cao Minh Vũ",       sdt: "0901234015", email: "vu.cao@gmail.com",     gioi_tinh: "Nam", quoc_tich: "Việt Nam", dia_chi: "44 Yersin, Q.1, TP.HCM",             id_phankhuc: 2 },
    { ten: "Lưu Thị Xuân",      sdt: "0901234016", email: "xuan.luu@gmail.com",   gioi_tinh: "Nữ",  quoc_tich: "Việt Nam", dia_chi: "5 Bùi Viện, Q.1, TP.HCM",           id_phankhuc: 4 },
    { ten: "Mai Văn Yên",       sdt: "0901234017", email: "yen.mai@gmail.com",    gioi_tinh: "Nam", quoc_tich: "Việt Nam", dia_chi: "22 Nguyễn Đình Chiểu, Q.3",          id_phankhuc: 3 },
    { ten: "James Wilson",      sdt: "0901234018", email: "james.w@gmail.com",    gioi_tinh: "Nam", quoc_tich: "Anh",      dia_chi: "Khách sạn Liberty, Q.1",             id_phankhuc: 4 },
    { ten: "Sophie Dubois",     sdt: "0901234019", email: "sophie.d@gmail.com",   gioi_tinh: "Nữ",  quoc_tich: "Pháp",    dia_chi: "Khách sạn Rex, Q.1",                 id_phankhuc: 4 },
    { ten: "Kenji Tanaka",      sdt: "0901234020", email: "kenji.t@gmail.com",    gioi_tinh: "Nam", quoc_tich: "Nhật",    dia_chi: "Khách sạn Caravelle, Q.1",           id_phankhuc: 2 },
  ]).returning({ id: KhachHang.id_khach });
  const kIds = khData.map(r => r.id);

  // ── 4. TaiKhoan cho KhachHang ────────────────────────────────
  console.log("→ TaiKhoan (20 dòng)...");
  const usernames = [
    "nguyen.van.an","tran.thi.bich","le.minh.khoa","pham.thu.dung","hoang.duc.huy",
    "vu.thi.lan","dang.van.manh","bui.thi.ngoc","truong.minh.quan","dinh.thi.phuong",
    "ly.van.rong","ngo.thi.suong","phan.van.tai","huynh.thi.uyen","cao.minh.vu",
    "luu.thi.xuan","mai.van.yen","james.wilson","sophie.dubois","kenji.tanaka",
  ];
  await db.insert(TaiKhoan).values(
    kIds.map((id, i) => ({
      ten_tai_khoan: usernames[i],
      mat_khau: hash("123456"),
      vai_tro: "khach" as const,
      id_khach: id,
      trang_thai: "active" as const,
    }))
  );

  // ── 5. Xe (10 chiếc) ─────────────────────────────────────────
  console.log("→ Xe (10 chiếc)...");
  const xeData = await db.insert(Xe).values([
    { ten_xe: "Honda Wave Alpha", hang_xe: "Honda", loai_xe: "xe so", bien_so: "51H-12345", gia_thue: "180000", mo_ta: "Xe số phổ thông, tiết kiệm nhiên liệu, phù hợp đi lại hàng ngày.", trang_thai: "san_sang", hien_thi: true, mau_xe: "Đỏ đen", nam_san_xuat: 2022, odo_hien_tai: 8500, trong_luong: 98, muc_dich: "di_pho", dung_tich_cc: 110 },
    { ten_xe: "Honda Air Blade", hang_xe: "Honda", loai_xe: "xe ga", bien_so: "51H-23456", gia_thue: "220000", mo_ta: "Xe ga thể thao, công nghệ eSP, tiết kiệm xăng vượt trội.", trang_thai: "san_sang", hien_thi: true, mau_xe: "Xanh bạc", nam_san_xuat: 2023, odo_hien_tai: 4200, trong_luong: 107, muc_dich: "di_pho", dung_tich_cc: 125 },
    { ten_xe: "Yamaha Exciter 155", hang_xe: "Yamaha", loai_xe: "xe con tay", bien_so: "51H-34567", gia_thue: "280000", mo_ta: "Xe côn tay mạnh mẽ, thiết kế thể thao, lý tưởng cho người trẻ năng động.", trang_thai: "san_sang", hien_thi: true, mau_xe: "Đen vàng", nam_san_xuat: 2023, odo_hien_tai: 6700, trong_luong: 118, muc_dich: "di_phuot", dung_tich_cc: 155 },
    { ten_xe: "Honda SH 150i", hang_xe: "Honda", loai_xe: "xe ga", bien_so: "51H-45678", gia_thue: "350000", mo_ta: "Xe ga cao cấp, hệ thống phanh ABS, Smart Key, lịch lãm và tiện nghi.", trang_thai: "dang_thue", hien_thi: true, mau_xe: "Trắng bạc", nam_san_xuat: 2022, odo_hien_tai: 12000, trong_luong: 131, muc_dich: "di_pho", dung_tich_cc: 150 },
    { ten_xe: "Yamaha NMax 155", hang_xe: "Yamaha", loai_xe: "xe ga", bien_so: "51H-56789", gia_thue: "300000", mo_ta: "Xe ga cao cấp với tính năng ABS, VVA, phù hợp đường dài.", trang_thai: "san_sang", hien_thi: true, mau_xe: "Xanh navy", nam_san_xuat: 2023, odo_hien_tai: 5300, trong_luong: 130, muc_dich: "di_xa", dung_tich_cc: 155 },
    { ten_xe: "Honda CB150 Verza", hang_xe: "Honda", loai_xe: "xe so", bien_so: "51H-67890", gia_thue: "250000", mo_ta: "Xe số dáng naked bike, động cơ SOHC mạnh mẽ, phù hợp phượt xa.", trang_thai: "san_sang", hien_thi: true, mau_xe: "Đỏ", nam_san_xuat: 2021, odo_hien_tai: 15200, trong_luong: 127, muc_dich: "di_phuot", dung_tich_cc: 150 },
    { ten_xe: "Vespa Sprint 125", hang_xe: "Piaggio", loai_xe: "xe ga", bien_so: "51H-78901", gia_thue: "400000", mo_ta: "Xe ga phong cách Ý cổ điển, thích hợp chụp ảnh và đi dạo phố.", trang_thai: "san_sang", hien_thi: true, mau_xe: "Đỏ kem", nam_san_xuat: 2022, odo_hien_tai: 3800, trong_luong: 121, muc_dich: "di_pho", dung_tich_cc: 125 },
    { ten_xe: "Suzuki Raider R150 Fi", hang_xe: "Suzuki", loai_xe: "xe con tay", bien_so: "51H-89012", gia_thue: "270000", mo_ta: "Xe côn tay nhỏ gọn, động cơ phun xăng điện tử, tiêu hao nhiên liệu thấp.", trang_thai: "dang_bao_tri", hien_thi: true, mau_xe: "Đen", nam_san_xuat: 2021, odo_hien_tai: 18400, trong_luong: 115, muc_dich: "di_phuot", dung_tich_cc: 150 },
    { ten_xe: "VinFast Feliz S", hang_xe: "VinFast", loai_xe: "xe dien", bien_so: "51H-90123", gia_thue: "200000", mo_ta: "Xe máy điện thân thiện môi trường, yên tĩnh, sạc pin tiện lợi.", trang_thai: "san_sang", hien_thi: true, mau_xe: "Trắng", nam_san_xuat: 2023, odo_hien_tai: 2100, trong_luong: 96, muc_dich: "di_pho", dung_tich_cc: null },
    { ten_xe: "Honda Winner X", hang_xe: "Honda", loai_xe: "xe con tay", bien_so: "51H-01234", gia_thue: "260000", mo_ta: "Xe côn tay mạnh mẽ, phun xăng điện tử, thiết kế thể thao ấn tượng.", trang_thai: "san_sang", hien_thi: true, mau_xe: "Vàng đen", nam_san_xuat: 2022, odo_hien_tai: 9600, trong_luong: 116, muc_dich: "di_phuot", dung_tich_cc: 150 },
  ]).returning({ id: Xe.id_xe });
  // Fix: remove the typo "san_sandy" above - use san_sang
  const xIds = xeData.map(r => r.id);

  // ── 6. HinhAnh — 3 ảnh mỗi xe ────────────────────────────────
  console.log("→ HinhAnh cho Xe (3 ảnh/xe)...");
  const xeImages = [
    "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600",
    "https://images.unsplash.com/photo-1609630875171-b1321377ee65?w=600",
    "https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?w=600",
    "https://images.unsplash.com/photo-1600880292203-757bb62b4baf?w=600",
    "https://images.unsplash.com/photo-1571068316344-75bc76f77890?w=600",
    "https://images.unsplash.com/photo-1449426468159-d96dbf08f19f?w=600",
    "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=600",
    "https://images.unsplash.com/photo-1558980394-0a06c4631733?w=600",
    "https://images.unsplash.com/photo-1601758065893-25c11be3d3c0?w=600",
    "https://images.unsplash.com/photo-1520175480921-4edfa2983e0f?w=600",
  ];
  const xeAngleImages = [
    "https://images.unsplash.com/photo-1558618047-3c8c76ca7d13?w=600",
    "https://images.unsplash.com/photo-1509395062183-a6c0b7b7e5db?w=600",
    "https://images.unsplash.com/photo-1617783851869-4a4e92c0f00e?w=600",
  ];
  const hinhAnhXeRows: any[] = [];
  for (let i = 0; i < xIds.length; i++) {
    hinhAnhXeRows.push({ id_xe: xIds[i], url: xeImages[i], thu_tu: 1, la_anh_chinh: true });
    hinhAnhXeRows.push({ id_xe: xIds[i], url: xeAngleImages[i % 3], thu_tu: 2, la_anh_chinh: false });
    hinhAnhXeRows.push({ id_xe: xIds[i], url: `https://placehold.co/600x400/222/fff?text=Xe+${i+1}+Chi+Tiet`, thu_tu: 3, la_anh_chinh: false });
  }
  await db.insert(HinhAnh).values(hinhAnhXeRows);

  // ── 7. PhuKien (20 phụ kiện, 2 mỗi xe) ──────────────────────
  console.log("→ PhuKien (20 dòng)...");
  const phuKienNames = [
    ["Mũ bảo hiểm fullface", "Áo mưa đôi"],
    ["Mũ bảo hiểm 3/4", "Túi treo ghi đông"],
    ["Mũ bảo hiểm fullface", "Đồ sửa xe khẩn cấp"],
    ["Mũ bảo hiểm 3/4", "Đế giữ điện thoại"],
    ["Mũ bảo hiểm fullface", "Bơm lốp mini"],
    ["Mũ bảo hiểm nửa đầu", "Dây buộc hành lý"],
    ["Mũ bảo hiểm fullface", "Túi đựng đồ sau xe"],
    ["Mũ bảo hiểm 3/4", "Găng tay lái xe"],
    ["Mũ bảo hiểm fullface", "Bộ dụng cụ sửa chữa"],
    ["Mũ bảo hiểm nửa đầu", "Đèn xe LED"],
  ];
  const pkData = await db.insert(PhuKien).values(
    xIds.flatMap((xid, i) => [
      { id_xe: xid, ten_phu_kien: phuKienNames[i][0], trang_thai: "san_sang" as const, gia: "50000" },
      { id_xe: xid, ten_phu_kien: phuKienNames[i][1], trang_thai: "san_sang" as const, gia: "30000" },
    ])
  ).returning({ id: PhuKien.id_phukien, id_xe: PhuKien.id_xe });
  const pkIds = pkData.map(r => r.id);

  // HinhAnh cho PhuKien (3 ảnh)
  console.log("→ HinhAnh cho PhuKien (3 ảnh)...");
  await db.insert(HinhAnh).values([
    { id_xe: xIds[0], id_phukien: pkIds[0], url: "https://placehold.co/400x300/1a73e8/white?text=Mu+Fullface", thu_tu: 1, la_anh_chinh: true },
    { id_xe: xIds[1], id_phukien: pkIds[2], url: "https://placehold.co/400x300/34a853/white?text=Mu+3/4", thu_tu: 1, la_anh_chinh: true },
    { id_xe: xIds[2], id_phukien: pkIds[4], url: "https://placehold.co/400x300/ea4335/white?text=Bo+Sua+Xe", thu_tu: 1, la_anh_chinh: true },
  ]);

  // ── 8. KhuyenMai (5 dòng) ────────────────────────────────────
  console.log("→ KhuyenMai (5 dòng)...");
  const kmData = await db.insert(KhuyenMai).values([
    { ten_ma: "MOTO10",   gia_tri: "10", loai: "ma_giam_gia", loai_giam: "phan_tram", mo_ta: "Giảm 10% tổng đơn",        ngay_ap_dung: new Date("2026-01-01"), ngay_ket_thuc: new Date("2026-12-31"), ap_dung_tat_ca: true, trang_thai: "hoat_dong" },
    { ten_ma: "MOTO50K",  gia_tri: "50000", loai: "ma_giam_gia", loai_giam: "so_tien", mo_ta: "Giảm 50,000đ đơn từ 500K", ngay_ap_dung: new Date("2026-01-01"), ngay_ket_thuc: new Date("2026-12-31"), ap_dung_tat_ca: true, trang_thai: "hoat_dong" },
    { ten_ma: "WELCOME",  gia_tri: "15", loai: "ma_giam_gia", loai_giam: "phan_tram", mo_ta: "Chào mừng khách mới - giảm 15%", ngay_ap_dung: new Date("2026-01-01"), ngay_ket_thuc: new Date("2026-06-30"), ap_dung_tat_ca: true, trang_thai: "hoat_dong" },
    { ten_ma: "SUMMER26", gia_tri: "20", loai: "flash_sale",    loai_giam: "phan_tram", mo_ta: "Flash sale mùa hè - giảm 20%", ngay_ap_dung: new Date("2026-06-01"), ngay_ket_thuc: new Date("2026-08-31"), ap_dung_tat_ca: false, trang_thai: "hoat_dong" },
    { ten_ma: "VIP2026",  gia_tri: "100000", loai: "ma_giam_gia", loai_giam: "so_tien", mo_ta: "Ưu đãi khách VIP - giảm 100K", ngay_ap_dung: new Date("2026-01-01"), ngay_ket_thuc: new Date("2026-12-31"), ap_dung_tat_ca: false, trang_thai: "tam_dung" },
  ]).returning({ id: KhuyenMai.id_khuyenmai });
  const kmIds = kmData.map(r => r.id);

  // KhuyenMaiXe cho SUMMER26 và VIP2026 (áp dụng cho 3 xe cụ thể)
  await db.insert(KhuyenMaiXe).values([
    { id_khuyenmai: kmIds[3], id_xe: xIds[0] },
    { id_khuyenmai: kmIds[3], id_xe: xIds[2] },
    { id_khuyenmai: kmIds[3], id_xe: xIds[6] },
    { id_khuyenmai: kmIds[4], id_xe: xIds[3] },
    { id_khuyenmai: kmIds[4], id_xe: xIds[6] },
  ]);

  // ── 9. NguoiLai (20 dòng) ────────────────────────────────────
  console.log("→ NguoiLai (20 dòng)...");
  const nlData = await db.insert(NguoiLai).values([
    { ten: "Nguyễn Văn An",     sdt: "0901234001" },
    { ten: "Lê Minh Khoa",      sdt: "0901234003" },
    { ten: "Hoàng Đức Huy",     sdt: "0901234005" },
    { ten: "Đặng Văn Mạnh",     sdt: "0901234007" },
    { ten: "Trương Minh Quân",  sdt: "0901234009" },
    { ten: "Lý Văn Rong",       sdt: "0901234011" },
    { ten: "Phan Văn Tài",      sdt: "0901234013" },
    { ten: "Cao Minh Vũ",       sdt: "0901234015" },
    { ten: "Mai Văn Yên",       sdt: "0901234017" },
    { ten: "James Wilson",      sdt: "0901234018" },
    { ten: "Kenji Tanaka",      sdt: "0901234020" },
    { ten: "Trần Thị Bích",     sdt: "0901234002" },
    { ten: "Phạm Thu Dung",     sdt: "0901234004" },
    { ten: "Vũ Thị Lan",        sdt: "0901234006" },
    { ten: "Bùi Thị Ngọc",      sdt: "0901234008" },
    { ten: "Đinh Thị Phương",   sdt: "0901234010" },
    { ten: "Ngô Thị Sương",     sdt: "0901234012" },
    { ten: "Huỳnh Thị Uyên",    sdt: "0901234014" },
    { ten: "Lưu Thị Xuân",      sdt: "0901234016" },
    { ten: "Sophie Dubois",     sdt: "0901234019" },
  ]).returning({ id: NguoiLai.id_nguoilai });
  const nlIds = nlData.map(r => r.id);

  // ── 10. GiayTo (20 dòng) ──────────────────────────────────────
  console.log("→ GiayTo (20 dòng)...");
  await db.insert(GiayTo).values([
    { id_nguoilai: nlIds[0], loai_giay_to: "cccd_truoc",  file_anh: "https://placehold.co/800x500/1a73e8/white?text=CCCD+Truoc+NVA",  trang_thai: "hop_le" },
    { id_nguoilai: nlIds[0], loai_giay_to: "cccd_sau",    file_anh: "https://placehold.co/800x500/1a73e8/white?text=CCCD+Sau+NVA",    trang_thai: "hop_le" },
    { id_nguoilai: nlIds[1], loai_giay_to: "cccd_truoc",  file_anh: "https://placehold.co/800x500/1a73e8/white?text=CCCD+Truoc+LMK",  trang_thai: "hop_le" },
    { id_nguoilai: nlIds[1], loai_giay_to: "bang_lai",    file_anh: "https://placehold.co/800x500/34a853/white?text=Bang+Lai+LMK",    trang_thai: "hop_le" },
    { id_nguoilai: nlIds[2], loai_giay_to: "cccd_truoc",  file_anh: "https://placehold.co/800x500/1a73e8/white?text=CCCD+Truoc+HĐH",  trang_thai: "hop_le" },
    { id_nguoilai: nlIds[2], loai_giay_to: "ho_chieu",    file_anh: "https://placehold.co/800x500/fbbc05/white?text=Ho+Chieu+HĐH",   trang_thai: "cho_duyet" },
    { id_nguoilai: nlIds[3], loai_giay_to: "cccd_truoc",  file_anh: "https://placehold.co/800x500/1a73e8/white?text=CCCD+Truoc+ĐVM",  trang_thai: "hop_le" },
    { id_nguoilai: nlIds[3], loai_giay_to: "cccd_sau",    file_anh: "https://placehold.co/800x500/1a73e8/white?text=CCCD+Sau+ĐVM",    trang_thai: "hop_le" },
    { id_nguoilai: nlIds[4], loai_giay_to: "cccd_truoc",  file_anh: "https://placehold.co/800x500/1a73e8/white?text=CCCD+Truoc+TMQ",  trang_thai: "cho_duyet" },
    { id_nguoilai: nlIds[5], loai_giay_to: "cccd_truoc",  file_anh: "https://placehold.co/800x500/1a73e8/white?text=CCCD+LVR",        trang_thai: "hop_le" },
    { id_nguoilai: nlIds[5], loai_giay_to: "bang_lai",    file_anh: "https://placehold.co/800x500/34a853/white?text=Bang+Lai+LVR",    trang_thai: "khong_hop_le", ghi_chu: "Bằng hết hạn" },
    { id_nguoilai: nlIds[6], loai_giay_to: "cccd_truoc",  file_anh: "https://placehold.co/800x500/1a73e8/white?text=CCCD+PVT",        trang_thai: "hop_le" },
    { id_nguoilai: nlIds[7], loai_giay_to: "cccd_truoc",  file_anh: "https://placehold.co/800x500/1a73e8/white?text=CCCD+CMV",        trang_thai: "hop_le" },
    { id_nguoilai: nlIds[7], loai_giay_to: "cccd_sau",    file_anh: "https://placehold.co/800x500/1a73e8/white?text=CCCD+Sau+CMV",    trang_thai: "hop_le" },
    { id_nguoilai: nlIds[8], loai_giay_to: "cccd_truoc",  file_anh: "https://placehold.co/800x500/1a73e8/white?text=CCCD+MVY",        trang_thai: "cho_duyet" },
    { id_nguoilai: nlIds[9], loai_giay_to: "ho_chieu",    file_anh: "https://placehold.co/800x500/fbbc05/white?text=Passport+James",  trang_thai: "hop_le" },
    { id_nguoilai: nlIds[9], loai_giay_to: "bang_lai",    file_anh: "https://placehold.co/800x500/34a853/white?text=License+James",   trang_thai: "hop_le" },
    { id_nguoilai: nlIds[10], loai_giay_to: "ho_chieu",   file_anh: "https://placehold.co/800x500/fbbc05/white?text=Passport+Kenji", trang_thai: "hop_le" },
    { id_nguoilai: nlIds[11], loai_giay_to: "cccd_truoc", file_anh: "https://placehold.co/800x500/1a73e8/white?text=CCCD+TTB",        trang_thai: "hop_le" },
    { id_nguoilai: nlIds[19], loai_giay_to: "ho_chieu",   file_anh: "https://placehold.co/800x500/fbbc05/white?text=Passport+Sophie",trang_thai: "cho_duyet" },
  ]);

  // ── 11. DonThue (20 đơn) ─────────────────────────────────────
  // Phân bổ: 6 hoan_tat, 4 dang_thue, 2 cho_nhan_xe, 3 cho_ky_hop_dong, 3 cho_xac_nhan, 2 huy
  console.log("→ DonThue (20 đơn)...");
  const now = new Date();
  const d = (daysAgo: number) => new Date(now.getTime() - daysAgo * 86400000);
  const df = (daysFromNow: number) => new Date(now.getTime() + daysFromNow * 86400000);

  const donData = await db.insert(DonThue).values([
    // hoan_tat (6)
    { id_khach: kIds[0], ngay_dat: d(30), tong_gia_thue: "540000",  tong_tien_thue: "486000",  tien_coc: "145800", trang_thai: "hoan_tat", id_khuyenmai: kmIds[0] },
    { id_khach: kIds[1], ngay_dat: d(25), tong_gia_thue: "660000",  tong_tien_thue: "660000",  tien_coc: "198000", trang_thai: "hoan_tat" },
    { id_khach: kIds[2], ngay_dat: d(20), tong_gia_thue: "840000",  tong_tien_thue: "756000",  tien_coc: "226800", trang_thai: "hoan_tat", id_khuyenmai: kmIds[1] },
    { id_khach: kIds[3], ngay_dat: d(18), tong_gia_thue: "700000",  tong_tien_thue: "700000",  tien_coc: "210000", trang_thai: "hoan_tat" },
    { id_khach: kIds[4], ngay_dat: d(15), tong_gia_thue: "900000",  tong_tien_thue: "765000",  tien_coc: "229500", trang_thai: "hoan_tat", id_khuyenmai: kmIds[2] },
    { id_khach: kIds[9], ngay_dat: d(12), tong_gia_thue: "1200000", tong_tien_thue: "1200000", tien_coc: "360000", trang_thai: "hoan_tat" },
    // dang_thue (4)
    { id_khach: kIds[5], ngay_dat: d(5),  tong_gia_thue: "880000",  tong_tien_thue: "880000",  tien_coc: "264000", trang_thai: "dang_thue" },
    { id_khach: kIds[6], ngay_dat: d(3),  tong_gia_thue: "560000",  tong_tien_thue: "560000",  tien_coc: "168000", trang_thai: "dang_thue" },
    { id_khach: kIds[7], ngay_dat: d(4),  tong_gia_thue: "1050000", tong_tien_thue: "945000",  tien_coc: "283500", trang_thai: "dang_thue", id_khuyenmai: kmIds[0] },
    { id_khach: kIds[19], ngay_dat: d(2), tong_gia_thue: "1200000", tong_tien_thue: "1200000", tien_coc: "360000", trang_thai: "dang_thue" },
    // cho_nhan_xe (2)
    { id_khach: kIds[8],  ngay_dat: d(1), tong_gia_thue: "780000",  tong_tien_thue: "780000",  tien_coc: "234000", trang_thai: "cho_nhan_xe", han_ky_hop_dong: df(1) },
    { id_khach: kIds[10], ngay_dat: d(1), tong_gia_thue: "540000",  tong_tien_thue: "540000",  tien_coc: "162000", trang_thai: "cho_nhan_xe", han_ky_hop_dong: df(1) },
    // cho_ky_hop_dong (3)
    { id_khach: kIds[11], ngay_dat: d(1), tong_gia_thue: "660000", tong_tien_thue: "660000", tien_coc: "198000", trang_thai: "cho_ky_hop_dong", han_ky_hop_dong: df(1) },
    { id_khach: kIds[12], ngay_dat: now,  tong_gia_thue: "840000", tong_tien_thue: "840000", tien_coc: "252000", trang_thai: "cho_ky_hop_dong", han_ky_hop_dong: df(1) },
    { id_khach: kIds[17], ngay_dat: now,  tong_gia_thue: "800000", tong_tien_thue: "800000", tien_coc: "240000", trang_thai: "cho_ky_hop_dong", han_ky_hop_dong: df(1) },
    // cho_xac_nhan (3)
    { id_khach: kIds[13], ngay_dat: now, tong_gia_thue: "350000", tong_tien_thue: "350000", tien_coc: "105000", trang_thai: "cho_xac_nhan" },
    { id_khach: kIds[14], ngay_dat: now, tong_gia_thue: "540000", tong_tien_thue: "540000", tien_coc: "162000", trang_thai: "cho_xac_nhan" },
    { id_khach: kIds[18], ngay_dat: now, tong_gia_thue: "400000", tong_tien_thue: "400000", tien_coc: "120000", trang_thai: "cho_xac_nhan" },
    // huy (2)
    { id_khach: kIds[15], ngay_dat: d(10), tong_gia_thue: "360000", tong_tien_thue: "360000", tien_coc: "108000", trang_thai: "huy" },
    { id_khach: kIds[16], ngay_dat: d(8),  tong_gia_thue: "520000", tong_tien_thue: "520000", tien_coc: "156000", trang_thai: "huy" },
  ]).returning({ id: DonThue.id_don });
  const dIds = donData.map(r => r.id);

  // ── 12. ChiTietDonThue (20 dòng, mỗi đơn 1 xe) ───────────────
  console.log("→ ChiTietDonThue (20 dòng)...");
  const ctData = [
    // hoan_tat (6 đơn)
    { id_don: dIds[0],  id_xe: xIds[0], id_nguoilai: nlIds[0],  gia_thue: "540000",  ngay_thue: d(30), ngay_tra: d(27), noi_nhan_xe: "Văn phòng MotoRent Q.1", noi_tra_xe: "Văn phòng MotoRent Q.1" },
    { id_don: dIds[1],  id_xe: xIds[1], id_nguoilai: nlIds[11], gia_thue: "660000",  ngay_thue: d(25), ngay_tra: d(22), noi_nhan_xe: "Văn phòng MotoRent Q.1", noi_tra_xe: "Văn phòng MotoRent Q.1" },
    { id_don: dIds[2],  id_xe: xIds[2], id_nguoilai: nlIds[1],  gia_thue: "840000",  ngay_thue: d(20), ngay_tra: d(17), noi_nhan_xe: "Văn phòng MotoRent Q.3", noi_tra_xe: "Văn phòng MotoRent Q.1" },
    { id_don: dIds[3],  id_xe: xIds[4], id_nguoilai: nlIds[12], gia_thue: "700000",  ngay_thue: d(18), ngay_tra: d(15), noi_nhan_xe: "Văn phòng MotoRent Q.1", noi_tra_xe: "Văn phòng MotoRent Q.1" },
    { id_don: dIds[4],  id_xe: xIds[6], id_nguoilai: nlIds[2],  gia_thue: "900000",  ngay_thue: d(15), ngay_tra: d(13), noi_nhan_xe: "Văn phòng MotoRent Q.1", noi_tra_xe: "Giao tận nơi KS Rex" },
    { id_don: dIds[5],  id_xe: xIds[9], id_nguoilai: nlIds[9],  gia_thue: "1200000", ngay_thue: d(12), ngay_tra: d(7),  noi_nhan_xe: "Sân bay Tân Sơn Nhất",   noi_tra_xe: "Sân bay Tân Sơn Nhất" },
    // dang_thue (4 đơn)
    { id_don: dIds[6],  id_xe: xIds[5], id_nguoilai: nlIds[13], gia_thue: "880000",  ngay_thue: d(5),  ngay_tra: df(3), noi_nhan_xe: "Văn phòng MotoRent Q.3", noi_tra_xe: "Văn phòng MotoRent Q.3" },
    { id_don: dIds[7],  id_xe: xIds[0], id_nguoilai: nlIds[3],  gia_thue: "560000",  ngay_thue: d(3),  ngay_tra: df(1), noi_nhan_xe: "Văn phòng MotoRent Q.1", noi_tra_xe: "Văn phòng MotoRent Q.1" },
    { id_don: dIds[8],  id_xe: xIds[6], id_nguoilai: nlIds[7],  gia_thue: "1050000", ngay_thue: d(4),  ngay_tra: df(4), noi_nhan_xe: "Giao tận nơi KS Caravelle", noi_tra_xe: "Giao tận nơi KS Caravelle" },
    { id_don: dIds[9],  id_xe: xIds[3], id_nguoilai: nlIds[19], gia_thue: "1200000", ngay_thue: d(2),  ngay_tra: df(5), noi_nhan_xe: "Sân bay Tân Sơn Nhất",   noi_tra_xe: "Sân bay Tân Sơn Nhất" },
    // cho_nhan_xe (2 đơn)
    { id_don: dIds[10], id_xe: xIds[4], id_nguoilai: nlIds[4],  gia_thue: "780000",  ngay_thue: df(1), ngay_tra: df(4), noi_nhan_xe: "Văn phòng MotoRent Q.1", noi_tra_xe: "Văn phòng MotoRent Q.1" },
    { id_don: dIds[11], id_xe: xIds[8], id_nguoilai: nlIds[1],  gia_thue: "540000",  ngay_thue: df(1), ngay_tra: df(4), noi_nhan_xe: "Văn phòng MotoRent Q.3", noi_tra_xe: "Văn phòng MotoRent Q.3" },
    // cho_ky_hop_dong (3 đơn)
    { id_don: dIds[12], id_xe: xIds[1], id_nguoilai: nlIds[16], gia_thue: "660000",  ngay_thue: df(2), ngay_tra: df(5), noi_nhan_xe: "Văn phòng MotoRent Q.1", noi_tra_xe: "Văn phòng MotoRent Q.1" },
    { id_don: dIds[13], id_xe: xIds[2], id_nguoilai: nlIds[5],  gia_thue: "840000",  ngay_thue: df(3), ngay_tra: df(6), noi_nhan_xe: "Văn phòng MotoRent Q.3", noi_tra_xe: "Văn phòng MotoRent Q.3" },
    { id_don: dIds[14], id_xe: xIds[9], id_nguoilai: nlIds[9],  gia_thue: "800000",  ngay_thue: df(2), ngay_tra: df(5), noi_nhan_xe: "Giao tận nơi KS Liberty", noi_tra_xe: "Giao tận nơi KS Liberty" },
    // cho_xac_nhan (3 đơn)
    { id_don: dIds[15], id_xe: xIds[6], id_nguoilai: nlIds[17], gia_thue: "350000",  ngay_thue: df(3), ngay_tra: df(4), noi_nhan_xe: "Văn phòng MotoRent Q.1", noi_tra_xe: "Văn phòng MotoRent Q.1" },
    { id_don: dIds[16], id_xe: xIds[0], id_nguoilai: nlIds[6],  gia_thue: "540000",  ngay_thue: df(4), ngay_tra: df(7), noi_nhan_xe: "Văn phòng MotoRent Q.3", noi_tra_xe: "Văn phòng MotoRent Q.3" },
    { id_don: dIds[17], id_xe: xIds[8], id_nguoilai: nlIds[18], gia_thue: "400000",  ngay_thue: df(5), ngay_tra: df(7), noi_nhan_xe: "Sân bay Tân Sơn Nhất",   noi_tra_xe: "Sân bay Tân Sơn Nhất" },
    // huy (2 đơn)
    { id_don: dIds[18], id_xe: xIds[5], id_nguoilai: nlIds[14], gia_thue: "360000",  ngay_thue: d(10), ngay_tra: d(8),  noi_nhan_xe: "Văn phòng MotoRent Q.1", noi_tra_xe: "Văn phòng MotoRent Q.1" },
    { id_don: dIds[19], id_xe: xIds[9], id_nguoilai: nlIds[15], gia_thue: "520000",  ngay_thue: d(8),  ngay_tra: d(6),  noi_nhan_xe: "Văn phòng MotoRent Q.3", noi_tra_xe: "Văn phòng MotoRent Q.3" },
  ];
  await db.insert(ChiTietDonThue).values(ctData as any[]);

  // Sync xe.trang_thai = 'dang_thue' for active rental orders (dIds[6..9])
  // xIds[0]=Wave Alpha, xIds[3]=SH150i, xIds[5]=CB150 Verza, xIds[6]=Vespa Sprint
  await db.update(Xe).set({ trang_thai: "dang_thue" })
    .where(inArray(Xe.id_xe, [xIds[0], xIds[3], xIds[5], xIds[6]]));

  // ── 13. HopDong ───────────────────────────────────────────────
  // 6 hoan_tat → da_hoan_thanh | 4 dang_thue → da_ky | 2 cho_nhan_xe → da_ky | 3 cho_ky → chua_ky | 2 huy → chua_ky
  console.log("→ HopDong (17 dòng)...");
  const hdRows = [
    // hoan_tat → da_hoan_thanh
    { id_don: dIds[0],  trang_thai: "da_hoan_thanh" as const, ngay_thue: d(30), ngay_tra: d(27), tong_tien_du_kien: "540000",  tien_coc: "145800", ten_xe: "Honda Wave Alpha",     bien_so: "51H-12345" },
    { id_don: dIds[1],  trang_thai: "da_hoan_thanh" as const, ngay_thue: d(25), ngay_tra: d(22), tong_tien_du_kien: "660000",  tien_coc: "198000", ten_xe: "Honda Air Blade",      bien_so: "51H-23456" },
    { id_don: dIds[2],  trang_thai: "da_hoan_thanh" as const, ngay_thue: d(20), ngay_tra: d(17), tong_tien_du_kien: "840000",  tien_coc: "226800", ten_xe: "Yamaha Exciter 155",   bien_so: "51H-34567" },
    { id_don: dIds[3],  trang_thai: "da_hoan_thanh" as const, ngay_thue: d(18), ngay_tra: d(15), tong_tien_du_kien: "700000",  tien_coc: "210000", ten_xe: "Yamaha NMax 155",      bien_so: "51H-56789" },
    { id_don: dIds[4],  trang_thai: "da_hoan_thanh" as const, ngay_thue: d(15), ngay_tra: d(13), tong_tien_du_kien: "900000",  tien_coc: "229500", ten_xe: "Vespa Sprint 125",     bien_so: "51H-78901" },
    { id_don: dIds[5],  trang_thai: "da_hoan_thanh" as const, ngay_thue: d(12), ngay_tra: d(7),  tong_tien_du_kien: "1200000", tien_coc: "360000", ten_xe: "Honda Winner X",       bien_so: "51H-01234" },
    // dang_thue → da_ky
    { id_don: dIds[6],  trang_thai: "da_ky" as const, ngay_thue: d(5),  ngay_tra: df(3), tong_tien_du_kien: "880000",  tien_coc: "264000", ten_xe: "Honda CB150 Verza",    bien_so: "51H-67890" },
    { id_don: dIds[7],  trang_thai: "da_ky" as const, ngay_thue: d(3),  ngay_tra: df(1), tong_tien_du_kien: "560000",  tien_coc: "168000", ten_xe: "Honda Wave Alpha",     bien_so: "51H-12345" },
    { id_don: dIds[8],  trang_thai: "da_ky" as const, ngay_thue: d(4),  ngay_tra: df(4), tong_tien_du_kien: "1050000", tien_coc: "283500", ten_xe: "Vespa Sprint 125",     bien_so: "51H-78901" },
    { id_don: dIds[9],  trang_thai: "da_ky" as const, ngay_thue: d(2),  ngay_tra: df(5), tong_tien_du_kien: "1200000", tien_coc: "360000", ten_xe: "Honda SH 150i",        bien_so: "51H-45678" },
    // cho_nhan_xe → da_ky (đã ký, chờ nhận xe)
    { id_don: dIds[10], trang_thai: "da_ky" as const, ngay_thue: df(1), ngay_tra: df(4), tong_tien_du_kien: "780000",  tien_coc: "234000", ten_xe: "Yamaha NMax 155",      bien_so: "51H-56789" },
    { id_don: dIds[11], trang_thai: "da_ky" as const, ngay_thue: df(1), ngay_tra: df(4), tong_tien_du_kien: "540000",  tien_coc: "162000", ten_xe: "VinFast Feliz S",      bien_so: "51H-90123" },
    // cho_ky_hop_dong → chua_ky
    { id_don: dIds[12], trang_thai: "chua_ky" as const, ngay_thue: df(2), ngay_tra: df(5), tong_tien_du_kien: "660000", tien_coc: "198000", ten_xe: "Honda Air Blade",   bien_so: "51H-23456" },
    { id_don: dIds[13], trang_thai: "chua_ky" as const, ngay_thue: df(3), ngay_tra: df(6), tong_tien_du_kien: "840000", tien_coc: "252000", ten_xe: "Yamaha Exciter 155", bien_so: "51H-34567" },
    { id_don: dIds[14], trang_thai: "chua_ky" as const, ngay_thue: df(2), ngay_tra: df(5), tong_tien_du_kien: "800000", tien_coc: "240000", ten_xe: "Honda Winner X",    bien_so: "51H-01234" },
    // huy → chua_ky
    { id_don: dIds[18], trang_thai: "chua_ky" as const, ngay_thue: d(10), ngay_tra: d(8), tong_tien_du_kien: "360000",  tien_coc: "108000", ten_xe: "Honda CB150 Verza",  bien_so: "51H-67890" },
    { id_don: dIds[19], trang_thai: "chua_ky" as const, ngay_thue: d(8),  ngay_tra: d(6), tong_tien_du_kien: "520000",  tien_coc: "156000", ten_xe: "Honda Winner X",    bien_so: "51H-01234" },
  ];
  const hpdData = await db.insert(HopDong).values(hdRows).returning({ id: HopDong.id_hopdong });
  const hpIds = hpdData.map(r => r.id);

  // ── 14. HoaDon ────────────────────────────────────────────────
  // Mỗi hợp đồng có 1 hóa đơn. Các đơn hoan_tat → da_thanh_toan; dang_thue/cho_nhan_xe → cho_thanh_toan
  console.log("→ HoaDon (20 dòng)...");
  const hoadonRows: any[] = [
    // hoan_tat (6) → da_thanh_toan — loại thanh_toan_don_thue
    { id_hopdong: hpIds[0],  tong_tien: "540000",  loai: "thanh_toan_don_thue", loai_thanh_toan: "tien_mat",  trang_thai: "da_thanh_toan" },
    { id_hopdong: hpIds[1],  tong_tien: "660000",  loai: "thanh_toan_don_thue", loai_thanh_toan: "online",    trang_thai: "da_thanh_toan" },
    { id_hopdong: hpIds[2],  tong_tien: "840000",  loai: "thanh_toan_don_thue", loai_thanh_toan: "tien_mat",  trang_thai: "da_thanh_toan" },
    { id_hopdong: hpIds[3],  tong_tien: "700000",  loai: "thanh_toan_don_thue", loai_thanh_toan: "online",    trang_thai: "da_thanh_toan" },
    { id_hopdong: hpIds[4],  tong_tien: "900000",  loai: "thanh_toan_don_thue", loai_thanh_toan: "tien_mat",  trang_thai: "da_thanh_toan" },
    { id_hopdong: hpIds[5],  tong_tien: "1200000", loai: "thanh_toan_don_thue", loai_thanh_toan: "online",    trang_thai: "da_thanh_toan" },
    // dang_thue (4) → đặt cọc đã thanh toán
    { id_hopdong: hpIds[6],  tong_tien: "264000",  loai: "thanh_toan_don_thue", loai_thanh_toan: "tien_mat",  trang_thai: "da_thanh_toan", ghi_chu: "Tiền cọc" },
    { id_hopdong: hpIds[7],  tong_tien: "168000",  loai: "thanh_toan_don_thue", loai_thanh_toan: "online",    trang_thai: "da_thanh_toan", ghi_chu: "Tiền cọc" },
    { id_hopdong: hpIds[8],  tong_tien: "283500",  loai: "thanh_toan_don_thue", loai_thanh_toan: "tien_mat",  trang_thai: "da_thanh_toan", ghi_chu: "Tiền cọc" },
    { id_hopdong: hpIds[9],  tong_tien: "360000",  loai: "thanh_toan_don_thue", loai_thanh_toan: "online",    trang_thai: "da_thanh_toan", ghi_chu: "Tiền cọc" },
    // cho_nhan_xe (2) → tiền cọc chờ thanh toán
    { id_hopdong: hpIds[10], tong_tien: "234000",  loai: "thanh_toan_don_thue", loai_thanh_toan: "tien_mat",  trang_thai: "cho_thanh_toan", ghi_chu: "Tiền cọc" },
    { id_hopdong: hpIds[11], tong_tien: "162000",  loai: "thanh_toan_don_thue", loai_thanh_toan: "online",    trang_thai: "cho_thanh_toan", ghi_chu: "Tiền cọc" },
    // cho_ky (3) → tiền cọc chờ
    { id_hopdong: hpIds[12], tong_tien: "198000", loai: "thanh_toan_don_thue", loai_thanh_toan: "tien_mat",  trang_thai: "cho_thanh_toan", ghi_chu: "Tiền cọc" },
    { id_hopdong: hpIds[13], tong_tien: "252000", loai: "thanh_toan_don_thue", loai_thanh_toan: "online",    trang_thai: "cho_thanh_toan", ghi_chu: "Tiền cọc" },
    { id_hopdong: hpIds[14], tong_tien: "240000", loai: "thanh_toan_don_thue", loai_thanh_toan: "tien_mat",  trang_thai: "cho_thanh_toan", ghi_chu: "Tiền cọc" },
    // huy
    { id_hopdong: hpIds[15], tong_tien: "108000", loai: "hoan_tien",           loai_thanh_toan: "tien_mat",  trang_thai: "da_thanh_toan", ghi_chu: "Hoàn cọc khi hủy" },
    { id_hopdong: hpIds[16], tong_tien: "156000", loai: "hoan_tien",           loai_thanh_toan: "online",    trang_thai: "da_thanh_toan", ghi_chu: "Hoàn cọc khi hủy" },
    // Thanh toán thêm cho 3 đơn hoan_tat có phát sinh
    { id_hopdong: hpIds[2],  tong_tien: "50000",  loai: "thanh_toan_them",     loai_thanh_toan: "tien_mat",  trang_thai: "da_thanh_toan", ghi_chu: "Phí trả trễ 1 tiếng" },
    { id_hopdong: hpIds[4],  tong_tien: "80000",  loai: "thanh_toan_them",     loai_thanh_toan: "tien_mat",  trang_thai: "da_thanh_toan", ghi_chu: "Phí xăng bổ sung" },
    { id_hopdong: hpIds[5],  tong_tien: "200000", loai: "thanh_toan_them",     loai_thanh_toan: "online",    trang_thai: "da_thanh_toan", ghi_chu: "Phí vệ sinh xe + trầy xước nhỏ" },
  ];
  const hdData = await db.insert(HoaDon).values(hoadonRows).returning({ id: HoaDon.id_hoadon });
  const hoadonIds = hdData.map(r => r.id);

  // ── 15. PhuLuc (gia hạn & đổi xe, 5 dòng) ────────────────────
  console.log("→ PhuLuc (5 dòng)...");
  await db.insert(PhuLuc).values([
    { id_hopdong: hpIds[6],  loai_phu_luc: "gia_han", thoi_gian_thue_moi: df(6),  tien_phat_sinh: "440000", trang_thai: "da_ky"      },
    { id_hopdong: hpIds[8],  loai_phu_luc: "gia_han", thoi_gian_thue_moi: df(8),  tien_phat_sinh: "525000", trang_thai: "chua_ky"    },
    { id_hopdong: hpIds[3],  loai_phu_luc: "doi_xe",  id_xe: xIds[4], ten_xe: "Yamaha NMax 155",  bien_so: "51H-56789", tien_phat_sinh: "0",      trang_thai: "da_hoan_thanh" },
    { id_hopdong: hpIds[0],  loai_phu_luc: "gia_han", thoi_gian_thue_moi: d(26),  tien_phat_sinh: "180000", trang_thai: "da_hoan_thanh" },
    { id_hopdong: hpIds[9],  loai_phu_luc: "gia_han", thoi_gian_thue_moi: df(10), tien_phat_sinh: "350000", trang_thai: "chua_ky"    },
  ]);

  // ── 16. PhiPhatSinh (10 dòng) ─────────────────────────────────
  console.log("→ PhiPhatSinh (10 dòng)...");
  await db.insert(PhiPhatSinh).values([
    { id_hopdong: hpIds[2],  id_hoadon: hoadonIds[17], ten_chi_phi: "Phí trả trễ 1 tiếng",         so_tien: "50000",  ghi_chu: "Khách trả muộn 1 tiếng" },
    { id_hopdong: hpIds[4],  id_hoadon: hoadonIds[18], ten_chi_phi: "Phí bổ sung xăng",             so_tien: "80000",  ghi_chu: "Xe trả về thiếu xăng" },
    { id_hopdong: hpIds[5],  id_hoadon: hoadonIds[19], ten_chi_phi: "Phí vệ sinh xe",               so_tien: "100000", ghi_chu: "Xe bẩn cần vệ sinh" },
    { id_hopdong: hpIds[5],  id_hoadon: hoadonIds[19], ten_chi_phi: "Phí trầy xước nhỏ",            so_tien: "100000", ghi_chu: "Trầy nhẹ mặt hông xe" },
    { id_hopdong: hpIds[6],  ten_chi_phi: "Phí gia hạn 3 ngày",                                     so_tien: "440000", ghi_chu: "Gia hạn thêm 3 ngày" },
    { id_hopdong: hpIds[8],  id_xe: xIds[6], ten_chi_phi: "Phí gia hạn thuê thêm",                  so_tien: "525000", ghi_chu: "Gia hạn thêm theo yêu cầu KH" },
    { id_hopdong: hpIds[1],  ten_chi_phi: "Phí mất mũ bảo hiểm",     id_phukien: pkIds[2], so_tien: "150000", ghi_chu: "KH làm mất 1 mũ bảo hiểm" },
    { id_hopdong: hpIds[3],  ten_chi_phi: "Phí đổi xe",                                              so_tien: "0",      ghi_chu: "Đổi xe do sự cố kỹ thuật" },
    { id_hopdong: hpIds[0],  ten_chi_phi: "Phí gia hạn 1 ngày",                                     so_tien: "180000", ghi_chu: "Gia hạn thêm 1 ngày" },
    { id_hopdong: hpIds[9],  ten_chi_phi: "Phí gia hạn 5 ngày",                                     so_tien: "350000", ghi_chu: "KH xin gia hạn thêm 5 ngày" },
  ]);

  // ── 17. BaoTri (20 dòng) ──────────────────────────────────────
  console.log("→ BaoTri (20 dòng)...");
  const btData = await db.insert(BaoTri).values([
    { id_xe: xIds[0], id_cauhinh: ch1.id_cauhinh, loai_bao_tri: "dinh_ky", mo_ta_nguyen_nhan: "Bảo dưỡng định kỳ 3,000 km",         ngay_bat_dau: d(60), ngay_ket_thuc: d(59), trang_thai: "hoan_thanh" },
    { id_xe: xIds[1], id_cauhinh: ch1.id_cauhinh, loai_bao_tri: "dinh_ky", mo_ta_nguyen_nhan: "Thay nhớt và lọc nhớt định kỳ",       ngay_bat_dau: d(45), ngay_ket_thuc: d(44), trang_thai: "hoan_thanh" },
    { id_xe: xIds[2], id_cauhinh: ch1.id_cauhinh, loai_bao_tri: "dinh_ky", mo_ta_nguyen_nhan: "Kiểm tra hệ thống phanh, lốp xe",     ngay_bat_dau: d(30), ngay_ket_thuc: d(29), trang_thai: "hoan_thanh" },
    { id_xe: xIds[3], id_cauhinh: ch1.id_cauhinh, loai_bao_tri: "dinh_ky", mo_ta_nguyen_nhan: "Bảo dưỡng định kỳ 3,000 km",         ngay_bat_dau: d(20), ngay_ket_thuc: d(19), trang_thai: "hoan_thanh" },
    { id_xe: xIds[7], loai_bao_tri: "khac",       mo_ta_nguyen_nhan: "Xe bị hỏng ổ khóa, cần thay mới",               ngay_bat_dau: d(5),  ngay_ket_thuc: df(2), trang_thai: "dang_thuc_hien" },
    { id_xe: xIds[5], id_cauhinh: ch1.id_cauhinh, loai_bao_tri: "dinh_ky", mo_ta_nguyen_nhan: "Thay lốp sau mòn",                    ngay_bat_dau: d(10), ngay_ket_thuc: d(9),  trang_thai: "hoan_thanh" },
    { id_xe: xIds[6], id_cauhinh: ch1.id_cauhinh, loai_bao_tri: "dinh_ky", mo_ta_nguyen_nhan: "Kiểm tra hệ thống điện",              ngay_bat_dau: d(35), ngay_ket_thuc: d(34), trang_thai: "hoan_thanh" },
    { id_xe: xIds[8], loai_bao_tri: "khac",       mo_ta_nguyen_nhan: "Thay pin xe điện",                                ngay_bat_dau: d(15), ngay_ket_thuc: d(13), trang_thai: "hoan_thanh" },
    { id_xe: xIds[9], id_cauhinh: ch1.id_cauhinh, loai_bao_tri: "dinh_ky", mo_ta_nguyen_nhan: "Bảo dưỡng toàn diện",               ngay_bat_dau: d(25), ngay_ket_thuc: d(23), trang_thai: "hoan_thanh" },
    { id_xe: xIds[4], id_cauhinh: ch1.id_cauhinh, loai_bao_tri: "dinh_ky", mo_ta_nguyen_nhan: "Thay dầu phanh, kiểm tra má phanh",   ngay_bat_dau: d(40), ngay_ket_thuc: d(39), trang_thai: "hoan_thanh" },
    { id_xe: xIds[0], loai_bao_tri: "khac",       mo_ta_nguyen_nhan: "Sửa chữa gương chiếu hậu bị vỡ",                 ngay_bat_dau: d(8),  ngay_ket_thuc: d(7),  trang_thai: "hoan_thanh" },
    { id_xe: xIds[1], loai_bao_tri: "khac",       mo_ta_nguyen_nhan: "Thay bộ nhớt hộp số",                            ngay_bat_dau: d(22), ngay_ket_thuc: d(21), trang_thai: "hoan_thanh" },
    { id_xe: xIds[2], loai_bao_tri: "khac",       mo_ta_nguyen_nhan: "Vá lốp, bơm lại áp suất",                        ngay_bat_dau: d(14), ngay_ket_thuc: d(14), trang_thai: "hoan_thanh" },
    { id_xe: xIds[3], loai_bao_tri: "khac",       mo_ta_nguyen_nhan: "Rửa xe và vệ sinh nội thất",                     ngay_bat_dau: d(3),  ngay_ket_thuc: d(3),  trang_thai: "hoan_thanh" },
    { id_xe: xIds[4], loai_bao_tri: "khac",       mo_ta_nguyen_nhan: "Thay lốp trước bị mòn",                          ngay_bat_dau: d(50), ngay_ket_thuc: d(49), trang_thai: "hoan_thanh" },
    { id_xe: xIds[5], loai_bao_tri: "khac",       mo_ta_nguyen_nhan: "Sửa đèn pha bị hỏng",                            ngay_bat_dau: d(18), ngay_ket_thuc: d(17), trang_thai: "hoan_thanh" },
    { id_xe: xIds[6], loai_bao_tri: "khac",       mo_ta_nguyen_nhan: "Kiểm tra và thay bugi",                           ngay_bat_dau: d(55), ngay_ket_thuc: d(54), trang_thai: "hoan_thanh" },
    { id_xe: xIds[7], id_cauhinh: ch1.id_cauhinh, loai_bao_tri: "dinh_ky", mo_ta_nguyen_nhan: "Bảo dưỡng định kỳ",    ngay_bat_dau: d(70), ngay_ket_thuc: d(69), trang_thai: "hoan_thanh" },
    { id_xe: xIds[8], id_cauhinh: ch1.id_cauhinh, loai_bao_tri: "dinh_ky", mo_ta_nguyen_nhan: "Kiểm tra hệ thống sạc pin",          ngay_bat_dau: df(3), ngay_ket_thuc: df(4), trang_thai: "chua_bat_dau" },
    { id_xe: xIds[9], loai_bao_tri: "khac",       mo_ta_nguyen_nhan: "Thay dây côn bị đứt",                            ngay_bat_dau: d(28), ngay_ket_thuc: d(27), trang_thai: "hoan_thanh" },
  ]).returning({ id: BaoTri.id_baotri });
  const btIds = btData.map(r => r.id);

  // ── 18. ChiPhiBaoTri (20 dòng) ────────────────────────────────
  console.log("→ ChiPhiBaoTri (20 dòng)...");
  await db.insert(ChiPhiBaoTri).values([
    { id_baotri: btIds[0],  loai_chi_phi: "bao_duong", hang_muc: "dong_co",   noi_dung: "Thay nhớt động cơ 1L",         so_tien: "120000" },
    { id_baotri: btIds[0],  loai_chi_phi: "thay_the",  hang_muc: "vo_xe",     noi_dung: "Thay lọc nhớt",                so_tien: "30000"  },
    { id_baotri: btIds[1],  loai_chi_phi: "bao_duong", hang_muc: "dong_co",   noi_dung: "Thay nhớt hộp số",             so_tien: "80000"  },
    { id_baotri: btIds[2],  loai_chi_phi: "bao_duong", hang_muc: "phanh",     noi_dung: "Kiểm tra và chỉnh phanh",      so_tien: "50000"  },
    { id_baotri: btIds[2],  loai_chi_phi: "thay_the",  hang_muc: "banh_xe",   noi_dung: "Bơm lại lốp xe",              so_tien: "20000"  },
    { id_baotri: btIds[3],  loai_chi_phi: "bao_duong", hang_muc: "dong_co",   noi_dung: "Thay nhớt động cơ 1L",         so_tien: "120000" },
    { id_baotri: btIds[4],  loai_chi_phi: "sua_chua",  hang_muc: "dien",      noi_dung: "Thay ổ khóa điện",            so_tien: "350000" },
    { id_baotri: btIds[5],  loai_chi_phi: "thay_the",  hang_muc: "banh_xe",   noi_dung: "Thay lốp sau 90/80-17",       so_tien: "280000" },
    { id_baotri: btIds[6],  loai_chi_phi: "bao_duong", hang_muc: "dien",      noi_dung: "Kiểm tra hệ thống điện",      so_tien: "80000"  },
    { id_baotri: btIds[7],  loai_chi_phi: "thay_the",  hang_muc: "dien",      noi_dung: "Thay pin xe điện 20Ah",       so_tien: "2500000"},
    { id_baotri: btIds[8],  loai_chi_phi: "bao_duong", hang_muc: "dong_co",   noi_dung: "Thay nhớt + rà phanh",        so_tien: "200000" },
    { id_baotri: btIds[9],  loai_chi_phi: "thay_the",  hang_muc: "phanh",     noi_dung: "Thay dầu phanh ATE",          so_tien: "120000" },
    { id_baotri: btIds[10], loai_chi_phi: "sua_chua",  hang_muc: "guong",     noi_dung: "Thay gương chiếu hậu trái",   so_tien: "180000" },
    { id_baotri: btIds[11], loai_chi_phi: "thay_the",  hang_muc: "truyen_dong",noi_dung: "Thay nhớt hộp số tự động",   so_tien: "150000" },
    { id_baotri: btIds[12], loai_chi_phi: "sua_chua",  hang_muc: "banh_xe",   noi_dung: "Vá lốp sau bằng keo",         so_tien: "40000"  },
    { id_baotri: btIds[13], loai_chi_phi: "rua_xe",    hang_muc: "ve_sinh",   noi_dung: "Rửa xe + đánh bóng",          so_tien: "100000" },
    { id_baotri: btIds[14], loai_chi_phi: "thay_the",  hang_muc: "banh_xe",   noi_dung: "Thay lốp trước 80/90-14",     so_tien: "220000" },
    { id_baotri: btIds[15], loai_chi_phi: "sua_chua",  hang_muc: "dien",      noi_dung: "Thay bóng đèn pha LED",       so_tien: "250000" },
    { id_baotri: btIds[16], loai_chi_phi: "thay_the",  hang_muc: "dong_co",   noi_dung: "Thay bugi NGK",               so_tien: "45000"  },
    { id_baotri: btIds[19], loai_chi_phi: "sua_chua",  hang_muc: "truyen_dong",noi_dung: "Thay dây côn mới",            so_tien: "80000"  },
  ]);

  // ── 19. DuLieuXe (20 dòng) ────────────────────────────────────
  console.log("→ DuLieuXe (20 dòng)...");
  await db.insert(DuLieuXe).values([
    { id_xe: xIds[0], id_don: dIds[0],  km_ban_dau: "8000",  km_ket_thuc: "8500",  tong_quang_duong: "500"  },
    { id_xe: xIds[1], id_don: dIds[1],  km_ban_dau: "3900",  km_ket_thuc: "4200",  tong_quang_duong: "300"  },
    { id_xe: xIds[2], id_don: dIds[2],  km_ban_dau: "6200",  km_ket_thuc: "6700",  tong_quang_duong: "500"  },
    { id_xe: xIds[4], id_don: dIds[3],  km_ban_dau: "4900",  km_ket_thuc: "5300",  tong_quang_duong: "400"  },
    { id_xe: xIds[6], id_don: dIds[4],  km_ban_dau: "3500",  km_ket_thuc: "3800",  tong_quang_duong: "300"  },
    { id_xe: xIds[9], id_don: dIds[5],  km_ban_dau: "8800",  km_ket_thuc: "9600",  tong_quang_duong: "800"  },
    { id_xe: xIds[5], id_don: dIds[6],  km_ban_dau: "14800", km_ket_thuc: "15200", tong_quang_duong: "400"  },
    { id_xe: xIds[0], id_don: dIds[7],  km_ban_dau: "8500",  km_ket_thuc: "8700",  tong_quang_duong: "200"  },
    { id_xe: xIds[6], id_don: dIds[8],  km_ban_dau: "3800",  km_ket_thuc: "4100",  tong_quang_duong: "300"  },
    { id_xe: xIds[3], id_don: dIds[9],  km_ban_dau: "11500", km_ket_thuc: "12000", tong_quang_duong: "500"  },
    { id_xe: xIds[0], km_ban_dau: "7800", km_ket_thuc: "8000", tong_quang_duong: "200" },
    { id_xe: xIds[1], km_ban_dau: "3700", km_ket_thuc: "3900", tong_quang_duong: "200" },
    { id_xe: xIds[2], km_ban_dau: "5800", km_ket_thuc: "6200", tong_quang_duong: "400" },
    { id_xe: xIds[3], km_ban_dau: "11000", km_ket_thuc: "11500", tong_quang_duong: "500" },
    { id_xe: xIds[4], km_ban_dau: "4500", km_ket_thuc: "4900", tong_quang_duong: "400" },
    { id_xe: xIds[5], km_ban_dau: "14200", km_ket_thuc: "14800", tong_quang_duong: "600" },
    { id_xe: xIds[6], km_ban_dau: "3200", km_ket_thuc: "3500", tong_quang_duong: "300" },
    { id_xe: xIds[7], km_ban_dau: "17800", km_ket_thuc: "18400", tong_quang_duong: "600" },
    { id_xe: xIds[8], km_ban_dau: "1700", km_ket_thuc: "2100", tong_quang_duong: "400" },
    { id_xe: xIds[9], km_ban_dau: "9000", km_ket_thuc: "9600", tong_quang_duong: "600" },
  ]);

  // ── 20. Ticket (20 dòng) ──────────────────────────────────────
  console.log("→ Ticket (20 dòng)...");
  const tkData = await db.insert(Ticket).values([
    { id_khach: kIds[0], tieu_de: "Xe bị trầy sơn nhỏ khi nhận",           noi_dung: "Khi nhận xe tôi phát hiện có vết trầy nhỏ ở mặt hông bên phải. Đề nghị ghi nhận.", do_uu_tien: "binh_thuong", trang_thai: "da_dong" },
    { id_khach: kIds[1], tieu_de: "Xe không khởi động được",                noi_dung: "Xe bị tắt máy giữa đường, không khởi động lại được. Cần hỗ trợ khẩn.",              do_uu_tien: "khan_cap",    trang_thai: "da_dong" },
    { id_khach: kIds[2], tieu_de: "Yêu cầu gia hạn thêm 1 ngày",           noi_dung: "Tôi muốn gia hạn thêm 1 ngày, xin hỗ trợ thủ tục.",                               do_uu_tien: "binh_thuong", trang_thai: "da_dong" },
    { id_khach: kIds[3], tieu_de: "Mũ bảo hiểm không vừa đầu",             noi_dung: "Mũ bảo hiểm được cấp quá nhỏ, không thể đội. Nhờ đổi mũ size L.",                 do_uu_tien: "binh_thuong", trang_thai: "da_dong" },
    { id_khach: kIds[4], tieu_de: "Xe bị hỏng khóa giữa đường",            noi_dung: "Ổ khóa xe bị hỏng, không thể khóa xe. Cần hỗ trợ gấp.",                           do_uu_tien: "khan_cap",    trang_thai: "dang_xu_ly" },
    { id_khach: kIds[5], tieu_de: "Hỏi về chính sách đặt cọc",             noi_dung: "Trường hợp hủy đơn trước ngày nhận xe, tiền cọc có được hoàn lại không?",          do_uu_tien: "binh_thuong", trang_thai: "da_dong" },
    { id_khach: kIds[6], tieu_de: "Lốp xe bị xẹp",                         noi_dung: "Đang đi trên đường thì lốp sau bị xẹp, cần hỗ trợ.",                               do_uu_tien: "cao",         trang_thai: "da_dong" },
    { id_khach: kIds[7], tieu_de: "Không nhận được email xác nhận đơn",    noi_dung: "Tôi đặt xe từ hôm qua nhưng chưa nhận được email xác nhận. Kiểm tra giúp tôi.",    do_uu_tien: "binh_thuong", trang_thai: "da_dong" },
    { id_khach: kIds[8], tieu_de: "Muốn đổi địa điểm nhận xe",             noi_dung: "Tôi muốn đổi địa điểm nhận xe từ Q.1 sang sân bay TSN, phí có khác không?",        do_uu_tien: "binh_thuong", trang_thai: "da_tiep_nhan" },
    { id_khach: kIds[9], tieu_de: "Xe hết xăng giữa đường",                noi_dung: "Xe bị hết xăng đột ngột dù đồng hồ còn chỉ 1/4 bình. Yêu cầu hỗ trợ.",          do_uu_tien: "cao",         trang_thai: "da_dong" },
    { id_khach: kIds[10], tieu_de: "Hỏi về thủ tục ký hợp đồng online",   noi_dung: "Tôi muốn biết cách ký hợp đồng trực tuyến qua OTP như thế nào.",                  do_uu_tien: "binh_thuong", trang_thai: "da_dong" },
    { id_khach: kIds[11], tieu_de: "Yêu cầu hóa đơn VAT",                  noi_dung: "Sau khi thuê xong, tôi cần xuất hóa đơn VAT cho công ty. Xin hỗ trợ.",            do_uu_tien: "binh_thuong", trang_thai: "dang_xu_ly" },
    { id_khach: kIds[12], tieu_de: "Xe bị tai nạn nhỏ, hỏi về bảo hiểm",  noi_dung: "Xe bị va chạm nhẹ với ô tô khác, cần biết quy trình xử lý bảo hiểm.",             do_uu_tien: "cao",         trang_thai: "dang_xu_ly" },
    { id_khach: kIds[13], tieu_de: "Không tìm thấy chỗ gửi xe",            noi_dung: "Văn phòng Q.1 không có chỗ gửi xe hôm nay. Nhờ hỗ trợ chỉ chỗ gần đây.",          do_uu_tien: "binh_thuong", trang_thai: "da_dong" },
    { id_khach: kIds[14], tieu_de: "Hỏi về phí thuê thêm phụ kiện",        noi_dung: "Tôi muốn thuê thêm túi treo ghi đông và dây buộc hành lý, phí bao nhiêu?",        do_uu_tien: "binh_thuong", trang_thai: "da_dong" },
    { id_khach: kIds[15], tieu_de: "Yêu cầu hoàn tiền cọc sau hủy đơn",   noi_dung: "Tôi đã hủy đơn nhưng chưa nhận được tiền cọc hoàn lại sau 3 ngày.",               do_uu_tien: "cao",         trang_thai: "da_dong" },
    { id_khach: kIds[16], tieu_de: "Không mở được khóa thông minh",        noi_dung: "App không kết nối được để mở khóa SmartKey xe SH 150i.",                           do_uu_tien: "khan_cap",    trang_thai: "cho_tiep_nhan" },
    { id_khach: kIds[17], tieu_de: "Muốn thuê xe dài ngày, có giảm giá không?", noi_dung: "Tôi dự định thuê xe 2 tuần, có chính sách giảm giá cho thuê dài ngày không?", do_uu_tien: "binh_thuong", trang_thai: "da_tiep_nhan" },
    { id_khach: kIds[18], tieu_de: "Hỏi về chính sách cho người nước ngoài", noi_dung: "I'm a French tourist. Can I rent a motorbike with my French driver's license?",  do_uu_tien: "binh_thuong", trang_thai: "dang_xu_ly" },
    { id_khach: kIds[19], tieu_de: "Xe bị rò rỉ dầu nhỏ",                  noi_dung: "Tôi thấy có vết dầu nhỏ dưới xe sau khi đỗ. Có nguy hiểm không, cần làm gì?",     do_uu_tien: "cao",         trang_thai: "cho_tiep_nhan" },
  ]).returning({ id: Ticket.id_ticket });
  const tkIds = tkData.map(r => r.id);

  // ── 22. PhanHoiTicket (20 dòng) ───────────────────────────────
  console.log("→ PhanHoiTicket (20 dòng)...");
  await db.insert(PhanHoiTicket).values([
    { id_ticket: tkIds[0],  nguoi_gui: "admin", noi_dung: "Cảm ơn anh đã phản ánh. Vết trầy đã được ghi nhận vào biên bản bàn giao. Anh không phải chịu trách nhiệm về vết này." },
    { id_ticket: tkIds[1],  nguoi_gui: "admin", noi_dung: "Nhân viên đang trên đường đến hỗ trợ anh. Vui lòng giữ nguyên xe và chờ khoảng 20 phút nha." },
    { id_ticket: tkIds[1],  id_khach: kIds[1], nguoi_gui: "khach", noi_dung: "OK cảm ơn, tôi đang đợi tại đường Nguyễn Huệ Q.1." },
    { id_ticket: tkIds[2],  nguoi_gui: "admin", noi_dung: "Chào anh! Gia hạn thêm 1 ngày được nhé. Phí thuê thêm là 280,000đ. Anh xác nhận để bên em cập nhật hợp đồng ạ." },
    { id_ticket: tkIds[3],  nguoi_gui: "admin", noi_dung: "Xin lỗi vì sự bất tiện. Bên em sẽ cử nhân viên mang mũ size L đến cho chị trong 30 phút nha." },
    { id_ticket: tkIds[4],  nguoi_gui: "admin", noi_dung: "Kỹ thuật viên đang trên đường đến hỗ trợ anh. Anh đang ở địa chỉ nào để bên em xác định hướng đi nhanh nhất?" },
    { id_ticket: tkIds[5],  nguoi_gui: "admin", noi_dung: "Chào chị! Theo chính sách, tiền cọc được hoàn 100% nếu hủy trước 24h nhận xe. Hủy trong vòng 24h sẽ mất 50% tiền cọc ạ." },
    { id_ticket: tkIds[6],  nguoi_gui: "admin", noi_dung: "Nhân viên đã đến hỗ trợ vá lốp cho anh rồi phải không? Xe đã ổn chưa ạ?" },
    { id_ticket: tkIds[6],  id_khach: kIds[6], nguoi_gui: "khach", noi_dung: "Rồi, nhân viên đến nhanh lắm và vá xong rồi. Cảm ơn nhiều!" },
    { id_ticket: tkIds[7],  nguoi_gui: "admin", noi_dung: "Chị vui lòng kiểm tra hộp spam email giúp em không ạ? Nếu vẫn không thấy em sẽ gửi lại email xác nhận ngay." },
    { id_ticket: tkIds[8],  nguoi_gui: "admin", noi_dung: "Đổi địa điểm nhận xe sang TSN được ạ! Phí giao xe tận nơi là 50,000đ. Anh xác nhận để bên em cập nhật nhé." },
    { id_ticket: tkIds[9],  nguoi_gui: "admin", noi_dung: "Bên em xin lỗi vì sự cố này. Nhân viên đang mang xăng đến cho anh và sẽ kiểm tra đồng hồ nhiên liệu sau." },
    { id_ticket: tkIds[10], nguoi_gui: "admin", noi_dung: "Quy trình ký HĐ online: 1) Bấm nút 'Ký hợp đồng' trong đơn thuê. 2) Nhận OTP qua số điện thoại. 3) Nhập OTP để xác nhận. Rất đơn giản ạ!" },
    { id_ticket: tkIds[11], nguoi_gui: "admin", noi_dung: "Chị gửi thông tin doanh nghiệp: tên công ty, MST, địa chỉ email nhận hóa đơn để bên em xuất hóa đơn VAT trong 3-5 ngày làm việc ạ." },
    { id_ticket: tkIds[12], nguoi_gui: "admin", noi_dung: "Khi xảy ra tai nạn, anh cần: 1) Chụp ảnh hiện trường. 2) Lấy thông tin xe và người liên quan. 3) Gọi ngay cho bên em 0901111001 để được hỗ trợ bảo hiểm." },
    { id_ticket: tkIds[13], nguoi_gui: "admin", noi_dung: "Chị có thể gửi xe tại bãi giữ xe Vincom Q.1 gần đó, phí 5,000đ/giờ. Hoặc chị chờ khoảng 15 phút sẽ có chỗ trống tại văn phòng ạ." },
    { id_ticket: tkIds[14], nguoi_gui: "admin", noi_dung: "Phí phụ kiện thuê thêm: Túi treo ghi đông 15,000đ/ngày, dây buộc hành lý 10,000đ/ngày. Anh muốn đặt thêm không ạ?" },
    { id_ticket: tkIds[15], nguoi_gui: "admin", noi_dung: "Tiền cọc đã được xử lý hoàn ngày 6/4 qua kênh thanh toán ban đầu. Nếu chưa nhận được, anh kiểm tra lại tài khoản ngân hàng nhé ạ." },
    { id_ticket: tkIds[16], nguoi_gui: "admin", noi_dung: "Kỹ thuật đang kiểm tra app. Anh thử tắt app và mở lại, sau đó kết nối Bluetooth. Nếu vẫn không được em sẽ hỗ trợ mở khóa thủ công." },
    { id_ticket: tkIds[18], nguoi_gui: "admin", noi_dung: "Hello! Yes, you can rent with an international driver's license. Please bring your original license and passport for verification. Our staff speaks basic English to assist you." },
  ]);

  // ── 23. TinNhan (20 dòng) ─────────────────────────────────────
  console.log("→ TinNhan (20 dòng)...");
  await db.insert(TinNhan).values([
    { id_khach: kIds[0],  noi_dung: "Xin chào, tôi muốn hỏi về xe Honda Wave Alpha đang có thuê không?",                       nguoi_gui: "khach" },
    { id_khach: kIds[0],  noi_dung: "Chào anh! Xe Honda Wave Alpha hiện đang sẵn sàng. Anh muốn thuê từ ngày nào ạ?",           nguoi_gui: "admin" },
    { id_khach: kIds[0],  noi_dung: "Tôi muốn thuê từ ngày mai đến hết tuần, khoảng 6 ngày.",                                    nguoi_gui: "khach" },
    { id_khach: kIds[1],  noi_dung: "Chào shop! Xe Vespa Sprint 125 có màu đỏ kem không?",                                       nguoi_gui: "khach" },
    { id_khach: kIds[1],  noi_dung: "Dạ có chị ơi! Vespa Sprint 125 đang có màu đỏ kem rất đẹp. Chị muốn xem thêm ảnh không?", nguoi_gui: "admin" },
    { id_khach: kIds[2],  noi_dung: "Tôi cần xe đi phượt Đà Lạt, nên chọn xe loại nào?",                                        nguoi_gui: "khach" },
    { id_khach: kIds[2],  noi_dung: "Cho Đà Lạt em tư vấn Yamaha Exciter 155 hoặc Honda Winner X, cả hai đều mạnh, phù hợp đường đèo ạ.", nguoi_gui: "admin" },
    { id_khach: kIds[3],  noi_dung: "Cho tôi hỏi có cho thuê xe theo giờ không?",                                                nguoi_gui: "khach" },
    { id_khach: kIds[3],  noi_dung: "Hiện bên em chỉ hỗ trợ thuê theo ngày (tối thiểu 1 ngày) chị ơi. Tính từ 8h sáng đến 8h tối.", nguoi_gui: "admin" },
    { id_khach: kIds[4],  noi_dung: "Tôi đang ở TSN, shop có dịch vụ giao xe tận sân bay không?",                                nguoi_gui: "khach" },
    { id_khach: kIds[4],  noi_dung: "Dạ có anh ơi! Phí giao nhận tại TSN là 50,000đ/chiều. Anh cho biết chuyến bay về giờ nào để em sắp xếp ạ.", nguoi_gui: "admin" },
    { id_khach: kIds[5],  noi_dung: "Xe có đi được lên Bà Nà Hills không? Đường có dốc nhiều không?",                            nguoi_gui: "khach" },
    { id_khach: kIds[5],  noi_dung: "Dạ được chị ơi! Với Honda CB150 Verza thì không vấn đề gì cả, leo dốc rất tốt ạ.",         nguoi_gui: "admin" },
    { id_khach: kIds[6],  noi_dung: "Mình đặt xe rồi nhưng chưa biết cách ký hợp đồng online",                                  nguoi_gui: "khach" },
    { id_khach: kIds[6],  noi_dung: "Anh vào đơn thuê → bấm 'Ký hợp đồng' → nhập OTP gửi về SĐT là xong anh nhé! Rất đơn giản ạ.", nguoi_gui: "admin" },
    { id_khach: kIds[17], noi_dung: "Hello, I want to confirm my booking. Is everything ready?",                                  nguoi_gui: "khach" },
    { id_khach: kIds[17], noi_dung: "Hello! Yes, your Honda Winner X is ready for pickup tomorrow morning at our Q.1 office. Please bring your passport!", nguoi_gui: "admin" },
    { id_khach: kIds[18], noi_dung: "Bonjour! Je voudrais savoir si je peux louer sans permis international?",                    nguoi_gui: "khach" },
    { id_khach: kIds[18], noi_dung: "Bonjour! You need a valid driver's license. French license is accepted with an official translation. Please contact us for details!", nguoi_gui: "admin" },
    { id_khach: kIds[19], noi_dung: "バイクの免許証なしでレンタルできますか？",                                                    nguoi_gui: "khach" },
  ]);

  // ── 24. DanhGia (10 dòng — chỉ cho đơn hoan_tat) ─────────────
  console.log("→ DanhGia (10 dòng)...");
  await db.insert(DanhGia).values([
    { id_khach: kIds[0], id_don: dIds[0], so_sao: 5, noi_dung: "Xe tốt, nhân viên nhiệt tình, giá hợp lý. Sẽ thuê lại lần sau!", phan_hoi: "Cảm ơn anh đã tin tưởng dịch vụ!" },
    { id_khach: kIds[1], id_don: dIds[1], so_sao: 4, noi_dung: "Xe sạch, chạy êm. Chỉ tiếc là bãi đỗ hơi chật.",                 phan_hoi: "Cảm ơn chị! Bên em sẽ cải thiện bãi đỗ sớm." },
    { id_khach: kIds[2], id_don: dIds[2], so_sao: 5, noi_dung: "Exciter 155 chạy cực đã, phù hợp đi phượt. Highly recommended!", phan_hoi: "Cảm ơn anh! Chúc anh những chuyến đi thú vị!" },
    { id_khach: kIds[3], id_don: dIds[3], so_sao: 4, noi_dung: "Xe sạch bóng, đúng giờ. Dịch vụ chuyên nghiệp.",                 phan_hoi: "Cảm ơn chị đã đánh giá tốt!" },
    { id_khach: kIds[4], id_don: dIds[4], so_sao: 5, noi_dung: "Vespa đẹp quá, chụp ảnh rất là sương. Shop giao xe tận nơi nữa!", phan_hoi: "Hehe cảm ơn anh! Vespa đẹp nhất garage nhé!" },
    { id_khach: kIds[9], id_don: dIds[5], so_sao: 4, noi_dung: "Good service. The bike was clean and in good condition.",         phan_hoi: "Thank you for your kind words! Hope to see you again!" },
    { id_khach: kIds[0], id_don: dIds[0], so_sao: 5, noi_dung: "Lần 2 thuê rồi, vẫn tốt như lần đầu. Sẽ tiếp tục ủng hộ.",     phan_hoi: "Cảm ơn anh! Khách quen của em rồi đây!" },
    { id_khach: kIds[2], id_don: dIds[2], so_sao: 3, noi_dung: "Xe ổn nhưng trả xe hơi phức tạp, mất thêm thời gian.",            phan_hoi: "Bên em ghi nhận và sẽ cải thiện quy trình trả xe nhanh hơn ạ." },
    { id_khach: kIds[3], id_don: dIds[3], so_sao: 5, noi_dung: "Thủ tục đặt xe đơn giản, không rườm rà. Rất hài lòng!",          phan_hoi: "Cảm ơn chị! Chúng tôi sẽ tiếp tục tối ưu trải nghiệm!" },
    { id_khach: kIds[4], id_don: dIds[4], so_sao: 4, noi_dung: "Nhân viên thân thiện, xe sạch. Giá tốt so với thị trường.",       phan_hoi: "Bên em luôn cố gắng mang lại dịch vụ tốt nhất. Cảm ơn anh!" },
  ]);

  // ── 25. LichSuDonThue (20 dòng) ───────────────────────────────
  console.log("→ LichSuDonThue (20 dòng)...");
  await db.insert(LichSuDonThue).values([
    { id_don: dIds[0],  hanh_dong: "tao_don",         noi_dung: "Đơn thuê được tạo",                         nguoi_thuc_hien: "Nguyễn Văn An",    thoi_gian: d(30) },
    { id_don: dIds[0],  hanh_dong: "xac_nhan",         noi_dung: "Nhân viên xác nhận đơn",                    nguoi_thuc_hien: "Trần Quốc Bình",   thoi_gian: d(30) },
    { id_don: dIds[0],  hanh_dong: "ky_hop_dong",      noi_dung: "Khách ký hợp đồng qua OTP",                nguoi_thuc_hien: "Nguyễn Văn An",    thoi_gian: d(30) },
    { id_don: dIds[0],  hanh_dong: "dat_coc",          noi_dung: "Khách đặt cọc 145,800đ qua tiền mặt",     nguoi_thuc_hien: "Nguyễn Văn An",    thoi_gian: d(30) },
    { id_don: dIds[0],  hanh_dong: "ban_giao_xe",      noi_dung: "Xe được bàn giao cho khách",               nguoi_thuc_hien: "Trần Quốc Bình",   thoi_gian: d(30) },
    { id_don: dIds[0],  hanh_dong: "thu_hoi_xe",       noi_dung: "Xe được thu hồi, kiểm tra ổn",            nguoi_thuc_hien: "Lê Thị Cẩm Tú",   thoi_gian: d(27) },
    { id_don: dIds[0],  hanh_dong: "hoan_tat",         noi_dung: "Đơn thuê hoàn tất, khách thanh toán đủ",  nguoi_thuc_hien: "Lê Thị Cẩm Tú",   thoi_gian: d(27) },
    { id_don: dIds[5],  hanh_dong: "tao_don",          noi_dung: "Đơn thuê được tạo tại TSN",               nguoi_thuc_hien: "James Wilson",     thoi_gian: d(12) },
    { id_don: dIds[5],  hanh_dong: "xac_nhan",         noi_dung: "Nhân viên xác nhận đơn",                  nguoi_thuc_hien: "Nguyễn Hữu Phúc", thoi_gian: d(12) },
    { id_don: dIds[5],  hanh_dong: "hoan_tat",         noi_dung: "Đơn thuê hoàn tất",                       nguoi_thuc_hien: "Nguyễn Hữu Phúc", thoi_gian: d(7)  },
    { id_don: dIds[6],  hanh_dong: "tao_don",          noi_dung: "Đơn thuê được tạo",                       nguoi_thuc_hien: "Vũ Thị Lan",       thoi_gian: d(5)  },
    { id_don: dIds[6],  hanh_dong: "xac_nhan",         noi_dung: "Nhân viên xác nhận đơn",                  nguoi_thuc_hien: "Phạm Thị Hoa",    thoi_gian: d(5)  },
    { id_don: dIds[6],  hanh_dong: "dang_thue",        noi_dung: "Xe đang được thuê",                       nguoi_thuc_hien: "Võ Minh Tuấn",    thoi_gian: d(5)  },
    { id_don: dIds[12], hanh_dong: "tao_don",          noi_dung: "Đơn thuê được tạo",                       nguoi_thuc_hien: "Ngô Thị Sương",   thoi_gian: d(1)  },
    { id_don: dIds[12], hanh_dong: "xac_nhan",         noi_dung: "Nhân viên xác nhận đơn",                  nguoi_thuc_hien: "Trần Quốc Bình",  thoi_gian: now   },
    { id_don: dIds[15], hanh_dong: "tao_don",          noi_dung: "Đơn thuê được tạo",                       nguoi_thuc_hien: "Huỳnh Thị Uyên",  thoi_gian: now   },
    { id_don: dIds[18], hanh_dong: "tao_don",          noi_dung: "Đơn thuê được tạo",                       nguoi_thuc_hien: "Lưu Thị Xuân",    thoi_gian: d(10) },
    { id_don: dIds[18], hanh_dong: "huy",              noi_dung: "Khách hủy đơn: thay đổi kế hoạch du lịch", nguoi_thuc_hien: "Lưu Thị Xuân",  thoi_gian: d(9)  },
    { id_don: dIds[19], hanh_dong: "tao_don",          noi_dung: "Đơn thuê được tạo",                       nguoi_thuc_hien: "Mai Văn Yên",     thoi_gian: d(8)  },
    { id_don: dIds[19], hanh_dong: "huy",              noi_dung: "Nhân viên hủy đơn: xe không khả dụng",    nguoi_thuc_hien: "Trần Quốc Bình",  thoi_gian: d(8)  },
  ]);

  // ── 26. ThongBaoAdmin (20 dòng) ───────────────────────────────
  console.log("→ ThongBaoAdmin (20 dòng)...");
  await db.insert(ThongBaoAdmin).values([
    { loai: "don_moi",      tieu_de: "Đơn thuê mới từ Nguyễn Văn An",    noi_dung: "Khách Nguyễn Văn An vừa đặt xe Honda Wave Alpha",      id_don: dIds[0],  id_khach: kIds[0],  da_doc: true  },
    { loai: "don_moi",      tieu_de: "Đơn thuê mới từ Trần Thị Bích",    noi_dung: "Khách Trần Thị Bích vừa đặt xe Honda Air Blade",       id_don: dIds[1],  id_khach: kIds[1],  da_doc: true  },
    { loai: "hop_dong_ky",  tieu_de: "Hợp đồng đã được ký",              noi_dung: "Lê Minh Khoa đã ký hợp đồng thuê Yamaha Exciter 155", id_don: dIds[2],  id_khach: kIds[2],  da_doc: true  },
    { loai: "dat_coc",      tieu_de: "Đặt cọc thành công",               noi_dung: "Phạm Thu Dung đã đặt cọc 210,000đ cho đơn #4",        id_don: dIds[3],  id_khach: kIds[3],  da_doc: true  },
    { loai: "danh_gia_moi", tieu_de: "Đánh giá mới 5⭐ từ Nguyễn Văn An", noi_dung: "Khách đánh giá: Xe tốt, nhân viên nhiệt tình!",       id_don: dIds[0],  id_khach: kIds[0],  da_doc: true  },
    { loai: "tin_nhan_moi", tieu_de: "Tin nhắn mới từ Lê Minh Khoa",     noi_dung: "Tôi cần xe đi phượt Đà Lạt, nên chọn xe nào?",        id_khach: kIds[2],  da_doc: true  },
    { loai: "ticket_moi",   tieu_de: "Ticket khẩn cấp: Xe không khởi động", noi_dung: "Trần Thị Bích báo xe không khởi động được",         id_khach: kIds[1],  id_lien_ket: 2,     da_doc: true  },
    { loai: "giay_to_moi",  tieu_de: "Giấy tờ mới cần duyệt",            noi_dung: "Hoàng Đức Huy vừa tải hộ chiếu lên hệ thống",         id_khach: kIds[4],  da_doc: true  },
    { loai: "don_moi",      tieu_de: "Đơn thuê mới từ Vũ Thị Lan",       noi_dung: "Khách Vũ Thị Lan vừa đặt xe Honda CB150 Verza",       id_don: dIds[6],  id_khach: kIds[5],  da_doc: true  },
    { loai: "hop_dong_ky",  tieu_de: "Hợp đồng mới ký",                  noi_dung: "Hoàng Đức Huy đã ký hợp đồng thuê Vespa Sprint 125", id_don: dIds[4],  id_khach: kIds[4],  da_doc: true  },
    { loai: "dat_coc",      tieu_de: "Đặt cọc online thành công",         noi_dung: "James Wilson đã đặt cọc 360,000đ qua chuyển khoản",   id_don: dIds[5],  id_khach: kIds[9],  da_doc: true  },
    { loai: "danh_gia_moi", tieu_de: "Đánh giá mới 5⭐ từ Lê Minh Khoa", noi_dung: "Exciter 155 chạy cực đã, phù hợp đi phượt!",          id_don: dIds[2],  id_khach: kIds[2],  da_doc: false },
    { loai: "tin_nhan_moi", tieu_de: "Tin nhắn mới từ James Wilson",      noi_dung: "Hello, I want to confirm my booking. Is everything ready?", id_khach: kIds[17], da_doc: false },
    { loai: "ticket_moi",   tieu_de: "Ticket mới: Hỏi về VAT",           noi_dung: "Ngô Thị Sương yêu cầu xuất hóa đơn VAT",              id_khach: kIds[11], id_lien_ket: 12,    da_doc: false },
    { loai: "don_moi",      tieu_de: "Đơn thuê mới từ Kenji Tanaka",      noi_dung: "Khách Kenji Tanaka đặt xe Honda SH 150i tại TSN",      id_don: dIds[9],  id_khach: kIds[19], da_doc: false },
    { loai: "giay_to_moi",  tieu_de: "Giấy tờ chờ duyệt",               noi_dung: "Trương Minh Quân tải CCCD lên hệ thống",               id_khach: kIds[8],  da_doc: false },
    { loai: "don_moi",      tieu_de: "Đơn thuê mới từ Sophie Dubois",     noi_dung: "Khách nước ngoài Sophie Dubois đặt xe",                id_don: dIds[17], id_khach: kIds[18], da_doc: false },
    { loai: "ticket_moi",   tieu_de: "Ticket khẩn: Xe bị rò rỉ dầu",    noi_dung: "Kenji Tanaka báo xe có dấu hiệu rò rỉ dầu",           id_khach: kIds[19], id_lien_ket: 20,    da_doc: false },
    { loai: "tin_nhan_moi", tieu_de: "Tin nhắn mới từ Sophie Dubois",     noi_dung: "Bonjour! Je voudrais savoir si...",                    id_khach: kIds[18], da_doc: false },
    { loai: "don_moi",      tieu_de: "Đơn thuê mới từ James Wilson",      noi_dung: "Khách James Wilson đặt thuê xe Honda Winner X 5 ngày", id_don: dIds[14], id_khach: kIds[17], da_doc: false },
  ]);

  console.log("\n✅ Seed dữ liệu hoàn tất!");
  console.log("📊 Tóm tắt:");
  console.log("  - 1 CauHinhBaoTri");
  console.log("  - 20 KhachHang + 20 TaiKhoan");
  console.log("  - 10 Xe + 33 HinhAnh (30 xe + 3 PK)");
  console.log("  - 20 PhuKien");
  console.log("  - 5 KhuyenMai + 5 KhuyenMaiXe");
  console.log("  - 20 NguoiLai + 20 GiayTo");
  console.log("  - 20 DonThue + 20 ChiTietDonThue");
  console.log("  - 17 HopDong + 20 HoaDon + 5 PhuLuc + 10 PhiPhatSinh");
  console.log("  - 20 BaoTri + 20 ChiPhiBaoTri");
  console.log("  - 20 DuLieuXe");
  console.log("  - 20 Ticket + 20 PhanHoiTicket");
  console.log("  - 20 TinNhan + 10 DanhGia");
  console.log("  - 20 LichSuDonThue + 20 ThongBaoAdmin");
}

main()
  .catch(e => { console.error("❌ Seed lỗi:", e); process.exit(1); })
  .finally(() => pool.end());
