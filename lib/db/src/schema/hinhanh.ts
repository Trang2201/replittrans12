import { pgTable, serial, text, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { Xe } from "./xe";
import { PhuKien } from "./phukien";

export const HinhAnh = pgTable("HinhAnh", {
  id_anh: serial("id_anh").primaryKey(),
  id_xe: integer("id_xe").references(() => Xe.id_xe).notNull(),
  id_phukien: integer("id_phukien").references(() => PhuKien.id_phukien),
  url: text("url").notNull(),
  thu_tu: integer("thu_tu"),
  la_anh_chinh: boolean("la_anh_chinh").default(false),
});

export const insertHinhAnhSchema = createInsertSchema(HinhAnh).omit({ id_anh: true });
export type InsertHinhAnh = z.infer<typeof insertHinhAnhSchema>;
export type HinhAnhType = typeof HinhAnh.$inferSelect;

export const HinhAnhXe = HinhAnh;
export const insertHinhAnhXeSchema = insertHinhAnhSchema;
export type InsertHinhAnhXe = InsertHinhAnh;
export type HinhAnhXeType = HinhAnhType;
