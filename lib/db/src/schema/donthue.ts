import { pgTable, serial, varchar, numeric, integer, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { KhachHang } from "./khachhang";
import { KhuyenMai } from "./khuyenmai";

export const donThueTrangThaiEnum = pgEnum("don_thue_trang_thai", [
  "cho_xac_nhan",
  "cho_ky_hop_dong",
  "cho_nhan_xe",
  "dang_thue",
  "huy",
  "hoan_tat",
]);

export const DonThue = pgTable("DonThue", {
  id_don: serial("id_don").primaryKey(),
  id_khach: integer("id_khach").references(() => KhachHang.id_khach).notNull(),
  id_khuyenmai: integer("id_khuyenmai").references(() => KhuyenMai.id_khuyenmai),
  ngay_dat: timestamp("ngay_dat").defaultNow(),
  han_ky_hop_dong: timestamp("han_ky_hop_dong"),
  tong_gia_thue: numeric("tong_gia_thue", { precision: 15, scale: 2 }),
  tong_tien_thue: numeric("tong_tien_thue", { precision: 15, scale: 2 }),
  tien_coc: numeric("tien_coc", { precision: 15, scale: 2 }),
  trang_thai: donThueTrangThaiEnum("trang_thai").notNull().default("cho_xac_nhan"),
});

export const insertDonThueSchema = createInsertSchema(DonThue).omit({ id_don: true, ngay_dat: true });
export type InsertDonThue = z.infer<typeof insertDonThueSchema>;
export type DonThueType = typeof DonThue.$inferSelect;
