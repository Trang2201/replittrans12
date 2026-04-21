import { pgTable, serial, text, integer, pgEnum, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const cauHinhLoaiEnum = pgEnum("cau_hinh_bao_tri_loai", ["km", "thoi_gian"]);

export const CauHinhBaoTri = pgTable("CauHinhBaoTri", {
  id_cauhinh: serial("id_cauhinh").primaryKey(),
  loai_nguong: cauHinhLoaiEnum("loai_nguong").notNull(),
  gia_tri: integer("gia_tri").notNull(),
  mo_ta: text("mo_ta"),
  created_at: timestamp("created_at").defaultNow(),
  updated_at: timestamp("updated_at").defaultNow(),
});

export const insertCauHinhBaoTriSchema = createInsertSchema(CauHinhBaoTri).omit({ id_cauhinh: true, created_at: true, updated_at: true });
export type InsertCauHinhBaoTri = z.infer<typeof insertCauHinhBaoTriSchema>;
export type CauHinhBaoTriType = typeof CauHinhBaoTri.$inferSelect;
