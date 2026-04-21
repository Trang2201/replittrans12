import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { Ticket } from "./ticket";
import { KhachHang } from "./khachhang";
import { nguoiGuiEnum } from "./tinnhan";

export const PhanHoiTicket = pgTable("PhanHoiTicket", {
  id_phanhoi: serial("id_phanhoi").primaryKey(),
  id_ticket: integer("id_ticket").references(() => Ticket.id_ticket).notNull(),
  id_khach: integer("id_khach").references(() => KhachHang.id_khach),
  nguoi_gui: nguoiGuiEnum("nguoi_gui"),
  noi_dung: text("noi_dung").notNull(),
  thoi_gian_gui: timestamp("thoi_gian_gui").defaultNow(),
});

export const insertPhanHoiTicketSchema = createInsertSchema(PhanHoiTicket).omit({ id_phanhoi: true, thoi_gian_gui: true });
export type InsertPhanHoiTicket = z.infer<typeof insertPhanHoiTicketSchema>;
export type PhanHoiTicketType = typeof PhanHoiTicket.$inferSelect;
