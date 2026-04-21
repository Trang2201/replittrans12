import { useState, useEffect, useRef, useCallback, Fragment } from "react";
import {
  BarChart, Bar, AreaChart, Area, PieChart, Pie, Cell,
  LineChart, Line, ComposedChart, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import {
  LayoutDashboard, Users, Bike, FileText, ClipboardList, MessageSquare,
  BarChart2, Bell, Wrench, UserCheck, Shield, ChevronLeft, ChevronRight,
  Plus, Trash2, Star, X, Send, Calendar, CheckCircle, AlertTriangle,
  Clock, CreditCard, Tag, Image, LogOut, Sun, Moon, Package, Database,
  Activity, TrendingUp, Check, Ban, RefreshCw, RotateCcw, Eye, Save, Settings,
  Search, Download, History, MapPin, Phone, Mail, Globe, Play, ChevronDown, Sparkles,
  UserPlus, DollarSign, Pencil, Calculator, ArrowRight, Paperclip, Lock,
  CheckCircle2, Zap, AlertCircle, ImagePlus, Loader2, ExternalLink,
} from "lucide-react";
import {
  BASE, API, fmt, fmtCurrency, fmtDate, fmtTime,
  STATUS_LABELS, STATUS_COLORS, TINH_TRANG_LABELS,
  Badge, StatCard, SectionHeader, Btn, Table, Modal,
  FieldInput, FieldSelect, FieldTextarea,
  authFetch, useFetch, FilterPills, FilterCards, Spinner, Pagination,
} from "./shared";

export function WelcomePopup({ onClose }: { onClose: () => void }) {
  const { data: todayData } = useFetch<any>(`${API}/congviec?trang_thai=dang_thuc_hien&limit=50`);
  const { data: overdueData } = useFetch<any>(`${API}/congviec?trang_thai=qua_han&limit=50`);

  const todayTasks: any[] = todayData?.data || [];
  const overdueTasks: any[] = overdueData?.data || [];

  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? "Chào buổi sáng" : hour < 17 ? "Chào buổi chiều" : "Chào buổi tối";
  const dateStr = now.toLocaleDateString("vi-VN", { weekday: "long", year: "numeric", month: "long", day: "numeric" });

  const LOAI_CV: Record<string, string> = {
    ban_giao: "Bàn giao xe", thu_hoi: "Thu hồi xe", bao_tri: "Bảo trì", khac: "Khác",
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden">
        <div className="bg-gradient-to-r from-primary/20 to-blue-500/10 px-6 pt-6 pb-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-1 capitalize">{dateStr}</p>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">{greeting}! 👋</h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Chúc bạn một ngày làm việc hiệu quả</p>
            </div>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 rounded-lg hover:bg-white/50 transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
        <div className="px-6 py-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Công việc cần xử lý hôm nay
            </h3>
            {(overdueTasks.length + todayTasks.length) > 0 && (
              <span className="bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400 text-xs px-2 py-0.5 rounded-full font-medium">
                {overdueTasks.length + todayTasks.length}
              </span>
            )}
          </div>
          {(overdueTasks.length + todayTasks.length) === 0 ? (
            <div className="text-center py-6">
              <CheckCircle className="w-10 h-10 text-green-400 mx-auto mb-2" />
              <p className="text-sm text-gray-400">Không có công việc nào hôm nay 🎉</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {overdueTasks.map((t: any) => (
                <div key={`od-${t.id_congviec}`} className="flex gap-2.5 p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800/30">
                  <AlertTriangle className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span className="text-xs font-medium text-red-600 dark:text-red-400">Quá hạn</span>
                      {t.loai && <span className="text-xs text-gray-400">· {LOAI_CV[t.loai] || t.loai}</span>}
                    </div>
                    <p className="text-xs text-gray-700 dark:text-gray-300 truncate">{t.mo_ta || "(Không có mô tả)"}</p>
                  </div>
                </div>
              ))}
              {todayTasks.map((t: any) => (
                <div key={`td-${t.id_congviec}`} className="flex gap-2.5 p-3 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800/30">
                  <Clock className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span className="text-xs font-medium text-blue-600 dark:text-blue-400">Hôm nay</span>
                      {t.loai && <span className="text-xs text-gray-400">· {LOAI_CV[t.loai] || t.loai}</span>}
                    </div>
                    <p className="text-xs text-gray-700 dark:text-gray-300 truncate">{t.mo_ta || "(Không có mô tả)"}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="px-6 pb-6">
          <button onClick={onClose} className="w-full py-2.5 rounded-xl bg-primary text-black text-sm font-semibold hover:bg-primary/90 transition-colors">
            Bắt đầu làm việc
          </button>
        </div>
      </div>
    </div>
  );
}

// ===== BAO CAO THONG KE =====
const PIE_COLORS = ["#3b82f6", "#22c55e", "#f97316", "#8b5cf6", "#ec4899", "#06b6d4", "#eab308", "#6b7280"];

// ── Báo cáo helpers ─────────────────────────────────────────────────────────

const RANGE_OPTS = [
  { value: 7, label: "7 ngày" }, { value: 30, label: "30 ngày" },
  { value: 90, label: "3 tháng" }, { value: 180, label: "6 tháng" }, { value: 365, label: "1 năm" },
];

const REPORT_TABS = [
  { key: "tongquan", label: "Tổng quan" },
  { key: "doanhthu", label: "Doanh thu" },
  { key: "donthue", label: "Đơn thuê" },
  { key: "khachhang", label: "Khách hàng" },
  { key: "xe", label: "Xe" },
  { key: "baotri", label: "Bảo trì" },
  { key: "congviec", label: "Công việc" },
  { key: "ticket", label: "Ticket" },
  { key: "khuyenmai", label: "Khuyến mãi" },
  { key: "danhgia", label: "Đánh giá" },
];

const XE_STATUS_LBL: Record<string, string> = { san_sang: "Sẵn sàng", da_dat: "Đã đặt", dang_thue: "Đang thuê", dang_bao_tri: "Đang bảo trì", ngung_hoat_dong: "Ngừng HĐ" };
const DON_STATUS_LBL: Record<string, string> = { cho_xac_nhan: "Chờ xác nhận", cho_ky_hop_dong: "Chờ ký hợp đồng", cho_nhan_xe: "Chờ nhận xe", dang_thue: "Đang thuê", hoan_tat: "Hoàn tất", huy: "Huỷ" };
const TICKET_STATUS_LBL: Record<string, string> = { cho_tiep_nhan: "Chờ tiếp nhận", da_tiep_nhan: "Đã tiếp nhận", dang_xu_ly: "Đang xử lý", da_xu_ly: "Đã xử lý", da_dong: "Đã đóng" };
const PRIORITY_LBL: Record<string, string> = { binh_thuong: "Bình thường", cao: "Cao", khan_cap: "Khẩn cấp" };
const PRIORITY_COLOR: Record<string, string> = { binh_thuong: "#3b82f6", cao: "#f97316", khan_cap: "#ef4444" };
const BAOTRI_STATUS_LBL: Record<string, string> = { chua_bat_dau: "Chưa BĐ", dang_thuc_hien: "Đang TH", hoan_thanh: "Hoàn thành", qua_han: "Quá hạn", huy: "Huỷ" };
const BAOTRI_LOAI_LBL: Record<string, string> = { dinh_ky: "Định kỳ", khac: "Khác" };
const CONGVIEC_STATUS_LBL: Record<string, string> = { chua_bat_dau: "Chưa BĐ", dang_thuc_hien: "Đang TH", hoan_thanh: "Hoàn thành", qua_han: "Quá hạn", huy: "Huỷ" };
const CONGVIEC_LOAI_LBL: Record<string, string> = { ban_giao: "Bàn giao", thu_hoi: "Thu hồi", bao_tri: "Bảo trì", khac: "Khác" };
const XE_LOAI_LBL: Record<string, string> = { "xe ga": "Xe ga", "xe so": "Xe số", "xe con tay": "Xe côn tay", "xe dien": "Xe điện" };

