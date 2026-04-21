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
  BAOTRI_LOAI_LABEL, BAOTRI_LOAI_OPTIONS, BAOTRI_TRANG_THAI_OPTIONS, BAOTRI_TT_COLOR,
  CHI_PHI_LOAI_LABEL, CHI_PHI_LOAI_OPTIONS, CHI_PHI_HANG_MUC_LABEL, CHI_PHI_HANG_MUC_OPTIONS,
  SharedDateRangePicker,
} from "./shared";

export function BaoTriPanel() {
  const [tab, setTab] = useState<"danh_sach" | "nguong" | "chi_phi">("danh_sach");
  const [filterStatus, setFilterStatus] = useState("");
  const [tuNgay, setTuNgay] = useState("");
  const [denNgay, setDenNgay] = useState("");
  const [quickLabel, setQuickLabel] = useState("Lọc theo ngày");
  const url = `${API}/baotri${filterStatus ? `?trang_thai=${filterStatus}` : ""}`;
  const { data, loading, refresh } = useFetch<any>(url, [filterStatus, tab]);
  const { data: xeData } = useFetch<any>(`${API}/xe/all?limit=50`);

  // Chi phí ghi nhận khi hoàn thành
  const [showCostModal, setShowCostModal] = useState(false);
  const [costForId, setCostForId] = useState<number | null>(null);
  const [costForm, setCostForm] = useState({ loai_chi_phi: "bao_duong", hang_muc: "dong_co", so_tien: "", noi_dung: "" });
  const [costSaving, setCostSaving] = useState(false);
  const openCostModal = (id: number) => {
    setCostForId(id);
    setCostForm({ loai_chi_phi: "bao_duong", hang_muc: "dong_co", so_tien: "", noi_dung: "" });
    setShowCostModal(true);
  };
  const handleCostSave = async () => {
    if (!costForId || !costForm.so_tien) return;
    setCostSaving(true);
    await authFetch(`${API}/chiphibaotri`, "POST", { id_baotri: costForId, ...costForm });
    setCostSaving(false);
    setShowCostModal(false);
    setCostForId(null);
  };

  // Chi phí bảo trì tab state
  const { data: cpData, loading: cpLoading, refresh: refreshCp } = useFetch<any>(`${API}/chiphibaotri`, [tab]);
  const [cpPopup, setCpPopup] = useState<any>(null);
  const [cpDeleteId, setCpDeleteId] = useState<number | null>(null);
  const [cpDeleting, setCpDeleting] = useState(false);
  const handleCpDelete = async () => {
    if (!cpDeleteId) return;
    setCpDeleting(true);
    await authFetch(`${API}/chiphibaotri/${cpDeleteId}`, "DELETE");
    await refreshCp();
    setCpDeleting(false);
    setCpDeleteId(null);
    setCpPopup(null);
  };

  const { data: cauHinhData, loading: cauHinhLoading, refresh: refreshCauHinh } = useFetch<any>(`${API}/cauhinh`, [tab]);

  const [showCauHinhModal, setShowCauHinhModal] = useState(false);
  const [cauHinhEdit, setCauHinhEdit] = useState<any>(null);
  const [cauHinhForm, setCauHinhForm] = useState({ loai_nguong: "km", gia_tri: "", mo_ta: "" });
  const [cauHinhSaving, setCauHinhSaving] = useState(false);
  const [cauHinhDeleteId, setCauHinhDeleteId] = useState<number | null>(null);
  const [cauHinhDeleting, setCauHinhDeleting] = useState(false);

  const openCauHinhAdd = () => {
    setCauHinhEdit(null);
    setCauHinhForm({ loai_nguong: "km", gia_tri: "", mo_ta: "" });
    setShowCauHinhModal(true);
  };
  const openCauHinhEdit = (row: any) => {
    setCauHinhEdit(row);
    setCauHinhForm({ loai_nguong: row.loai_nguong, gia_tri: String(row.gia_tri), mo_ta: row.mo_ta || "" });
    setShowCauHinhModal(true);
  };
  const closeCauHinhModal = () => { setShowCauHinhModal(false); setCauHinhEdit(null); };
  const handleCauHinhSave = async () => {
    if (!cauHinhForm.gia_tri) return;
    setCauHinhSaving(true);
    if (cauHinhEdit) {
      await authFetch(`${API}/cauhinh/${cauHinhEdit.id_cauhinh}`, "PUT", cauHinhForm);
    } else {
      await authFetch(`${API}/cauhinh`, "POST", cauHinhForm);
    }
    await refreshCauHinh();
    setCauHinhSaving(false);
    closeCauHinhModal();
  };
  const handleCauHinhDelete = async () => {
    if (!cauHinhDeleteId) return;
    setCauHinhDeleting(true);
    await authFetch(`${API}/cauhinh/${cauHinhDeleteId}`, "DELETE");
    await refreshCauHinh();
    setCauHinhDeleting(false);
    setCauHinhDeleteId(null);
  };

  const [showAdd, setShowAdd] = useState(false);
  const [addForm, setAddForm] = useState({ id_xe: "", loai_bao_tri: "dinh_ky", mo_ta_nguyen_nhan: "" });

  const [popup, setPopup] = useState<any>(null);
  const [editMode, setEditMode] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [editForm, setEditForm] = useState({ loai_bao_tri: "dinh_ky", trang_thai: "chua_bat_dau", ngay_bat_dau: "", ngay_ket_thuc: "", mo_ta_nguyen_nhan: "" });

  const [statusDropdownId, setStatusDropdownId] = useState<number | null>(null);
  const [statusUpdating, setStatusUpdating] = useState<number | null>(null);

  const handleInlineStatus = async (id: number, newStatus: string, e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    setStatusUpdating(id);
    setStatusDropdownId(null);
    await authFetch(`${API}/baotri/${id}`, "PUT", { trang_thai: newStatus });
    await refresh();
    setStatusUpdating(null);
    if (newStatus === "hoan_thanh") openCostModal(id);
  };

  const [searchBT, setSearchBT] = useState("");
  const BAOTRI_FILTERS = [{ value: "", label: "Tất cả" }, ...BAOTRI_TRANG_THAI_OPTIONS];
  const allBT = data?.data || [];
  const items = allBT.filter((b: any) => {
    if (searchBT) {
      const q = searchBT.toLowerCase();
      if (!(b.ten_xe || "").toLowerCase().includes(q) && !(`BT${String(b.id_baotri).padStart(5, "0")}`).toLowerCase().includes(q) && !(b.mo_ta_nguyen_nhan || "").toLowerCase().includes(q)) return false;
    }
    if (tuNgay && b.ngay_bat_dau) {
      if (b.ngay_bat_dau.slice(0, 10) < tuNgay) return false;
    }
    if (denNgay && b.ngay_bat_dau) {
      if (b.ngay_bat_dau.slice(0, 10) > denNgay) return false;
    }
    return true;
  });
  const fmtMaBaoTri = (id: number) => `BT${String(id).padStart(5, "0")}`;
  const ttLabel = (tt: string) => BAOTRI_TRANG_THAI_OPTIONS.find(o => o.value === tt)?.label || tt;

  const openPopup = (b: any) => {
    setPopup(b);
    setEditMode(false);
    setDeleteConfirm(false);
    setEditForm({
      loai_bao_tri: b.loai_bao_tri || "dinh_ky",
      trang_thai: b.trang_thai || "chua_bat_dau",
      ngay_bat_dau: b.ngay_bat_dau ? b.ngay_bat_dau.slice(0, 10) : "",
      ngay_ket_thuc: b.ngay_ket_thuc ? b.ngay_ket_thuc.slice(0, 10) : "",
      mo_ta_nguyen_nhan: b.mo_ta_nguyen_nhan || "",
    });
  };
  const closePopup = () => { setPopup(null); setEditMode(false); setDeleteConfirm(false); };

  const handleAdd = async () => {
    if (!addForm.id_xe) return;
    await authFetch(`${API}/baotri`, "POST", { ...addForm, id_xe: parseInt(addForm.id_xe) });
    refresh();
    setShowAdd(false);
    setAddForm({ id_xe: "", loai_bao_tri: "dinh_ky", mo_ta_nguyen_nhan: "" });
  };

  const handleEditSave = async () => {
    if (!popup) return;
    setSaving(true);
    await authFetch(`${API}/baotri/${popup.id_baotri}`, "PUT", editForm);
    await refresh();
    setSaving(false);
    const wasCompleted = editForm.trang_thai === "hoan_thanh" && popup.trang_thai !== "hoan_thanh";
    closePopup();
    if (wasCompleted) openCostModal(popup.id_baotri);
  };

  const handleDelete = async () => {
    if (!popup) return;
    setDeleting(true);
    await authFetch(`${API}/baotri/${popup.id_baotri}`, "DELETE");
    await refresh();
    setDeleting(false);
    closePopup();
  };


  return (
    <div>
      <div className="flex items-center justify-between mb-5 flex-wrap gap-2">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Quản lý Bảo Trì</h2>
        {tab === "danh_sach" && <Btn onClick={() => setShowAdd(true)}><Plus className="w-4 h-4" />Thêm mới</Btn>}
        {tab === "nguong" && <Btn onClick={openCauHinhAdd}><Plus className="w-4 h-4" />Thêm mới</Btn>}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-4 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl w-fit">
        {[{ id: "danh_sach", label: "Yêu cầu bảo trì" }, { id: "chi_phi", label: "Chi phí bảo trì" }, { id: "nguong", label: "Thiết lập ngưỡng" }].map(t => (
          <button key={t.id} onClick={() => setTab(t.id as any)}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${tab === t.id ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm" : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"}`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === "danh_sach" && (
        <>
          <div className="flex flex-wrap gap-2 mb-3">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
              <input value={searchBT} onChange={e => setSearchBT(e.target.value)}
                placeholder="Tìm mã bảo trì, tên xe..."
                className="w-full pl-8 pr-3 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/40" />
              {searchBT && <button onClick={() => setSearchBT("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"><X className="w-3.5 h-3.5" /></button>}
            </div>
            <SharedDateRangePicker
              tuNgay={tuNgay} denNgay={denNgay} quickLabel={quickLabel}
              onQuickChange={(label, tu, den) => { setQuickLabel(label); setTuNgay(tu); setDenNgay(den); }}
              onCustomChange={(tu, den) => { setTuNgay(tu); setDenNgay(den); setQuickLabel(tu && den ? `${tu} — ${den}` : "Lọc theo ngày"); }}
            />
          </div>
          <FilterPills value={filterStatus} onChange={v => setFilterStatus(v)} options={BAOTRI_FILTERS} />
          {statusDropdownId !== null && (
            <div className="fixed inset-0 z-20" onClick={() => setStatusDropdownId(null)} />
          )}
          {loading ? <Spinner /> : (
            <div className="overflow-x-auto mt-2 px-2 -mx-2">
              <div className="min-w-[700px] space-y-1.5">
                <div className="grid grid-cols-[1fr_2fr_1fr_1.5fr_1fr_1.5fr] gap-x-4 items-center px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-900">
                  {["Mã bảo trì", "Tên xe", "Biển số", "Loại bảo trì", "Ngày bắt đầu", "Trạng thái"].map((h, i) => (
                    <span key={i} className="text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wide whitespace-nowrap">{h}</span>
                  ))}
                </div>
                {items.length === 0 ? (
                  <div className="px-4 py-14 text-center text-gray-400 text-sm">
                    <Wrench className="w-8 h-8 mx-auto mb-2 opacity-20" />
                    Chưa có yêu cầu bảo trì nào
                  </div>
                ) : items.map((b: any) => (
                  <div key={b.id_baotri} onClick={() => openPopup(b)}
                    className="grid grid-cols-[1fr_2fr_1fr_1.5fr_1fr_1.5fr] gap-x-4 items-center px-4 py-3 rounded-xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 cursor-pointer transition-all duration-200 hover:border-[#E4EC04] hover:shadow-[0_0_14px_5px_rgba(228,236,4,0.2)] dark:hover:shadow-[0_0_14px_5px_rgba(228,236,4,0.13)]">
                    <span className="text-xs font-semibold text-primary whitespace-nowrap">{fmtMaBaoTri(b.id_baotri)}</span>
                    <span className="font-medium text-sm text-gray-900 dark:text-white truncate">{b.ten_xe || `Xe #${b.id_xe}`}</span>
                    <span className="text-xs text-gray-500 dark:text-gray-400 font-mono whitespace-nowrap">{b.bien_so || "—"}</span>
                    <span className="text-gray-600 dark:text-gray-300 text-sm">{BAOTRI_LOAI_LABEL[b.loai_bao_tri] || "—"}</span>
                    <span className="text-gray-500 dark:text-gray-400 text-xs whitespace-nowrap">{b.ngay_bat_dau ? fmtDate(b.ngay_bat_dau) : "—"}</span>
                    <div onClick={e => e.stopPropagation()} className="relative">
                      <button
                        onClick={e => { e.stopPropagation(); setStatusDropdownId(statusDropdownId === b.id_baotri ? null : b.id_baotri); }}
                        disabled={statusUpdating === b.id_baotri}
                        className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full cursor-pointer transition-opacity hover:opacity-80 ${BAOTRI_TT_COLOR[b.trang_thai] || "bg-gray-100 text-gray-600"} ${statusUpdating === b.id_baotri ? "opacity-50" : ""}`}>
                        {statusUpdating === b.id_baotri ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
                        {ttLabel(b.trang_thai)}<ChevronDown className="w-3 h-3 opacity-60" />
                      </button>
                      {statusDropdownId === b.id_baotri && (
                        <div className="absolute left-0 top-full mt-1 z-30 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-lg py-1 min-w-[150px]">
                          {BAOTRI_TRANG_THAI_OPTIONS.map(opt => (
                            <button key={opt.value} onClick={e => handleInlineStatus(b.id_baotri, opt.value, e)}
                              className={`w-full text-left px-3 py-1.5 text-xs hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2 cursor-pointer ${b.trang_thai === opt.value ? "font-semibold" : ""}`}>
                              <span className={`w-2 h-2 rounded-full flex-shrink-0 ${BAOTRI_TT_COLOR[opt.value]?.includes("green") ? "bg-green-500" : BAOTRI_TT_COLOR[opt.value]?.includes("blue") ? "bg-blue-500" : BAOTRI_TT_COLOR[opt.value]?.includes("red") ? "bg-red-500" : "bg-gray-400"}`} />
                              {opt.label}
                              {b.trang_thai === opt.value && <Check className="w-3 h-3 ml-auto text-gray-400" />}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
      {tab === "chi_phi" && (
        <>
          {cpLoading ? <Spinner /> : (
            <div className="overflow-x-auto mt-2 px-2 -mx-2">
              <div className="min-w-[640px] space-y-1.5">
                <div className="grid grid-cols-[1fr_2fr_1fr_1fr_1.5fr] gap-x-4 items-center px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-900">
                  {["Mã bảo trì", "Tên xe", "Biển số", "Ngày bảo trì", "Số tiền"].map((h, i) => (
                    <span key={i} className="text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wide whitespace-nowrap">{h}</span>
                  ))}
                </div>
                {(cpData?.data || []).length === 0 ? (
                  <div className="px-4 py-14 text-center text-gray-400 text-sm">
                    <DollarSign className="w-8 h-8 mx-auto mb-2 opacity-20" />
                    Chưa có chi phí bảo trì nào
                  </div>
                ) : (cpData?.data || []).map((cp: any) => (
                  <div key={cp.id_chiphi} onClick={() => setCpPopup(cp)}
                    className="grid grid-cols-[1fr_2fr_1fr_1fr_1.5fr] gap-x-4 items-center px-4 py-3 rounded-xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 cursor-pointer transition-all duration-200 hover:border-[#E4EC04] hover:shadow-[0_0_14px_5px_rgba(228,236,4,0.2)] dark:hover:shadow-[0_0_14px_5px_rgba(228,236,4,0.13)]">
                    <span className="text-xs font-semibold text-primary whitespace-nowrap">{cp.ma_bao_tri || `BT${String(cp.id_baotri).padStart(5, "0")}`}</span>
                    <span className="font-medium text-sm text-gray-900 dark:text-white truncate">{cp.ten_xe || `Xe #${cp.id_baotri}`}</span>
                    <span className="text-xs text-gray-500 dark:text-gray-400 font-mono">{cp.bien_so || "—"}</span>
                    <span className="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">{cp.ngay_bat_dau ? new Date(cp.ngay_bat_dau).toLocaleDateString("vi-VN") : "—"}</span>
                    <span className="font-medium text-gray-800 dark:text-gray-200 text-sm whitespace-nowrap">{Number(cp.so_tien).toLocaleString("vi-VN")} ₫</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {/* Chi phí detail popup */}
          {cpPopup && (
            <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setCpPopup(null)}>
              <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <p className="text-xs text-gray-400 mb-0.5">Chi tiết chi phí bảo trì</p>
                    <p className="font-semibold text-gray-900 dark:text-white">{cpPopup.ma_bao_tri || `BT${String(cpPopup.id_baotri).padStart(5, "0")}`}</p>
                  </div>
                  <button onClick={() => setCpPopup(null)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer"><X className="w-5 h-5" /></button>
                </div>
                <div className="space-y-3 text-sm">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-3">
                      <p className="text-xs text-gray-400 mb-1">Loại chi phí</p>
                      <p className="font-medium text-gray-900 dark:text-white">{CHI_PHI_LOAI_LABEL[cpPopup.loai_chi_phi] || cpPopup.loai_chi_phi}</p>
                    </div>
                    <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-3">
                      <p className="text-xs text-gray-400 mb-1">Hạng mục</p>
                      <p className="font-medium text-gray-900 dark:text-white">{CHI_PHI_HANG_MUC_LABEL[cpPopup.hang_muc] || cpPopup.hang_muc}</p>
                    </div>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-3">
                    <p className="text-xs text-gray-400 mb-1">Tên xe</p>
                    <p className="font-medium text-gray-900 dark:text-white">{cpPopup.ten_xe || "—"} {cpPopup.bien_so ? `(${cpPopup.bien_so})` : ""}</p>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-3">
                    <p className="text-xs text-gray-400 mb-1">Ngày bảo trì</p>
                    <p className="font-medium text-gray-900 dark:text-white">{cpPopup.ngay_bat_dau ? new Date(cpPopup.ngay_bat_dau).toLocaleDateString("vi-VN") : "—"}</p>
                  </div>
                  {cpPopup.noi_dung && (
                    <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-3">
                      <p className="text-xs text-gray-400 mb-1">Nội dung</p>
                      <p className="text-gray-800 dark:text-gray-200">{cpPopup.noi_dung}</p>
                    </div>
                  )}
                  <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-xl p-3">
                    <p className="text-xs text-gray-400 mb-1">Số tiền</p>
                    <p className="text-lg font-bold text-yellow-700 dark:text-yellow-400">{Number(cpPopup.so_tien).toLocaleString("vi-VN")} ₫</p>
                  </div>
                  {cpPopup.hoa_don && (
                    <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-3">
                      <p className="text-xs text-gray-400 mb-2">Hóa đơn</p>
                      {/\.(jpg|jpeg|png|gif|webp)$/i.test(cpPopup.hoa_don) ? (
                        <img src={cpPopup.hoa_don} alt="Hóa đơn" className="max-w-full rounded-lg max-h-48 object-contain border" />
                      ) : (
                        <a href={cpPopup.hoa_don} target="_blank" rel="noreferrer" className="text-blue-600 dark:text-blue-400 text-sm underline">Xem hóa đơn</a>
                      )}
                    </div>
                  )}
                </div>
                <div className="mt-4 flex justify-end">
                  <button onClick={() => setCpDeleteId(cpPopup.id_chiphi)}
                    className="px-3 py-1.5 rounded-lg text-xs text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 border border-red-200 dark:border-red-800 cursor-pointer">
                    Xóa
                  </button>
                </div>
              </div>
            </div>
          )}
          {/* Chi phí delete confirm */}
          <Modal open={cpDeleteId !== null} onClose={() => setCpDeleteId(null)} title="Xác nhận xóa">
            <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">Bạn có chắc muốn xóa chi phí bảo trì này không?</p>
            <div className="flex gap-2">
              <button onClick={handleCpDelete} disabled={cpDeleting}
                className="px-4 py-2 rounded-lg bg-red-500 hover:bg-red-600 text-white text-sm font-medium cursor-pointer disabled:opacity-50">
                {cpDeleting ? "Đang xóa..." : "Xóa"}
              </button>
              <button onClick={() => setCpDeleteId(null)} className="px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-600 text-sm text-gray-600 dark:text-gray-300 cursor-pointer">Hủy</button>
            </div>
          </Modal>
        </>
      )}
      {tab === "nguong" && (
        <div className="max-w-2xl space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Khi ghi nhận dữ liệu xe, hệ thống sẽ tự động kiểm tra và tạo yêu cầu bảo trì nếu vượt ngưỡng.
            </p>
          </div>

          {cauHinhLoading ? <Spinner /> : (
            <div className="rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 dark:bg-gray-800 text-left">
                    {["STT", "Loại ngưỡng", "Giá trị", "Mô tả", ""].map(h => (
                      <th key={h} className="px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 dark:divide-gray-700/50">
                  {(cauHinhData?.data || []).length === 0 ? (
                    <tr><td colSpan={5} className="text-center py-10 text-gray-400 text-sm">Chưa có cấu hình ngưỡng nào</td></tr>
                  ) : (cauHinhData?.data || []).map((row: any, i: number) => (
                    <tr key={row.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                      <td className="px-4 py-3 text-xs text-gray-500">{i + 1}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${row.loai_nguong === "km" ? "bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300" : "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300"}`}>
                          {row.loai_nguong === "km" ? "Km" : "Thời gian"}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-semibold text-gray-900 dark:text-white">
                        {Number(row.gia_tri).toLocaleString()}
                        <span className="ml-1 text-xs font-normal text-gray-400">{row.loai_nguong === "km" ? "km" : "tháng"}</span>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-500 dark:text-gray-400">{row.mo_ta || "—"}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 justify-end">
                          <button onClick={() => openCauHinhEdit(row)}
                            className="text-xs text-blue-600 dark:text-blue-400 hover:underline cursor-pointer">Sửa</button>
                          <button onClick={() => setCauHinhDeleteId(row.id_cauhinh)}
                            className="text-xs text-red-500 dark:text-red-400 hover:underline cursor-pointer">Xóa</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* CauHinh add/edit modal */}
      <Modal open={showCauHinhModal} onClose={closeCauHinhModal} title={cauHinhEdit ? "Sửa cấu hình ngưỡng" : "Thêm cấu hình ngưỡng"}>
        <FieldSelect label="Loại ngưỡng" value={cauHinhForm.loai_nguong} onChange={v => setCauHinhForm(p => ({ ...p, loai_nguong: v }))}
          options={[{ value: "km", label: "Km" }, { value: "thoi_gian", label: "Thời gian" }]} />
        <FieldInput label="Giá trị" value={cauHinhForm.gia_tri} onChange={v => setCauHinhForm(p => ({ ...p, gia_tri: v }))} type="number"
          placeholder={cauHinhForm.loai_nguong === "km" ? "VD: 5000" : "VD: 6 (tháng)"} />
        <FieldInput label="Mô tả (tuỳ chọn)" value={cauHinhForm.mo_ta} onChange={v => setCauHinhForm(p => ({ ...p, mo_ta: v }))} />
        <div className="flex gap-2 pt-2">
          <Btn onClick={handleCauHinhSave} disabled={cauHinhSaving || !cauHinhForm.gia_tri}>
            {cauHinhSaving ? "Đang lưu..." : "Lưu"}
          </Btn>
          <button onClick={closeCauHinhModal} className="px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-600 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer">Hủy</button>
        </div>
      </Modal>

      {/* CauHinh delete confirm */}
      <Modal open={cauHinhDeleteId !== null} onClose={() => setCauHinhDeleteId(null)} title="Xác nhận xóa">
        <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">Bạn có chắc muốn xóa cấu hình ngưỡng này không?</p>
        <div className="flex gap-2">
          <button onClick={handleCauHinhDelete} disabled={cauHinhDeleting}
            className="px-4 py-2 rounded-lg bg-red-500 hover:bg-red-600 text-white text-sm font-medium cursor-pointer disabled:opacity-50">
            {cauHinhDeleting ? "Đang xóa..." : "Xóa"}
          </button>
          <button onClick={() => setCauHinhDeleteId(null)}
            className="px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-600 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer">Hủy</button>
        </div>
      </Modal>

      {/* Add modal */}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Thêm yêu cầu bảo trì">
        <FieldSelect label="Xe" value={addForm.id_xe} onChange={v => setAddForm(p => ({ ...p, id_xe: v }))}
          options={[{ value: "", label: "-- Chọn xe --" }, ...(xeData?.data || []).map((x: any) => ({ value: String(x.id_xe), label: `${x.ten_xe} (${x.bien_so})` }))]} />
        <FieldSelect label="Loại bảo trì" value={addForm.loai_bao_tri} onChange={v => setAddForm(p => ({ ...p, loai_bao_tri: v }))} options={BAOTRI_LOAI_OPTIONS} />
        <FieldTextarea label="Mô tả nguyên nhân" value={addForm.mo_ta_nguyen_nhan} onChange={v => setAddForm(p => ({ ...p, mo_ta_nguyen_nhan: v }))} />
        <div className="flex gap-2 mt-4 justify-end">
          <Btn variant="secondary" onClick={() => setShowAdd(false)}>Hủy</Btn>
          <Btn onClick={handleAdd} disabled={!addForm.id_xe}><Plus className="w-4 h-4" />Thêm</Btn>
        </div>
      </Modal>

      {/* Detail popup */}
      {popup && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4" onClick={closePopup}>
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            {/* Header */}
            <div className="flex items-center justify-between p-5 border-b dark:border-gray-700">
              <div>
                <p className="font-semibold text-gray-900 dark:text-white">{fmtMaBaoTri(popup.id_baotri)}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{popup.ten_xe || `Xe #${popup.id_xe}`} · {popup.bien_so}</p>
              </div>
              <div className="flex items-center gap-2">
                {!editMode && !deleteConfirm && (
                  <>
                    <Btn size="sm" onClick={() => { setEditMode(true); setDeleteConfirm(false); }}>
                      <Pencil className="w-3 h-3" />Sửa
                    </Btn>
                    <Btn size="sm" variant="danger" onClick={() => { setDeleteConfirm(true); setEditMode(false); }}>
                      <Trash2 className="w-3 h-3" />Xóa
                    </Btn>
                  </>
                )}
                <button onClick={closePopup} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 cursor-pointer ml-1">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-5 space-y-4">
              {/* Delete confirm */}
              {deleteConfirm && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-900/20 space-y-2">
                  <p className="text-sm text-red-700 dark:text-red-400 font-medium">Xóa yêu cầu bảo trì này? Không thể hoàn tác.</p>
                  <div className="flex gap-2">
                    <Btn size="sm" variant="danger" onClick={handleDelete} disabled={deleting} className="flex-1 justify-center">
                      {deleting ? "Đang xóa..." : "Xóa ngay"}
                    </Btn>
                    <Btn size="sm" variant="secondary" onClick={() => setDeleteConfirm(false)} className="flex-1 justify-center">Hủy</Btn>
                  </div>
                </div>
              )}

              {editMode ? (
                <div className="space-y-3">
                  <FieldSelect label="Trạng thái" value={editForm.trang_thai} onChange={v => setEditForm(p => ({ ...p, trang_thai: v }))}
                    options={BAOTRI_TRANG_THAI_OPTIONS} />
                  <FieldSelect label="Loại bảo trì" value={editForm.loai_bao_tri} onChange={v => setEditForm(p => ({ ...p, loai_bao_tri: v }))} options={BAOTRI_LOAI_OPTIONS} />
                  <FieldInput label="Ngày bắt đầu" value={editForm.ngay_bat_dau} onChange={v => setEditForm(p => ({ ...p, ngay_bat_dau: v }))} type="date" />
                  <FieldInput label="Ngày kết thúc" value={editForm.ngay_ket_thuc} onChange={v => setEditForm(p => ({ ...p, ngay_ket_thuc: v }))} type="date" />
                  <FieldTextarea label="Mô tả nguyên nhân" value={editForm.mo_ta_nguyen_nhan} onChange={v => setEditForm(p => ({ ...p, mo_ta_nguyen_nhan: v }))} />
                  <div className="flex gap-2 justify-end pt-2">
                    <Btn variant="secondary" onClick={() => setEditMode(false)}>Hủy</Btn>
                    <Btn onClick={handleEditSave} disabled={saving}>{saving ? "Đang lưu..." : "Lưu thay đổi"}</Btn>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {([
                    ["Trạng thái", null],
                    ["Loại bảo trì", BAOTRI_LOAI_LABEL[popup.loai_bao_tri] || "—"],
                    ["Ngày bắt đầu", popup.ngay_bat_dau ? fmtDate(popup.ngay_bat_dau) : "—"],
                    ["Ngày kết thúc", popup.ngay_ket_thuc ? fmtDate(popup.ngay_ket_thuc) : "—"],
                    ["Mô tả nguyên nhân", popup.mo_ta_nguyen_nhan || "—"],
                  ] as [string, string | null][]).map(([label, value]) => (
                    <div key={label} className="flex gap-3 text-sm border-b dark:border-gray-700 pb-2 last:border-0 items-start">
                      <span className="text-gray-500 dark:text-gray-400 w-36 flex-shrink-0">{label}</span>
                      {value === null
                        ? <span className={`text-xs font-medium px-2 py-1 rounded-full ${BAOTRI_TT_COLOR[popup.trang_thai] || "bg-gray-100 text-gray-600"}`}>{ttLabel(popup.trang_thai)}</span>
                        : <span className="text-gray-800 dark:text-gray-200 break-words">{value}</span>
                      }
                    </div>
                  ))}
                  {popup.trang_thai === "hoan_thanh" && (
                    <div className="pt-1">
                      <button onClick={() => { closePopup(); openCostModal(popup.id_baotri); }}
                        className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 text-sm font-medium border border-green-200 dark:border-green-800 hover:bg-green-100 dark:hover:bg-green-900/40 transition-colors cursor-pointer">
                        <CreditCard className="w-4 h-4" />
                        Ghi nhận chi phí bảo trì
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Chi phí bảo trì modal */}
      <Modal open={showCostModal} onClose={() => setShowCostModal(false)} title="Ghi nhận chi phí bảo trì">
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
          Phiếu bảo trì <span className="font-semibold">{costForId ? `BT${String(costForId).padStart(5, "0")}` : ""}</span> đã hoàn thành. Vui lòng ghi nhận chi phí.
        </p>
        <FieldSelect label="Loại chi phí" value={costForm.loai_chi_phi} onChange={v => setCostForm(p => ({ ...p, loai_chi_phi: v }))} options={CHI_PHI_LOAI_OPTIONS} />
        <FieldSelect label="Hạng mục" value={costForm.hang_muc} onChange={v => setCostForm(p => ({ ...p, hang_muc: v }))} options={CHI_PHI_HANG_MUC_OPTIONS} />
        <FieldInput label="Số tiền (đ)" value={costForm.so_tien} onChange={v => setCostForm(p => ({ ...p, so_tien: v }))} type="number" placeholder="VD: 150000" />
        <FieldTextarea label="Ghi chú (tuỳ chọn)" value={costForm.noi_dung} onChange={v => setCostForm(p => ({ ...p, noi_dung: v }))} />
        <div className="flex gap-2 pt-2 justify-end">
          <Btn variant="secondary" onClick={() => setShowCostModal(false)}>Bỏ qua</Btn>
          <Btn onClick={handleCostSave} disabled={costSaving || !costForm.so_tien}>
            {costSaving ? "Đang lưu..." : "Lưu chi phí"}
          </Btn>
        </div>
      </Modal>
    </div>
  );
}

// ===== DU LIEU XE =====
