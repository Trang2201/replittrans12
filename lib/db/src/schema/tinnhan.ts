import { pgTable, serial, text, integer, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { KhachHang } from "./khachhang";

export const nguoiGuiEnum = pgEnum("tin_nhan_nguoi_gui", ["khach", "admin"]);

export const TinNhan = pgTable("TinNhan", {
  id_chat: serial("id_chat").primaryKey(),
  id_khach: integer("id_khach").references(() => KhachHang.id_khach),
  noi_dung: text("noi_dung").notNull(),
  nguoi_gui: nguoiGuiEnum("nguoi_gui").notNull().default("khach"),
  thoi_gian_gui: timestamp("thoi_gian_gui").defaultNow(),
});

export const insertTinNhanSchema = createInsertSchema(TinNhan).omit({ id_chat: true, thoi_gian_gui: true });
export type InsertTinNhan = z.infer<typeof insertTinNhanSchema>;
export type TinNhanType = typeof TinNhan.$inferSelect;
