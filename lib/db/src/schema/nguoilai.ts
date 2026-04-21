import { pgTable, serial, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const NguoiLai = pgTable("NguoiLai", {
  id_nguoilai: serial("id_nguoilai").primaryKey(),
  ten: varchar("ten", { length: 200 }).notNull(),
  sdt: varchar("sdt", { length: 20 }),
});

export const insertNguoiLaiSchema = createInsertSchema(NguoiLai).omit({ id_nguoilai: true });
export type InsertNguoiLai = z.infer<typeof insertNguoiLaiSchema>;
export type NguoiLaiType = typeof NguoiLai.$inferSelect;
