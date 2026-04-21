import { pgTable, serial, text, numeric, timestamp, boolean, integer, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { Xe } from "./xe";

export const loaiKhuyenMaiEnum = pgEnum("loai_khuyen_mai", ["ma_giam_gia", "flash_sale"]);
export const loaiGiamEnum = pgEnum("loai_giam", ["so_tien", "phan_tram"]);
export const trangThaiKhuyenMaiEnum = pgEnum("trang_thai_khuyen_mai", ["hoat_dong", "tam_dung"]);

export const KhuyenMai = pgTable("KhuyenMai", {
  id_khuyenmai: serial("id_khuyenmai").primaryKey(),
  ten_ma: text("ten_ma").notNull(),
  gia_tri: numeric("gia_tri", { precision: 12, scale: 2 }).notNull(),
  mo_ta: text("mo_ta"),
  ngay_ap_dung: timestamp("ngay_ap_dung").notNull(),
  ngay_ket_thuc: timestamp("ngay_ket_thuc").notNull(),
  loai: loaiKhuyenMaiEnum("loai").default("ma_giam_gia").notNull(),
  loai_giam: loaiGiamEnum("loai_giam").default("so_tien").notNull(),
  ap_dung_tat_ca: boolean("ap_dung_tat_ca").default(false).notNull(),
  trang_thai: trangThaiKhuyenMaiEnum("trang_thai").default("hoat_dong").notNull(),
});

export const KhuyenMaiXe = pgTable("KhuyenMaiXe", {
  id: serial("id").primaryKey(),
  id_khuyenmai: integer("id_khuyenmai").notNull().references(() => KhuyenMai.id_khuyenmai, { onDelete: "cascade" }),
  id_xe: integer("id_xe").notNull().references(() => Xe.id_xe, { onDelete: "cascade" }),
});

export const insertKhuyenMaiSchema = createInsertSchema(KhuyenMai).omit({ id_khuyenmai: true });
export type InsertKhuyenMai = z.infer<typeof insertKhuyenMaiSchema>;
export type KhuyenMaiType = typeof KhuyenMai.$inferSelect;
export type KhuyenMaiXeType = typeof KhuyenMaiXe.$inferSelect;
