import { pgTable, integer, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { KhachHang } from "./khachhang";
import { PhanKhuc } from "./phankhuc";

export const PhanKhucHienTai = pgTable("PhanKhucHienTai", {
  id_khach: integer("id_khach").primaryKey().references(() => KhachHang.id_khach),
  id_phankhuc: integer("id_phankhuc").references(() => PhanKhuc.id_phankhuc),
  cum: integer("cum"),
  recency: real("recency"),
  frequency: real("frequency"),
  monetary: real("monetary"),
  thoi_gian_cap_nhat: timestamp("thoi_gian_cap_nhat").defaultNow(),
});

export const insertPhanKhucHienTaiSchema = createInsertSchema(PhanKhucHienTai).omit({ id_khach: true });
export type InsertPhanKhucHienTai = z.infer<typeof insertPhanKhucHienTaiSchema>;
export type PhanKhucHienTaiType = typeof PhanKhucHienTai.$inferSelect;
