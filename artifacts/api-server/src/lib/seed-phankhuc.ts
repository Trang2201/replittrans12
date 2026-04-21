import { db } from "@workspace/db";
import { PhanKhuc } from "@workspace/db";
import { logger } from "./logger.js";

const DEFAULT_SEGMENTS = [
  { ten: "VIP", mo_ta: "Khách hàng giá trị cao, thuê gần đây, chi tiêu lớn." },
  { ten: "Loyal", mo_ta: "Khách hàng thuê thường xuyên." },
  { ten: "At Risk", mo_ta: "Khách hàng lâu không quay lại." },
  { ten: "Low Value", mo_ta: "Khách hàng ít tương tác, giá trị thấp." },
];

export async function seedPhanKhuc() {
  try {
    const existing = await db.select().from(PhanKhuc).limit(1);
    if (existing.length > 0) return;
    await db.insert(PhanKhuc).values(DEFAULT_SEGMENTS);
    logger.info("Seeded 4 default PhanKhuc segments");
  } catch (err) {
    logger.error({ err }, "Failed to seed PhanKhuc segments");
  }
}
