import { pgTable, serial, varchar, text } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const PhanKhuc = pgTable("PhanKhuc", {
  id_phankhuc: serial("id_phankhuc").primaryKey(),
  ten: varchar("ten", { length: 50 }).notNull(),
  mo_ta: text("mo_ta"),
});

export const insertPhanKhucSchema = createInsertSchema(PhanKhuc).omit({ id_phankhuc: true });
export type InsertPhanKhuc = z.infer<typeof insertPhanKhucSchema>;
export type PhanKhucType = typeof PhanKhuc.$inferSelect;
