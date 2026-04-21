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
  exportXLSX,
} from "./shared";

export function NhanVienPanel() {
  const { data, loading, refresh } = useFetch<any>(`${API}/nhanvien?limit=100`);
  const [showAdd, setShowAdd] = useState(false);
  const [searchNV, setSearchNV] = useState("");
  const [form, setForm] = useState({ ten: "", sdt: "", email: "", chuc_vu: "nhan_vien", ngay_vao_lam: "" });
  const handleAdd = async () => {
    await fetch(`${API}/nhanvien`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    refresh(); setShowAdd(false);
  };
  const allNV: any[] = data?.data || [];
  const nvList = searchNV
    ? allNV.filter(n => {
        const q = searchNV.toLowerCase();
        return (n.ten || "").toLowerCase().includes(q) || (n.sdt || "").includes(q) || (n.email || "").toLowerCase().includes(q) || (n.chuc_vu || "").toLowerCase().includes(q);
      })
    : allNV;
  const handleExport = () => {
    const rows = nvList.map((n: any, i: number) => ({
      STT: i + 1, "Họ tên": n.ten || "—", "SĐT": n.sdt || "—",
      "Email": n.email || "—", "Chức vụ": n.chuc_vu || "—",
      "Ngày vào làm": n.ngay_vao_lam ? new Date(n.ngay_vao_lam).toLocaleDateString("vi-VN") : "—",
    }));
    exportXLSX(`nhan-vien-${new Date().toISOString().slice(0, 10)}.xlsx`, rows, "Nhân viên");
  };
  return (
    <div>
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <h2 className="text-base font-semibold text-gray-900 dark:text-white">Quản lý Nhân Viên</h2>
        <div className="flex gap-2">
          <Btn variant="ghost" onClick={refresh}><RefreshCw className="w-3 h-3" /></Btn>
          <Btn variant="ghost" onClick={handleExport}><Download className="w-3 h-3" />Xuất Excel</Btn>
          <Btn onClick={() => setShowAdd(true)}><Plus className="w-4 h-4" />Thêm</Btn>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 mb-3">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
          <input value={searchNV} onChange={e => setSearchNV(e.target.value)}
            placeholder="Tìm tên, SĐT, email, chức vụ..."
            className="w-full pl-8 pr-3 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/40" />
        </div>
        {searchNV && <Btn variant="ghost" size="sm" onClick={() => setSearchNV("")}><X className="w-3 h-3" />Xóa</Btn>}
      </div>
      {loading ? <Spinner /> : <Table cols={["#", "Họ tên", "SĐT", "Email", "Chức vụ", "Vào làm"]} rows={nvList.map((n: any) => [n.id_nhanvien, n.ten || "—", n.sdt || "—", n.email || "—", n.chuc_vu || "—", fmtDate(n.ngay_vao_lam)])} />}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Thêm Nhân Viên">
        <FieldInput label="Họ tên" value={form.ten} onChange={v => setForm(p => ({ ...p, ten: v }))} required />
        <FieldInput label="SĐT" value={form.sdt} onChange={v => setForm(p => ({ ...p, sdt: v }))} />
        <FieldInput label="Email" value={form.email} onChange={v => setForm(p => ({ ...p, email: v }))} type="email" />
        <FieldInput label="Chức vụ" value={form.chuc_vu} onChange={v => setForm(p => ({ ...p, chuc_vu: v }))} />
        <FieldInput label="Ngày vào làm" value={form.ngay_vao_lam} onChange={v => setForm(p => ({ ...p, ngay_vao_lam: v }))} type="date" />
        <div className="flex gap-2 mt-4 justify-end">
          <Btn variant="secondary" onClick={() => setShowAdd(false)}>Hủy</Btn>
          <Btn onClick={handleAdd}><Plus className="w-4 h-4" />Thêm</Btn>
        </div>
      </Modal>
    </div>
  );
}

// ===== TAI KHOAN =====
function TaiKhoanPanel() {
  const { data, loading, refresh } = useFetch<any>(`${API}/taikhoan?limit=30`);
  const handleToggle = async (id: number, active: boolean) => {
    await fetch(`${API}/taikhoan/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ active: !active }) });
    refresh();
  };
  return (
    <div>
      <SectionHeader title="Quản lý Tài Khoản" action={<Btn variant="ghost" onClick={refresh}><RefreshCw className="w-3 h-3" /></Btn>} />
      {loading ? <Spinner /> : (
        <Table
          cols={["#", "Tên đăng nhập", "Vai trò", "Liên kết", "Ngày tạo", "Trạng thái"]}
          rows={(data?.data || []).map((t: any) => [
            t.id_taikhoan, t.ten_tai_khoan, <Badge status={t.vai_tro} />,
            t.id_khach ? `KH#${t.id_khach}` : t.id_nhanvien ? `NV#${t.id_nhanvien}` : "—",
            fmtDate(t.ngay_tao),
            <Btn size="sm" variant={t.active !== false ? "danger" : "secondary"} onClick={() => handleToggle(t.id_taikhoan, t.active !== false)}>
              {t.active !== false ? <><Ban className="w-3 h-3" />Khoá</> : <><Check className="w-3 h-3" />Mở</>}
            </Btn>,
          ])}
        />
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

