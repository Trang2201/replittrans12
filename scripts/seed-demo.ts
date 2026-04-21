import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import { KhachHang, TaiKhoan, DonThue, ChiTietDonThue, HopDong, HoaDon, Xe } from "@workspace/db";
import { eq } from "drizzle-orm";

async function main() {
  // ── 1. Kiểm tra xe có sẵn ────────────────────────────────────────────────
  const xeList = await db.select().from(Xe).limit(1);
  if (xeList.length === 0) {
    console.log("Không có xe nào trong DB. Hãy thêm xe trước.");
    process.exit(1);
  }
  const xe = xeList[0];
  console.log(`Dùng xe: ${xe.ten_xe} (id=${xe.id_xe})`);

  const hash = await bcrypt.hash("123456", 10);

  // ── 3. Chèn 2 KhachHang ──────────────────────────────────────────────────
  const [kh1] = await db.insert(KhachHang).values({
    ten: "Nguyễn Văn An",
    sdt: "0901234567",
    email: "an.nguyen@demo.vn",
    gioi_tinh: "Nam",
    quoc_tich: "Việt Nam",
    dia_chi: "123 Lê Lợi, Quận 1, TP.HCM",
  }).returning();

  const [kh2] = await db.insert(KhachHang).values({
    ten: "Trần Thị Bình",
    sdt: "0912345678",
    email: "binh.tran@demo.vn",
    gioi_tinh: "Nữ",
    quoc_tich: "Việt Nam",
    dia_chi: "45 Nguyễn Trãi, Quận 5, TP.HCM",
  }).returning();

  console.log(`Đã tạo KhachHang: id=${kh1.id_khach} (${kh1.ten}), id=${kh2.id_khach} (${kh2.ten})`);

  // ── 4. Chèn 2 TaiKhoan vai_tro = khach ───────────────────────────────────
  await db.insert(TaiKhoan).values({
    ten_tai_khoan: "khach01",
    mat_khau: hash,
    vai_tro: "khach",
    id_khach: kh1.id_khach,
    trang_thai: "active",
  });

  await db.insert(TaiKhoan).values({
    ten_tai_khoan: "khach02",
    mat_khau: hash,
    vai_tro: "khach",
    id_khach: kh2.id_khach,
    trang_thai: "active",
  });

  console.log("Đã tạo TaiKhoan: khach01/123456, khach02/123456");

  // ── 5. Chèn DonThue 1 — trạng thái hoan_tat (để demo hóa đơn đầy đủ) ───
  const ngayThue1 = new Date("2025-04-01T08:00:00");
  const ngayTra1  = new Date("2025-04-04T08:00:00"); // 3 ngày
  const giaThuePd = Number(xe.gia_thue);
  const soNgay1   = 3;
  const tongTien1 = giaThuePd * soNgay1;
  const tienCoc   = 1000000;

  const [don1] = await db.insert(DonThue).values({
    id_khach: kh1.id_khach,
    ngay_dat: new Date("2025-03-30T10:00:00"),
    han_ky_hop_dong: new Date("2025-03-31T23:59:59"),
    tong_tien_du_kien: tongTien1.toString(),
    tien_coc: tienCoc.toString(),
    trang_thai: "hoan_tat",
  }).returning();

  await db.insert(ChiTietDonThue).values({
    id_don: don1.id_don,
    id_xe: xe.id_xe,
    gia_thue: giaThuePd.toString(),
    ngay_thue: ngayThue1,
    ngay_tra: ngayTra1,
    noi_nhan_xe: "Văn phòng MotoRent – 99 Bùi Viện, Q.1",
    noi_tra_xe: "Văn phòng MotoRent – 99 Bùi Viện, Q.1",
  });

  const [hd1] = await db.insert(HopDong).values({
    id_don: don1.id_don,
    trang_thai: "da_hoan_thanh",
    ngay_tao: new Date("2025-03-31T09:00:00"),
    ngay_thue: ngayThue1,
    ngay_tra: ngayTra1,
    tong_tien_du_kien: tongTien1.toString(),
    tien_coc: tienCoc.toString(),
  }).returning();

  // Hóa đơn cọc
  await db.insert(HoaDon).values({
    id_hopdong: hd1.id_hopdong,
    so_tien: tienCoc.toString(),
    loai: "tien_coc",
    loai_thanh_toan: "chuyen_khoan",
    ghi_chu: "Tiền cọc đặt xe",
    thoi_gian: new Date("2025-03-31T09:30:00"),
    trang_thai: "da_thanh_toan",
  });

  // Hóa đơn thanh toán cuối
  await db.insert(HoaDon).values({
    id_hopdong: hd1.id_hopdong,
    so_tien: (tongTien1 - tienCoc).toString(),
    loai: "thanh_toan",
    loai_thanh_toan: "tien_mat",
    ghi_chu: "Thanh toán hoàn tất sau khi trả xe",
    thoi_gian: new Date("2025-04-04T09:00:00"),
    trang_thai: "da_thanh_toan",
  });

  console.log(`DonThue 1: id=${don1.id_don}, HopDong: id=${hd1.id_hopdong}, 2 HoaDon → hoàn tất`);

  // ── 6. Chèn DonThue 2 — trạng thái dang_thue (đang diễn ra) ─────────────
  const ngayThue2 = new Date("2026-04-10T08:00:00");
  const ngayTra2  = new Date("2026-04-14T08:00:00"); // 4 ngày
  const soNgay2   = 4;
  const tongTien2 = giaThuePd * soNgay2;

  const [don2] = await db.insert(DonThue).values({
    id_khach: kh2.id_khach,
    ngay_dat: new Date("2026-04-08T14:00:00"),
    han_ky_hop_dong: new Date("2026-04-09T23:59:59"),
    tong_tien_du_kien: tongTien2.toString(),
    tien_coc: tienCoc.toString(),
    trang_thai: "dang_thue",
  }).returning();

  await db.insert(ChiTietDonThue).values({
    id_don: don2.id_don,
    id_xe: xe.id_xe,
    gia_thue: giaThuePd.toString(),
    ngay_thue: ngayThue2,
    ngay_tra: ngayTra2,
    noi_nhan_xe: "Sân bay Tân Sơn Nhất, TP.HCM",
    noi_tra_xe: "Sân bay Tân Sơn Nhất, TP.HCM",
  });

  const [hd2] = await db.insert(HopDong).values({
    id_don: don2.id_don,
    trang_thai: "da_ky",
    ngay_tao: new Date("2026-04-09T09:00:00"),
    ngay_thue: ngayThue2,
    ngay_tra: ngayTra2,
    tong_tien_du_kien: tongTien2.toString(),
    tien_coc: tienCoc.toString(),
  }).returning();

  // Chỉ có hóa đơn cọc, chưa thanh toán hết
  await db.insert(HoaDon).values({
    id_hopdong: hd2.id_hopdong,
    so_tien: tienCoc.toString(),
    loai: "tien_coc",
    loai_thanh_toan: "tien_mat",
    ghi_chu: "Tiền cọc đặt xe – đã thu",
    thoi_gian: new Date("2026-04-09T09:30:00"),
    trang_thai: "da_thanh_toan",
  });

  // Hóa đơn cuối chưa thanh toán
  await db.insert(HoaDon).values({
    id_hopdong: hd2.id_hopdong,
    so_tien: (tongTien2 - tienCoc).toString(),
    loai: "thanh_toan",
    loai_thanh_toan: null,
    ghi_chu: "Thanh toán khi trả xe",
    thoi_gian: new Date("2026-04-14T08:00:00"),
    trang_thai: "cho_thanh_toan",
  });

  console.log(`DonThue 2: id=${don2.id_don}, HopDong: id=${hd2.id_hopdong}, 2 HoaDon → đang thuê`);

  console.log("\n✅ Seed xong! Tài khoản demo:");
  console.log("  khach01 / 123456  → Nguyễn Văn An (đơn hoàn tất)");
  console.log("  khach02 / 123456  → Trần Thị Bình (đang thuê)");
  console.log("  admin   / 123456  → Admin quản trị");
}

main().then(() => process.exit(0)).catch(err => { console.error(err); process.exit(1); });
