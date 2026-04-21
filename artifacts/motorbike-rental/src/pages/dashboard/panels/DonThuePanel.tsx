import { useLocation, useSearch } from "wouter";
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
  VN_MONTHS, VN_DAYS, exportXLSX,
} from "./shared";

const VN_OFF = 7 * 60 * 60 * 1000;
function fmtVN(iso: string | null | undefined, withTime = true): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  const vn = new Date(d.getTime() + VN_OFF);
  const pad = (n: number) => String(n).padStart(2, "0");
  const date = `${pad(vn.getUTCDate())}/${pad(vn.getUTCMonth() + 1)}/${vn.getUTCFullYear()}`;
  if (!withTime) return date;
  return `${date} ${pad(vn.getUTCHours())}:${pad(vn.getUTCMinutes())}`;
}

function toDateStr(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}

function CalendarMonth({ year, month, startDate, endDate, hoverDate, onDayClick, onDayHover }: {
  year: number; month: number; startDate: string; endDate: string; hoverDate: string;
  onDayClick: (d: string) => void; onDayHover: (d: string) => void;
}) {
  const firstDay = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const startDow = (firstDay.getDay() + 6) % 7;
  const cells: (string | null)[] = Array(startDow).fill(null);
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(`${year}-${String(month+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`);
  }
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
          const inRange = rangeStart && rangeEnd && d > rangeStart && d < rangeEnd;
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

function DateRangePicker({ tuNgay, denNgay, onChange }: {
  tuNgay: string; denNgay: string; onChange: (tu: string, den: string) => void;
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
  const QUICK: { label: string; fn: () => void }[] = [
    { label: "Hôm nay", fn: () => { const s = toDateStr(now); setTempTu(s); setTempDen(s); setStep(0); } },
    { label: "Hôm qua", fn: () => { const y = new Date(now); y.setDate(y.getDate()-1); const s = toDateStr(y); setTempTu(s); setTempDen(s); setStep(0); } },
    { label: "Tuần này", fn: () => {
      const d = new Date(now); const dow = (d.getDay()+6)%7;
      const s = new Date(d); s.setDate(d.getDate()-dow);
      const e = new Date(s); e.setDate(s.getDate()+6);
      setTempTu(toDateStr(s)); setTempDen(toDateStr(e)); setStep(0);
    }},
    { label: "Tháng này", fn: () => {
      setTempTu(toDateStr(new Date(now.getFullYear(), now.getMonth(), 1)));
      setTempDen(toDateStr(new Date(now.getFullYear(), now.getMonth()+1, 0))); setStep(0);
    }},
    { label: "Tháng trước", fn: () => {
      setTempTu(toDateStr(new Date(now.getFullYear(), now.getMonth()-1, 1)));
      setTempDen(toDateStr(new Date(now.getFullYear(), now.getMonth(), 0))); setStep(0);
    }},
    { label: "Năm nay", fn: () => { setTempTu(`${now.getFullYear()}-01-01`); setTempDen(`${now.getFullYear()}-12-31`); setStep(0); } },
    { label: "Năm trước", fn: () => { const y = now.getFullYear()-1; setTempTu(`${y}-01-01`); setTempDen(`${y}-12-31`); setStep(0); } },
  ];

  const handleDayClick = (d: string) => {
    if (step === 0) { setTempTu(d); setTempDen(""); setStep(1); }
    else { if (d < tempTu) { setTempDen(tempTu); setTempTu(d); } else { setTempDen(d); } setStep(0); }
  };

  const handleConfirm = () => { onChange(tempTu, tempDen); setIsOpen(false); };

  const fmt = (s: string) => s ? s.split("-").reverse().join("/") : "?";
  const displayLabel = tuNgay || denNgay
    ? tuNgay === denNgay ? fmt(tuNgay) : `${fmt(tuNgay)} – ${fmt(denNgay)}`
    : "Lọc theo ngày";

  return (
    <div className="relative" ref={pickerRef}>
      <button type="button" onClick={() => { setIsOpen(o => !o); setTempTu(tuNgay); setTempDen(denNgay); setStep(0); }}
        className={`flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg border transition-colors whitespace-nowrap
          ${tuNgay || denNgay ? "border-primary bg-primary/5 text-primary" : "border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-400"}
          hover:border-primary/60`}>
        <Calendar className="w-3.5 h-3.5 flex-shrink-0" />
        <span>{displayLabel}</span>
        {(tuNgay || denNgay) && (
          <span onMouseDown={e => { e.stopPropagation(); onChange("",""); }} className="ml-0.5 opacity-60 hover:opacity-100 text-base leading-none">×</span>
        )}
      </button>

      {isOpen && (
        <div className="absolute top-full right-0 mt-1 z-50 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-2xl overflow-hidden">
          <div className="flex">
            <div className="w-32 border-r border-gray-100 dark:border-gray-700 p-3 flex flex-col gap-0.5">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Chọn nhanh</p>
              {QUICK.map(o => (
                <button key={o.label} type="button" onClick={o.fn}
                  className="text-left px-2 py-1.5 text-xs rounded-md hover:bg-primary/10 hover:text-primary transition-colors text-gray-700 dark:text-gray-300">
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
              <div className="flex gap-8" onMouseLeave={() => setHoverDate("")}>
                <CalendarMonth year={viewMonth.year} month={viewMonth.month} startDate={tempTu} endDate={tempDen} hoverDate={hoverDate} onDayClick={handleDayClick} onDayHover={setHoverDate} />
                <CalendarMonth year={nextMon.year} month={nextMon.month} startDate={tempTu} endDate={tempDen} hoverDate={hoverDate} onDayClick={handleDayClick} onDayHover={setHoverDate} />
              </div>
              {(tempTu || tempDen) && (
                <div className="mt-3 pt-2 border-t border-gray-100 dark:border-gray-700 text-xs text-gray-500 flex gap-3">
                  <span>Từ: <b className="text-gray-800 dark:text-gray-200">{tempTu ? fmt(tempTu) : "—"}</b></span>
                  <span>→ Đến: <b className="text-gray-800 dark:text-gray-200">{tempDen ? fmt(tempDen) : step === 1 ? "đang chọn..." : "—"}</b></span>
                </div>
              )}
            </div>
          </div>
          <div className="flex justify-end gap-2 px-4 py-2.5 border-t border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-900/30">
            <button type="button" onClick={() => setIsOpen(false)} className="px-3 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">Đóng</button>
            <button type="button" onClick={handleConfirm} className="px-4 py-1.5 text-xs rounded-lg bg-primary text-black font-semibold hover:bg-primary/90 transition-colors">Xác nhận</button>
          </div>
        </div>
      )}
    </div>
  );
}

// ===== BAN GIAO MODAL =====
const BG_CHECKLIST = [
  "Phanh trước / sau hoạt động bình thường",
  "Động cơ nổ êm, không rò rỉ dầu",
  "Mức xăng đầy đủ",
  "Đèn trước hoạt động",
  "Đèn sau / xi-nhan hoạt động",
  "Gương chiếu hậu đầy đủ, không vỡ",
  "Khung xe / thân xe không trầy xước mới",
  "Bánh xe đủ áp suất, không mòn bất thường",
  "Giấy tờ xe đầy đủ trong cốp",
  "Chìa khóa giao đầy đủ",
];

function AdminBanGiaoModal({ order, onClose, onConfirm }: { order: any; onClose: () => void; onConfirm: () => void }) {
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const [previews, setPreviews] = useState<{ file: File; url: string }[]>([]);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const allChecked = BG_CHECKLIST.every((_, i) => checked[i]);

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    setPreviews(p => [...p, ...Array.from(files).map(f => ({ file: f, url: URL.createObjectURL(f) }))]);
  };

  const removePreview = (idx: number) => {
    setPreviews(p => { URL.revokeObjectURL(p[idx].url); return p.filter((_, i) => i !== idx); });
  };

  const handleConfirm = async () => {
    setSaving(true);
    try {
      let urls: string[] = [];
      const token = localStorage.getItem("token");
      const authHeader = token ? { Authorization: `Bearer ${token}` } : {};
      if (previews.length > 0 && order.id_hopdong) {
        setUploading(true);
        const fd = new FormData();
        previews.forEach(p => fd.append("images", p.file));
        const r = await fetch(`${API}/upload/images`, { method: "POST", headers: authHeader, body: fd });
        const data = await r.json();
        urls = Array.isArray(data.urls) ? data.urls : [];
        setUploading(false);
      }
      if (order.id_hopdong) {
        await fetch(`${API}/hopdong/${order.id_hopdong}/ban-giao`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json", ...authHeader },
          body: JSON.stringify({ anh_ban_giao: urls }),
        });
      }
      onConfirm();
      onClose();
    } catch { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b dark:border-gray-800">
          <div>
            <p className="font-semibold text-sm">Checklist bàn giao xe</p>
            <p className="text-xs text-gray-400 mt-0.5">Đơn #{order.id_don} · {order.ten_xe || "—"} · {order.bien_so || ""}</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400"><X className="w-4 h-4" /></button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          <div className="space-y-2">
            {BG_CHECKLIST.map((item, i) => (
              <label key={i} className={`flex items-center gap-3 p-2.5 rounded-xl cursor-pointer transition-colors border text-sm ${checked[i] ? "bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800" : "bg-gray-50 dark:bg-gray-800/50 border-transparent"}`}>
                <input type="checkbox" className="accent-emerald-500 w-4 h-4 flex-shrink-0"
                  checked={!!checked[i]} onChange={e => setChecked(p => ({ ...p, [i]: e.target.checked }))} />
                <span className="flex-1">{item}</span>
                {checked[i] && <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />}
              </label>
            ))}
          </div>

          {!allChecked && (
            <p className="text-xs text-amber-500 flex items-center gap-1.5"><AlertCircle className="w-3.5 h-3.5" />Tick đầy đủ 10 mục trước khi xác nhận</p>
          )}

          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Ảnh xe khi bàn giao (tuỳ chọn)</p>
            <label className={`flex flex-col items-center justify-center gap-1.5 w-full border-2 border-dashed rounded-xl p-3 cursor-pointer hover:border-primary/40 dark:border-gray-700 text-sm text-gray-400 ${uploading ? "opacity-50 pointer-events-none" : ""}`}>
              <ImagePlus className="w-5 h-5" />Chọn ảnh
              <input type="file" accept="image/*" multiple className="hidden" onChange={e => handleFiles(e.target.files)} disabled={uploading} />
            </label>
            {previews.length > 0 && (
              <div className="grid grid-cols-4 gap-2 mt-2">
                {previews.map((p, i) => (
                  <div key={i} className="relative aspect-square rounded-lg overflow-hidden group">
                    <img src={p.url} className="w-full h-full object-cover" />
                    <button onClick={() => removePreview(i)} className="absolute top-0.5 right-0.5 bg-black/60 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="px-5 py-4 border-t dark:border-gray-800 flex justify-end gap-2">
          <Btn variant="ghost" onClick={onClose} disabled={saving}>Hủy</Btn>
          <Btn onClick={handleConfirm} disabled={!allChecked || saving}>
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
            {uploading ? "Đang tải ảnh..." : "Xác nhận bàn giao"}
          </Btn>
        </div>
      </div>
    </div>
  );
}

// ===== DON THUE =====
const DT_STATUS_OPTIONS = [
  { value: "cho_xac_nhan", label: "Chờ xác nhận" },
  { value: "cho_ky_hop_dong", label: "Chờ ký hợp đồng" },
  { value: "cho_nhan_xe", label: "Chờ nhận xe" },
  { value: "dang_thue", label: "Đang thuê" },
  { value: "hoan_tat", label: "Hoàn tất" },
  { value: "huy", label: "Đã hủy" },
];
const DT_STATUS_COLORS: Record<string, string> = {
  cho_xac_nhan: "bg-yellow-50 text-yellow-700 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-400 dark:border-yellow-800",
  cho_ky_hop_dong: "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-900/20 dark:text-purple-400 dark:border-purple-800",
  cho_nhan_xe: "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-900/20 dark:text-orange-400 dark:border-orange-800",
  dang_thue: "bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800",
  hoan_tat: "bg-gray-50 text-gray-700 border-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-700",
  huy: "bg-red-50 text-red-600 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800",
};

export function DonThuePanel() {
  const searchStr = useSearch();
  const initQ = new URLSearchParams(searchStr).get("q") || "";
  const [page, setPage] = useState(1);
  const [filterStatus, setFilterStatus] = useState("");
  const [search, setSearch] = useState(initQ);
  const [tuNgay, setTuNgay] = useState("");
  const [denNgay, setDenNgay] = useState("");
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [, setLocation] = useLocation();

  const [banGiaoOrder, setBanGiaoOrder] = useState<any | null>(null);

  // Hoàn tất modal state
  const [hoanTatDonId, setHoanTatDonId] = useState<number | null>(null);
  const [hoanTatDetail, setHoanTatDetail] = useState<any | null>(null);
  const [hoanTatLoadingDetail, setHoanTatLoadingDetail] = useState(false);
  const [hoanTatForms, setHoanTatForms] = useState<Record<number, { km_ban_dau: string; km_ket_thuc: string }>>({});
  const [hoanTatSubmitting, setHoanTatSubmitting] = useState(false);

  const openHoanTat = async (id_don: number) => {
    setHoanTatDonId(id_don);
    setHoanTatDetail(null);
    setHoanTatForms({});
    setHoanTatLoadingDetail(true);
    try {
      const r = await authFetch(`${API}/donthue/${id_don}`);
      const detail = await r.json();
      setHoanTatDetail(detail);
      // Pre-fill km_ban_dau from odo_hien_tai of each xe
      const forms: Record<number, { km_ban_dau: string; km_ket_thuc: string }> = {};
      for (const ct of (detail.chi_tiet || [])) {
        const odo = ct.xe?.odo_hien_tai;
        forms[ct.id_xe] = { km_ban_dau: odo != null ? String(odo) : "", km_ket_thuc: "" };
      }
      setHoanTatForms(forms);
    } finally {
      setHoanTatLoadingDetail(false);
    }
  };

  const closeHoanTat = () => { setHoanTatDonId(null); setHoanTatDetail(null); setHoanTatForms({}); };

  const submitHoanTat = async () => {
    if (!hoanTatDonId || !hoanTatDetail) return;
    setHoanTatSubmitting(true);
    try {
      for (const ct of (hoanTatDetail.chi_tiet || [])) {
        const f = hoanTatForms[ct.id_xe] || { km_ban_dau: "", km_ket_thuc: "" };
        await authFetch(`${API}/dulieu`, "POST", {
          id_xe: ct.id_xe,
          id_don: hoanTatDonId,
          km_ban_dau: f.km_ban_dau ? Number(f.km_ban_dau) : undefined,
          km_ket_thuc: f.km_ket_thuc ? Number(f.km_ket_thuc) : undefined,
        });
      }
      await authFetch(`${API}/donthue/${hoanTatDonId}/trang-thai`, "PUT", { trang_thai: "hoan_tat" });
      closeHoanTat();
      refresh();
    } finally {
      setHoanTatSubmitting(false);
    }
  };

  const buildUrl = () => {
    let url = `${API}/donthue?page=${page}&limit=10`;
    if (filterStatus) url += `&trang_thai=${filterStatus}`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    if (tuNgay) url += `&tu_ngay=${tuNgay}`;
    if (denNgay) url += `&den_ngay=${denNgay}`;
    return url;
  };

  const { data, loading, refresh } = useFetch<any>(buildUrl(), [page, filterStatus, search, tuNgay, denNgay]);

  useEffect(() => {
    if (data) {
      console.log("Bookings from API:", data.data, "total:", data.total, "page:", data.page);
    }
  }, [data]);

  const handleStatusChange = async (id: number, trang_thai: string) => {
    setUpdatingId(id);
    await authFetch(`${API}/donthue/${id}/trang-thai`, "PUT", { trang_thai });
    setUpdatingId(null);
    refresh();
  };

  const handleHuy = async (id: number) => {
    if (!window.confirm("Xác nhận hủy đơn này?")) return;
    await authFetch(`${API}/donthue/${id}/trang-thai`, "PUT", { trang_thai: "huy" });
    refresh();
  };

  const handleExport = () => {
    const rows = (data?.data || []).map((d: any, i: number) => ({
      STT: i + 1,
      "Mã đơn": `DH${String(d.id_don).padStart(5, "0")}`,
      "Tên xe": d.ten_xe || "—",
      "Khách hàng": d.ten_khach || `KH#${d.id_khach}`,
      "Số điện thoại": d.sdt || "—",
      "Ngày thuê": fmtVN(d.ngay_thue),
      "Ngày trả": fmtVN(d.ngay_tra),
      "Tổng tiền (đ)": Number(d.tong_gia_thue || 0),
      "Tiền cọc (đ)": Number(d.tien_coc || 1000000),
      "Trạng thái": DT_STATUS_OPTIONS.find(o => o.value === d.trang_thai)?.label || d.trang_thai,
    }));
    exportXLSX(`don-thue-${new Date().toISOString().slice(0, 10)}.xlsx`, rows, "Đơn thuê");
  };

  const FILTER_PILLS = [{ value: "", label: "Tất cả" }, ...DT_STATUS_OPTIONS];
  const hasFilter = !!(tuNgay || denNgay || search);

  return (
    <div>
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <h2 className="text-base font-semibold text-gray-900 dark:text-white">Quản lý Đơn Thuê</h2>
        <div className="flex gap-2 flex-wrap">
          <Btn variant="ghost" onClick={refresh}><RefreshCw className="w-3 h-3" /></Btn>
          <Btn variant="ghost" onClick={handleExport}><Download className="w-3 h-3" />Xuất Excel</Btn>
          <Btn onClick={() => setLocation("/admin/don-thue/tao-moi")}><Plus className="w-3 h-3" />Tạo đơn</Btn>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-3">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
          <input
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
            placeholder="Tìm mã đơn DH00001 hoặc SĐT..."
            className="w-full pl-8 pr-3 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
        </div>
        <DateRangePicker tuNgay={tuNgay} denNgay={denNgay} onChange={(tu, den) => { setTuNgay(tu); setDenNgay(den); setPage(1); }} />
        {hasFilter && (
          <Btn variant="ghost" onClick={() => { setTuNgay(""); setDenNgay(""); setSearch(""); setPage(1); }}>
            <X className="w-3 h-3" />Xóa bộ lọc
          </Btn>
        )}
      </div>

      <FilterPills value={filterStatus} onChange={v => { setFilterStatus(v); setPage(1); }} options={FILTER_PILLS} />

      {/* Hoàn tất order modal */}
      {hoanTatDonId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={e => { if (e.target === e.currentTarget) closeHoanTat(); }}>
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">Hoàn tất đơn thuê</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">DH{String(hoanTatDonId).padStart(5, "0")} — Nhập dữ liệu trả xe</p>
              </div>
              <button onClick={closeHoanTat} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                <X className="w-4 h-4 text-gray-500" />
              </button>
            </div>
            <div className="p-6 space-y-5">
              {hoanTatLoadingDetail ? (
                <div className="flex justify-center py-8"><Spinner /></div>
              ) : hoanTatDetail ? (
                <>
                  {(hoanTatDetail.chi_tiet || []).map((ct: any, idx: number) => {
                    const xe = ct.xe;
                    const f = hoanTatForms[ct.id_xe] || { km_ban_dau: "", km_ket_thuc: "" };
                    const tong = f.km_ban_dau && f.km_ket_thuc ? Number(f.km_ket_thuc) - Number(f.km_ban_dau) : null;
                    const setF = (key: string, val: string) => setHoanTatForms(prev => ({
                      ...prev,
                      [ct.id_xe]: { ...prev[ct.id_xe], [key]: val }
                    }));
                    return (
                      <div key={ct.id_xe || idx} className="border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
                        <div className="bg-gray-50 dark:bg-gray-700/60 px-4 py-2.5 flex items-center gap-2">
                          <Bike className="w-4 h-4 text-primary" />
                          <span className="font-semibold text-sm text-gray-900 dark:text-white">{xe?.ten_xe || "Xe"}</span>
                          <span className="text-xs text-gray-500 dark:text-gray-400">{xe?.bien_so}</span>
                          {xe?.mau_xe && <span className="text-xs text-gray-400">· {xe.mau_xe}</span>}
                        </div>
                        <div className="p-4 space-y-3">
                          <div>
                            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                              KM bắt đầu (odometer)
                              {xe?.odo_hien_tai != null && (
                                <span className="ml-1.5 text-primary font-normal">← ODO hiện tại: {Number(xe.odo_hien_tai).toLocaleString()} km</span>
                              )}
                            </label>
                            <input
                              type="number"
                              value={f.km_ban_dau}
                              onChange={e => setF("km_ban_dau", e.target.value)}
                              className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/40"
                              placeholder="Nhập KM bắt đầu..."
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">KM kết thúc (odometer)</label>
                            <input
                              type="number"
                              value={f.km_ket_thuc}
                              onChange={e => setF("km_ket_thuc", e.target.value)}
                              className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/40"
                              placeholder="Nhập KM kết thúc..."
                            />
                          </div>
                          <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600">
                            <span className="text-xs text-gray-500 dark:text-gray-400">Tổng quãng đường (tự tính)</span>
                            <span className="text-sm font-semibold text-gray-900 dark:text-white">
                              {tong !== null ? `${tong.toLocaleString()} km` : "—"}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  <div className="flex gap-3 pt-2">
                    <Btn variant="ghost" className="flex-1" onClick={closeHoanTat} disabled={hoanTatSubmitting}>Hủy</Btn>
                    <Btn className="flex-1" onClick={submitHoanTat} disabled={hoanTatSubmitting}>
                      {hoanTatSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" /> : <Check className="w-3.5 h-3.5 mr-1.5" />}
                      Xác nhận hoàn tất
                    </Btn>
                  </div>
                </>
              ) : (
                <p className="text-sm text-gray-500 text-center py-4">Không tải được thông tin đơn</p>
              )}
            </div>
          </div>
        </div>
      )}

      {loading ? <Spinner /> : (
        <>
          <div className="overflow-x-auto mt-2 px-2 -mx-2">
            <div className="min-w-[920px] space-y-1.5">
              {/* Header card */}
              <div className="grid grid-cols-[150px_130px_1fr_1fr_1fr_1fr_1fr_1fr_115px] gap-x-4 items-center px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-900">
                {["Mã đơn", "Xe", "Khách hàng", "SĐT", "Ngày đặt", "Tổng tiền", "Tiền cọc", "Trạng thái", "Thao tác"].map((c, i) => (
                  <span key={i} className="text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wide whitespace-nowrap">{c}</span>
                ))}
              </div>
              {/* Data rows */}
              {(data?.data || []).length === 0 ? (
                <div className="px-4 py-10 text-center text-gray-400 text-sm">Không có đơn thuê nào</div>
              ) : (data?.data || []).map((d: any, idx: number) => {
                const maDon = `DH${String(d.id_don).padStart(5, "0")}`;
                const isUpdating = updatingId === d.id_don;
                return (
                  <div
                    key={d.id_don}
                    onClick={() => setLocation(`/admin/orders/${d.id_don}`)}
                    className="grid grid-cols-[150px_130px_1fr_1fr_1fr_1fr_1fr_1fr_115px] gap-x-4 items-center px-4 py-3 rounded-xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 cursor-pointer transition-all duration-200 hover:border-[#E4EC04] hover:shadow-[0_0_14px_5px_rgba(228,236,4,0.2)] dark:hover:shadow-[0_0_14px_5px_rgba(228,236,4,0.13)]"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <button
                        onClick={e => { e.stopPropagation(); setLocation(`/admin/orders/${d.id_don}`); }}
                        className="text-primary font-bold text-sm underline hover:text-primary/70 transition-colors whitespace-nowrap"
                      >{maDon}</button>
                      {d.co_thay_doi && (
                        <span className="inline-flex items-center text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400 border border-amber-300 dark:border-amber-700 whitespace-nowrap">
                          Đã thay đổi
                        </span>
                      )}
                    </div>
                    <span className="text-gray-700 dark:text-gray-300 text-sm truncate">{d.ten_xe || "—"}</span>
                    <span className="text-gray-700 dark:text-gray-300 text-sm truncate">{d.ten_khach || `KH#${d.id_khach}`}</span>
                    <span className="text-gray-500 dark:text-gray-400 text-xs whitespace-nowrap">{d.sdt || "—"}</span>
                    <span className="text-gray-500 dark:text-gray-400 text-xs whitespace-nowrap">{fmtVN(d.ngay_dat, false)}</span>
                    <span className="font-medium text-gray-800 dark:text-gray-200 text-sm whitespace-nowrap">{fmtCurrency(Number(d.tong_gia_thue || 0))}</span>
                    <span className="font-medium text-gray-800 dark:text-gray-200 text-sm whitespace-nowrap">{fmtCurrency(Number(d.tien_coc || 1000000))}</span>
                    <div onClick={e => e.stopPropagation()}>
                      <select
                        value={d.trang_thai}
                        disabled={isUpdating || d.trang_thai === "huy"}
                        onChange={e => handleStatusChange(d.id_don, e.target.value)}
                        className={`text-xs rounded-lg px-2 py-1 border font-medium focus:outline-none focus:ring-1 focus:ring-primary/40 transition-opacity ${DT_STATUS_COLORS[d.trang_thai] || "border-gray-200 bg-white text-gray-700"} ${isUpdating ? "opacity-50 cursor-wait" : ""} disabled:opacity-60 disabled:cursor-not-allowed`}
                      >
                        {DT_STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </select>
                    </div>
                    <div className="flex flex-col gap-1" onClick={e => e.stopPropagation()}>
                      {d.trang_thai === "cho_xac_nhan" && (
                        <Btn size="sm" className="w-full justify-center" onClick={() => handleStatusChange(d.id_don, "cho_ky_hop_dong")}>
                          <Check className="w-3 h-3" />Duyệt
                        </Btn>
                      )}
                      {["cho_xac_nhan", "cho_ky_hop_dong", "cho_nhan_xe"].includes(d.trang_thai) && (
                        <Btn size="sm" variant="danger" className="w-full justify-center" onClick={() => handleHuy(d.id_don)}>
                          <Ban className="w-3 h-3" />Hủy
                        </Btn>
                      )}
                      {d.trang_thai === "cho_nhan_xe" && (
                        <Btn size="sm" className="w-full justify-center" onClick={() => setBanGiaoOrder(d)}>
                          <CheckCircle2 className="w-3 h-3" />Bàn giao
                        </Btn>
                      )}
                      {d.trang_thai === "dang_thue" && (
                        <Btn size="sm" className="w-full justify-center" onClick={() => openHoanTat(d.id_don)}>
                          <Check className="w-3 h-3" />Hoàn tất
                        </Btn>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="flex items-center justify-between mt-3">
            <p className="text-xs text-gray-400">Tổng: {data?.total || 0} đơn</p>
            <Pagination page={page} totalPages={data?.total_pages || 1} onPage={setPage} />
          </div>
        </>
      )}

    {banGiaoOrder && (
      <AdminBanGiaoModal
        order={banGiaoOrder}
        onClose={() => setBanGiaoOrder(null)}
        onConfirm={() => { handleStatusChange(banGiaoOrder.id_don, "dang_thue"); setBanGiaoOrder(null); }}
      />
    )}
    </div>
  );
}

// ===== EMAIL TEMPLATE ENGINE =====
const TEMPLATE_FIELDS = [
  { key: "ten_khach", label: "Tên khách hàng", group: "Khách hàng" },
  { key: "sdt", label: "Số điện thoại", group: "Khách hàng" },
  { key: "email", label: "Email", group: "Khách hàng" },
  { key: "gioi_tinh", label: "Giới tính", group: "Khách hàng" },
  { key: "quoc_tich", label: "Quốc tịch", group: "Khách hàng" },
  { key: "dia_chi", label: "Địa chỉ", group: "Khách hàng" },
  { key: "tong_tien", label: "Tổng tiền thuê", group: "Đơn thuê" },
  { key: "so_don", label: "Số lần thuê", group: "Đơn thuê" },
];

