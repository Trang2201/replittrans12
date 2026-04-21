import { pgTable, serial, integer, varchar, text, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const ThongBaoAdmin = pgTable("ThongBaoAdmin", {
  id_thongbao_admin: serial("id_thongbao_admin").primaryKey(),
  loai: varchar("loai", { length: 60 }).notNull(),
  tieu_de: varchar("tieu_de", { length: 255 }).notNull(),
  noi_dung: text("noi_dung").notNull(),
  id_don: integer("id_don"),
  id_khach: integer("id_khach"),
  id_lien_ket: integer("id_lien_ket"),
  da_doc: boolean("da_doc").notNull().default(false),
  thoi_gian: timestamp("thoi_gian").defaultNow(),
});

export const insertThongBaoAdminSchema = createInsertSchema(ThongBaoAdmin).omit({ id_thongbao_admin: true, thoi_gian: true });
export type InsertThongBaoAdmin = z.infer<typeof insertThongBaoAdminSchema>;
export type ThongBaoAdminType = typeof ThongBaoAdmin.$inferSelect;
