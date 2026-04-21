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

export function TaiKhoanPanel() {
  const { data, loading, refresh } = useFetch<any>(`${API}/taikhoan?limit=100`);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<"" | "active" | "locked">("");

  const handleToggle = async (id: number, active: boolean) => {
    await fetch(`${API}/taikhoan/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ active: !active }) });
    refresh();
  };

  const accounts: any[] = data?.data || [];
  const totalAdmin = accounts.filter((t: any) => t.vai_tro === "admin").length;
  const totalActive = accounts.filter((t: any) => t.active !== false).length;
  const totalLocked = accounts.filter((t: any) => t.active === false).length;

  const filtered = accounts.filter((t: any) => {
    const khCode = t.id_khach ? `KH${String(t.id_khach).padStart(5, "0")}` : "";
    const q = search.toLowerCase();
    const matchSearch = !q || t.ten_tai_khoan?.toLowerCase().includes(q) || khCode.toLowerCase().includes(q);
    const isActive = t.active !== false;
    const matchStatus = filterStatus === "" || (filterStatus === "active" ? isActive : !isActive);
    return matchSearch && matchStatus;
  });

  const STATUS_FILTERS = [
    { value: "", label: "Tất cả" },
    { value: "active", label: "Hoạt động" },
    { value: "locked", label: "Đã khóa" },
  ] as const;

  return (
    <div>
      <SectionHeader title="Quản lý Tài Khoản" action={<Btn variant="ghost" onClick={refresh}><RefreshCw className="w-3 h-3" /></Btn>} />

      {!loading && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
          <div className="bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-xl p-4">
            <p className="text-xs text-gray-500 mb-1">Tổng tài khoản</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{accounts.length}</p>
          </div>
          <div className="bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-xl p-4">
            <p className="text-xs text-gray-500 mb-1">Quản trị viên</p>
            <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{totalAdmin}</p>
          </div>
          <div className="bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-xl p-4">
            <p className="text-xs text-gray-500 mb-1">Đang hoạt động</p>
            <p className="text-2xl font-bold text-green-600 dark:text-green-400">{totalActive}</p>
          </div>
          <div className="bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-xl p-4">
            <p className="text-xs text-gray-500 mb-1">Đã khóa</p>
            <p className="text-2xl font-bold text-red-500">{totalLocked}</p>
          </div>
        </div>
      )}

      {/* Search + filter */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Tìm tên đăng nhập, mã KH00001..."
            className="w-full pl-8 pr-3 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
          {search && (
            <button onClick={() => setSearch("")} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <div className="flex gap-1.5">
          {STATUS_FILTERS.map(f => (
            <button
              key={f.value}
              onClick={() => setFilterStatus(f.value)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                filterStatus === f.value
                  ? "bg-primary text-black"
                  : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
              }`}>
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? <Spinner /> : (
        <>
          <Table
            cols={["#", "Tên đăng nhập", "Vai trò", "Liên kết", "Ngày tạo", "Trạng thái", "Thao tác"]}
            rows={filtered.map((t: any) => {
              const isActive = t.active !== false;
              return [
                t.id_taikhoan,
                <span className="font-medium text-gray-900 dark:text-white">{t.ten_tai_khoan}</span>,
                <Badge status={t.vai_tro} />,
                t.id_khach ? (
                  <span className="text-xs bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 px-2 py-0.5 rounded-md">KH{String(t.id_khach).padStart(5, "0")}</span>
                ) : <span className="text-gray-400">—</span>,
                fmtDate(t.ngay_tao),
                isActive ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-500" />Hoạt động
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500" />Đã khóa
                  </span>
                ),
                <Btn size="sm" variant={isActive ? "danger" : "secondary"} onClick={() => handleToggle(t.id_taikhoan, isActive)}>
                  {isActive ? <><Lock className="w-3 h-3" />Khóa</> : <><Check className="w-3 h-3" />Mở</>}
                </Btn>,
              ];
            })}
          />
          {filtered.length === 0 && (
            <p className="text-sm text-gray-400 text-center py-6">Không tìm thấy tài khoản nào.</p>
          )}
          <p className="text-xs text-gray-400 mt-2">Hiển thị {filtered.length}/{accounts.length} tài khoản</p>
        </>
      )}
    </div>
  );
}

// ===== THONG BAO =====
const ADMIN_NOTIF_LOAI: Record<string, { label: string; colorCls: string }> = {
  don_moi:      { label: "Đơn mới",    colorCls: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300" },
  gia_han:      { label: "Gia hạn",    colorCls: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-300" },
  tin_nhan_moi: { label: "Tin nhắn",   colorCls: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300" },
  ticket_moi:   { label: "Ticket",     colorCls: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300" },
  hop_dong_ky:  { label: "Hợp đồng",  colorCls: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300" },
  dat_coc:      { label: "Đặt cọc",   colorCls: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300" },
  giay_to_moi:  { label: "Giấy tờ",   colorCls: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300" },
  danh_gia_moi: { label: "Đánh giá",  colorCls: "bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-300" },
};

