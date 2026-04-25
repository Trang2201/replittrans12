import { useState, useEffect, useCallback, useRef } from "react";
import { ChevronLeft, ChevronRight, Database, X, Calendar } from "lucide-react";

export const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");
export const API = `${BASE}/api`;

export function fmt(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`;
  return n.toString();
}
export function fmtCurrency(n: number) {
  return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(n);
}
export function fmtDate(d: string | Date) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("vi-VN");
}
export function fmtTime(d: string | Date) {
  if (!d) return "";
  return new Date(d).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit", hour12: false });
}

export const TINH_TRANG_LABELS: Record<string, string> = {
  tot: "Tốt", hong: "Hỏng", binh_thuong: "Bình thường", hu_hong: "Hư hỏng",
};

export const STATUS_LABELS: Record<string, string> = {
  cho_xac_nhan: "Chờ xác nhận", cho_nhan_xe: "Chờ nhận xe",
  cho_ky_hop_dong: "Chờ ký hợp đồng",
  dang_thue: "Đang thuê", hoan_tat: "Hoàn tất", hoan_thanh: "Hoàn thành", da_huy: "Đã hủy", huy: "Đã hủy",
  san_sang: "Sẵn sàng", da_dat: "Đã đặt", dang_bao_tri: "Đang bảo trì", ngung_hoat_dong: "Ngừng HĐ",
  cho_tiep_nhan: "Chờ tiếp nhận", da_tiep_nhan: "Đã tiếp nhận", dang_xu_ly: "Đang xử lý", da_dong: "Đã đóng",
  cho_duyet: "Chờ duyệt", da_duyet: "Đã duyệt", tu_choi: "Từ chối",
  hop_le: "Hợp lệ", khong_hop_le: "Không hợp lệ",
  chua_ky: "Chờ ký", da_ky: "Đã ký", het_han: "Hết hạn",
  da_hoan_thanh: "Đã hoàn thành",
  nhap: "Nháp", cho_thanh_toan: "Chờ thanh toán", da_thanh_toan: "Đã thanh toán", qua_han: "Quá hạn",
  con_hang: "Còn hàng", het_hang: "Hết hàng", khong_kha_dung: "Không khả dụng",
  chua_thuc_hien: "Chưa thực hiện", dang_thuc_hien: "Đang thực hiện",
  active: "Hoạt động", inactive: "Ngừng",
  khach: "Khách", admin: "Admin",
};

export const STATUS_COLORS: Record<string, string> = {
  cho_xac_nhan:    "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300",
  cho_ky_hop_dong: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  cho_nhan_xe:     "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
  dang_thue:       "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  hoan_tat:        "bg-gray-100 text-gray-700 dark:bg-gray-700/50 dark:text-gray-300",
  hoan_thanh:      "bg-gray-100 text-gray-700 dark:bg-gray-700/50 dark:text-gray-300",
  da_huy:          "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  huy:             "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  san_sang:        "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  da_dat:          "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  dang_bao_tri:    "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300",
  ngung_hoat_dong: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  cho_tiep_nhan:   "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300",
  da_tiep_nhan:    "bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-300",
  dang_xu_ly:      "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  da_dong:         "bg-gray-100 text-gray-700 dark:bg-gray-700/50 dark:text-gray-300",
  cho_duyet:       "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300",
  da_duyet:        "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  tu_choi:         "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  hop_le:          "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  khong_hop_le:    "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  chua_ky:         "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300",
  da_ky:           "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  da_hoan_thanh:   "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  nhap:            "bg-gray-100 text-gray-700 dark:bg-gray-700/50 dark:text-gray-300",
  cho_thanh_toan:  "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300",
  da_thanh_toan:   "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  qua_han:         "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  chua_thuc_hien:  "bg-gray-100 text-gray-700 dark:bg-gray-700/50 dark:text-gray-300",
  dang_thuc_hien:  "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  khong_kha_dung:  "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
};

export function authFetch(path: string, method = "GET", body?: any) {
  const token = localStorage.getItem("token");
  return fetch(path, {
    method,
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
}

export function useFetch<T>(url: string, deps: any[] = [], pollInterval?: number) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const doFetch = useCallback((silent = false) => {
    if (!silent) setLoading(true);
    authFetch(url)
      .then(r => r.json())
      .then(d => { setData(d); setLastUpdated(new Date()); if (!silent) setLoading(false); })
      .catch(() => { if (!silent) { setData(null); setLoading(false); } });
  }, [url]);

  // Full reload with loading spinner when url/deps change; clear stale data first
  useEffect(() => { setData(null); doFetch(false); }, [doFetch, ...deps]);

  // Silent background polling (no loading flash)
  useEffect(() => {
    if (!pollInterval) return;
    const id = setInterval(() => doFetch(true), pollInterval);
    return () => clearInterval(id);
  }, [doFetch, pollInterval]);

  const refresh = useCallback(() => doFetch(false), [doFetch]);
  const silentRefresh = useCallback(() => doFetch(true), [doFetch]);

  return { data, loading, refresh, silentRefresh, lastUpdated };
}

export function Badge({ status }: { status: string }) {
  const cls = STATUS_COLORS[status] || "bg-gray-100 text-gray-700";
  return <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${cls}`}>{STATUS_LABELS[status] || status}</span>;
}

export function StatCard({ title, value, sub, icon: Icon, color, onClick, active }: { title: string; value: string | number; sub?: string; icon: any; color: string; onClick?: () => void; active?: boolean }) {
  const clickable = !!onClick;
  return (
    <div
      onClick={onClick}
      className={`bg-white dark:bg-gray-800 rounded-xl p-5 border shadow-sm transition-all
        ${clickable ? "cursor-pointer select-none" : ""}
        ${active ? "border-primary ring-2 ring-primary/20 shadow-md" : "border-gray-100 dark:border-gray-700 hover:shadow-md"}`}
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">{title}</span>
        <span className={`w-9 h-9 rounded-lg flex items-center justify-center ${color}`}>
          <Icon className="w-5 h-5 text-white" />
        </span>
      </div>
      <div className="text-2xl font-bold text-gray-900 dark:text-white">{value}</div>
      {sub && <div className="text-xs text-gray-400 mt-1">{sub}</div>}
    </div>
  );
}

export function SectionHeader({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-5">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-white">{title}</h2>
      {action}
    </div>
  );
}

export function Btn({ onClick, children, variant = "primary", size = "sm", disabled = false, className = "" }: {
  onClick?: () => void; children: React.ReactNode; variant?: "primary" | "secondary" | "danger" | "ghost";
  size?: "sm" | "md"; disabled?: boolean; className?: string;
}) {
  const base = "inline-flex items-center gap-1.5 rounded-lg font-medium transition-all cursor-pointer disabled:opacity-50";
  const sizes = { sm: "px-3 py-1.5 text-xs", md: "px-4 py-2 text-sm" };
  const variants = {
    primary: "bg-primary text-white hover:bg-primary/90",
    secondary: "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600",
    danger: "bg-red-500 text-white hover:bg-red-600",
    ghost: "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700",
  };
  return <button onClick={onClick} disabled={disabled} className={`${base} ${sizes[size]} ${variants[variant]} ${className}`}>{children}</button>;
}

export function Table({ cols, rows, empty = "Không có dữ liệu", onRowClick }: {
  cols: string[]; rows: React.ReactNode[][]; empty?: string; onRowClick?: (i: number) => void;
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-gray-100 dark:border-gray-700">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-gray-50 dark:bg-gray-800/60 border-b border-gray-100 dark:border-gray-700">
            {cols.map((c, i) => <th key={i} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">{c}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50 dark:divide-gray-700/50">
          {rows.length === 0 ? (
            <tr><td colSpan={cols.length} className="px-4 py-10 text-center text-gray-400 dark:text-gray-500">
              <div className="flex flex-col items-center gap-2"><Database className="w-8 h-8 opacity-30" /><span className="text-sm">{empty}</span></div>
            </td></tr>
          ) : (
            rows.map((row, i) => (
              <tr
                key={i}
                onClick={() => onRowClick?.(i)}
                className={`bg-white dark:bg-gray-800 transition-colors border-l-4 border-transparent ${
                  onRowClick
                    ? "cursor-pointer hover:border-l-[#E4EC04] hover:bg-yellow-50/30 dark:hover:bg-yellow-900/5"
                    : "hover:bg-gray-50 dark:hover:bg-gray-750 hover:border-l-[#E4EC04]"
                }`}
              >
                {row.map((cell, j) => <td key={j} className="px-4 py-3 text-gray-700 dark:text-gray-300 text-sm">{cell}</td>)}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide = false }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className={`bg-white dark:bg-gray-800 rounded-2xl shadow-2xl ${wide ? "max-w-2xl" : "max-w-lg"} w-full max-h-[85vh] flex flex-col`} onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b dark:border-gray-700">
          <h3 className="font-semibold text-gray-900 dark:text-white">{title}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 rounded-lg"><X className="w-5 h-5" /></button>
        </div>
        <div className="overflow-y-auto flex-1 px-6 py-4">{children}</div>
      </div>
    </div>
  );
}

export function FieldInput({ label, value, onChange, type = "text", placeholder = "", required = false }: {
  label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string; required?: boolean;
}) {
  return (
    <div className="mb-3">
      <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">{label}{required && <span className="text-red-500 ml-0.5">*</span>}</label>
      <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
        className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50" />
    </div>
  );
}

export function FieldSelect({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  return (
    <div className="mb-3">
      <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">{label}</label>
      <select value={value} onChange={e => onChange(e.target.value)}
        className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50">
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

export function FieldTextarea({ label, value, onChange, rows = 3, placeholder = "" }: {
  label: string; value: string; onChange: (v: string) => void; rows?: number; placeholder?: string;
}) {
  return (
    <div className="mb-3">
      <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">{label}</label>
      <textarea value={value} onChange={e => onChange(e.target.value)} rows={rows} placeholder={placeholder}
        className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none" />
    </div>
  );
}

export function FilterPills({ value, onChange, options, label }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; label?: string }) {
  return (
    <div className="mb-3">
      {label && <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-1.5">{label}</p>}
      <div className="flex gap-2 flex-wrap mb-1">
        {options.map(o => (
          <button key={o.value} onClick={() => onChange(o.value)}
            className={`min-w-[108px] px-3 py-1.5 rounded-lg text-xs font-medium border text-center transition-colors ${value === o.value ? "bg-primary text-black border-primary" : "border-gray-200 dark:border-gray-600 text-gray-500 dark:text-gray-400 hover:border-primary hover:text-primary"}`}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

const FC_AUTO_COLORS: Record<string, string> = {
  san_sang: "bg-green-50 text-green-700 border-green-400 dark:bg-green-900/20 dark:text-green-400",
  da_dat: "bg-blue-50 text-blue-700 border-blue-400 dark:bg-blue-900/20 dark:text-blue-400",
  dang_thue: "bg-blue-50 text-blue-700 border-blue-400 dark:bg-blue-900/20 dark:text-blue-400",
  dang_xu_ly: "bg-blue-50 text-blue-700 border-blue-400 dark:bg-blue-900/20 dark:text-blue-400",
  dang_bao_tri: "bg-orange-50 text-orange-700 border-orange-400 dark:bg-orange-900/20 dark:text-orange-400",
  ngung_hoat_dong: "bg-gray-100 text-gray-600 border-gray-400 dark:bg-gray-700 dark:text-gray-300",
  khong_kha_dung: "bg-red-50 text-red-700 border-red-400 dark:bg-red-900/20 dark:text-red-400",
  nhap: "bg-gray-100 text-gray-700 border-gray-400 dark:bg-gray-700 dark:text-gray-300",
  cho_thanh_toan: "bg-yellow-50 text-yellow-700 border-yellow-400 dark:bg-yellow-900/20 dark:text-yellow-400",
  da_thanh_toan: "bg-green-50 text-green-700 border-green-400 dark:bg-green-900/20 dark:text-green-400",
  cho_duyet: "bg-amber-50 text-amber-700 border-amber-400 dark:bg-amber-900/20 dark:text-amber-400",
  dang_thue_xe: "bg-blue-50 text-blue-700 border-blue-400 dark:bg-blue-900/20 dark:text-blue-400",
  hoan_thanh: "bg-green-50 text-green-700 border-green-400 dark:bg-green-900/20 dark:text-green-400",
  huy: "bg-red-50 text-red-700 border-red-400 dark:bg-red-900/20 dark:text-red-400",
  tot: "bg-emerald-50 text-emerald-700 border-emerald-400 dark:bg-emerald-900/20 dark:text-emerald-400",
  hong: "bg-red-50 text-red-700 border-red-400 dark:bg-red-900/20 dark:text-red-400",
  binh_thuong: "bg-yellow-50 text-yellow-700 border-yellow-400 dark:bg-yellow-900/20 dark:text-yellow-400",
  mo: "bg-blue-50 text-blue-700 border-blue-400 dark:bg-blue-900/20 dark:text-blue-400",
  dang_xu_ly_ticket: "bg-yellow-50 text-yellow-700 border-yellow-400 dark:bg-yellow-900/20 dark:text-yellow-400",
  da_giai_quyet: "bg-green-50 text-green-700 border-green-400 dark:bg-green-900/20 dark:text-green-400",
  dong: "bg-gray-100 text-gray-600 border-gray-400 dark:bg-gray-700 dark:text-gray-300",
  "": "bg-gray-100 text-gray-700 border-gray-400 dark:bg-gray-700 dark:text-gray-200",
};

type FilterCardOption = { value: string; label: string; color?: string; count?: number };
export function FilterCards({
  value, onChange, options, label,
}: {
  value: string;
  onChange: (v: string) => void;
  options: FilterCardOption[];
  label?: string;
}) {
  return (
    <div className="mb-4">
      {label && <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-2">{label}</p>}
      <div className="flex flex-wrap gap-2">
        {options.map(opt => {
          const isActive = value === opt.value;
          const colorCls = opt.color || FC_AUTO_COLORS[opt.value] || FC_AUTO_COLORS[""];
          const hasCount = opt.count !== undefined;
          return (
            <button
              key={opt.value}
              onClick={() => onChange(opt.value)}
              className={`flex flex-col items-start px-4 py-2.5 rounded-xl border-2 transition-all text-left cursor-pointer ${hasCount ? "min-w-[88px]" : ""} ${isActive ? `${colorCls} shadow-sm` : "bg-white dark:bg-gray-800 border-gray-100 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-500"}`}
            >
              {hasCount && <span className={`text-lg font-bold leading-tight ${isActive ? "" : "text-gray-700 dark:text-gray-200"}`}>{opt.count}</span>}
              <span className={`text-xs ${hasCount ? "mt-0.5" : "py-0.5"} ${isActive ? "" : "text-gray-500 dark:text-gray-400"}`}>{opt.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Spinner() {
  return <div className="flex items-center justify-center h-40"><div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" /></div>;
}

export function Pagination({ page, totalPages, onPage }: { page: number; totalPages: number; onPage: (p: number) => void }) {
  return (
    <div className="flex items-center justify-end gap-2 mt-4">
      <Btn variant="secondary" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}><ChevronLeft className="w-4 h-4" /></Btn>
      <span className="text-xs text-gray-500 px-2">{page} / {totalPages}</span>
      <Btn variant="secondary" size="sm" disabled={page >= totalPages} onClick={() => onPage(page + 1)}><ChevronRight className="w-4 h-4" /></Btn>
    </div>
  );
}

// ===== SHARED CONSTANTS =====

export const VN_MONTHS = ["Tháng 1","Tháng 2","Tháng 3","Tháng 4","Tháng 5","Tháng 6","Tháng 7","Tháng 8","Tháng 9","Tháng 10","Tháng 11","Tháng 12"];
export const VN_DAYS = ["T2","T3","T4","T5","T6","T7","CN"];

export const XE_LOAI_LBL: Record<string, string> = { "xe ga": "Xe ga", "xe so": "Xe số", "xe con tay": "Xe côn tay", "xe dien": "Xe điện" };

export const PIE_COLORS = ["#3b82f6", "#22c55e", "#f97316", "#8b5cf6", "#ec4899", "#06b6d4", "#eab308", "#6b7280"];

export const REPORT_TABS = [
  { key: "doanhthu", label: "Doanh thu" },
  { key: "xe", label: "Xe" },
  { key: "khachhang", label: "Khách hàng" },
  { key: "donthue", label: "Đơn thuê" },
  { key: "baotri", label: "Bảo trì" },
  { key: "ticket", label: "Ticket" },
  { key: "khuyenmai", label: "Khuyến mãi" },
];

export const PRIORITY_LBL: Record<string, string> = { binh_thuong: "Bình thường", cao: "Cao", khan_cap: "Khẩn cấp" };
export const PRIORITY_COLOR: Record<string, string> = { binh_thuong: "#3b82f6", cao: "#f97316", khan_cap: "#ef4444" };

export const CONGVIEC_LOAI_LBL: Record<string, string> = { ban_giao: "Bàn giao", thu_hoi: "Thu hồi", bao_tri: "Bảo trì", khac: "Khác" };

// BAOTRI_LOAI_LBL and BAOTRI_LOAI_LABEL are the same (aliased for compatibility)
export const BAOTRI_LOAI_LBL: Record<string, string> = { dinh_ky: "Định kỳ", khac: "Khác" };
export const BAOTRI_LOAI_LABEL = BAOTRI_LOAI_LBL;
export const BAOTRI_LOAI_OPTIONS = [
  { value: "dinh_ky", label: "Định kỳ" },
  { value: "khac", label: "Khác" },
];
export const BAOTRI_TRANG_THAI_OPTIONS = [
  { value: "chua_bat_dau", label: "Chưa bắt đầu" },
  { value: "dang_thuc_hien", label: "Đang thực hiện" },
  { value: "hoan_thanh", label: "Hoàn thành" },
  { value: "qua_han", label: "Quá hạn" },
  { value: "huy", label: "Hủy" },
];
export const BAOTRI_TT_COLOR: Record<string, string> = {
  chua_bat_dau:   "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300",
  dang_thuc_hien: "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300",
  hoan_thanh:     "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400",
  qua_han:        "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400",
  huy:            "bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500",
};

export const CHI_PHI_LOAI_LABEL: Record<string, string> = {
  bao_duong: "Bảo dưỡng", sua_chua: "Sửa chữa", thay_the: "Thay thế", rua_xe: "Rửa xe",
};
export const CHI_PHI_LOAI_OPTIONS = [
  { value: "bao_duong", label: "Bảo dưỡng" }, { value: "sua_chua", label: "Sửa chữa" },
  { value: "thay_the", label: "Thay thế" }, { value: "rua_xe", label: "Rửa xe" },
];
export const CHI_PHI_HANG_MUC_LABEL: Record<string, string> = {
  dong_co: "Động cơ", truyen_dong: "Truyền động", banh_xe: "Bánh xe", phanh: "Phanh",
  dien: "Điện", guong: "Gương", khung_xe: "Khung xe", vo_xe: "Vỏ xe", yen_xe: "Yên xe", ve_sinh: "Vệ sinh",
};
export const CHI_PHI_HANG_MUC_OPTIONS = [
  { value: "dong_co", label: "Động cơ" }, { value: "truyen_dong", label: "Truyền động" },
  { value: "banh_xe", label: "Bánh xe" }, { value: "phanh", label: "Phanh" },
  { value: "dien", label: "Điện" }, { value: "guong", label: "Gương" },
  { value: "khung_xe", label: "Khung xe" }, { value: "vo_xe", label: "Vỏ xe" },
  { value: "yen_xe", label: "Yên xe" }, { value: "ve_sinh", label: "Vệ sinh" },
];

export const XE_STATUS_LBL: Record<string, string> = { san_sang: "Sẵn sàng", da_dat: "Đã đặt", dang_thue: "Đang thuê", dang_bao_tri: "Đang bảo trì", ngung_hoat_dong: "Ngừng HĐ" };
export const DON_STATUS_LBL: Record<string, string> = { cho_xac_nhan: "Chờ xác nhận", cho_ky_hop_dong: "Chờ ký hợp đồng", cho_nhan_xe: "Chờ nhận xe", dang_thue: "Đang thuê", hoan_tat: "Hoàn tất", huy: "Huỷ" };
export const TICKET_STATUS_LBL: Record<string, string> = { cho_tiep_nhan: "Chờ tiếp nhận", da_tiep_nhan: "Đã tiếp nhận", dang_xu_ly: "Đang xử lý", da_xu_ly: "Đã xử lý", da_dong: "Đã đóng" };
export const BAOTRI_STATUS_LBL: Record<string, string> = { chua_bat_dau: "Chưa bắt đầu", dang_thuc_hien: "Đang thực hiện", hoan_thanh: "Hoàn thành", qua_han: "Quá hạn", huy: "Huỷ" };
export const CONGVIEC_STATUS_LBL: Record<string, string> = { chua_bat_dau: "Chưa bắt đầu", dang_thuc_hien: "Đang thực hiện", hoan_thanh: "Hoàn thành", qua_han: "Quá hạn", huy: "Huỷ" };

export const RANGE_OPTS = [
  { value: 7, label: "7 ngày" }, { value: 30, label: "30 ngày" },
  { value: 90, label: "3 tháng" }, { value: 180, label: "6 tháng" }, { value: 365, label: "1 năm" },
];

// ===== SHARED DATE RANGE PICKER =====

export function toDateStr(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function CalendarMonth({ year, month, startDate, endDate, hoverDate, onDayClick, onDayHover }: {
  year: number; month: number; startDate: string; endDate: string; hoverDate: string;
  onDayClick: (d: string) => void; onDayHover: (d: string) => void;
}) {
  const firstDay = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const startDow = (firstDay.getDay() + 6) % 7;
  const cells: (string | null)[] = Array(startDow).fill(null);
  for (let d = 1; d <= daysInMonth; d++)
    cells.push(`${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
  const today = toDateStr(new Date());
  const effectiveEnd = endDate || hoverDate;
  const rangeStart = startDate && effectiveEnd ? (startDate <= effectiveEnd ? startDate : effectiveEnd) : startDate;
  const rangeEnd = startDate && effectiveEnd ? (startDate <= effectiveEnd ? effectiveEnd : startDate) : effectiveEnd;
  return (
    <div className="min-w-[200px]">
      <div className="grid grid-cols-7 mb-1">
        {VN_DAYS.map(d => <div key={d} className="h-7 flex items-center justify-center text-xs text-gray-400 font-medium">{d}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-0.5">
        {cells.map((d, i) => {
          if (!d) return <div key={i} />;
          const isStart = d === rangeStart;
          const isEnd = d === rangeEnd;
          const isSelected = isStart || isEnd;
          const inRange = !!(rangeStart && rangeEnd && d > rangeStart && d < rangeEnd);
          const isToday = d === today;
          return (
            <button key={i} type="button" onClick={() => onDayClick(d)} onMouseEnter={() => onDayHover(d)}
              className={`h-7 w-full flex items-center justify-center text-xs transition-colors
                ${isSelected ? "bg-primary text-black font-bold rounded-md z-10 relative" : ""}
                ${inRange ? "bg-primary/20 text-primary rounded-none" : ""}
                ${!isSelected && !inRange ? "hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md" : ""}
                ${isToday && !isSelected ? "font-bold text-primary" : ""}
              `}>
              {parseInt(d.split("-")[2])}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function SharedDateRangePicker({ tuNgay, denNgay, quickLabel, onQuickChange, onCustomChange }: {
  tuNgay: string; denNgay: string; quickLabel: string;
  onQuickChange: (label: string, tu: string, den: string) => void;
  onCustomChange: (tu: string, den: string) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [tempTu, setTempTu] = useState(tuNgay);
  const [tempDen, setTempDen] = useState(denNgay);
  const [hoverDate, setHoverDate] = useState("");
  const [step, setStep] = useState(0);
  const [viewMonth, setViewMonth] = useState(() => {
    const d = tuNgay ? new Date(tuNgay) : new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const pickerRef = useRef<HTMLDivElement>(null);

  const nextMon = viewMonth.month === 11
    ? { year: viewMonth.year + 1, month: 0 }
    : { year: viewMonth.year, month: viewMonth.month + 1 };
  const prevMon = viewMonth.month === 0
    ? { year: viewMonth.year - 1, month: 11 }
    : { year: viewMonth.year, month: viewMonth.month - 1 };

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) setIsOpen(false);
    };
    if (isOpen) document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [isOpen]);

  const now = new Date();
  const QUICK: { label: string; tu: string; den: string }[] = [
    { label: "Hôm nay", tu: toDateStr(now), den: toDateStr(now) },
    { label: "Hôm qua", tu: (() => { const y = new Date(now); y.setDate(y.getDate() - 1); return toDateStr(y); })(), den: (() => { const y = new Date(now); y.setDate(y.getDate() - 1); return toDateStr(y); })() },
    { label: "Tuần này", tu: (() => { const d = new Date(now); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return toDateStr(d); })(), den: (() => { const d = new Date(now); d.setDate(d.getDate() - (d.getDay() + 6) % 7 + 6); return toDateStr(d); })() },
    { label: "Tháng này", tu: toDateStr(new Date(now.getFullYear(), now.getMonth(), 1)), den: toDateStr(new Date(now.getFullYear(), now.getMonth() + 1, 0)) },
    { label: "Tháng trước", tu: toDateStr(new Date(now.getFullYear(), now.getMonth() - 1, 1)), den: toDateStr(new Date(now.getFullYear(), now.getMonth(), 0)) },
    { label: "Năm này", tu: `${now.getFullYear()}-01-01`, den: `${now.getFullYear()}-12-31` },
    { label: "Năm trước", tu: `${now.getFullYear() - 1}-01-01`, den: `${now.getFullYear() - 1}-12-31` },
  ];

  const handleDayClick = (d: string) => {
    if (step === 0) { setTempTu(d); setTempDen(""); setStep(1); }
    else { if (d < tempTu) { setTempDen(tempTu); setTempTu(d); } else { setTempDen(d); } setStep(0); }
  };

  return (
    <div className="relative" ref={pickerRef}>
      <button type="button" onClick={() => { setIsOpen(o => !o); setTempTu(tuNgay); setTempDen(denNgay); setStep(0); }}
        className={`flex items-center gap-2 px-3 py-2 text-sm rounded-lg border transition-colors font-medium
          ${(tuNgay || denNgay) && quickLabel !== "Lọc theo ngày"
            ? "border-primary bg-primary/5 text-primary"
            : "border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:border-primary"
          }`}>
        <Calendar className="w-4 h-4 flex-shrink-0" />
        <span className="truncate max-w-[130px]">{quickLabel || "Lọc theo ngày"}</span>
        {(tuNgay || denNgay) && quickLabel !== "Lọc theo ngày" && (
          <span onClick={e => { e.stopPropagation(); onQuickChange("Lọc theo ngày", "", ""); }} className="ml-1 p-0.5 rounded hover:bg-primary/20">
            <X className="w-3 h-3" />
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute top-full right-0 mt-1 z-50 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-2xl overflow-hidden">
          <div className="flex">
            <div className="w-40 border-r border-gray-100 dark:border-gray-700 p-3 flex flex-col gap-0.5">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Chọn nhanh</p>
              {QUICK.map(o => (
                <button key={o.label} type="button"
                  onClick={() => { onQuickChange(o.label, o.tu, o.den); setIsOpen(false); }}
                  className={`text-left px-2 py-1.5 text-xs rounded-md transition-colors
                    ${quickLabel === o.label ? "bg-primary/10 text-primary font-semibold" : "hover:bg-primary/10 hover:text-primary text-gray-700 dark:text-gray-300"}`}>
                  {o.label}
                </button>
              ))}
            </div>
            <div className="p-4">
              <div className="flex items-center justify-between mb-3">
                <button type="button" onClick={() => setViewMonth(prevMon)} className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"><ChevronLeft className="w-4 h-4" /></button>
                <div className="flex gap-10 px-2">
                  <span className="text-xs font-semibold text-gray-700 dark:text-gray-300 min-w-[90px] text-center">{VN_MONTHS[viewMonth.month]} {viewMonth.year}</span>
                  <span className="text-xs font-semibold text-gray-700 dark:text-gray-300 min-w-[90px] text-center">{VN_MONTHS[nextMon.month]} {nextMon.year}</span>
                </div>
                <button type="button" onClick={() => setViewMonth(nextMon)} className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"><ChevronRight className="w-4 h-4" /></button>
              </div>
              <div className="flex gap-6">
                <CalendarMonth {...viewMonth} startDate={tempTu} endDate={tempDen} hoverDate={hoverDate} onDayClick={handleDayClick} onDayHover={setHoverDate} />
                <CalendarMonth {...nextMon} startDate={tempTu} endDate={tempDen} hoverDate={hoverDate} onDayClick={handleDayClick} onDayHover={setHoverDate} />
              </div>
              <div className="flex justify-end gap-2 mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
                <button type="button" onClick={() => setIsOpen(false)}
                  className="px-4 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700">
                  Đóng
                </button>
                <button type="button"
                  onClick={() => { onCustomChange(tempTu, tempDen); setIsOpen(false); }}
                  disabled={!tempTu || !tempDen}
                  className="px-4 py-1.5 text-sm rounded-lg bg-primary text-black font-semibold hover:bg-primary/90 disabled:opacity-40">
                  Xác nhận
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function _applySheetStyle(worksheet: any, rows: Record<string, any>[]) {
  const keys = Object.keys(rows[0]);
  worksheet.columns = keys.map((key: string) => ({ header: key, key, width: 18 }));
  const headerRow = worksheet.getRow(1);
  headerRow.height = 22;
  headerRow.eachCell((cell: any) => {
    cell.font = { bold: true, color: { argb: "FF000000" }, size: 11 };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE4EC04" } };
    cell.alignment = { horizontal: "center", vertical: "middle", wrapText: false };
    cell.border = {
      top: { style: "thin", color: { argb: "FF000000" } },
      left: { style: "thin", color: { argb: "FF000000" } },
      bottom: { style: "thin", color: { argb: "FF000000" } },
      right: { style: "thin", color: { argb: "FF000000" } },
    };
  });
  rows.forEach((row: Record<string, any>) => {
    const values = keys.map((k: string) => row[k] ?? "");
    const dataRow = worksheet.addRow(values);
    dataRow.eachCell((cell: any, colIdx: number) => {
      const val = row[keys[colIdx - 1]];
      if (typeof val === "number") {
        cell.alignment = { horizontal: "right", vertical: "middle" };
        if (Number.isInteger(val)) cell.numFmt = "#,##0";
        else cell.numFmt = "#,##0.00";
      } else {
        cell.alignment = { horizontal: "left", vertical: "middle" };
      }
    });
  });
  worksheet.columns.forEach((col: any) => {
    let maxLen = (col.header as string)?.length ?? 10;
    col.eachCell?.({ includeEmpty: false }, (cell: any) => {
      const len = cell.value != null ? String(cell.value).length : 0;
      if (len > maxLen) maxLen = len;
    });
    col.width = Math.min(Math.max(maxLen + 4, 12), 60);
  });
  worksheet.views = [{ state: "frozen", ySplit: 1 }];
}

export async function exportXLSXMulti(filename: string, sheets: { sheetName: string; rows: Record<string, any>[] }[]) {
  const nonEmpty = sheets.filter(s => s.rows.length > 0);
  if (!nonEmpty.length) { alert("Không có dữ liệu để xuất"); return; }
  const ExcelJS = (await import("exceljs")).default;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Hưng Thịnh";
  workbook.created = new Date();
  nonEmpty.forEach(({ sheetName, rows }) => {
    const worksheet = workbook.addWorksheet(sheetName);
    _applySheetStyle(worksheet, rows);
  });
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer as ArrayBuffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".xlsx") ? filename : filename.replace(/\.[^.]+$/, "") + ".xlsx";
  a.click();
  URL.revokeObjectURL(url);
}

export async function exportXLSX(filename: string, rows: Record<string, any>[], sheetName = "Báo cáo") {
  if (!rows.length) { alert("Không có dữ liệu để xuất"); return; }
  const ExcelJS = (await import("exceljs")).default;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Hưng Thịnh";
  workbook.created = new Date();
  const worksheet = workbook.addWorksheet(sheetName);

  const keys = Object.keys(rows[0]);
  worksheet.columns = keys.map(key => ({ header: key, key, width: 18 }));

  const headerRow = worksheet.getRow(1);
  headerRow.height = 22;
  headerRow.eachCell(cell => {
    cell.font = { bold: true, color: { argb: "FF000000" }, size: 11 };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE4EC04" } };
    cell.alignment = { horizontal: "center", vertical: "middle", wrapText: false };
    cell.border = {
      top: { style: "thin", color: { argb: "FF000000" } },
      left: { style: "thin", color: { argb: "FF000000" } },
      bottom: { style: "thin", color: { argb: "FF000000" } },
      right: { style: "thin", color: { argb: "FF000000" } },
    };
  });

  rows.forEach(row => {
    const values = keys.map(k => row[k] ?? "");
    const dataRow = worksheet.addRow(values);
    dataRow.eachCell((cell, colIdx) => {
      const val = row[keys[colIdx - 1]];
      if (typeof val === "number") {
        cell.alignment = { horizontal: "right", vertical: "middle" };
        if (Number.isInteger(val)) cell.numFmt = "#,##0";
        else cell.numFmt = "#,##0.00";
      } else {
        cell.alignment = { horizontal: "left", vertical: "middle" };
      }
    });
  });

  worksheet.columns.forEach(col => {
    let maxLen = (col.header as string)?.length ?? 10;
    col.eachCell?.({ includeEmpty: false }, cell => {
      const len = cell.value != null ? String(cell.value).length : 0;
      if (len > maxLen) maxLen = len;
    });
    col.width = Math.min(Math.max(maxLen + 4, 12), 60);
  });

  worksheet.views = [{ state: "frozen", ySplit: 1 }];

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer as ArrayBuffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".xlsx") ? filename : filename.replace(/\.[^.]+$/, "") + ".xlsx";
  a.click();
  URL.revokeObjectURL(url);
}
