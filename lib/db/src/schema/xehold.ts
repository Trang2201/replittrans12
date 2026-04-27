import { pgTable, serial, integer, varchar, timestamp } from "drizzle-orm/pg-core";
import { Xe } from "./xe";
import { KhachHang } from "./khachhang";

export const XeHold = pgTable("XeHold", {
  id_hold: serial("id_hold").primaryKey(),
  id_xe: integer("id_xe").references(() => Xe.id_xe, { onDelete: "cascade" }).notNull(),
  id_khach: integer("id_khach").references(() => KhachHang.id_khach, { onDelete: "cascade" }),
  ngay_thue: timestamp("ngay_thue").notNull(),
  ngay_tra: timestamp("ngay_tra").notNull(),
  session_token: varchar("session_token", { length: 100 }).notNull(),
  expires_at: timestamp("expires_at").notNull(),
  tao_luc: timestamp("tao_luc").defaultNow(),
});

export type XeHoldType = typeof XeHold.$inferSelect;
