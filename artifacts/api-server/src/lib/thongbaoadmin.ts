import { db } from "@workspace/db";
import { ThongBaoAdmin } from "@workspace/db";

export async function taoThongBaoAdmin(params: {
  loai: string;
  tieu_de: string;
  noi_dung: string;
  id_don?: number | null;
  id_khach?: number | null;
  id_lien_ket?: number | null;
}): Promise<void> {
  try {
    await db.insert(ThongBaoAdmin).values({
      loai: params.loai,
      tieu_de: params.tieu_de,
      noi_dung: params.noi_dung,
      id_don: params.id_don ?? null,
      id_khach: params.id_khach ?? null,
      id_lien_ket: params.id_lien_ket ?? null,
    });
  } catch (err) {
    console.error("[thongbaoadmin] Failed to create admin notification:", err);
  }
}
