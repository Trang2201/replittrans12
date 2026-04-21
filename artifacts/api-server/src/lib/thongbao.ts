import { db } from "@workspace/db";
import { ThongBaoKhach } from "@workspace/db";

type ThongBaoLoai = "don_thue" | "tin_nhan" | "ticket" | "dat_coc" | "hop_dong" | "thanh_toan" | "giay_to" | "danh_gia";

export async function taoThongBao(params: {
  id_khach: number | null | undefined;
  tieu_de: string;
  noi_dung: string;
  loai: ThongBaoLoai;
  id_lien_ket?: number;
}): Promise<void> {
  if (!params.id_khach) return;
  try {
    await db.insert(ThongBaoKhach).values({
      id_khach: params.id_khach,
      tieu_de: params.tieu_de,
      noi_dung: params.noi_dung,
      loai: params.loai,
      id_lien_ket: params.id_lien_ket ?? null,
    });
  } catch (err) {
    console.error("[thongbao] Failed to create notification:", err);
  }
}
