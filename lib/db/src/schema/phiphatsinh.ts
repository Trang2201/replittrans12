import { pgTable, serial, integer, numeric, text } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { HopDong } from "./hopdong";
import { HoaDon } from "./hoadon";
import { Xe } from "./xe";
import { PhuKien } from "./phukien";

export const PhiPhatSinh = pgTable("PhiPhatSinh", {
  id_phiphatsinh: serial("id_phiphatsinh").primaryKey(),
  id_hopdong: integer("id_hopdong").references(() => HopDong.id_hopdong).notNull(),
  id_hoadon: integer("id_hoadon").references(() => HoaDon.id_hoadon),
  id_xe: integer("id_xe").references(() => Xe.id_xe),
  id_phukien: integer("id_phukien").references(() => PhuKien.id_phukien),
  ten_chi_phi: text("ten_chi_phi").notNull(),
  so_tien: numeric("so_tien", { precision: 15, scale: 2 }).notNull().default("0"),
  ghi_chu: text("ghi_chu"),
});

export const insertPhiPhatSinhSchema = createInsertSchema(PhiPhatSinh).omit({ id_phiphatsinh: true });
export type InsertPhiPhatSinh = z.infer<typeof insertPhiPhatSinhSchema>;
export type PhiPhatSinhType = typeof PhiPhatSinh.$inferSelect;
