import { pgTable, serial, text, integer, boolean, timestamp, varchar, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { KhachHang } from "./khachhang";

export const thongBaoLoaiEnum = pgEnum("thong_bao_loai", [
  "don_thue",
  "tin_nhan",
  "ticket",
  "dat_coc",
  "hop_dong",
  "thanh_toan",
  "giay_to",
  "danh_gia",
]);

export const ThongBaoKhach = pgTable("ThongBaoKhach", {
  id_thongbao: serial("id_thongbao").primaryKey(),
  id_khach: integer("id_khach").notNull().references(() => KhachHang.id_khach),
  tieu_de: varchar("tieu_de", { length: 255 }).notNull(),
  noi_dung: text("noi_dung").notNull(),
  loai: thongBaoLoaiEnum("loai").notNull().default("don_thue"),
  id_lien_ket: integer("id_lien_ket"),
  da_doc: boolean("da_doc").notNull().default(false),
  thoi_gian: timestamp("thoi_gian").defaultNow(),
});

export const insertThongBaoKhachSchema = createInsertSchema(ThongBaoKhach).omit({ id_thongbao: true, thoi_gian: true });
export type InsertThongBaoKhach = z.infer<typeof insertThongBaoKhachSchema>;
export type ThongBaoKhachType = typeof ThongBaoKhach.$inferSelect;
