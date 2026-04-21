import { Router, type IRouter } from "express";
import express from "express";
import path from "path";
import healthRouter from "./health.js";
import authRouter from "./auth.js";
import xeRouter from "./xe.js";
import donThueRouter from "./donthue.js";
import hopDongRouter from "./hopdong.js";
import hoaDonRouter from "./hoadon.js";
import ticketRouter from "./ticket.js";
import baoTriRouter from "./baotri.js";
import khuyenMaiRouter from "./khuyenmai.js";
import danhGiaRouter from "./danhgia.js";
import gioHangRouter from "./giohang.js";
import dashboardRouter from "./dashboard.js";
import khachHangRouter from "./khachhang.js";
import uploadRouter from "./upload.js";
import phuKienRouter from "./phukien.js";
import giayToRouter from "./giayto.js";
import duLieuRouter from "./dulieu.js";
import tinNhanRouter from "./tinnhan.js";
import taiKhoanRouter from "./taikhoan.js";
import nguoiLaiRouter from "./nguoilai.js";
import cauHinhRouter from "./cauhinh.js";
import chiPhiBaoTriRouter from "./chiphibaotri.js";
import thongBaoKhachRouter from "./thongbaokhach.js";
import thongBaoAdminRouter from "./thongbaoadmin.js";
import flexibleReportRouter from "./flexible-report.js";
import aiChartRouter from "./ai-chart.js";
import paymentRouter from "./payment.js";
import phuLucRouter from "./phuluc.js";
import sitemapRouter from "./sitemap.js";

const router: IRouter = Router();

const uploadDir = path.join(process.cwd(), "uploads");
router.use("/uploads", express.static(uploadDir, {
  maxAge: "365d",
  immutable: true,
  setHeaders(res) {
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
  },
}));

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/xe", xeRouter);
router.use("/donthue", donThueRouter);
router.use("/hopdong", hopDongRouter);
router.use("/hoadon", hoaDonRouter);
router.use("/ticket", ticketRouter);
router.use("/baotri", baoTriRouter);
router.use("/khuyenmai", khuyenMaiRouter);
router.use("/danhgia", danhGiaRouter);
router.use("/giohang", gioHangRouter);
router.use("/dashboard", dashboardRouter);
router.use("/khachhang", khachHangRouter);
router.use("/upload", uploadRouter);
router.use("/phukien", phuKienRouter);
router.use("/giayto", giayToRouter);
router.use("/dulieu", duLieuRouter);
router.use("/tinnhan", tinNhanRouter);
router.use("/taikhoan", taiKhoanRouter);
router.use("/nguoilai", nguoiLaiRouter);
router.use("/cauhinh", cauHinhRouter);
router.use("/chiphibaotri", chiPhiBaoTriRouter);
router.use("/thongbao", thongBaoKhachRouter);
router.use("/thongbaoadmin", thongBaoAdminRouter);
router.use("/flexible-report", flexibleReportRouter);
router.use("/ai", aiChartRouter);
router.use("/payment", paymentRouter);
router.use("/phuluc", phuLucRouter);
router.use(sitemapRouter);

export default router;
