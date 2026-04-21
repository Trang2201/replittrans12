import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { NguoiLai, ChiTietDonThue, DonThue, KhachHang, GiayTo } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { requireAuth, requireStaff } from "../middlewares/auth.js";

const router: IRouter = Router();

router.get("/", requireStaff, async (req, res) => {
  const { search, page = "1", limit = "50" } = req.query as Record<string, string>;
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const offset = (pageNum - 1) * limitNum;
  try {
    const all = await db
      .select({
        id_nguoilai: NguoiLai.id_nguoilai,
        ten: NguoiLai.ten,
        sdt: NguoiLai.sdt,
        id_don: ChiTietDonThue.id_don,
        id_khach: DonThue.id_khach,
        ten_khach: KhachHang.ten,
        tong_giayto: sql<number>`count(distinct ${GiayTo.id_giayto})`.as("tong_giayto"),
        da_hop_le: sql<number>`count(distinct case when ${GiayTo.trang_thai} = 'hop_le' then ${GiayTo.id_giayto} end)`.as("da_hop_le"),
        co_tu_choi: sql<number>`count(distinct case when ${GiayTo.trang_thai} = 'khong_hop_le' then ${GiayTo.id_giayto} end)`.as("co_tu_choi"),
      })
      .from(NguoiLai)
      .leftJoin(ChiTietDonThue, eq(ChiTietDonThue.id_nguoilai, NguoiLai.id_nguoilai))
      .leftJoin(DonThue, eq(DonThue.id_don, ChiTietDonThue.id_don))
      .leftJoin(KhachHang, eq(KhachHang.id_khach, DonThue.id_khach))
      .leftJoin(GiayTo, eq(GiayTo.id_nguoilai, NguoiLai.id_nguoilai))
      .groupBy(NguoiLai.id_nguoilai, NguoiLai.ten, NguoiLai.sdt, ChiTietDonThue.id_don, DonThue.id_khach, KhachHang.ten)
      .limit(limitNum)
      .offset(offset);

    const filtered = search
      ? all.filter(r => r.ten.toLowerCase().includes(search.toLowerCase()) || (r.sdt || "").includes(search))
      : all;

    const totalResult = await db.select({ count: sql<number>`count(*)` }).from(NguoiLai);
    const total = Number(totalResult[0]?.count || 0);

    res.json({ data: filtered, total, page: pageNum });
  } catch (err) {
    req.log.error({ err }, "List nguoi lai error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/", requireAuth, async (req, res) => {
  const { ten, sdt, id_don } = req.body;
  if (!ten) { res.status(400).json({ error: "Bad Request", message: "Thiếu tên người lái" }); return; }
  try {
    const idDon = id_don ? parseInt(id_don) : null;

    const [nl] = await db.insert(NguoiLai).values({
      ten,
      sdt: sdt || null,
    }).returning();

    if (idDon && nl.id_nguoilai) {
      await db.update(ChiTietDonThue)
        .set({ id_nguoilai: nl.id_nguoilai })
        .where(eq(ChiTietDonThue.id_don, idDon));
    }

    res.status(201).json(nl);
  } catch (err) {
    req.log.error({ err }, "Create nguoi lai error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.get("/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    const [nl] = await db.select().from(NguoiLai).where(eq(NguoiLai.id_nguoilai, id)).limit(1);
    if (!nl) { res.status(404).json({ error: "Not Found" }); return; }

    const giayTo = await db.select().from(GiayTo).where(eq(GiayTo.id_nguoilai, id));
    const chiTiet = await db
      .select({ id_don: ChiTietDonThue.id_don, id_xe: ChiTietDonThue.id_xe })
      .from(ChiTietDonThue)
      .where(eq(ChiTietDonThue.id_nguoilai, id));

    res.json({ ...nl, giay_to: giayTo, chi_tiet: chiTiet });
  } catch (err) {
    res.status(500).json({ error: "Internal Error" });
  }
});

export default router;
