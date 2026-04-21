import { pgTable, serial, integer, text, pgEnum, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { BaoTri } from "./baotri";

export const chiPhiLoaiEnum = pgEnum("chi_phi_loai", [
  "bao_duong",
  "sua_chua",
  "thay_the",
  "rua_xe",
]);

export const chiPhiHangMucEnum = pgEnum("chi_phi_hang_muc", [
  "dong_co",
  "truyen_dong",
  "banh_xe",
  "phanh",
  "dien",
  "guong",
  "khung_xe",
  "vo_xe",
  "yen_xe",
  "ve_sinh",
]);

export const ChiPhiBaoTri = pgTable("ChiPhiBaoTri", {
  id_chiphi: serial("id_chiphi").primaryKey(),
  id_baotri: integer("id_baotri").references(() => BaoTri.id_baotri).notNull(),
  loai_chi_phi: chiPhiLoaiEnum("loai_chi_phi").notNull(),
  hang_muc: chiPhiHangMucEnum("hang_muc").notNull(),
  noi_dung: text("noi_dung"),
  so_tien: numeric("so_tien", { precision: 15, scale: 0 }).notNull(),
  hoa_don: text("hoa_don"),
});

export const insertChiPhiBaoTriSchema = createInsertSchema(ChiPhiBaoTri).omit({ id_chiphi: true });
export type InsertChiPhiBaoTri = z.infer<typeof insertChiPhiBaoTriSchema>;
export type ChiPhiBaoTriType = typeof ChiPhiBaoTri.$inferSelect;
