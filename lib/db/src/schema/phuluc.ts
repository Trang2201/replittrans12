import { pgTable, serial, integer, numeric, text, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { HopDong } from "./hopdong";
import { Xe } from "./xe";

export const phuLucTrangThaiEnum = pgEnum("phu_luc_trang_thai", [
  "chua_ky",
  "da_ky",
  "da_hoan_thanh",
]);

export const phuLucLoaiEnum = pgEnum("phu_luc_loai", [
  "gia_han",
  "doi_xe",
]);

export const PhuLuc = pgTable("PhuLuc", {
  id_phuluc: serial("id_phuluc").primaryKey(),
  id_hopdong: integer("id_hopdong").references(() => HopDong.id_hopdong).notNull(),
  loai_phu_luc: phuLucLoaiEnum("loai_phu_luc"),
  thoi_gian_thue_moi: timestamp("thoi_gian_thue_moi"),
  id_xe: integer("id_xe").references(() => Xe.id_xe),
  ten_xe: text("ten_xe"),
  bien_so: text("bien_so"),
  tien_phat_sinh: numeric("tien_phat_sinh", { precision: 15, scale: 2 }).default("0"),
  trang_thai: phuLucTrangThaiEnum("trang_thai").notNull().default("chua_ky"),
  thoi_gian_tao: timestamp("thoi_gian_tao").defaultNow(),
});

export const insertPhuLucSchema = createInsertSchema(PhuLuc).omit({ id_phuluc: true, thoi_gian_tao: true });
export type InsertPhuLuc = z.infer<typeof insertPhuLucSchema>;
export type PhuLucType = typeof PhuLuc.$inferSelect;
