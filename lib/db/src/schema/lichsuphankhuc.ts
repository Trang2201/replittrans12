import { pgTable, serial, integer, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { KhachHang } from "./khachhang";
import { PhanKhuc } from "./phankhuc";

export const LichSuPhanKhuc = pgTable("LichSuPhanKhuc", {
  id_lsphankhuc: serial("id_lsphankhuc").primaryKey(),
  id_khach: integer("id_khach").references(() => KhachHang.id_khach).notNull(),
  id_phankhuc: integer("id_phankhuc").references(() => PhanKhuc.id_phankhuc).notNull(),
  cum: integer("cum"),
  recency: real("recency"),
  frequency: real("frequency"),
  monetary: real("monetary"),
  thoi_gian_tao: timestamp("thoi_gian_tao").defaultNow(),
});

export const insertLichSuPhanKhucSchema = createInsertSchema(LichSuPhanKhuc).omit({ id_lsphankhuc: true });
export type InsertLichSuPhanKhuc = z.infer<typeof insertLichSuPhanKhucSchema>;
export type LichSuPhanKhucType = typeof LichSuPhanKhuc.$inferSelect;
