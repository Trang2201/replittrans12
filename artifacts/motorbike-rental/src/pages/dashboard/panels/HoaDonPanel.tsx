import { useLocation } from "wouter";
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
  exportXLSX, SharedDateRangePicker,
} from "./shared";

interface DocToggleSet {
  cua_hang: boolean; ngay_giao: boolean; so_dien_thoai: boolean; ghi_chu_don_hang: boolean;
  ten_khach_hang: boolean; dia_chi: boolean; ngay_thue: boolean;
}
interface GlobalDocConfig {
  ten: string; toggles: DocToggleSet;
  chinh_sach: string; huong_dan: string; loi_cam_on: string;
}
const DEFAULT_HOADON_CFG: GlobalDocConfig = {
  ten: "Hóa Đơn Thuê Xe",
  toggles: { cua_hang: true, ngay_giao: true, so_dien_thoai: true, ghi_chu_don_hang: false, ten_khach_hang: true, dia_chi: true, ngay_thue: true },
  chinh_sach: "<p>1. Khách hàng cần xuất trình CCCD/CMND hợp lệ khi nhận xe.</p><p>2. Phí phát sinh nếu trả xe trễ hẹn: 50.000đ/giờ.</p><p>3. Khách hàng chịu trách nhiệm toàn bộ thiệt hại trong thời gian thuê.</p>",
  huong_dan: "<p>1. Đặt xe ít nhất 2 giờ trước thời gian nhận.</p><p>2. Mang theo CCCD/CMND khi đến nhận xe.</p><p>3. Kiểm tra xe trước khi nhận để tránh tranh chấp.</p>",
  loi_cam_on: "<p>Cảm ơn quý khách đã tin tưởng sử dụng dịch vụ Hưng Thịnh. Hẹn gặp lại!</p>",
};
const GLOBAL_HOADON_KEY = "global-hoadon-config";
const LEFT_DOC_TOGGLES: { key: keyof DocToggleSet; label: string }[] = [
  { key: "cua_hang", label: "Cửa hàng" }, { key: "ngay_giao", label: "Ngày giao" },
  { key: "so_dien_thoai", label: "Số điện thoại" }, { key: "ghi_chu_don_hang", label: "Ghi chú đơn hàng" },
];
const RIGHT_DOC_TOGGLES: { key: keyof DocToggleSet; label: string }[] = [
  { key: "ten_khach_hang", label: "Tên khách hàng" },
  { key: "dia_chi", label: "Địa chỉ" }, { key: "ngay_thue", label: "Ngày thuê" },
];

function AdminToggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex items-center gap-2.5 cursor-pointer select-none">
      <div onClick={() => onChange(!checked)} className={`w-9 h-5 rounded-full transition-colors relative flex-shrink-0 cursor-pointer ${checked ? "bg-primary" : "bg-gray-300 dark:bg-gray-600"}`}>
        <div className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${checked ? "translate-x-4" : "translate-x-0"}`} />
      </div>
      <span className="text-sm text-gray-700 dark:text-gray-300">{label}</span>
    </label>
  );
}

function AdminRichEditor({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const initialized = useRef(false);
  useEffect(() => {
    if (ref.current && !initialized.current) { ref.current.innerHTML = value; initialized.current = true; }
  }, []);
  const exec = (cmd: string) => {
    document.execCommand(cmd, false, undefined);
    if (ref.current) onChange(ref.current.innerHTML);
    ref.current?.focus();
  };
  const ToolBtn = ({ cmd, children }: { cmd: string; children: React.ReactNode }) => (
    <button type="button" onMouseDown={e => { e.preventDefault(); exec(cmd); }}
      className="px-2 py-1 rounded text-xs font-medium hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-600 dark:text-gray-400 transition-colors">
      {children}
    </button>
  );
  return (
    <div className="border border-gray-200 dark:border-gray-600 rounded-lg overflow-hidden">
      <div className="flex items-center gap-0.5 px-2 py-1.5 bg-gray-50 dark:bg-gray-700/60 border-b border-gray-200 dark:border-gray-600">
        <ToolBtn cmd="bold"><strong>B</strong></ToolBtn>
        <ToolBtn cmd="italic"><em>I</em></ToolBtn>
        <ToolBtn cmd="underline"><u>U</u></ToolBtn>
        <div className="w-px h-3.5 bg-gray-300 dark:bg-gray-500 mx-1" />
        <ToolBtn cmd="insertUnorderedList">• List</ToolBtn>
        <ToolBtn cmd="insertOrderedList">1. List</ToolBtn>
        <ToolBtn cmd="removeFormat">Xóa định dạng</ToolBtn>
      </div>
      <div ref={ref} contentEditable suppressContentEditableWarning
        onInput={() => ref.current && onChange(ref.current.innerHTML)}
        onBlur={() => ref.current && onChange(ref.current.innerHTML)}
        className="min-h-[90px] p-3 text-sm outline-none bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 leading-relaxed [&_p]:mb-1 [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4"
      />
    </div>
  );
}

function GlobalDocConfigTab({ storageKey, defaultConfig, docLabel }: { storageKey: string; defaultConfig: GlobalDocConfig; docLabel: string }) {
  const [config, setConfig] = useState<GlobalDocConfig>(() => {
    try { const s = localStorage.getItem(storageKey); return s ? JSON.parse(s) : defaultConfig; } catch { return defaultConfig; }
  });
  const [savedMsg, setSavedMsg] = useState(false);
  const setToggle = (key: keyof DocToggleSet, val: boolean) =>
    setConfig(c => ({ ...c, toggles: { ...c.toggles, [key]: val } }));
  const handleSave = () => {
    localStorage.setItem(storageKey, JSON.stringify(config));
    setSavedMsg(true); setTimeout(() => setSavedMsg(false), 2000);
  };
  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Tên {docLabel}</label>
        <input type="text" value={config.ten} onChange={e => setConfig(c => ({ ...c, ten: e.target.value }))}
          className="w-full px-3 py-2.5 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50 font-medium"
          placeholder={`Nhập tên ${docLabel.toLowerCase()}...`} />
      </div>
      <div>
        <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">Hiển thị thông tin</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-3 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-xl border border-gray-100 dark:border-gray-700">
          <div className="space-y-3">
            {LEFT_DOC_TOGGLES.map(t => <AdminToggle key={t.key} checked={config.toggles[t.key]} onChange={v => setToggle(t.key, v)} label={t.label} />)}
          </div>
          <div className="space-y-3">
            {RIGHT_DOC_TOGGLES.map(t => <AdminToggle key={t.key} checked={config.toggles[t.key]} onChange={v => setToggle(t.key, v)} label={t.label} />)}
          </div>
        </div>
      </div>
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Chính sách</label>
          <AdminRichEditor value={config.chinh_sach} onChange={v => setConfig(c => ({ ...c, chinh_sach: v }))} />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Hướng dẫn</label>
          <AdminRichEditor value={config.huong_dan} onChange={v => setConfig(c => ({ ...c, huong_dan: v }))} />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Lời cảm ơn</label>
          <AdminRichEditor value={config.loi_cam_on} onChange={v => setConfig(c => ({ ...c, loi_cam_on: v }))} />
        </div>
      </div>
      <div className="flex items-center gap-3 pt-4 border-t border-gray-100 dark:border-gray-700">
        <Btn variant="secondary" onClick={() => setConfig(defaultConfig)}><RotateCcw className="w-3 h-3" />Đặt lại mặc định</Btn>
        <Btn className="ml-auto" onClick={handleSave}>
          {savedMsg ? <><Check className="w-3 h-3" />Đã lưu!</> : <><Save className="w-3 h-3" />Lưu cài đặt</>}
        </Btn>
      </div>
    </div>
  );
}

export function HoaDonPanel() {
  const [tab, setTab] = useState<"danh_sach" | "cau_hinh">("danh_sach");
  const [page, setPage] = useState(1);
  const [filterStatus, setFilterStatus] = useState("");
  const [searchHD, setSearchHD] = useState("");
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [, setLocation] = useLocation();
  const [tuNgay, setTuNgay] = useState("");
  const [denNgay, setDenNgay] = useState("");
  const [quickLabel, setQuickLabel] = useState("Lọc theo ngày");
  const url = `${API}/hoadon?page=${page}&limit=100${filterStatus ? `&trang_thai=${filterStatus}` : ""}${tuNgay ? `&from=${tuNgay}` : ""}${denNgay ? `&to=${denNgay}` : ""}`;
  const { data, loading, refresh } = useFetch<any>(url, [page, filterStatus, tuNgay, denNgay]);

  const HOADON_FILTERS = [
    { value: "", label: "Tất cả" },
    { value: "cho_thanh_toan", label: "Chờ thanh toán" },
    { value: "da_thanh_toan", label: "Đã thanh toán" },
  ];

  const handleStatusChange = async (id: number, trang_thai: string) => {
    setUpdatingId(id);
    try {
      await authFetch(`${API}/hoadon/${id}/trang-thai`, "PUT", { trang_thai });
      refresh();
    } finally { setUpdatingId(null); }
  };

  const TABS = [
    { id: "danh_sach" as const, label: "Danh sách" },
    { id: "cau_hinh" as const, label: "Cấu hình", icon: Settings },
  ];

  const LOAI_LABEL: Record<string, string> = {
    thanh_toan_don_thue: "Thanh toán đơn thuê",
    thanh_toan_them: "Thanh toán thêm",
    hoan_tien: "Hoàn tiền",
  };
  const LOAI_TT_LABEL: Record<string, string> = { online: "Online", tien_mat: "Tiền mặt" };

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Quản lý Hóa Đơn</h2>
        {tab === "danh_sach" && (
          <div className="flex gap-2">
            <Btn variant="ghost" onClick={refresh}><RefreshCw className="w-3 h-3" /></Btn>
            <Btn variant="ghost" onClick={() => {
              const hdItems = searchHD
                ? (data?.data || []).filter((h: any) => {
                    const q = searchHD.toLowerCase();
                    return (h.ma_hoadon || "").toLowerCase().includes(q) || (h.ten_khach || "").toLowerCase().includes(q) || (h.ma_hopdong || "").toLowerCase().includes(q);
                  })
                : (data?.data || []);
              const rows = hdItems.map((h: any, i: number) => ({
                STT: i + 1,
                "Mã phiếu": h.ma_hoadon || `P${String(h.id_hoadon).padStart(5, "0")}`,
                "Khách hàng": h.ten_khach || "—", "SĐT": h.sdt_khach || "—",
                "Hợp đồng": h.ma_hopdong || `HD${String(h.id_hopdong).padStart(5, "0")}`,
                "Loại": [LOAI_LABEL[h.loai], LOAI_TT_LABEL[h.loai_thanh_toan]].filter(Boolean).join(" · ") || "—",
                "Số tiền (đ)": Number(h.tong_tien || 0),
                "Trạng thái": h.trang_thai === "cho_thanh_toan" ? "Chờ thanh toán" : "Đã thanh toán",
                "Ngày": h.thoi_gian ? new Date(h.thoi_gian).toLocaleDateString("vi-VN") : "—",
              }));
              exportXLSX(`hoa-don-${new Date().toISOString().slice(0, 10)}.xlsx`, rows, "Hóa đơn");
            }}><Download className="w-3 h-3" />Xuất Excel</Btn>
          </div>
        )}
      </div>

      <div className="flex border-b border-gray-200 dark:border-gray-700 mb-4">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              tab === t.id ? "border-primary text-primary" : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:border-gray-300"
            }`}>
            {t.icon && <t.icon className="w-3.5 h-3.5" />}{t.label}
          </button>
        ))}
      </div>

      {tab === "danh_sach" ? (
        <>
          <div className="flex flex-wrap gap-2 mb-3">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
              <input value={searchHD} onChange={e => { setSearchHD(e.target.value); setPage(1); }}
                placeholder="Tìm mã phiếu, khách hàng, hợp đồng..."
                className="w-full pl-8 pr-3 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/40" />
            </div>
            {searchHD && <Btn variant="ghost" size="sm" onClick={() => setSearchHD("")}><X className="w-3 h-3" />Xóa</Btn>}
          </div>
          <div className="flex items-center justify-between mb-2">
            <FilterPills value={filterStatus} onChange={v => { setFilterStatus(v); setPage(1); }} options={HOADON_FILTERS} />
            <SharedDateRangePicker
              tuNgay={tuNgay} denNgay={denNgay} quickLabel={quickLabel}
              onQuickChange={(label, tu, den) => { setQuickLabel(label); setTuNgay(tu); setDenNgay(den); setPage(1); }}
              onCustomChange={(tu, den) => { setQuickLabel("Tùy chỉnh"); setTuNgay(tu); setDenNgay(den); setPage(1); }}
            />
          </div>
          {loading ? <Spinner /> : <>
            {(() => {
              const hdList = searchHD
                ? (data?.data || []).filter((h: any) => {
                    const q = searchHD.toLowerCase();
                    return (h.ma_hoadon || "").toLowerCase().includes(q) || (h.ten_khach || "").toLowerCase().includes(q) || (h.ma_hopdong || "").toLowerCase().includes(q);
                  })
                : (data?.data || []);

              if (hdList.length === 0) return <p className="text-sm text-gray-400 text-center py-8">Không có hóa đơn nào.</p>;

              const LOAI_BADGE: Record<string, string> = {
                thanh_toan_don_thue: "bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-300",
                thanh_toan_them: "bg-violet-50 text-violet-700 dark:bg-violet-900/20 dark:text-violet-300",
                hoan_tien: "bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400",
              };
              const TT_BADGE: Record<string, string> = {
                online: "bg-cyan-50 text-cyan-700 dark:bg-cyan-900/20 dark:text-cyan-300",
                tien_mat: "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300",
              };

              const groupMap = new Map<string, any[]>();
              for (const h of hdList) {
                const key = String(h.id_hopdong || "0");
                if (!groupMap.has(key)) groupMap.set(key, []);
                groupMap.get(key)!.push(h);
              }

              return (
                <div className="overflow-x-auto mt-2 px-2 -mx-2">
                  <div className="min-w-[720px] space-y-3">
                    <div className="grid grid-cols-[100px_1fr_100px_115px_140px_85px] gap-x-4 items-center px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-900">
                      {["Mã phiếu", "Loại", "PT thanh toán", "Số tiền", "Trạng thái", "Ngày"].map((col, i) => (
                        <span key={i} className="text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wide whitespace-nowrap">{col}</span>
                      ))}
                    </div>
                    {Array.from(groupMap.entries()).map(([key, items]) => {
                      const rep = items[0];
                      const totalAmt = items.reduce((s: number, h: any) => s + Number(h.tong_tien || 0), 0);
                      const maHD = rep.ma_hopdong || `HD${String(rep.id_hopdong || 0).padStart(5, "0")}`;
                      return (
                        <div key={key} className="space-y-1.5">
                          <div className="flex items-center gap-3 px-4 py-2 rounded-lg bg-gray-50 dark:bg-gray-800/70 border border-gray-200 dark:border-gray-700">
                            <span className="text-xs font-bold text-primary">{maHD}</span>
                            {rep.ten_khach && <span className="text-sm font-medium text-gray-700 dark:text-gray-300 truncate">{rep.ten_khach}</span>}
                            <span className="ml-auto text-xs text-gray-400 whitespace-nowrap shrink-0">{items.length} phiếu · {fmtCurrency(totalAmt)}</span>
                          </div>
                          {items.map((h: any) => (
                            <div key={h.id_hoadon}
                              onClick={() => setLocation(`/admin/invoices/${h.id_hoadon}`)}
                              className="grid grid-cols-[100px_1fr_100px_115px_140px_85px] gap-x-4 items-center px-4 py-3 ml-3 rounded-xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 cursor-pointer transition-all duration-200 hover:border-[#E4EC04] hover:shadow-[0_0_14px_5px_rgba(228,236,4,0.2)] dark:hover:shadow-[0_0_14px_5px_rgba(228,236,4,0.13)]">
                              <button
                                className="text-xs font-bold text-primary hover:text-primary/70 transition-colors text-left whitespace-nowrap"
                                onClick={e => { e.stopPropagation(); setLocation(`/admin/invoices/${h.id_hoadon}`); }}>
                                {h.ma_hoadon || `P${String(h.id_hoadon).padStart(5, "0")}`}
                              </button>
                              <span className={`inline-block px-2 py-0.5 rounded-md text-xs font-medium w-fit ${LOAI_BADGE[h.loai] || "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300"}`}>
                                {LOAI_LABEL[h.loai] || h.loai || "—"}
                              </span>
                              <span className={`inline-block px-2 py-0.5 rounded-md text-xs font-medium w-fit ${h.loai_thanh_toan ? TT_BADGE[h.loai_thanh_toan] || "bg-gray-100 text-gray-600" : ""}`}>
                                {h.loai_thanh_toan ? LOAI_TT_LABEL[h.loai_thanh_toan] || h.loai_thanh_toan : "—"}
                              </span>
                              <span className="font-medium text-gray-800 dark:text-gray-200 text-sm whitespace-nowrap">{fmtCurrency(Number(h.tong_tien || 0))}</span>
                              <div onClick={e => e.stopPropagation()}>
                                <select
                                  value={h.trang_thai}
                                  disabled={updatingId === h.id_hoadon}
                                  onChange={e => handleStatusChange(h.id_hoadon, e.target.value)}
                                  className={`text-xs rounded-lg px-2 py-1 border font-semibold focus:outline-none focus:ring-1 focus:ring-primary/40 disabled:opacity-50 cursor-pointer ${
                                    h.trang_thai === "da_thanh_toan"
                                      ? "bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800"
                                      : "bg-orange-50 text-orange-600 border-orange-200 dark:bg-orange-900/20 dark:text-orange-400 dark:border-orange-800"
                                  }`}>
                                  <option value="cho_thanh_toan">Chờ thanh toán</option>
                                  <option value="da_thanh_toan">Đã thanh toán</option>
                                </select>
                              </div>
                              <span className="text-xs text-gray-400 whitespace-nowrap">{fmtDate(h.thoi_gian)}</span>
                            </div>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
            <p className="text-xs text-gray-400 mt-3">Tổng: {data?.total || 0} hóa đơn</p>
          </>}
        </>
      ) : (
        <GlobalDocConfigTab storageKey={GLOBAL_HOADON_KEY} defaultConfig={DEFAULT_HOADON_CFG} docLabel="Hóa đơn" />
      )}
    </div>
  );
}

// ===== KHUYEN MAI =====
