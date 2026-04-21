import { pgTable, serial, varchar, integer, pgEnum, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { Xe } from "./xe";

export const phuKienTrangThaiEnum = pgEnum("phu_kien_trang_thai", [
  "san_sang",
  "dang_thue",
  "khong_kha_dung",
]);

export const PhuKien = pgTable("PhuKien", {
  id_phukien: serial("id_phukien").primaryKey(),
  id_xe: integer("id_xe").references(() => Xe.id_xe).notNull(),
  ten_phu_kien: varchar("ten_phu_kien", { length: 200 }).notNull(),
  trang_thai: phuKienTrangThaiEnum("trang_thai"),
  gia: numeric("gia", { precision: 12, scale: 2 }),
});

export const insertPhuKienSchema = createInsertSchema(PhuKien).omit({ id_phukien: true });
export type InsertPhuKien = z.infer<typeof insertPhuKienSchema>;
export type PhuKienType = typeof PhuKien.$inferSelect;
