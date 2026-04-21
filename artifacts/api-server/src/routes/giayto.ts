import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { GiayTo, NguoiLai, ChiTietDonThue, DonThue, Xe } from "@workspace/db";
import { eq, sql, and, gte, lte } from "drizzle-orm";
import { requireStaff } from "../middlewares/auth.js";
import { taoThongBao } from "../lib/thongbao.js";

const router: IRouter = Router();

const LOAI_LABEL: Record<string, string> = {
  cccd_truoc: "CCCD mặt trước",
  cccd_sau: "CCCD mặt sau",
  ho_chieu: "Hộ chiếu",
  bang_lai: "Bằng lái xe",
  khac: "Giấy tờ khác",
};

const TRANG_THAI_LABEL: Record<string, string> = {
  hop_le: "hợp lệ",
  khong_hop_le: "không hợp lệ",
  cho_duyet: "chờ duyệt",
};

router.get("/", requireStaff, async (req, res) => {
  const { trang_thai, id_don, page = "1", limit = "20", from, to } = req.query as Record<string, string>;
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const offset = (pageNum - 1) * limitNum;
  try {
    const conditions: any[] = [];
    if (trang_thai) conditions.push(eq(GiayTo.trang_thai, trang_thai as "cho_duyet" | "hop_le" | "khong_hop_le"));
    if (id_don) conditions.push(eq(ChiTietDonThue.id_don, parseInt(id_don)));
    if (from) conditions.push(gte(GiayTo.thoi_gian_cap_nhat, new Date(from)));
    if (to) conditions.push(lte(GiayTo.thoi_gian_cap_nhat, new Date(to + "T23:59:59")));

    const where = conditions.length === 1 ? conditions[0] : conditions.length > 1 ? and(...conditions) : undefined;

    const all = await db.select({
      id_giayto: GiayTo.id_giayto,
      id_nguoilai: GiayTo.id_nguoilai,
      loai_giay_to: GiayTo.loai_giay_to,
      file_anh: GiayTo.file_anh,
      trang_thai: GiayTo.trang_thai,
      ghi_chu: GiayTo.ghi_chu,
      thoi_gian_cap_nhat: GiayTo.thoi_gian_cap_nhat,
      ten_nguoilai: NguoiLai.ten,
      id_don: ChiTietDonThue.id_don,
      ten_xe: Xe.ten_xe,
      bien_so: Xe.bien_so,
    })
      .from(GiayTo)
      .leftJoin(NguoiLai, eq(NguoiLai.id_nguoilai, GiayTo.id_nguoilai))
      .leftJoin(ChiTietDonThue, eq(ChiTietDonThue.id_nguoilai, GiayTo.id_nguoilai))
      .leftJoin(Xe, eq(Xe.id_xe, ChiTietDonThue.id_xe))
      .where(where)
      .limit(limitNum)
      .offset(offset);

    const totalQuery = db.select({ count: sql<number>`count(*)` })
      .from(GiayTo)
      .leftJoin(NguoiLai, eq(NguoiLai.id_nguoilai, GiayTo.id_nguoilai))
      .leftJoin(ChiTietDonThue, eq(ChiTietDonThue.id_nguoilai, GiayTo.id_nguoilai))
      .leftJoin(Xe, eq(Xe.id_xe, ChiTietDonThue.id_xe))
      .where(where);
    const totalResult = await totalQuery;
    const total = Number(totalResult[0]?.count || 0);

    res.json({ data: all, total, page: pageNum });
  } catch (err) {
    req.log.error({ err }, "List giayto error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.put("/:id/trang-thai", requireStaff, async (req, res) => {
  const id = parseInt(req.params.id);
  const { trang_thai, ghi_chu } = req.body;
  if (!trang_thai) { res.status(400).json({ error: "Bad Request" }); return; }
  try {
    const [gt] = await db.update(GiayTo)
      .set({ trang_thai, ghi_chu, thoi_gian_cap_nhat: new Date() })
      .where(eq(GiayTo.id_giayto, id))
      .returning();
    if (!gt) { res.status(404).json({ error: "Not Found" }); return; }

    // Gửi thông báo cho khách hàng khi admin duyệt hoặc từ chối
    if (trang_thai === "hop_le" || trang_thai === "khong_hop_le") {
      try {
        // Truy vết: GiayTo → NguoiLai → ChiTietDonThue → DonThue → KhachHang
        const rows = await db
          .select({ id_khach: DonThue.id_khach, id_don: DonThue.id_don })
          .from(ChiTietDonThue)
          .innerJoin(DonThue, eq(DonThue.id_don, ChiTietDonThue.id_don))
          .where(eq(ChiTietDonThue.id_nguoilai, gt.id_nguoilai!))
          .limit(1);

        const row = rows[0];
        if (row?.id_khach) {
          const loaiLabel = LOAI_LABEL[gt.loai_giay_to] || gt.loai_giay_to;
          if (trang_thai === "hop_le") {
            await taoThongBao({
              id_khach: row.id_khach,
              tieu_de: "Giấy tờ được chấp thuận ✅",
              noi_dung: `${loaiLabel} của bạn đã được xác minh và hợp lệ. Đơn thuê #${row.id_don} có thể tiếp tục các bước tiếp theo.`,
              loai: "giay_to",
              id_lien_ket: row.id_don,
            });
          } else {
            const lydo = ghi_chu ? `: ${ghi_chu}` : ".";
            await taoThongBao({
              id_khach: row.id_khach,
              tieu_de: "Giấy tờ không hợp lệ ❌",
              noi_dung: `${loaiLabel} trong đơn thuê #${row.id_don} bị từ chối${lydo} Vui lòng tải lại giấy tờ mới.`,
              loai: "giay_to",
              id_lien_ket: row.id_don,
            });
          }
        }
      } catch (notifErr) {
        req.log.warn({ notifErr }, "Failed to send giayto notification");
      }
    }

    res.json(gt);
  } catch (err) {
    req.log.error({ err }, "Update giayto error");
    res.status(500).json({ error: "Internal Error" });
  }
});

export default router;
