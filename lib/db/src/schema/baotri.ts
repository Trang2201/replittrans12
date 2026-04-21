import { pgTable, serial, text, integer, pgEnum, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { Xe } from "./xe";
import { CauHinhBaoTri } from "./cauhinh";

export const baoTriLoaiEnum = pgEnum("bao_tri_loai", [
  "dinh_ky",
  "khac",
]);

export const baoTriTrangThaiEnum = pgEnum("bao_tri_trang_thai", [
  "chua_bat_dau",
  "dang_thuc_hien",
  "hoan_thanh",
  "qua_han",
  "huy",
]);

export const BaoTri = pgTable("BaoTri", {
  id_baotri: serial("id_baotri").primaryKey(),
  id_xe: integer("id_xe").references(() => Xe.id_xe).notNull(),
  id_cauhinh: integer("id_cauhinh").references(() => CauHinhBaoTri.id_cauhinh),
  loai_bao_tri: baoTriLoaiEnum("loai_bao_tri").default("dinh_ky"),
  mo_ta_nguyen_nhan: text("mo_ta_nguyen_nhan"),
  hinh_anh: text("hinh_anh"),
  ngay_bat_dau: timestamp("ngay_bat_dau"),
  ngay_ket_thuc: timestamp("ngay_ket_thuc"),
  trang_thai: baoTriTrangThaiEnum("trang_thai").notNull().default("chua_bat_dau"),
});

export const insertBaoTriSchema = createInsertSchema(BaoTri).omit({ id_baotri: true });
export type InsertBaoTri = z.infer<typeof insertBaoTriSchema>;
export type BaoTriType = typeof BaoTri.$inferSelect;
