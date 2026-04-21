import { useState, useEffect } from "react";
import { useRoute, useLocation } from "wouter";
import AdminShell from "@/components/admin-shell";
import {
  ArrowLeft, Edit2, Trash2, Bike, Calendar, Package,
  ChevronLeft, ChevronRight, X, Save, Wrench, CheckCircle, Clock, AlertCircle, Ban,
  ImagePlus, FileText, Loader2, Eye, Star, Plus, Image, Database, Pencil, ExternalLink,
} from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");
const API = `${BASE}/api`;

function authFetch(path: string, method = "GET", body?: any) {
  const token = localStorage.getItem("token");
  return fetch(path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

function fmtCurrency(n: number) {
  return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(n);
}
function fmtDate(d: string | Date | null | undefined) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("vi-VN");
}

const XE_STATUS_MAP: Record<string, { label: string; cls: string }> = {
  san_sang:        { label: "Sẵn sàng",       cls: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300" },
  da_dat:          { label: "Đã đặt",          cls: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300" },
  dang_thue:       { label: "Đang thuê",       cls: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300" },
  dang_bao_tri:    { label: "Đang bảo trì",    cls: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300" },
  ngung_hoat_dong: { label: "Ngừng hoạt động", cls: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300" },
};

const LOAI_XE_OPTIONS = [
  { value: "xe ga",      label: "Xe ga"      },
  { value: "xe so",      label: "Xe số"      },
  { value: "xe con tay", label: "Xe côn tay" },
  { value: "xe dien",    label: "Xe điện"    },
];
const LOAI_XE_LABEL: Record<string, string> = { "xe ga": "Xe ga", "xe so": "Xe số", "xe con tay": "Xe côn tay", "xe dien": "Xe điện" };

const MUC_DICH_OPTIONS = [
  { value: "di_pho",   label: "Đi phố"   },
  { value: "di_phuot", label: "Đi phượt" },
  { value: "di_xa",    label: "Đi xa"    },
];
const MUC_DICH_LABEL: Record<string, string> = { di_pho: "Đi phố", di_phuot: "Đi phượt", di_xa: "Đi xa" };

const PK_STATUS_MAP: Record<string, { label: string; cls: string }> = {
  // trang_thai
  san_sang:        { label: "Sẵn sàng",        cls: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
  dang_thue:       { label: "Đang thuê",        cls: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" },
  khong_kha_dung:  { label: "Không khả dụng",   cls: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" },
  // tinh_trang
  tot:             { label: "Tốt",              cls: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
  binh_thuong:     { label: "Bình thường",      cls: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400" },
  hong:            { label: "Hỏng",             cls: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" },
  hu_hong:         { label: "Hư hỏng",          cls: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" },
};

function Badge({ status, map }: { status: string; map: Record<string, { label: string; cls: string }> }) {
  const s = map[status] || { label: status, cls: "bg-gray-100 text-gray-600" };
  return <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${s.cls}`}>{s.label}</span>;
}

function Spinner() {
  return (
    <div className="flex items-center justify-center h-40">
      <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
    </div>
  );
}

function Btn({ children, onClick, disabled, variant = "primary", size = "md", className = "" }: any) {
  const base = "inline-flex items-center gap-1.5 font-medium rounded-lg transition-all focus:outline-none disabled:opacity-50 cursor-pointer";
  const sizes: Record<string, string> = { sm: "px-2.5 py-1.5 text-xs", md: "px-4 py-2 text-sm" };
  const variants: Record<string, string> = {
    primary:   "bg-primary text-black hover:bg-primary/90",
    secondary: "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600",
    danger:    "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-900/50",
  };
  return (
    <button onClick={onClick} disabled={disabled} className={`${base} ${sizes[size]} ${variants[variant]} ${className}`}>
      {children}
    </button>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-xl p-4">
      <p className="text-xs text-gray-400 mb-1">{label}</p>
      {children}
    </div>
  );
}

// ===== INFO TAB =====
function InfoTab({ xe, onEdit, onUpdate }: { xe: any; onEdit: () => void; onUpdate: (d: any) => void }) {
  const [uploading, setUploading] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleDocUpload = async (file: File) => {
    setUploading(true);
    const fd = new FormData(); fd.append("file", file);
    const token = localStorage.getItem("token");
    const r = await fetch(`${API}/upload/image`, { method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : {}, body: fd });
    const d = await r.json();
    if (d.url) {
      setSaving(true);
      await authFetch(`${API}/xe/${xe.id_xe}`, "PUT", { giay_to_xe: d.url });
      onUpdate({ ...xe, giay_to_xe: d.url });
      setSaving(false);
    }
    setUploading(false);
  };

  const handleDocDelete = async () => {
    setSaving(true);
    await authFetch(`${API}/xe/${xe.id_xe}`, "PUT", { giay_to_xe: null });
    onUpdate({ ...xe, giay_to_xe: null });
    setSaving(false); setConfirmDel(false);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label="Biển số"><p className="text-sm font-medium">{xe.bien_so}</p></Field>
        <Field label="Tên xe"><p className="text-sm font-medium">{xe.ten_xe}</p></Field>
        <Field label="Hãng xe"><p className="text-sm font-medium">{xe.hang_xe}</p></Field>
        <Field label="Màu xe"><p className="text-sm font-medium">{xe.mau_xe || "—"}</p></Field>
        <Field label="Năm sản xuất"><p className="text-sm font-medium">{xe.nam_san_xuat || "—"}</p></Field>
        <Field label="Loại xe"><p className="text-sm font-medium">{LOAI_XE_LABEL[xe.loai_xe] || xe.loai_xe || "—"}</p></Field>
        <Field label="Giá thuê/ngày"><p className="text-sm font-medium">{fmtCurrency(Number(xe.gia_thue || 0))}</p></Field>
        <Field label="Trạng thái"><Badge status={xe.trang_thai} map={XE_STATUS_MAP} /></Field>
        <Field label="ODO hiện tại"><p className="text-sm font-medium">{xe.odo_hien_tai != null ? `${Number(xe.odo_hien_tai).toLocaleString()} km` : "—"}</p></Field>
        <Field label="Trọng lượng"><p className="text-sm font-medium">{xe.trong_luong != null ? `${xe.trong_luong} kg` : "—"}</p></Field>
        <Field label="Dung tích xi lanh"><p className="text-sm font-medium">{xe.dung_tich_cc != null ? `${xe.dung_tich_cc} cc` : "—"}</p></Field>
        <Field label="Mục đích sử dụng"><p className="text-sm font-medium">{MUC_DICH_LABEL[xe.muc_dich] || xe.muc_dich || "—"}</p></Field>
        {xe.mo_ta && (
          <div className="md:col-span-2">
            <Field label="Mô tả"><p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-line">{xe.mo_ta}</p></Field>
          </div>
        )}
        {xe.anh_chinh && (
          <div className="md:col-span-2">
            <Field label="Ảnh xe">
              <img src={xe.anh_chinh} alt={xe.ten_xe} className="h-48 w-auto rounded-lg object-cover mt-1" />
            </Field>
          </div>
        )}
        <div className="md:col-span-2">
          <div className="bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs text-gray-400 flex items-center gap-1.5"><FileText className="w-3.5 h-3.5" />Ảnh giấy tờ xe</p>
              <label className={`inline-flex items-center gap-1.5 cursor-pointer px-3 py-1.5 text-xs font-medium rounded-lg bg-primary text-black hover:bg-primary/90 transition-colors ${(uploading || saving) ? "opacity-50 pointer-events-none" : ""}`}>
                {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImagePlus className="w-3.5 h-3.5" />}
                {uploading ? "Đang tải..." : xe.giay_to_xe ? "Thay ảnh" : "Tải lên"}
                <input type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) handleDocUpload(f); e.target.value = ""; }} />
              </label>
            </div>
            {xe.giay_to_xe ? (
              <div className="space-y-2">
                <img src={xe.giay_to_xe} alt="Giấy tờ" className="max-w-xs h-auto rounded-lg border dark:border-gray-600 object-contain" />
                <div className="flex items-center gap-2">
                  <a href={xe.giay_to_xe} target="_blank" rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline">
                    <Eye className="w-3 h-3" />Xem toàn màn hình
                  </a>
                  {!confirmDel ? (
                    <button onClick={() => setConfirmDel(true)} className="inline-flex items-center gap-1 text-xs text-red-500 hover:text-red-700"><X className="w-3 h-3" />Xóa</button>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-gray-500">Xác nhận?</span>
                      <button onClick={handleDocDelete} disabled={saving} className="text-xs px-2 py-0.5 bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50">Xóa</button>
                      <button onClick={() => setConfirmDel(false)} className="text-xs px-2 py-0.5 bg-gray-200 dark:bg-gray-600 rounded">Hủy</button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-400">Chưa có ảnh giấy tờ</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ===== EDIT MODE =====
function EditTab({ xe, onSave, onCancel }: { xe: any; onSave: (updated: any) => void; onCancel: () => void }) {
  const [form, setForm] = useState({
    bien_so: xe.bien_so || "",
    ten_xe: xe.ten_xe || "",
    hang_xe: xe.hang_xe || "",
    mau_xe: xe.mau_xe || "",
    nam_san_xuat: xe.nam_san_xuat?.toString() || "",
    loai_xe: xe.loai_xe || "xe ga",
    gia_thue: xe.gia_thue?.toString() || "",
    mo_ta: xe.mo_ta || "",
    trang_thai: xe.trang_thai || "san_sang",
    giay_to_xe: xe.giay_to_xe || "",
    odo_hien_tai: xe.odo_hien_tai?.toString() || "",
    trong_luong: xe.trong_luong?.toString() || "",
    muc_dich: xe.muc_dich || "di_pho",
    dung_tich_cc: xe.dung_tich_cc?.toString() || "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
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

  const inp = "w-full bg-gray-50 dark:bg-gray-700 border dark:border-gray-600 rounded-lg px-3 py-2 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50";
  const lbl = "block text-xs text-gray-400 mb-1";

  const set = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }));

  const handleSave = async () => {
    if (!form.bien_so || !form.ten_xe || !form.hang_xe || !form.gia_thue) {
      setError("Vui lòng điền đầy đủ thông tin bắt buộc (*)"); return;
    }
    setSaving(true);
    try {
      const body = {
        bien_so: form.bien_so,
        ten_xe: form.ten_xe,
        hang_xe: form.hang_xe,
        mau_xe: form.mau_xe || null,
        nam_san_xuat: form.nam_san_xuat ? parseInt(form.nam_san_xuat) : null,
        loai_xe: form.loai_xe,
        gia_thue: parseFloat(form.gia_thue),
        mo_ta: form.mo_ta || null,
        trang_thai: form.trang_thai,
        giay_to_xe: form.giay_to_xe || null,
        odo_hien_tai: form.odo_hien_tai ? parseInt(form.odo_hien_tai) : null,
        trong_luong: form.trong_luong ? parseInt(form.trong_luong) : null,
        muc_dich: form.muc_dich || null,
        dung_tich_cc: form.dung_tich_cc ? parseInt(form.dung_tich_cc) : null,
      };
      const r = await authFetch(`${API}/xe/${xe.id_xe}`, "PUT", body);
      const updated = await r.json();
      if (updated.error) { setError(updated.message || "Lỗi lưu dữ liệu"); setSaving(false); return; }
      onSave(updated);
    } catch {
      setError("Lỗi kết nối, thử lại sau");
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {error && <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm px-4 py-3 rounded-xl">{error}</div>}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className={lbl}>Biển số *</label>
          <input className={inp} value={form.bien_so} onChange={e => set("bien_so", e.target.value)} placeholder="51A-12345" />
        </div>
        <div>
          <label className={lbl}>Tên xe *</label>
          <input className={inp} value={form.ten_xe} onChange={e => set("ten_xe", e.target.value)} placeholder="Honda Wave" />
        </div>
        <div>
          <label className={lbl}>Hãng xe *</label>
          <input className={inp} value={form.hang_xe} onChange={e => set("hang_xe", e.target.value)} placeholder="Honda" />
        </div>
        <div>
          <label className={lbl}>Màu xe</label>
          <input className={inp} value={form.mau_xe} onChange={e => set("mau_xe", e.target.value)} placeholder="Đen, Trắng, Đỏ..." />
        </div>
        <div>
          <label className={lbl}>Năm sản xuất</label>
          <input className={inp} type="number" value={form.nam_san_xuat} onChange={e => set("nam_san_xuat", e.target.value)} placeholder="2022" />
        </div>
        <div>
          <label className={lbl}>Loại xe</label>
          <select className={inp} value={form.loai_xe} onChange={e => set("loai_xe", e.target.value)}>
            {LOAI_XE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        <div>
          <label className={lbl}>Giá thuê/ngày (VNĐ) *</label>
          <input className={inp} type="number" value={form.gia_thue} onChange={e => set("gia_thue", e.target.value)} placeholder="200000" />
        </div>
        <div>
          <label className={lbl}>Trạng thái</label>
          <select className={inp} value={form.trang_thai} onChange={e => set("trang_thai", e.target.value)}>
            {Object.entries(XE_STATUS_MAP).map(([v, { label }]) => <option key={v} value={v}>{label}</option>)}
          </select>
        </div>
        <div>
          <label className={lbl}>ODO hiện tại (km)</label>
          <input className={inp} type="number" value={form.odo_hien_tai} onChange={e => set("odo_hien_tai", e.target.value)} placeholder="5000" />
        </div>
        <div>
          <label className={lbl}>Trọng lượng (kg)</label>
          <input className={inp} type="number" value={form.trong_luong} onChange={e => set("trong_luong", e.target.value)} placeholder="110" />
        </div>
        <div>
          <label className={lbl}>Dung tích xi lanh (cc)</label>
          <input className={inp} type="number" value={form.dung_tich_cc} onChange={e => set("dung_tich_cc", e.target.value)} placeholder="125" />
        </div>
        <div>
          <label className={lbl}>Mục đích sử dụng</label>
          <select className={inp} value={form.muc_dich} onChange={e => set("muc_dich", e.target.value)}>
            {MUC_DICH_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        <div className="md:col-span-2">
          <label className={lbl}>Mô tả</label>
          <textarea className={`${inp} h-28 resize-none`} value={form.mo_ta} onChange={e => set("mo_ta", e.target.value)} placeholder="Mô tả xe..." />
        </div>
        <div className="md:col-span-2">
          <label className={lbl}>Ảnh giấy tờ xe</label>
          {form.giay_to_xe ? (
            <div className="flex items-start gap-3">
              <img src={form.giay_to_xe} alt="Giấy tờ xe" className="h-32 w-auto rounded-lg border dark:border-gray-600 object-cover" />
              <div className="flex flex-col gap-2 mt-1">
                <label className={`inline-flex items-center gap-1.5 cursor-pointer px-3 py-1.5 text-xs font-medium rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors ${uploadingDoc ? "opacity-50 pointer-events-none" : ""}`}>
                  {uploadingDoc ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImagePlus className="w-3.5 h-3.5" />}
                  {uploadingDoc ? "Đang tải..." : "Thay ảnh"}
                  <input type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) handleDocUpload(f); e.target.value = ""; }} />
                </label>
                <button onClick={() => set("giay_to_xe", "")}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors">
                  <X className="w-3.5 h-3.5" />Xóa ảnh
                </button>
              </div>
            </div>
          ) : (
            <label className={`inline-flex items-center gap-2 cursor-pointer px-3 py-2 rounded-lg border border-dashed dark:border-gray-600 hover:border-primary/50 text-sm text-gray-400 transition-colors ${uploadingDoc ? "opacity-50 pointer-events-none" : ""}`}>
              {uploadingDoc ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImagePlus className="w-4 h-4" />}
              {uploadingDoc ? "Đang tải lên..." : "Tải ảnh giấy tờ xe"}
              <input type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) handleDocUpload(f); e.target.value = ""; }} />
            </label>
          )}
        </div>
      </div>
      <div className="flex gap-2 pt-2">
        <Btn onClick={handleSave} disabled={saving}>
          <Save className="w-4 h-4" />{saving ? "Đang lưu..." : "Lưu"}
        </Btn>
        <Btn variant="secondary" onClick={onCancel} disabled={saving}>Hủy</Btn>
      </div>
    </div>
  );
}

// ===== CALENDAR TAB =====
const DAYS_VI   = ["CN","T2","T3","T4","T5","T6","T7"];
const MONTHS_VI = ["Tháng 1","Tháng 2","Tháng 3","Tháng 4","Tháng 5","Tháng 6","Tháng 7","Tháng 8","Tháng 9","Tháng 10","Tháng 11","Tháng 12"];

type EventType = "booking_reserved" | "booking_wait" | "booking_active" | "maintenance";

interface CalEvent {
  start: string;   // YYYY-MM-DD local
  end: string;     // YYYY-MM-DD local
  type: EventType;
  label: string;
  ma_don?: string;
  ten_khach?: string;
  sdt?: string;
}

// Convert any date value to local YYYY-MM-DD string (avoids UTC timezone shift)
function toLocalDate(d: string | Date | null | undefined): string {
  if (!d) return "";
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return "";
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
}

function cellDate(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function bookingEventType(trang_thai: string): EventType {
  if (trang_thai === "dang_thue") return "booking_active";
  if (trang_thai === "cho_nhan_xe") return "booking_wait";
  return "booking_reserved"; // cho_xac_nhan, cho_ky_hop_dong
}

function buildEvents(calData: any): CalEvent[] {
  if (!calData) return [];
  const events: CalEvent[] = [];

  for (const b of calData.bookings || []) {
    const start = toLocalDate(b.ngay_thue);
    const end   = toLocalDate(b.ngay_tra);
    if (!start || !end) continue;
    events.push({
      start, end,
      type: bookingEventType(b.trang_thai),
      label: b.ten_khach || b.ma_don || "Đặt xe",
      ma_don: b.ma_don,
      ten_khach: b.ten_khach,
      sdt: b.sdt_khach,
    });
  }

  for (const m of calData.maintenance || []) {
    const start = toLocalDate(m.ngay_bat_dau);
    if (!start) continue;
    const endDt = m.ngay_ket_thuc ? new Date(m.ngay_ket_thuc) : new Date(m.ngay_bat_dau);
    const maBaoTri = `BT${String(m.id_baotri).padStart(5, "0")}`;
    events.push({ start, end: toLocalDate(endDt), type: "maintenance", label: m.loai_bao_tri || "Bảo trì", ma_don: maBaoTri });
  }

  return events;
}

// Pure string comparison — no timezone issues


const EVENT_LABEL: Record<EventType, string> = {
  booking_reserved: "Đã đặt", booking_wait: "Chờ nhận xe", booking_active: "Đang thuê", maintenance: "Bảo trì",
};

const GANTT_BAR: Record<EventType, string> = {
  booking_reserved: "bg-purple-500",
  booking_wait:     "bg-yellow-500",
  booking_active:   "bg-blue-500",
  maintenance:      "bg-gray-400",
};

function CalendarTab({ id }: { id: number }) {
  const today = new Date();
  const todayStr = toLocalDate(today);
  const [year, setYear]   = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [calData, setCalData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    authFetch(`${API}/xe/${id}/calendar`)
      .then(r => r.json())
      .then(d => { setCalData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, [id]);

  const events = buildEvents(calData);

  const prevMonth = () => { if (month === 0) { setYear(y => y - 1); setMonth(11); } else setMonth(m => m - 1); };
  const nextMonth = () => { if (month === 11) { setYear(y => y + 1); setMonth(0); } else setMonth(m => m + 1); };

  // Build week rows
  const firstDay    = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const allCells: (string | null)[] = [];
  for (let i = 0; i < firstDay; i++) allCells.push(null);
  for (let d = 1; d <= daysInMonth; d++) allCells.push(cellDate(year, month, d));
  while (allCells.length % 7 !== 0) allCells.push(null);
  const weeks: (string | null)[][] = [];
  for (let i = 0; i < allCells.length; i += 7) weeks.push(allCells.slice(i, i + 7));

  type BarSeg = { startCol: number; endCol: number; event: CalEvent; isFirst: boolean; isLast: boolean };

  const weekBars: BarSeg[][] = weeks.map(week => {
    const firstNonNull = week.findIndex(c => c !== null);
    if (firstNonNull === -1) return [];
    const lastNonNull = (() => { for (let c = 6; c >= 0; c--) if (week[c] !== null) return c; return 6; })();
    const weekStart = week[firstNonNull]!;
    const weekEnd   = week[lastNonNull]!;

    const segs: BarSeg[] = [];
    for (const ev of events) {
      if (ev.end < weekStart || ev.start > weekEnd) continue;

      const startCol = ev.start <= weekStart
        ? firstNonNull
        : (() => { for (let c = 0; c < 7; c++) if (week[c] !== null && week[c]! >= ev.start) return c; return firstNonNull; })();

      const endCol = ev.end >= weekEnd
        ? lastNonNull
        : (() => { for (let c = 6; c >= 0; c--) if (week[c] !== null && week[c]! <= ev.end) return c; return lastNonNull; })();

      segs.push({ startCol, endCol, event: ev, isFirst: ev.start >= weekStart, isLast: ev.end <= weekEnd });
    }
    return segs;
  });

  if (loading) return <Spinner />;

  return (
    <div className="space-y-3">
      {/* Legend */}
      <div className="flex items-center gap-4 flex-wrap">
        {(["booking_reserved","booking_wait","booking_active","maintenance"] as EventType[]).map(t => (
          <div key={t} className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
            <span className={`w-4 h-2 rounded-sm ${GANTT_BAR[t]} opacity-80`} />
            {EVENT_LABEL[t]}
          </div>
        ))}
      </div>

      <div className="bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-xl overflow-hidden">
        {/* Month nav */}
        <div className="flex items-center justify-between px-4 py-3 border-b dark:border-gray-700">
          <button onClick={prevMonth} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 hover:text-primary transition-colors">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="font-semibold text-sm">{MONTHS_VI[month]} {year}</span>
          <button onClick={nextMonth} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 hover:text-primary transition-colors">
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Day-of-week header */}
        <div className="grid grid-cols-7 bg-gray-50 dark:bg-gray-900/50 border-b dark:border-gray-700">
          {DAYS_VI.map(d => (
            <div key={d} className="text-center text-xs font-semibold text-gray-400 py-2">{d}</div>
          ))}
        </div>

        {/* Week rows with Gantt bars */}
        {weeks.map((week, wi) => {
          const bars = weekBars[wi];
          return (
            <div key={wi} className="border-b dark:border-gray-700/50 last:border-b-0">
              {/* Day numbers */}
              <div className="grid grid-cols-7 divide-x dark:divide-gray-700/30">
                {week.map((dayStr, ci) => {
                  if (!dayStr) return <div key={ci} className="h-7 bg-gray-50/50 dark:bg-gray-900/20" />;
                  const day = parseInt(dayStr.split("-")[2]);
                  const isTdy = dayStr === todayStr;
                  return (
                    <div key={ci} className="h-7 flex items-center justify-end pr-2">
                      <span className={`text-xs font-medium w-5 h-5 flex items-center justify-center rounded-full
                        ${isTdy ? "bg-primary text-black font-bold" : "text-gray-500 dark:text-gray-400"}`}>
                        {day}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Gantt bars */}
              {bars.length > 0 && (
                <div className="pb-1.5 pt-0.5 space-y-0.5">
                  {bars.map((seg, si) => {
                    const leftPct  = (seg.startCol / 7) * 100;
                    const widthPct = ((seg.endCol - seg.startCol + 1) / 7) * 100;
                    const ev = seg.event;
                    const label = [
                      ev.ma_don,
                      ev.ten_khach,
                      ev.sdt,
                      `${ev.start.split("-").reverse().join("/")} → ${ev.end.split("-").reverse().join("/")}`,
                    ].filter(Boolean).join("  ·  ");
                    return (
                      <div key={si} className="relative h-5">
                        <div
                          className={`absolute top-0 bottom-0 ${GANTT_BAR[ev.type]} flex items-center overflow-hidden
                            ${seg.isFirst ? "rounded-l-full pl-2.5" : "pl-1.5"}
                            ${seg.isLast  ? "rounded-r-full pr-2.5" : "pr-0"}`}
                          style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                        >
                          <span className="text-[10px] font-medium text-white whitespace-nowrap overflow-hidden text-ellipsis">
                            {label}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ===== PHU KIEN TAB =====
function AccessoryPopup({ item, onClose }: { item: any; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl max-w-sm w-full p-6" onClick={e => e.stopPropagation()}>
        <div className="flex items-start justify-between mb-5">
          <div>
            <h2 className="text-base font-bold text-gray-900 dark:text-white">{item.ten_phu_kien}</h2>
            <p className="text-xs text-gray-400 mt-0.5">Phụ kiện #PK{String(item.id_phukien).padStart(4,"0")}</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="space-y-3">
          <div className="flex justify-between items-center py-2 border-b dark:border-gray-700">
            <span className="text-sm text-gray-500">Trạng thái</span>
            {item.trang_thai
              ? <Badge status={item.trang_thai} map={PK_STATUS_MAP} />
              : <span className="text-sm text-gray-400">—</span>}
          </div>
          {item.mo_ta && (
            <div className="py-2">
              <p className="text-xs text-gray-400 mb-1">Mô tả</p>
              <p className="text-sm text-gray-700 dark:text-gray-300">{item.mo_ta}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const EMPTY_PK = () => ({ ten_phu_kien: "", trang_thai: "san_sang" });

function PhuKienImagesModal({ pk, id_xe, onClose }: { pk: any; id_xe: number; onClose: () => void }) {
  const [images, setImages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [previews, setPreviews] = useState<string[]>([]);
  const [uploadedUrls, setUploadedUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [showUpload, setShowUpload] = useState(false);

  const loadImages = async () => {
    setLoading(true);
    const token = localStorage.getItem("token");
    const r = await fetch(`${API}/phukien/${pk.id_phukien}/hinhanh`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    const d = await r.json();
    setImages(d.data || []);
    setLoading(false);
  };

  useEffect(() => { loadImages(); }, [pk.id_phukien]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setPreviews(files.map(f => URL.createObjectURL(f)));
    setUploadedUrls([]); setUploadError(""); setUploading(true);
    try {
      const form = new FormData();
      files.forEach(f => form.append("images", f));
      const token = localStorage.getItem("token");
      const r = await fetch(`${API}/upload/images`, { method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : {}, body: form });
      const d = await r.json();
      if (d.urls?.length) setUploadedUrls(d.urls);
      else setUploadError("Upload thất bại, thử lại.");
    } catch { setUploadError("Lỗi kết nối khi upload."); }
    finally { setUploading(false); }
  };

  const addImages = async () => {
    if (!uploadedUrls.length) return;
    const token = localStorage.getItem("token");
    await Promise.all(uploadedUrls.map(url =>
      fetch(`${API}/phukien/${pk.id_phukien}/hinhanh`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) } as HeadersInit,
        body: JSON.stringify({ url, la_anh_chinh: false, id_xe }),
      })
    ));
    setPreviews([]); setUploadedUrls([]); setShowUpload(false); loadImages();
  };

  const deleteImage = async (id_anh: number) => {
    const token = localStorage.getItem("token");
    await fetch(`${API}/phukien/${pk.id_phukien}/hinhanh/${id_anh}`, { method: "DELETE", headers: token ? { Authorization: `Bearer ${token}` } : {} });
    setImages(p => p.filter(i => i.id_anh !== id_anh));
  };

  const setMainImage = async (id_anh: number) => {
    const token = localStorage.getItem("token");
    await fetch(`${API}/phukien/${pk.id_phukien}/hinhanh/${id_anh}/anh-chinh`, { method: "PUT", headers: token ? { Authorization: `Bearer ${token}` } : {} });
    loadImages();
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white">Hình ảnh phụ kiện</h3>
              <p className="text-xs text-gray-400 mt-0.5">{pk.ten_phu_kien} · #PK{String(pk.id_phukien).padStart(4,"0")}</p>
            </div>
            <button onClick={onClose} className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"><X className="w-4 h-4" /></button>
          </div>
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm text-gray-500">{loading ? "..." : `${images.length} hình ảnh`}</p>
            <Btn size="sm" onClick={() => { setPreviews([]); setUploadedUrls([]); setShowUpload(true); }}>
              <ImagePlus className="w-3.5 h-3.5" />Thêm ảnh
            </Btn>
          </div>
          {loading ? <Spinner /> : images.length === 0 ? (
            <div className="flex items-center justify-center h-40 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl text-gray-400 text-sm">Chưa có hình ảnh nào</div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {images.map(img => (
                <div key={img.id_anh} className="relative group rounded-xl overflow-hidden border dark:border-gray-700 aspect-square bg-gray-100 dark:bg-gray-700">
                  <img src={img.url} alt="" className="w-full h-full object-cover" onError={e => { (e.target as HTMLImageElement).src = "https://placehold.co/200x200?text=No+Image"; }} />
                  {img.la_anh_chinh && (
                    <div className="absolute top-1.5 left-1.5 bg-yellow-400 text-yellow-900 text-xs px-1.5 py-0.5 rounded-full flex items-center gap-0.5 font-medium">
                      <Star className="w-2.5 h-2.5 fill-current" />Chính
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    {!img.la_anh_chinh && (
                      <button onClick={() => setMainImage(img.id_anh)} className="bg-yellow-400 text-yellow-900 rounded-lg p-2" title="Đặt làm ảnh chính"><Star className="w-4 h-4" /></button>
                    )}
                    <button onClick={() => deleteImage(img.id_anh)} className="bg-red-500 text-white rounded-lg p-2" title="Xóa"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      {showUpload && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => setShowUpload(false)}>
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl max-w-md w-full p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold">Thêm Hình Ảnh Phụ Kiện</h3>
              <button onClick={() => setShowUpload(false)} className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"><X className="w-4 h-4" /></button>
            </div>
            <label className="flex flex-col items-center justify-center w-full h-28 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl cursor-pointer hover:border-primary transition-colors bg-gray-50 dark:bg-gray-700/50">
              <input type="file" accept="image/*" multiple className="hidden" onChange={handleFileChange} disabled={uploading} />
              {uploading ? (
                <div className="flex flex-col items-center gap-2 text-gray-400">
                  <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                  <span className="text-xs">Đang tải lên...</span>
                </div>
              ) : previews.length > 0 ? (
                <span className="text-xs text-primary font-medium">Nhấn để chọn lại</span>
              ) : (
                <div className="flex flex-col items-center gap-1.5 text-gray-400">
                  <ImagePlus className="w-8 h-8 opacity-40" />
                  <span className="text-xs font-medium">Nhấn để chọn nhiều ảnh</span>
                  <span className="text-[10px] opacity-60">JPG, PNG, WEBP · Tối đa 10 ảnh</span>
                </div>
              )}
            </label>
            {uploadError && <p className="text-xs text-red-500 mt-1.5">{uploadError}</p>}
            {previews.length > 0 && (
              <div className="mt-3 grid grid-cols-4 gap-1.5 max-h-40 overflow-y-auto">
                {previews.map((src, i) => (
                  <div key={i} className="aspect-square rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-700">
                    <img src={src} alt="" className="w-full h-full object-cover" />
                  </div>
                ))}
              </div>
            )}
            <div className="flex gap-2 mt-4 justify-end">
              <Btn variant="secondary" onClick={() => setShowUpload(false)}>Hủy</Btn>
              <Btn onClick={addImages} disabled={!uploadedUrls.length || uploading}>
                <Plus className="w-4 h-4" />{uploadedUrls.length > 1 ? `Thêm ${uploadedUrls.length} ảnh` : "Thêm ảnh"}
              </Btn>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function AccessoriesTab({ id }: { id: number }) {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [pkRows, setPkRows] = useState([EMPTY_PK()]);
  const [saving, setSaving] = useState(false);
  const [selectedPkImages, setSelectedPkImages] = useState<any | null>(null);

  const load = () => {
    setLoading(true);
    authFetch(`${API}/phukien/by-xe/${id}`)
      .then(r => r.json())
      .then(d => { setItems(d.phu_kien || []); setLoading(false); })
      .catch(() => setLoading(false));
  };

  useEffect(() => { load(); }, [id]);

  const handleBulkAdd = async () => {
    setSaving(true);
    const validRows = pkRows.filter(r => r.ten_phu_kien.trim());
    await Promise.all(validRows.map(r => authFetch(`${API}/phukien`, "POST", {
      id_xe: id, ten_phu_kien: r.ten_phu_kien.trim(), trang_thai: r.trang_thai,
    })));
    setSaving(false); setShowAdd(false); setPkRows([EMPTY_PK()]); load();
  };

  const handleDelete = async (id_phukien: number) => {
    await authFetch(`${API}/phukien/${id_phukien}`, "DELETE");
    setItems(p => p.filter(pk => pk.id_phukien !== id_phukien));
  };

  const PK_TRANG_THAI_OPTS = [
    { value: "san_sang", label: "Sẵn sàng" },
    { value: "dang_thue", label: "Đang thuê" },
    { value: "khong_kha_dung", label: "Không khả dụng" },
  ];

  if (loading) return <Spinner />;

  return (
    <div className="space-y-3">
      {selectedPkImages && (
        <PhuKienImagesModal pk={selectedPkImages} id_xe={id} onClose={() => setSelectedPkImages(null)} />
      )}
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{items.length} phụ kiện</p>
        <Btn size="sm" onClick={() => { setPkRows([EMPTY_PK()]); setShowAdd(true); }}>
          <Plus className="w-3.5 h-3.5" />Thêm phụ kiện
        </Btn>
      </div>
      {items.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <Package className="w-10 h-10 mx-auto mb-3 opacity-40" />
          <p className="text-sm">Xe chưa có phụ kiện nào</p>
        </div>
      ) : (
        <div className="space-y-2">
          {items.map(pk => (
            <div key={pk.id_phukien} className="flex items-center justify-between bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-xl px-4 py-3 gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-gray-900 dark:text-white">{pk.ten_phu_kien}</p>
                <p className="text-xs text-gray-400 mt-0.5">#PK{String(pk.id_phukien).padStart(4,"0")}</p>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {pk.tinh_trang && <Badge status={pk.tinh_trang} map={PK_STATUS_MAP} />}
                {pk.trang_thai && <Badge status={pk.trang_thai} map={PK_STATUS_MAP} />}
                <button
                  onClick={() => setSelectedPkImages(pk)}
                  className="flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:border-primary hover:text-primary transition-colors"
                  title="Quản lý hình ảnh phụ kiện"
                >
                  <Image className="w-3.5 h-3.5" />Hình ảnh
                </button>
                <button
                  onClick={() => handleDelete(pk.id_phukien)}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                  title="Xóa phụ kiện"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => setShowAdd(false)}>
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl max-w-md w-full p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold">Thêm phụ kiện</h3>
              <button onClick={() => setShowAdd(false)} className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"><X className="w-4 h-4" /></button>
            </div>
            <p className="text-xs text-gray-500 mb-3">Có thể thêm nhiều phụ kiện cùng lúc.</p>
            <div className="space-y-3 max-h-72 overflow-y-auto">
              {pkRows.map((row, i) => (
                <div key={i} className="flex gap-2 items-start">
                  <div className="flex-1 space-y-1.5">
                    <input placeholder={`Tên phụ kiện ${i + 1}`} value={row.ten_phu_kien}
                      onChange={e => setPkRows(p => p.map((r, j) => j === i ? { ...r, ten_phu_kien: e.target.value } : r))}
                      className="w-full px-3 py-2 text-sm rounded-lg border dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/40" />
                    <select value={row.trang_thai}
                      onChange={e => setPkRows(p => p.map((r, j) => j === i ? { ...r, trang_thai: e.target.value } : r))}
                      className="w-full px-3 py-1.5 text-xs rounded-lg border dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none">
                      {PK_TRANG_THAI_OPTS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  </div>
                  {pkRows.length > 1 && (
                    <button onClick={() => setPkRows(p => p.filter((_, j) => j !== i))} className="mt-2 text-red-400 hover:text-red-600 p-1"><X className="w-3.5 h-3.5" /></button>
                  )}
                </div>
              ))}
            </div>
            <button onClick={() => setPkRows(p => [...p, EMPTY_PK()])}
              className="mt-3 flex items-center gap-1.5 text-xs text-primary hover:text-primary/80 font-medium">
              <Plus className="w-3.5 h-3.5" />Thêm dòng
            </button>
            <div className="flex gap-2 mt-4 justify-end">
              <Btn variant="secondary" onClick={() => setShowAdd(false)}>Hủy</Btn>
              <Btn onClick={handleBulkAdd} disabled={saving || !pkRows.some(r => r.ten_phu_kien.trim())}>
                {saving ? <><Loader2 className="w-3.5 h-3.5 animate-spin" />Đang thêm...</> : <><Plus className="w-3.5 h-3.5" />Thêm {pkRows.filter(r => r.ten_phu_kien.trim()).length} phụ kiện</>}
              </Btn>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ===== IMAGES TAB =====
function ImagesTab({ id }: { id: number }) {
  const [images, setImages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [previews, setPreviews] = useState<string[]>([]);
  const [uploadedUrls, setUploadedUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const loadImages = async () => {
    setLoading(true);
    const token = localStorage.getItem("token");
    const r = await fetch(`${API}/xe/${id}/hinhanh`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    const d = await r.json();
    setImages(d.data || []); setLoading(false);
  };

  useEffect(() => { loadImages(); }, [id]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setPreviews(files.map(f => URL.createObjectURL(f)));
    setUploadedUrls([]); setUploadError(""); setUploading(true);
    try {
      const form = new FormData();
      files.forEach(f => form.append("images", f));
      const token = localStorage.getItem("token");
      const r = await fetch(`${API}/upload/images`, { method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : {}, body: form });
      const d = await r.json();
      if (d.urls?.length) setUploadedUrls(d.urls);
      else setUploadError("Upload thất bại, thử lại.");
    } catch { setUploadError("Lỗi kết nối khi upload."); }
    finally { setUploading(false); }
  };

  const addImages = async () => {
    if (!uploadedUrls.length) return;
    const token = localStorage.getItem("token");
    await Promise.all(uploadedUrls.map(url =>
      fetch(`${API}/xe/${id}/hinhanh`, { method: "POST", headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) } as HeadersInit, body: JSON.stringify({ url, la_anh_chinh: false }) })
    ));
    setPreviews([]); setUploadedUrls([]); setShowAdd(false); loadImages();
  };

  const deleteImage = async (id_anh: number) => {
    const token = localStorage.getItem("token");
    await fetch(`${API}/xe/${id}/hinhanh/${id_anh}`, { method: "DELETE", headers: token ? { Authorization: `Bearer ${token}` } : {} });
    setImages(p => p.filter(i => i.id_anh !== id_anh));
  };

  const setMainImage = async (id_anh: number) => {
    const token = localStorage.getItem("token");
    await fetch(`${API}/xe/${id}/hinhanh/${id_anh}/anh-chinh`, { method: "PUT", headers: token ? { Authorization: `Bearer ${token}` } : {} });
    loadImages();
  };

  if (loading) return <Spinner />;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{images.length} hình ảnh</p>
        <Btn size="sm" onClick={() => { setPreviews([]); setUploadedUrls([]); setShowAdd(true); }}>
          <ImagePlus className="w-3.5 h-3.5" />Thêm ảnh
        </Btn>
      </div>
      {images.length === 0 ? (
        <div className="flex items-center justify-center h-40 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl text-gray-400 text-sm">Chưa có hình ảnh nào</div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {images.map(img => (
            <div key={img.id_anh} className="relative group rounded-xl overflow-hidden border dark:border-gray-700 aspect-square bg-gray-100 dark:bg-gray-700">
              <img src={img.url} alt="" className="w-full h-full object-cover" onError={e => { (e.target as HTMLImageElement).src = "https://placehold.co/200x200?text=No+Image"; }} />
              {img.la_anh_chinh && (
                <div className="absolute top-1.5 left-1.5 bg-yellow-400 text-yellow-900 text-xs px-1.5 py-0.5 rounded-full flex items-center gap-0.5 font-medium">
                  <Star className="w-2.5 h-2.5 fill-current" />Chính
                </div>
              )}
              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                {!img.la_anh_chinh && (
                  <button onClick={() => setMainImage(img.id_anh)} className="bg-yellow-400 text-yellow-900 rounded-lg p-2" title="Đặt làm ảnh chính"><Star className="w-4 h-4" /></button>
                )}
                <button onClick={() => deleteImage(img.id_anh)} className="bg-red-500 text-white rounded-lg p-2" title="Xóa"><Trash2 className="w-4 h-4" /></button>
              </div>
            </div>
          ))}
        </div>
      )}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => setShowAdd(false)}>
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl max-w-md w-full p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold">Thêm Hình Ảnh Xe</h3>
              <button onClick={() => setShowAdd(false)} className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"><X className="w-4 h-4" /></button>
            </div>
            <label className="flex flex-col items-center justify-center w-full h-28 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl cursor-pointer hover:border-primary transition-colors bg-gray-50 dark:bg-gray-700/50">
              <input type="file" accept="image/*" multiple className="hidden" onChange={handleFileChange} disabled={uploading} />
              {uploading ? (
                <div className="flex flex-col items-center gap-2 text-gray-400">
                  <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                  <span className="text-xs">Đang tải lên...</span>
                </div>
              ) : previews.length > 0 ? (
                <span className="text-xs text-primary font-medium">Nhấn để chọn lại</span>
              ) : (
                <div className="flex flex-col items-center gap-1.5 text-gray-400">
                  <ImagePlus className="w-8 h-8 opacity-40" />
                  <span className="text-xs font-medium">Nhấn để chọn nhiều ảnh</span>
                  <span className="text-[10px] opacity-60">JPG, PNG, WEBP · Tối đa 10 ảnh</span>
                </div>
              )}
            </label>
            {uploadError && <p className="text-xs text-red-500 mt-1.5">{uploadError}</p>}
            {previews.length > 0 && (
              <div className="mt-3 grid grid-cols-4 gap-1.5 max-h-40 overflow-y-auto">
                {previews.map((src, i) => (
                  <div key={i} className="aspect-square rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-700">
                    <img src={src} alt="" className="w-full h-full object-cover" />
                  </div>
                ))}
              </div>
            )}
            <div className="flex gap-2 mt-4 justify-end">
              <Btn variant="secondary" onClick={() => setShowAdd(false)}>Hủy</Btn>
              <Btn onClick={addImages} disabled={!uploadedUrls.length || uploading}>
                <Plus className="w-4 h-4" />{uploadedUrls.length > 1 ? `Thêm ${uploadedUrls.length} ảnh` : "Thêm ảnh"}
              </Btn>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ===== VEHICLE DATA TAB =====
const fmtMaDon = (id: number | null) => id ? `DH${String(id).padStart(5, "0")}` : "—";

function VehicleDataTab({ id }: { id: number }) {
  const [, navigate] = useLocation();
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [donList, setDonList] = useState<any[]>([]);
  const emptyForm = { id_don: "", km_bat_dau: "", km_ket_thuc: "" };
  const [form, setForm] = useState(emptyForm);
  const [showAdd, setShowAdd] = useState(false);
  const [editRow, setEditRow] = useState<any | null>(null);
  const [deleteRow, setDeleteRow] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    authFetch(`${API}/dulieu?id_xe=${id}&limit=200`)
      .then(r => r.json())
      .then(d => { setRecords(d.data || []); setLoading(false); })
      .catch(() => setLoading(false));
  };

  const loadDon = async () => {
    const r = await authFetch(`${API}/dulieu/don-theo-xe/${id}`);
    const d = await r.json();
    setDonList(d.data || []);
  };

  useEffect(() => { load(); }, [id]);

  const tongQD = form.km_bat_dau && form.km_ket_thuc
    ? (Number(form.km_ket_thuc) - Number(form.km_bat_dau))
    : null;

  const donOptions = [
    { value: "", label: "-- Không chọn --" },
    ...donList.map((o: any) => ({
      value: String(o.id_don),
      label: `${fmtMaDon(o.id_don)} — ${o.ten_khach || "Khách"} (${o.trang_thai || ""})`,
    })),
  ];

  const openAdd = async () => {
    setForm(emptyForm);
    await loadDon();
    setShowAdd(true);
  };

  const openEdit = async (row: any) => {
    setForm({ id_don: row.id_don ? String(row.id_don) : "", km_bat_dau: row.km_ban_dau != null ? String(row.km_ban_dau) : "", km_ket_thuc: row.km_ket_thuc != null ? String(row.km_ket_thuc) : "" });
    await loadDon();
    setEditRow(row);
  };

  const handleAdd = async () => {
    setSaving(true);
    await authFetch(`${API}/dulieu`, "POST", {
      id_xe: id,
      id_don: form.id_don ? Number(form.id_don) : undefined,
      km_ban_dau: form.km_bat_dau ? Number(form.km_bat_dau) : undefined,
      km_ket_thuc: form.km_ket_thuc ? Number(form.km_ket_thuc) : undefined,
    });
    setSaving(false); setShowAdd(false); setForm(emptyForm); load();
  };

  const handleEdit = async () => {
    if (!editRow) return;
    setSaving(true);
    await authFetch(`${API}/dulieu/${editRow.id_dulieu}`, "PUT", {
      id_don: form.id_don ? Number(form.id_don) : null,
      km_ban_dau: form.km_bat_dau ? Number(form.km_bat_dau) : null,
      km_ket_thuc: form.km_ket_thuc ? Number(form.km_ket_thuc) : null,
    });
    setSaving(false); setEditRow(null); setForm(emptyForm); load();
  };

  const handleDelete = async () => {
    if (!deleteRow) return;
    await authFetch(`${API}/dulieu/${deleteRow.id_dulieu}`, "DELETE");
    setDeleteRow(null); load();
  };

  const inp = "w-full px-3 py-2 text-sm rounded-lg border dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/40";

  const FormFields = (
    <div className="space-y-3">
      <div>
        <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Đơn thuê liên quan</label>
        <select className={inp} value={form.id_don} onChange={e => setForm(p => ({ ...p, id_don: e.target.value }))}>
          {donOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">KM bắt đầu (odometer)</label>
        <input className={inp} type="number" value={form.km_bat_dau} onChange={e => setForm(p => ({ ...p, km_bat_dau: e.target.value }))} placeholder="5000" />
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">KM kết thúc (odometer)</label>
        <input className={inp} type="number" value={form.km_ket_thuc} onChange={e => setForm(p => ({ ...p, km_ket_thuc: e.target.value }))} placeholder="5500" />
      </div>
      <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-700/50 border dark:border-gray-600">
        <span className="text-xs text-gray-500">Tổng quãng đường (tự tính)</span>
        <span className="text-sm font-semibold text-primary">
          {tongQD !== null ? (tongQD < 0 ? <span className="text-red-500">Sai dữ liệu</span> : `${tongQD.toLocaleString()} km`) : "—"}
        </span>
      </div>
    </div>
  );

  const BASE_PATH = import.meta.env.BASE_URL.replace(/\/$/, "");

  if (loading) return <Spinner />;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">{records.length} bản ghi</p>
        <Btn size="sm" onClick={openAdd}><Plus className="w-3.5 h-3.5" />Ghi nhận</Btn>
      </div>

      {records.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <Database className="w-10 h-10 mx-auto mb-3 opacity-40" />
          <p className="text-sm">Chưa có dữ liệu xe nào</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b dark:border-gray-700">
                {["#", "Mã đơn thuê", "KM bắt đầu", "KM kết thúc", "Tổng quãng đường", "Ngày ghi", ""].map(h => (
                  <th key={h} className="text-left py-2 px-3 text-xs font-medium text-gray-500 dark:text-gray-400 whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {records.map(row => (
                <tr key={row.id_dulieu} className="border-b dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                  <td className="py-2 px-3 text-xs text-gray-400">{row.id_dulieu}</td>
                  <td className="py-2 px-3">
                    {row.id_don ? (
                      <button
                        onClick={() => navigate(`/admin/orders/${row.id_don}`)}
                        className="text-xs bg-yellow-50 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 px-2 py-0.5 rounded hover:bg-yellow-100 dark:hover:bg-yellow-900/50 transition-colors flex items-center gap-1"
                      >
                        {fmtMaDon(row.id_don)}
                        <ExternalLink className="w-2.5 h-2.5 opacity-60" />
                      </button>
                    ) : <span className="text-gray-400">—</span>}
                  </td>
                  <td className="py-2 px-3 text-gray-700 dark:text-gray-300">{row.km_ban_dau != null ? row.km_ban_dau.toLocaleString() + " km" : "—"}</td>
                  <td className="py-2 px-3 text-gray-700 dark:text-gray-300">{row.km_ket_thuc != null ? row.km_ket_thuc.toLocaleString() + " km" : "—"}</td>
                  <td className="py-2 px-3">
                    {row.tong_quang_duong != null
                      ? <span className="font-semibold text-primary">{row.tong_quang_duong.toLocaleString()} km</span>
                      : <span className="text-gray-400">—</span>}
                  </td>
                  <td className="py-2 px-3 text-xs text-gray-400 whitespace-nowrap">
                    {row.thoi_gian_tao ? new Date(row.thoi_gian_tao).toLocaleDateString("vi-VN") : "—"}
                  </td>
                  <td className="py-2 px-3">
                    <div className="flex gap-1 justify-end">
                      <button onClick={() => openEdit(row)} className="p-1.5 rounded hover:bg-blue-50 dark:hover:bg-blue-900/30 text-blue-600 dark:text-blue-400 transition-colors" title="Chỉnh sửa">
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => setDeleteRow(row)} className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-900/30 text-red-500 dark:text-red-400 transition-colors" title="Xóa">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => setShowAdd(false)}>
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl max-w-md w-full p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold">Ghi Nhận Dữ Liệu Xe</h3>
              <button onClick={() => setShowAdd(false)} className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"><X className="w-4 h-4" /></button>
            </div>
            {FormFields}
            <div className="flex gap-2 mt-4 justify-end">
              <Btn variant="secondary" onClick={() => setShowAdd(false)}>Hủy</Btn>
              <Btn onClick={handleAdd} disabled={saving}>
                {saving ? <><Loader2 className="w-3.5 h-3.5 animate-spin" />Đang lưu...</> : <><Plus className="w-3.5 h-3.5" />Ghi nhận</>}
              </Btn>
            </div>
          </div>
        </div>
      )}

      {/* Edit modal */}
      {editRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => setEditRow(null)}>
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl max-w-md w-full p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold">Chỉnh Sửa Dữ Liệu Xe</h3>
              <button onClick={() => setEditRow(null)} className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"><X className="w-4 h-4" /></button>
            </div>
            <div className="mb-3 px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-700/50 text-xs text-gray-500">
              Bản ghi <span className="font-semibold text-gray-800 dark:text-gray-200">#{editRow.id_dulieu}</span>
            </div>
            {FormFields}
            <div className="flex gap-2 mt-4 justify-end">
              <Btn variant="secondary" onClick={() => setEditRow(null)}>Hủy</Btn>
              <Btn onClick={handleEdit} disabled={saving}>
                {saving ? <><Loader2 className="w-3.5 h-3.5 animate-spin" />Đang lưu...</> : <><Pencil className="w-3.5 h-3.5" />Cập nhật</>}
              </Btn>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirm */}
      {deleteRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => setDeleteRow(null)}>
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl max-w-sm w-full p-6" onClick={e => e.stopPropagation()}>
            <h3 className="text-base font-bold mb-3">Xác Nhận Xóa</h3>
            <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
              Bạn có chắc muốn xóa bản ghi <span className="font-semibold">#{deleteRow.id_dulieu}</span>?
            </p>
            <div className="flex gap-2 justify-end">
              <Btn variant="secondary" onClick={() => setDeleteRow(null)}>Hủy</Btn>
              <Btn onClick={handleDelete} className="!bg-red-500 hover:!bg-red-600 text-white"><Trash2 className="w-3.5 h-3.5" />Xóa</Btn>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ===== MAIN PAGE =====
const BT_TRANG_THAI: Record<string, { label: string; color: string; icon: any }> = {
  chua_bat_dau: { label: "Chưa bắt đầu", color: "text-gray-500 bg-gray-50 dark:bg-gray-800", icon: Clock },
  dang_thuc_hien: { label: "Đang thực hiện", color: "text-blue-600 bg-blue-50 dark:bg-blue-900/20", icon: Wrench },
  hoan_thanh: { label: "Hoàn thành", color: "text-green-600 bg-green-50 dark:bg-green-900/20", icon: CheckCircle },
  qua_han: { label: "Quá hạn", color: "text-red-600 bg-red-50 dark:bg-red-900/20", icon: AlertCircle },
  huy: { label: "Huỷ", color: "text-gray-400 bg-gray-50 dark:bg-gray-800", icon: Ban },
};

const BT_LOAI: Record<string, string> = {
  dinh_ky: "Định kỳ",
  khac: "Khác",
};

function MaintenanceTab({ id }: { id: number }) {
  const [list, setList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    authFetch(`${API}/baotri?id_xe=${id}`)
      .then(r => r.ok ? r.json() : { data: [] })
      .then(d => setList(d.data || []))
      .catch(() => setList([]))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 text-gray-400">
        <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full mr-2" />
        Đang tải...
      </div>
    );
  }

  if (list.length === 0) {
    return (
      <div className="text-center py-16 text-gray-400">
        <Wrench className="w-12 h-12 mx-auto mb-3 opacity-30" />
        <p className="font-medium">Chưa có lịch sử bảo trì</p>
        <p className="text-sm mt-1">Các lần bảo trì sẽ được hiển thị tại đây.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {list.map((b: any) => {
        const status = BT_TRANG_THAI[b.trang_thai] || BT_TRANG_THAI.chua_bat_dau;
        const StatusIcon = status.icon;
        return (
          <div key={b.id_baotri} className="border dark:border-gray-700 rounded-xl p-4 bg-white dark:bg-gray-800 shadow-sm">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-400">{b.ma_bao_tri}</span>
                <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${status.color}`}>
                  <StatusIcon className="w-3 h-3" />
                  {status.label}
                </span>
                <span className="text-xs text-gray-500 bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded-full">
                  {BT_LOAI[b.loai_bao_tri] || b.loai_bao_tri}
                </span>
              </div>
              {b.tong_chi_phi != null && (
                <span className="text-sm font-semibold text-primary">{fmtCurrency(Number(b.tong_chi_phi))}</span>
              )}
            </div>

            <div className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
              {b.ngay_bat_dau && (
                <div className="text-gray-500">Bắt đầu: <span className="text-gray-700 dark:text-gray-300">{fmtDate(b.ngay_bat_dau)}</span></div>
              )}
              {b.ngay_ket_thuc && (
                <div className="text-gray-500">Kết thúc: <span className="text-gray-700 dark:text-gray-300">{fmtDate(b.ngay_ket_thuc)}</span></div>
              )}
            </div>

            {(b.mo_ta_nguyen_nhan || b.mo_ta) && (
              <div className="mt-2 space-y-1">
                {b.mo_ta_nguyen_nhan && (
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    <span className="font-medium">Nguyên nhân:</span> {b.mo_ta_nguyen_nhan}
                  </p>
                )}
                {b.mo_ta && (
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    <span className="font-medium">Mô tả:</span> {b.mo_ta}
                  </p>
                )}
              </div>
            )}

            {b.mo_ta_chi_phi && (
              <p className="mt-1.5 text-xs text-gray-400 italic">{b.mo_ta_chi_phi}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ===== GIAY TO XE TAB =====
function GiayToXeTab({ xe, onUpdate }: { xe: any; onUpdate: (updated: any) => void }) {
  const [uploading, setUploading] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [saving, setSaving] = useState(false);

  const hasImg = !!xe.giay_to_xe;

  const handleUpload = async (file: File) => {
    setUploading(true);
    const fd = new FormData(); fd.append("file", file);
    const token = localStorage.getItem("token");
    const r = await fetch(`${API}/upload/image`, { method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : {}, body: fd });
    const d = await r.json();
    if (d.url) {
      setSaving(true);
      const r2 = await authFetch(`${API}/xe/${xe.id_xe}`, "PUT", { giay_to_xe: d.url });
      const updated = await r2.json();
      if (!updated.error) onUpdate({ ...xe, giay_to_xe: d.url });
      setSaving(false);
    }
    setUploading(false);
  };

  const handleDelete = async () => {
    setSaving(true);
    const r = await authFetch(`${API}/xe/${xe.id_xe}`, "PUT", { giay_to_xe: null });
    const updated = await r.json();
    if (!updated.error) onUpdate({ ...xe, giay_to_xe: null });
    setSaving(false);
    setConfirmDel(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-900 dark:text-white flex items-center gap-2">
          <FileText className="w-4 h-4 text-primary" />Ảnh giấy tờ xe
        </h3>
        <label className={`inline-flex items-center gap-1.5 cursor-pointer px-3 py-1.5 text-xs font-medium rounded-lg bg-primary text-black hover:bg-primary/90 transition-colors ${(uploading || saving) ? "opacity-50 pointer-events-none" : ""}`}>
          {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImagePlus className="w-3.5 h-3.5" />}
          {uploading ? "Đang tải..." : hasImg ? "Thay ảnh" : "Tải ảnh lên"}
          <input type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) handleUpload(f); e.target.value = ""; }} />
        </label>
      </div>

      {hasImg ? (
        <div className="bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-xl p-4 space-y-3">
          <img src={xe.giay_to_xe} alt="Giấy tờ xe" className="w-full max-w-md h-auto rounded-lg object-contain border dark:border-gray-600" />
          <div className="flex items-center gap-2 pt-1">
            <a href={xe.giay_to_xe} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors">
              <Eye className="w-3.5 h-3.5" />Xem toàn màn hình
            </a>
            {!confirmDel ? (
              <button onClick={() => setConfirmDel(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors">
                <X className="w-3.5 h-3.5" />Xóa ảnh
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500">Xác nhận xóa?</span>
                <button onClick={handleDelete} disabled={saving}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 transition-colors">
                  {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle className="w-3 h-3" />}Xóa
                </button>
                <button onClick={() => setConfirmDel(false)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 transition-colors">
                  Hủy
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-xl p-10 text-center">
          <FileText className="w-10 h-10 mx-auto mb-3 text-gray-300 dark:text-gray-600" />
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">Chưa có ảnh giấy tờ xe</p>
          <label className={`inline-flex items-center gap-2 cursor-pointer px-4 py-2 text-sm font-medium rounded-xl bg-primary text-black hover:bg-primary/90 transition-colors ${uploading ? "opacity-50 pointer-events-none" : ""}`}>
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImagePlus className="w-4 h-4" />}
            {uploading ? "Đang tải lên..." : "Chọn ảnh giấy tờ"}
            <input type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) handleUpload(f); e.target.value = ""; }} />
          </label>
        </div>
      )}
    </div>
  );
}

type Tab = "info" | "calendar" | "accessories" | "images" | "maintenance" | "dulieu";
const TABS: { id: Tab; label: string; icon: any }[] = [
  { id: "info",        label: "Thông tin xe",      icon: Bike },
  { id: "calendar",    label: "Lịch",              icon: Calendar },
  { id: "accessories", label: "Phụ kiện",          icon: Package },
  { id: "images",      label: "Hình ảnh",          icon: Image },
  { id: "maintenance", label: "Lịch sử bảo trì",  icon: Wrench },
  { id: "dulieu",      label: "Dữ liệu xe",        icon: Database },
];

export default function VehicleDetail() {
  const [, params]    = useRoute("/admin/vehicles/:id");
  const [, setLocation] = useLocation();
  const id = parseInt(params?.id || "0");

  const [xe, setXe]       = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab]     = useState<Tab>("info");
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadXe = () => {
    if (!id) return;
    setLoading(true);
    authFetch(`${API}/xe/${id}`)
      .then(r => r.json())
      .then(d => { setXe(d); setLoading(false); })
      .catch(() => setLoading(false));
  };

  useEffect(() => { loadXe(); }, [id]);

  const handleDelete = async () => {
    if (!confirm("Xác nhận ngừng hoạt động xe này?")) return;
    setDeleting(true);
    await authFetch(`${API}/xe/${id}`, "DELETE");
    setDeleting(false);
    setLocation("/admin/xe");
  };

  const handleSaved = (updated: any) => {
    setXe((prev: any) => ({ ...prev, ...updated }));
    setEditing(false);
  };

  const headerContent = (
    <div className="flex items-center gap-2 flex-1 min-w-0">
      <button
        onClick={() => setLocation("/admin/xe")}
        className="flex items-center gap-1 text-sm text-gray-500 hover:text-primary transition-colors flex-shrink-0"
      >
        <ArrowLeft className="w-4 h-4" />
        <span className="hidden sm:inline">Quay lại</span>
      </button>
      <span className="text-gray-300 dark:text-gray-600">/</span>
      <span className="text-sm font-semibold truncate text-gray-900 dark:text-white">
        {xe ? `${xe.ten_xe} · ${xe.bien_so}` : "Chi tiết xe"}
      </span>
    </div>
  );

  return (
    <AdminShell activeSlug="xe" headerContent={headerContent} title="Chi tiết xe">
      <div className="p-4 md:p-6 max-w-4xl mx-auto space-y-5">
        {loading ? (
          <Spinner />
        ) : !xe || xe.error ? (
          <div className="text-center py-16 text-gray-400">
            <Bike className="w-12 h-12 mx-auto mb-3 opacity-40" />
            <p className="mb-4">Không tìm thấy xe</p>
            <Btn variant="secondary" onClick={() => setLocation("/admin/xe")}>
              <ArrowLeft className="w-4 h-4" />Quay lại danh sách
            </Btn>
          </div>
        ) : (
          <>
            {/* Header row */}
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div>
                <div className="flex items-center gap-3 flex-wrap">
                  <h1 className="text-xl font-bold text-gray-900 dark:text-white">{xe.ten_xe}</h1>
                  <Badge status={xe.trang_thai} map={XE_STATUS_MAP} />
                </div>
                <p className="text-sm text-gray-400 mt-1">{xe.bien_so}</p>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <Btn variant="secondary" onClick={() => setLocation("/admin/xe")}>
                  <ArrowLeft className="w-4 h-4" />Quay lại danh sách
                </Btn>
                {!editing && (
                  <Btn variant="secondary" onClick={() => { setEditing(true); setTab("info"); }}>
                    <Edit2 className="w-4 h-4" />Sửa
                  </Btn>
                )}
                <Btn variant="danger" onClick={handleDelete} disabled={deleting}>
                  <Trash2 className="w-4 h-4" />{deleting ? "Đang xử lý..." : "Xóa"}
                </Btn>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-1 border-b dark:border-gray-700">
              {TABS.map(t => (
                <button
                  key={t.id}
                  onClick={() => { setTab(t.id); if (t.id !== "info") setEditing(false); }}
                  className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px
                    ${tab === t.id
                      ? "border-primary text-primary"
                      : "border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"}`}
                >
                  <t.icon className="w-4 h-4" />
                  {t.label}
                  {t.id === "info" && editing && (
                    <span className="ml-1 text-[10px] bg-primary/20 text-primary px-1.5 py-0.5 rounded-full">Sửa</span>
                  )}
                </button>
              ))}
            </div>

            {/* Tab content */}
            <div>
              {tab === "info" && !editing && <InfoTab xe={xe} onEdit={() => setEditing(true)} onUpdate={d => setXe((prev: any) => ({ ...prev, ...d }))} />}
              {tab === "info" && editing  && <EditTab xe={xe} onSave={handleSaved} onCancel={() => setEditing(false)} />}
              {tab === "calendar"    && <CalendarTab id={id} />}
              {tab === "accessories" && <AccessoriesTab id={id} />}
              {tab === "images"      && <ImagesTab id={id} />}
              {tab === "maintenance" && <MaintenanceTab id={id} />}
              {tab === "dulieu"      && <VehicleDataTab id={id} />}
            </div>
          </>
        )}
      </div>
    </AdminShell>
  );
}
