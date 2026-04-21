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
  XE_LOAI_LBL, exportXLSX,
} from "./shared";

const MUC_DICH_OPTIONS = [
  { value: "di_pho", label: "Đi phố" },
  { value: "di_phuot", label: "Đi phượt" },
  { value: "di_xa", label: "Đi xa" },
];
const MUC_DICH_LBL: Record<string, string> = { di_pho: "Đi phố", di_phuot: "Đi phượt", di_xa: "Đi xa" };

export function XePanel() {
  const { data, loading, refresh } = useFetch<any>(`${API}/xe?limit=100`, [], 30000);
  const [, setLocation] = useLocation();
  const [showAdd, setShowAdd] = useState(false);
  const [searchXe, setSearchXe] = useState("");
  const [filterTrangThai, setFilterTrangThai] = useState("");
  const [showBulkAdd, setShowBulkAdd] = useState(false);
  const EMPTY_XE_ROW = () => ({ bien_so: "", hang_xe: "", ten_xe: "", loai_xe: "xe ga", gia_thue: "", mau_xe: "", nam_san_xuat: "", odo_hien_tai: "", trong_luong: "", muc_dich: "di_pho", dung_tich_cc: "", mo_ta: "" });
  const [bulkRows, setBulkRows] = useState([EMPTY_XE_ROW()]);
  const [bulkSaving, setBulkSaving] = useState(false);
  const [form, setForm] = useState({ bien_so: "", hang_xe: "", ten_xe: "", loai_xe: "xe ga", gia_thue: "", mau_xe: "", nam_san_xuat: "", odo_hien_tai: "", trong_luong: "", muc_dich: "di_pho", dung_tich_cc: "", mo_ta: "", giay_to_xe: "" });
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const handleDocUpload = async (file: File) => {
    setUploadingDoc(true);
    const fd = new FormData(); fd.append("file", file);
    const token = localStorage.getItem("token");
    const r = await fetch(`${API}/upload/image`, { method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : {}, body: fd });
    const d = await r.json();
    if (d.url) setForm(p => ({ ...p, giay_to_xe: d.url }));
    setUploadingDoc(false);
  };
  const handleAdd = async () => {
    await authFetch(`${API}/xe`, "POST", {
      ...form,
      gia_thue: Number(form.gia_thue),
      nam_san_xuat: form.nam_san_xuat ? Number(form.nam_san_xuat) : null,
      odo_hien_tai: form.odo_hien_tai ? Number(form.odo_hien_tai) : null,
      trong_luong: form.trong_luong ? Number(form.trong_luong) : null,
      dung_tich_cc: form.dung_tich_cc ? Number(form.dung_tich_cc) : null,
    });
    refresh(); setShowAdd(false); setForm({ bien_so: "", hang_xe: "", ten_xe: "", loai_xe: "xe ga", gia_thue: "", mau_xe: "", nam_san_xuat: "", odo_hien_tai: "", trong_luong: "", muc_dich: "di_pho", dung_tich_cc: "", mo_ta: "", giay_to_xe: "" });
  };

  const handleBulkAdd = async () => {
    setBulkSaving(true);
    const validRows = bulkRows.filter(r => r.bien_so && r.ten_xe && r.hang_xe && r.gia_thue);
    await Promise.all(validRows.map(r => authFetch(`${API}/xe`, "POST", {
      bien_so: r.bien_so, hang_xe: r.hang_xe, ten_xe: r.ten_xe, loai_xe: r.loai_xe,
      gia_thue: Number(r.gia_thue),
      mau_xe: r.mau_xe || null,
      nam_san_xuat: r.nam_san_xuat ? Number(r.nam_san_xuat) : null,
      odo_hien_tai: r.odo_hien_tai ? Number(r.odo_hien_tai) : null,
      trong_luong: r.trong_luong ? Number(r.trong_luong) : null,
      muc_dich: r.muc_dich || null,
      dung_tich_cc: r.dung_tich_cc ? Number(r.dung_tich_cc) : null,
      mo_ta: r.mo_ta || null,
    })));
    setBulkSaving(false); refresh(); setShowBulkAdd(false); setBulkRows([EMPTY_XE_ROW()]);
  };
  const handleToggle = async (id: number, current: string) => {
    const next = current === "ngung_hoat_dong" ? "san_sang" : "ngung_hoat_dong";
    await authFetch(`${API}/xe/${id}`, "PUT", { trang_thai: next });
    refresh();
  };
  const allXe: any[] = data?.data || [];
  const xeList = allXe.filter(x => {
    if (filterTrangThai && x.trang_thai !== filterTrangThai) return false;
    if (searchXe) {
      const q = searchXe.toLowerCase();
      if (!((x.bien_so || "").toLowerCase().includes(q) || (x.ten_xe || "").toLowerCase().includes(q) || (x.hang_xe || "").toLowerCase().includes(q))) return false;
    }
    return true;
  });
  const XE_TRANG_THAI_FILTERS = [
    { value: "", label: "Tất cả" },
    { value: "san_sang", label: "Sẵn sàng" },
    { value: "da_dat", label: "Đã đặt" },
    { value: "dang_thue", label: "Đang thuê" },
    { value: "dang_bao_tri", label: "Đang bảo trì" },
    { value: "ngung_hoat_dong", label: "Ngừng hoạt động" },
  ];
  const handleExport = () => {
    const rows = xeList.map((x: any, i: number) => ({
      STT: i + 1,
      "Biển số": x.bien_so || "—",
      "Hãng xe": x.hang_xe || "—",
      "Tên xe": x.ten_xe || "—",
      "Màu xe": x.mau_xe || "—",
      "Năm SX": x.nam_san_xuat || "—",
      "Loại xe": XE_LOAI_LBL[x.loai_xe] || x.loai_xe || "—",
      "Giá/ngày (đ)": Number(x.gia_thue || 0),
      "Trạng thái": x.trang_thai === "san_sang" ? "Sẵn sàng" : x.trang_thai === "dang_thue" ? "Đang thuê" : "Ngừng hoạt động",
    }));
    exportXLSX(`xe-${new Date().toISOString().slice(0, 10)}.xlsx`, rows, "Xe");
  };
  return (
    <div>
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <h2 className="text-base font-semibold text-gray-900 dark:text-white">Quản lý Xe</h2>
        <div className="flex gap-2">
          <Btn variant="ghost" onClick={refresh}><RefreshCw className="w-3 h-3" /></Btn>
          <Btn variant="ghost" onClick={handleExport}><Download className="w-3 h-3" />Xuất Excel</Btn>
          <Btn variant="secondary" onClick={() => { setBulkRows([EMPTY_XE_ROW()]); setShowBulkAdd(true); }}><Plus className="w-4 h-4" />Thêm hàng loạt</Btn>
          <Btn onClick={() => setShowAdd(true)}><Plus className="w-4 h-4" />Thêm xe</Btn>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 mb-3">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
          <input value={searchXe} onChange={e => setSearchXe(e.target.value)}
            placeholder="Tìm biển số, hãng, tên xe..."
            className="w-full pl-8 pr-3 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/40" />
        </div>
        {searchXe && <Btn variant="ghost" size="sm" onClick={() => setSearchXe("")}><X className="w-3 h-3" />Xóa</Btn>}
      </div>
      <FilterPills value={filterTrangThai} onChange={v => setFilterTrangThai(v)} options={XE_TRANG_THAI_FILTERS} />
      {loading ? <Spinner /> : (
        <div className="overflow-x-auto mt-2 px-2 -mx-2">
          <div className="min-w-[760px] space-y-1.5">
            <div className="grid grid-cols-[110px_120px_2fr_90px_120px_120px_80px] gap-x-4 items-center px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-900">
              {["Biển số", "Hãng xe", "Tên xe", "Loại", "Giá/ngày", "Trạng thái", "Thao tác"].map((h, i) => (
                <span key={i} className="text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wide whitespace-nowrap">{h}</span>
              ))}
            </div>
            {xeList.length === 0 ? (
              <div className="px-4 py-14 text-center text-gray-400 text-sm">
                <Bike className="w-8 h-8 mx-auto mb-2 opacity-20" />
                Không có xe nào
              </div>
            ) : xeList.map((x: any) => (
              <div key={x.id_xe} onClick={() => setLocation(`/admin/vehicles/${x.id_xe}`)}
                className="grid grid-cols-[110px_120px_2fr_90px_120px_120px_80px] gap-x-4 items-center px-4 py-3 rounded-xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 cursor-pointer transition-all duration-200 hover:border-[#E4EC04] hover:shadow-[0_0_14px_5px_rgba(228,236,4,0.2)] dark:hover:shadow-[0_0_14px_5px_rgba(228,236,4,0.13)]">
                <span className="text-xs font-bold text-primary whitespace-nowrap">{x.bien_so}</span>
                <span className="text-gray-600 dark:text-gray-400 text-sm truncate">{x.hang_xe || "—"}</span>
                <span className="font-medium text-gray-900 dark:text-white text-sm truncate">{x.ten_xe || "—"}</span>
                <span className="text-gray-600 dark:text-gray-400 text-sm">{XE_LOAI_LBL[x.loai_xe] || x.loai_xe || "—"}</span>
                <span className="font-medium text-gray-800 dark:text-gray-200 text-sm whitespace-nowrap">{fmtCurrency(Number(x.gia_thue || 0))}</span>
                <Badge status={x.trang_thai} />
                <div onClick={ev => ev.stopPropagation()}>
                  <Btn size="sm" variant={x.trang_thai === "ngung_hoat_dong" ? "secondary" : "danger"} onClick={() => handleToggle(x.id_xe, x.trang_thai)}>
                    {x.trang_thai === "ngung_hoat_dong" ? "Kích hoạt" : "Ngừng"}
                  </Btn>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Thêm Xe">
        <div className="grid grid-cols-2 gap-3">
          <FieldInput label="Biển số *" value={form.bien_so} onChange={v => setForm(p => ({ ...p, bien_so: v }))} required />
          <FieldInput label="Hãng xe *" value={form.hang_xe} onChange={v => setForm(p => ({ ...p, hang_xe: v }))} required />
          <FieldInput label="Tên xe *" value={form.ten_xe} onChange={v => setForm(p => ({ ...p, ten_xe: v }))} required />
          <FieldSelect label="Loại xe" value={form.loai_xe} onChange={v => setForm(p => ({ ...p, loai_xe: v }))} options={[{ value: "xe ga", label: "Xe ga" }, { value: "xe so", label: "Xe số" }, { value: "xe con tay", label: "Xe côn tay" }, { value: "xe dien", label: "Xe điện" }]} />
          <FieldInput label="Màu xe" value={form.mau_xe} onChange={v => setForm(p => ({ ...p, mau_xe: v }))} placeholder="Đen, Trắng..." />
          <FieldInput label="Năm sản xuất" value={form.nam_san_xuat} onChange={v => setForm(p => ({ ...p, nam_san_xuat: v }))} type="number" placeholder="2022" />
          <FieldInput label="Giá thuê/ngày (VNĐ) *" value={form.gia_thue} onChange={v => setForm(p => ({ ...p, gia_thue: v }))} type="number" required />
          <FieldInput label="ODO hiện tại (km)" value={form.odo_hien_tai} onChange={v => setForm(p => ({ ...p, odo_hien_tai: v }))} type="number" placeholder="5000" />
          <FieldInput label="Trọng lượng (kg)" value={form.trong_luong} onChange={v => setForm(p => ({ ...p, trong_luong: v }))} type="number" placeholder="110" />
          <FieldInput label="Dung tích xi lanh (cc)" value={form.dung_tich_cc} onChange={v => setForm(p => ({ ...p, dung_tich_cc: v }))} type="number" placeholder="125" />
          <div className="col-span-2">
            <FieldSelect label="Mục đích sử dụng" value={form.muc_dich} onChange={v => setForm(p => ({ ...p, muc_dich: v }))} options={MUC_DICH_OPTIONS} />
          </div>
          <div className="col-span-2">
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Mô tả</label>
            <textarea value={form.mo_ta} onChange={e => setForm(p => ({ ...p, mo_ta: e.target.value }))}
              placeholder="Mô tả xe..." rows={2}
              className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none" />
          </div>
          <div className="col-span-2">
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Giấy tờ xe (ảnh)</label>
            {form.giay_to_xe && (
              <div className="relative mb-2 inline-block">
                <img src={form.giay_to_xe} alt="Giấy tờ xe" className="h-24 w-auto rounded-lg border border-border object-cover" />
                <button onClick={() => setForm(p => ({ ...p, giay_to_xe: "" }))}
                  className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-xs hover:bg-red-600">
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}
            <label className={`flex items-center gap-2 cursor-pointer px-3 py-2 rounded-xl border border-dashed border-border hover:border-primary/50 text-sm text-muted-foreground w-fit ${uploadingDoc ? "opacity-50 pointer-events-none" : ""}`}>
              <ImagePlus className="w-4 h-4" />
              {uploadingDoc ? "Đang tải..." : "Chọn ảnh giấy tờ"}
              <input type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) handleDocUpload(f); e.target.value = ""; }} />
            </label>
          </div>
        </div>
        <div className="flex gap-2 mt-4 justify-end">
          <Btn variant="secondary" onClick={() => setShowAdd(false)}>Hủy</Btn>
          <Btn onClick={handleAdd}><Plus className="w-4 h-4" />Thêm</Btn>
        </div>
      </Modal>

      {/* BULK ADD MODAL */}
      <Modal open={showBulkAdd} onClose={() => setShowBulkAdd(false)} title="Thêm Xe Hàng Loạt">
        <p className="text-xs text-gray-500 mb-3">Điền thông tin từng xe. Các ô * là bắt buộc. Nhấn "+ Thêm dòng" để thêm xe tiếp theo.</p>
        <div className="space-y-4 max-h-[55vh] overflow-y-auto pr-1">
          {bulkRows.map((row, i) => (
            <div key={i} className="relative border dark:border-gray-700 rounded-xl p-3 bg-gray-50 dark:bg-gray-800/50">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-gray-500">Xe #{i + 1}</span>
                {bulkRows.length > 1 && (
                  <button onClick={() => setBulkRows(p => p.filter((_, j) => j !== i))}
                    className="text-red-400 hover:text-red-600 p-0.5 rounded"><X className="w-3.5 h-3.5" /></button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { key: "bien_so", label: "Biển số *", type: "text", placeholder: "51G1-12345" },
                  { key: "ten_xe", label: "Tên xe *", type: "text", placeholder: "Honda Wave" },
                  { key: "hang_xe", label: "Hãng xe *", type: "text", placeholder: "Honda" },
                  { key: "gia_thue", label: "Giá/ngày (VNĐ) *", type: "number", placeholder: "200000" },
                  { key: "mau_xe", label: "Màu xe", type: "text", placeholder: "Đen" },
                  { key: "nam_san_xuat", label: "Năm SX", type: "number", placeholder: "2022" },
                  { key: "odo_hien_tai", label: "ODO (km)", type: "number", placeholder: "5000" },
                  { key: "trong_luong", label: "Trọng lượng (kg)", type: "number", placeholder: "110" },
                  { key: "dung_tich_cc", label: "Dung tích (cc)", type: "number", placeholder: "125" },
                ].map(f => (
                  <div key={f.key}>
                    <label className="block text-[11px] text-gray-400 mb-0.5">{f.label}</label>
                    <input type={f.type} placeholder={f.placeholder} value={(row as any)[f.key]}
                      onChange={e => setBulkRows(p => p.map((r, j) => j === i ? { ...r, [f.key]: e.target.value } : r))}
                      className="w-full px-2 py-1.5 text-xs rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary/40" />
                  </div>
                ))}
                <div className="col-span-2">
                  <label className="block text-[11px] text-gray-400 mb-0.5">Loại xe</label>
                  <select value={row.loai_xe}
                    onChange={e => setBulkRows(p => p.map((r, j) => j === i ? { ...r, loai_xe: e.target.value } : r))}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary/40">
                    {[{ value: "xe ga", label: "Xe ga" }, { value: "xe so", label: "Xe số" }, { value: "xe con tay", label: "Xe côn tay" }, { value: "xe dien", label: "Xe điện" }].map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block text-[11px] text-gray-400 mb-0.5">Mục đích sử dụng</label>
                  <select value={row.muc_dich}
                    onChange={e => setBulkRows(p => p.map((r, j) => j === i ? { ...r, muc_dich: e.target.value } : r))}
                    className="w-full px-2 py-1.5 text-xs rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary/40">
                    {MUC_DICH_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </div>
              </div>
            </div>
          ))}
        </div>
        <button onClick={() => setBulkRows(p => [...p, EMPTY_XE_ROW()])}
          className="mt-3 flex items-center gap-1.5 text-xs text-primary hover:text-primary/80 font-medium">
          <Plus className="w-3.5 h-3.5" />Thêm dòng
        </button>
        <div className="flex gap-2 mt-4 justify-end">
          <Btn variant="secondary" onClick={() => setShowBulkAdd(false)}>Hủy</Btn>
          <Btn onClick={handleBulkAdd} disabled={bulkSaving || !bulkRows.some(r => r.bien_so && r.ten_xe && r.hang_xe && r.gia_thue)}>
            {bulkSaving ? <><Loader2 className="w-4 h-4 animate-spin" />Đang thêm...</> : <><Plus className="w-4 h-4" />Thêm {bulkRows.filter(r => r.bien_so && r.ten_xe && r.hang_xe && r.gia_thue).length} xe</>}
          </Btn>
        </div>
      </Modal>
    </div>
  );
}

// ===== PHU KIEN =====
const PK_TRANG_THAI_OPTS = [
  { value: "san_sang", label: "Sẵn sàng" },
  { value: "dang_thue", label: "Đang thuê" },
  { value: "khong_kha_dung", label: "Không khả dụng" },
];
const PK_EMPTY_FORM = { id_xe: "", ten_phu_kien: "", trang_thai: "san_sang", gia: "" };

