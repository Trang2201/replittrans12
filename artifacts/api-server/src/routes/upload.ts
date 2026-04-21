import { Router, type IRouter } from "express";
import multer from "multer";
import path from "path";
import { db } from "@workspace/db";
import { GiayTo, NguoiLai } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import { requireAuth, requireStaff } from "../middlewares/auth.js";
import { taoThongBaoAdmin } from "../lib/thongbaoadmin.js";
import fs from "fs";

const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`);
  },
});

const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

const router: IRouter = Router();

router.post("/giayto", requireAuth, upload.single("file"), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: "Bad Request", message: "Không tìm thấy file" });
    return;
  }

  const { loai_giay_to, id_nguoilai } = req.body;
  if (!loai_giay_to) {
    res.status(400).json({ error: "Bad Request", message: "Thiếu loại giấy tờ" });
    return;
  }

  try {
    const file_anh = `/api/uploads/${req.file.filename}`;
    const idNguoiLai = id_nguoilai ? parseInt(id_nguoilai) : null;

    let giayto: any;
    if (idNguoiLai) {
      const existing = await db.select().from(GiayTo)
        .where(and(eq(GiayTo.id_nguoilai, idNguoiLai), eq(GiayTo.loai_giay_to, loai_giay_to as any)))
        .orderBy(desc(GiayTo.id_giayto))
        .limit(1);

      const latestRecord = existing[0];
      // Nếu record mới nhất là khong_hop_le → INSERT record mới, giữ nguyên record cũ
      // Nếu chưa có hoặc record mới nhất đang cho_duyet → UPDATE record đó
      if (latestRecord && latestRecord.trang_thai === "khong_hop_le") {
        const [inserted] = await db.insert(GiayTo)
          .values({ loai_giay_to, file_anh, id_nguoilai: idNguoiLai, trang_thai: "cho_duyet" })
          .returning();
        giayto = inserted;
      } else if (latestRecord) {
        const [updated] = await db.update(GiayTo)
          .set({ file_anh, trang_thai: "cho_duyet", ghi_chu: null, thoi_gian_cap_nhat: new Date() })
          .where(eq(GiayTo.id_giayto, latestRecord.id_giayto))
          .returning();
        giayto = updated;
      } else {
        const [inserted] = await db.insert(GiayTo)
          .values({ loai_giay_to, file_anh, id_nguoilai: idNguoiLai, trang_thai: "cho_duyet" })
          .returning();
        giayto = inserted;
      }
    } else {
      const [inserted] = await db.insert(GiayTo).values({ loai_giay_to, file_anh, id_nguoilai: null, trang_thai: "cho_duyet" }).returning();
      giayto = inserted;
    }

    let tenNguoiLai = "";
    if (idNguoiLai) {
      const [nl] = await db.select({ ten: NguoiLai.ten }).from(NguoiLai).where(eq(NguoiLai.id_nguoilai, idNguoiLai)).limit(1);
      tenNguoiLai = nl?.ten ? ` của "${nl.ten}"` : "";
    }
    const LOAI_LABEL: Record<string, string> = { cccd_truoc: "CCCD mặt trước", cccd_sau: "CCCD mặt sau", ho_chieu: "Hộ chiếu", bang_lai: "Bằng lái xe", khac: "Giấy tờ khác" };
    await taoThongBaoAdmin({ loai: "giay_to_moi", tieu_de: "Giấy tờ cần duyệt", noi_dung: `${LOAI_LABEL[loai_giay_to] || loai_giay_to}${tenNguoiLai} vừa được tải lên, cần xác minh.`, id_lien_ket: giayto.id_giayto });

    res.json({ ...giayto, file_anh });
  } catch (err) {
    req.log.error({ err }, "Upload error");
    res.status(500).json({ error: "Internal Error" });
  }
});

router.post("/review-image", requireAuth, upload.single("file"), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: "Bad Request", message: "Không tìm thấy file" });
    return;
  }
  const url = `/api/uploads/${req.file.filename}`;
  res.json({ url });
});

router.post("/image", requireStaff, upload.single("file"), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: "Bad Request", message: "Không tìm thấy file" });
    return;
  }
  const url = `/api/uploads/${req.file.filename}`;
  res.json({ url });
});

router.post("/images", requireAuth, upload.array("images", 10), async (req, res) => {
  const files = req.files as Express.Multer.File[];
  if (!files || files.length === 0) {
    res.status(400).json({ error: "Bad Request", message: "Không tìm thấy file" });
    return;
  }
  const urls = files.map(f => `/api/uploads/${f.filename}`);
  res.json({ urls });
});

// ── Guide page images (alt → url mapping) ────────────────────────────────────
const guideImagesFile = path.join(process.cwd(), "guide-images.json");

function readGuideImages(): Record<string, string> {
  try {
    if (fs.existsSync(guideImagesFile)) {
      return JSON.parse(fs.readFileSync(guideImagesFile, "utf8"));
    }
  } catch { /* ignore */ }
  return {};
}

function writeGuideImages(data: Record<string, string>) {
  fs.writeFileSync(guideImagesFile, JSON.stringify(data, null, 2), "utf8");
}

router.get("/guide-images", (_req, res) => {
  res.json(readGuideImages());
});

router.post("/guide-images", requireStaff, upload.single("file"), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: "Bad Request", message: "Không tìm thấy file" });
    return;
  }
  const { alt } = req.body;
  if (!alt) {
    res.status(400).json({ error: "Bad Request", message: "Thiếu tham số alt" });
    return;
  }
  const url = `/api/uploads/${req.file.filename}`;
  const current = readGuideImages();
  current[alt] = url;
  writeGuideImages(current);
  res.json({ alt, url });
});

router.delete("/guide-images", requireStaff, async (req, res) => {
  const { alt } = req.body;
  if (!alt) { res.status(400).json({ error: "Bad Request" }); return; }
  const current = readGuideImages();
  delete current[alt];
  writeGuideImages(current);
  res.json({ success: true });
});

export default router;
