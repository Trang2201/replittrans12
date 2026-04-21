import { pgTable, serial, varchar, text, numeric, boolean, integer, pgEnum, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const xeTrangThaiEnum = pgEnum("xe_trang_thai", [
  "san_sang",
  "da_dat",
  "dang_thue",
  "dang_bao_tri",
  "ngung_hoat_dong",
]);

export const xeLoaiEnum = pgEnum("xe_loai_enum", ["xe ga", "xe so", "xe con tay", "xe dien"]);

export const xeMucDichEnum = pgEnum("xe_muc_dich_enum", ["di_pho", "di_phuot", "di_xa"]);

export const Xe = pgTable("Xe", {
  id_xe: serial("id_xe").primaryKey(),
  ten_xe: varchar("ten_xe", { length: 200 }).notNull(),
  hang_xe: varchar("hang_xe", { length: 100 }).notNull(),
  loai_xe: xeLoaiEnum("loai_xe"),
  bien_so: varchar("bien_so", { length: 20 }).notNull().unique(),
  gia_thue: numeric("gia_thue", { precision: 12, scale: 2 }).notNull(),
  mo_ta: text("mo_ta"),
  giay_to_xe: text("giay_to_xe"),
  trang_thai: xeTrangThaiEnum("trang_thai").notNull().default("san_sang"),
  hien_thi: boolean("hien_thi").notNull().default(true),
  mau_xe: varchar("mau_xe", { length: 100 }),
  nam_san_xuat: integer("nam_san_xuat"),
  km_bao_tri_gan_nhat: integer("km_bao_tri_gan_nhat"),
  ngay_bao_tri_gan_nhat: timestamp("ngay_bao_tri_gan_nhat"),
  odo_hien_tai: integer("odo_hien_tai"),
  trong_luong: integer("trong_luong"),
  muc_dich: xeMucDichEnum("muc_dich"),
  dung_tich_cc: integer("dung_tich_cc"),
});

export const insertXeSchema = createInsertSchema(Xe).omit({ id_xe: true });
export type InsertXe = z.infer<typeof insertXeSchema>;
export type XeType = typeof Xe.$inferSelect;
