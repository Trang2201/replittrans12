import { pgTable, serial, integer, numeric, text, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { HopDong } from "./hopdong";

export const hoaDonTrangThaiEnum = pgEnum("hoa_don_trang_thai", [
  "cho_thanh_toan",
  "da_thanh_toan",
]);

export const hoaDonLoaiEnum = pgEnum("hoa_don_loai", [
  "thanh_toan_don_thue",
  "thanh_toan_them",
  "hoan_tien",
]);

export const hoaDonLoaiThanhToanEnum = pgEnum("hoa_don_loai_thanh_toan", [
  "online",
  "tien_mat",
]);

export const HoaDon = pgTable("HoaDon", {
  id_hoadon: serial("id_hoadon").primaryKey(),
  id_hopdong: integer("id_hopdong").references(() => HopDong.id_hopdong).notNull(),
  tong_tien: numeric("tong_tien", { precision: 15, scale: 2 }).notNull(),
  tong_phi_phat_sinh: numeric("tong_phi_phat_sinh", { precision: 15, scale: 2 }).default("0"),
  loai: hoaDonLoaiEnum("loai"),
  loai_thanh_toan: hoaDonLoaiThanhToanEnum("loai_thanh_toan"),
  ghi_chu: text("ghi_chu"),
  thoi_gian: timestamp("thoi_gian").defaultNow(),
  trang_thai: hoaDonTrangThaiEnum("trang_thai").notNull().default("cho_thanh_toan"),
});

export const insertHoaDonSchema = createInsertSchema(HoaDon).omit({ id_hoadon: true, thoi_gian: true });
export type InsertHoaDon = z.infer<typeof insertHoaDonSchema>;
export type HoaDonType = typeof HoaDon.$inferSelect;
