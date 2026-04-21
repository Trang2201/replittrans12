import { useState, useEffect, useCallback } from "react";
import {
  Plus, Trash2, Tag, Zap, Clock, Search, X, Edit2, Check, AlertCircle,
  Loader2, RefreshCw, ChevronRight, Bike, Copy, PauseCircle, PlayCircle,
} from "lucide-react";
import {
  API, fmtCurrency, fmtDate,
  Btn, Modal, FieldInput, FieldSelect, FieldTextarea,
  authFetch, useFetch, Spinner, SharedDateRangePicker,
} from "./shared";

const FLASH_SALE_DEFAULT = {
  ten_ma: "",
  mo_ta: "",
  gia_tri: "",
  loai_giam: "phan_tram",
  ngay_ap_dung: "",
  ngay_ket_thuc: "",
  ap_dung_tat_ca: true,
  id_xe_list: [] as number[],
};

const COUPON_DEFAULT = {
  ten_ma: "",
  mo_ta: "",
  gia_tri: "",
  loai_giam: "phan_tram",
  ngay_ap_dung: "",
  ngay_ket_thuc: "",
  ap_dung_tat_ca: true,
  id_xe_list: [] as number[],
};

function SaleStatusBadge({ item }: { item: any }) {
  const now = new Date();
  const start = new Date(item.ngay_ap_dung);
  const end = new Date(item.ngay_ket_thuc);
  if (item.trang_thai === "tam_dung") return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-orange-100 text-orange-600 dark:bg-orange-500/15 dark:text-orange-400 border border-orange-300 dark:border-orange-500/30"><PauseCircle className="w-3 h-3" />Tạm dừng</span>;
  if (now < start) return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400 border border-amber-300 dark:border-amber-500/30"><Clock className="w-3 h-3" />Sắp diễn ra</span>;
  if (now > end) return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-gray-100 text-gray-500 dark:bg-zinc-500/15 dark:text-zinc-400 border border-gray-300 dark:border-zinc-500/30">Đã kết thúc</span>;
  return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-500/30"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse" />Đang diễn ra</span>;
}

function CountdownBadge({ endDate }: { endDate: string }) {
  const [left, setLeft] = useState("");
  useEffect(() => {
    const update = () => {
      const diff = new Date(endDate).getTime() - Date.now();
      if (diff <= 0) { setLeft("Đã kết thúc"); return; }
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      if (h > 24) setLeft(`${Math.floor(h / 24)} ngày ${h % 24}h`);
      else setLeft(`${h}h ${m}m ${s}s`);
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [endDate]);
  return <span className="text-xs text-amber-600 dark:text-amber-400">{left}</span>;
}

function XePickerModal({ open, onClose, selected, onSave }: {
  open: boolean; onClose: () => void;
  selected: number[]; onSave: (ids: number[]) => void;
}) {
  const [checked, setChecked] = useState<number[]>(selected);
  const [search, setSearch] = useState("");
  const { data, loading } = useFetch<any>(`${API}/xe?limit=50&trang_thai=san_sang`);
  const bikes = (data?.data || []).filter((xe: any) =>
    !search || xe.ten_xe.toLowerCase().includes(search.toLowerCase()) || xe.hang_xe?.toLowerCase().includes(search.toLowerCase())
  );
  useEffect(() => { setChecked(selected); }, [open]);

  const toggle = (id: number) => setChecked(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id]);

  return (
    <Modal open={open} onClose={onClose} title="Chọn xe áp dụng Flash Sale">
      <div className="relative mb-3">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Tìm tên xe, hãng..."
          className="w-full pl-8 pr-3 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/40" />
      </div>
      {loading ? <div className="flex justify-center py-6"><Spinner /></div> : (
        <div className="max-h-64 overflow-y-auto space-y-1 pr-1">
          {bikes.map((xe: any) => (
            <label key={xe.id_xe} className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors ${checked.includes(xe.id_xe) ? "bg-primary/10 border border-primary/30" : "hover:bg-gray-50 dark:hover:bg-gray-700/50 border border-transparent"}`}>
              <input type="checkbox" checked={checked.includes(xe.id_xe)} onChange={() => toggle(xe.id_xe)} className="w-4 h-4 accent-primary" />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-gray-900 dark:text-white truncate">{xe.ten_xe}</div>
                <div className="text-xs text-gray-500">{xe.hang_xe} · {fmtCurrency(xe.gia_thue)}/ngày</div>
              </div>
              {checked.includes(xe.id_xe) && <Check className="w-4 h-4 text-primary flex-shrink-0" />}
            </label>
          ))}
          {bikes.length === 0 && <p className="text-center text-sm text-gray-500 py-4">Không tìm thấy xe nào</p>}
        </div>
      )}
      <div className="flex items-center justify-between mt-4 pt-4 border-t dark:border-gray-700">
        <span className="text-sm text-gray-500">Đã chọn <strong className="text-primary">{checked.length}</strong> xe</span>
        <div className="flex gap-2">
          <Btn variant="secondary" onClick={onClose}>Hủy</Btn>
          <Btn onClick={() => { onSave(checked); onClose(); }}>Xác nhận</Btn>
        </div>
      </div>
    </Modal>
  );
}

export function KhuyenMaiPanel() {
  const [tab, setTab] = useState<"flash_sale" | "ma_giam_gia">("flash_sale");
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [editItem, setEditItem] = useState<any>(null);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [flashForm, setFlashForm] = useState({ ...FLASH_SALE_DEFAULT });
  const [couponForm, setCouponForm] = useState({ ...COUPON_DEFAULT });
  const [showXePicker, setShowXePicker] = useState(false);
  const [showCouponXePicker, setShowCouponXePicker] = useState(false);
  const [search, setSearch] = useState("");
  const [tuNgay, setTuNgay] = useState("");
  const [denNgay, setDenNgay] = useState("");
  const [quickLabel, setQuickLabel] = useState("Lọc theo ngày");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await authFetch(`${API}/khuyenmai/all`);
      const d = await r.json();
      setItems(d.data || []);
    } catch { } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const filtered = items.filter(k => {
    const matchTab = k.loai === tab;
    const matchSearch = !search || k.ten_ma.toLowerCase().includes(search.toLowerCase()) || (k.mo_ta || "").toLowerCase().includes(search.toLowerCase());
    const kDate = k.ngay_ap_dung ? k.ngay_ap_dung.slice(0, 10) : "";
    const matchFrom = !tuNgay || kDate >= tuNgay;
    const matchTo = !denNgay || kDate <= denNgay;
    return matchTab && matchSearch && matchFrom && matchTo;
  });

  const handleSaveFlash = async () => {
    setSaving(true);
    try {
      const payload = {
        ten_ma: flashForm.ten_ma,
        mo_ta: flashForm.mo_ta,
        gia_tri: Number(flashForm.gia_tri),
        loai_giam: flashForm.loai_giam,
        ngay_ap_dung: flashForm.ngay_ap_dung,
        ngay_ket_thuc: flashForm.ngay_ket_thuc,
        loai: "flash_sale",
        ap_dung_tat_ca: flashForm.ap_dung_tat_ca,
        id_xe_list: flashForm.id_xe_list,
      };
      const url = editItem ? `${API}/khuyenmai/${editItem.id_khuyenmai}` : `${API}/khuyenmai`;
      await authFetch(url, editItem ? "PUT" : "POST", payload);
      setShowAdd(false); setEditItem(null); setFlashForm({ ...FLASH_SALE_DEFAULT });
      load();
    } catch (e) { console.error("Lỗi lưu flash sale:", e); } finally { setSaving(false); }
  };

  const handleSaveCoupon = async () => {
    setSaving(true);
    try {
      const payload = {
        ten_ma: couponForm.ten_ma,
        mo_ta: couponForm.mo_ta,
        gia_tri: Number(couponForm.gia_tri),
        loai_giam: couponForm.loai_giam,
        ngay_ap_dung: couponForm.ngay_ap_dung,
        ngay_ket_thuc: couponForm.ngay_ket_thuc,
        loai: "ma_giam_gia",
        ap_dung_tat_ca: couponForm.ap_dung_tat_ca,
        id_xe_list: couponForm.id_xe_list,
      };
      const url = editItem ? `${API}/khuyenmai/${editItem.id_khuyenmai}` : `${API}/khuyenmai`;
      await authFetch(url, editItem ? "PUT" : "POST", payload);
      setShowAdd(false); setEditItem(null); setCouponForm({ ...COUPON_DEFAULT });
      load();
    } catch (e) { console.error("Lỗi lưu mã giảm giá:", e); } finally { setSaving(false); }
  };

  const handleDelete = async (id: number) => {
    setDeleting(id);
    try {
      await authFetch(`${API}/khuyenmai/${id}`, { method: "DELETE" });
      setItems(p => p.filter(k => k.id_khuyenmai !== id));
    } catch { } finally { setDeleting(null); }
  };

  const [toggling, setToggling] = useState<number | null>(null);

  const isChuaBatDau = (item: any) => new Date() < new Date(item.ngay_ap_dung);
  const isDaKetThuc = (item: any) => new Date() > new Date(item.ngay_ket_thuc);
  const isTamDung = (item: any) => item.trang_thai === "tam_dung";
  const canEditDelete = (item: any) => isChuaBatDau(item) || isTamDung(item);
  const canPause = (item: any) => !isDaKetThuc(item) && !isTamDung(item);

  const handleToggleTrangThai = async (item: any) => {
    setToggling(item.id_khuyenmai);
    try {
      const next = item.trang_thai === "tam_dung" ? "hoat_dong" : "tam_dung";
      await authFetch(`${API}/khuyenmai/${item.id_khuyenmai}/trang-thai`, "PATCH", { trang_thai: next });
      load();
    } catch (e) { console.error(e); } finally { setToggling(null); }
  };

  const handleCopy = (item: any) => {
    setEditItem(null);
    if (item.loai === "flash_sale") {
      setFlashForm({
        ten_ma: item.ten_ma + " (bản sao)",
        mo_ta: item.mo_ta || "",
        gia_tri: String(item.gia_tri),
        loai_giam: item.loai_giam,
        ngay_ap_dung: "",
        ngay_ket_thuc: "",
        ap_dung_tat_ca: item.ap_dung_tat_ca,
        id_xe_list: item.id_xe_list || [],
      });
    } else {
      setCouponForm({
        ten_ma: item.ten_ma + " (bản sao)",
        mo_ta: item.mo_ta || "",
        gia_tri: String(item.gia_tri),
        loai_giam: item.loai_giam,
        ngay_ap_dung: "",
        ngay_ket_thuc: "",
        ap_dung_tat_ca: item.ap_dung_tat_ca,
        id_xe_list: item.id_xe_list || [],
      });
    }
    setShowAdd(true);
  };

  const openEdit = (item: any) => {
    setEditItem(item);
    if (item.loai === "flash_sale") {
      setFlashForm({
        ten_ma: item.ten_ma,
        mo_ta: item.mo_ta || "",
        gia_tri: String(item.gia_tri),
        loai_giam: item.loai_giam,
        ngay_ap_dung: item.ngay_ap_dung ? new Date(item.ngay_ap_dung).toISOString().slice(0, 16) : "",
        ngay_ket_thuc: item.ngay_ket_thuc ? new Date(item.ngay_ket_thuc).toISOString().slice(0, 16) : "",
        ap_dung_tat_ca: item.ap_dung_tat_ca,
        id_xe_list: item.id_xe_list || [],
      });
    } else {
      setCouponForm({
        ten_ma: item.ten_ma,
        mo_ta: item.mo_ta || "",
        gia_tri: String(item.gia_tri),
        loai_giam: item.loai_giam,
        ngay_ap_dung: item.ngay_ap_dung ? new Date(item.ngay_ap_dung).toISOString().slice(0, 16) : "",
        ngay_ket_thuc: item.ngay_ket_thuc ? new Date(item.ngay_ket_thuc).toISOString().slice(0, 16) : "",
        ap_dung_tat_ca: item.ap_dung_tat_ca,
        id_xe_list: item.id_xe_list || [],
      });
    }
    setShowAdd(true);
  };

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <div>
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">Quản lý Khuyến Mãi</h2>
          <p className="text-xs text-gray-500 mt-0.5">Flash Sale & mã giảm giá cho khách hàng</p>
        </div>
        <div className="flex gap-2">
          <Btn variant="secondary" onClick={load}><RefreshCw className="w-4 h-4" /></Btn>
          <Btn onClick={() => { setEditItem(null); setFlashForm({ ...FLASH_SALE_DEFAULT }); setCouponForm({ ...COUPON_DEFAULT }); setShowAdd(true); }}>
            <Plus className="w-4 h-4" />Tạo mới
          </Btn>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-4 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl w-fit">
        {([["flash_sale", "⚡ Flash Sale"], ["ma_giam_gia", "🏷️ Mã giảm giá"]] as const).map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)}
            className={`px-4 py-1.5 text-sm font-medium rounded-lg transition-colors ${tab === id ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm" : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"}`}>
            {label}
          </button>
        ))}
      </div>

      {/* Search + Date filter */}
      <div className="flex items-center gap-2 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Tìm tên, mô tả..."
            className="w-full pl-8 pr-3 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/40" />
          {search && <button onClick={() => setSearch("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"><X className="w-3.5 h-3.5" /></button>}
        </div>
        <SharedDateRangePicker
          tuNgay={tuNgay} denNgay={denNgay} quickLabel={quickLabel}
          onQuickChange={(label, tu, den) => { setQuickLabel(label); setTuNgay(tu); setDenNgay(den); }}
          onCustomChange={(tu, den) => { setQuickLabel("Tùy chỉnh"); setTuNgay(tu); setDenNgay(den); }}
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Spinner /></div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <Zap className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">Chưa có {tab === "flash_sale" ? "flash sale" : "mã giảm giá"} nào</p>
          <button onClick={() => setShowAdd(true)} className="mt-2 text-primary text-sm hover:underline">+ Tạo ngay</button>
        </div>
      ) : tab === "flash_sale" ? (
        <div className="space-y-3">
          {filtered.map((item: any) => {
            const now = new Date();
            const isActive = new Date(item.ngay_ap_dung) <= now && now <= new Date(item.ngay_ket_thuc);
            return (
              <div key={item.id_khuyenmai} className={`bg-white dark:bg-gray-800 border rounded-xl p-4 transition-shadow hover:shadow-md ${isActive ? "border-amber-400/50 dark:border-amber-400/30" : "border-gray-200 dark:border-gray-700"}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`p-2 rounded-xl flex-shrink-0 ${isActive ? "bg-amber-500/15 text-amber-400" : "bg-gray-100 dark:bg-gray-700 text-gray-400"}`}>
                      <Zap className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-gray-900 dark:text-white">{item.ten_ma}</span>
                        <SaleStatusBadge item={item} />
                      </div>
                      {item.mo_ta && <p className="text-xs text-gray-500 mt-0.5 truncate">{item.mo_ta}</p>}
                    </div>
                  </div>
                  <div className="flex gap-1 flex-shrink-0 items-center">
                    {canPause(item) && (
                      <button onClick={() => handleToggleTrangThai(item)} disabled={toggling === item.id_khuyenmai} title="Tạm dừng"
                        className="p-1.5 rounded-lg hover:bg-orange-50 dark:hover:bg-orange-900/20 text-gray-400 hover:text-orange-500 transition-colors">
                        {toggling === item.id_khuyenmai ? <Loader2 className="w-4 h-4 animate-spin" /> : <PauseCircle className="w-4 h-4" />}
                      </button>
                    )}
                    {isTamDung(item) && (
                      <button onClick={() => handleToggleTrangThai(item)} disabled={toggling === item.id_khuyenmai} title="Kích hoạt lại"
                        className="p-1.5 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-900/20 text-gray-400 hover:text-emerald-500 transition-colors">
                        {toggling === item.id_khuyenmai ? <Loader2 className="w-4 h-4 animate-spin" /> : <PlayCircle className="w-4 h-4" />}
                      </button>
                    )}
                    {canEditDelete(item) ? (
                      <>
                        <button onClick={() => openEdit(item)} title="Chỉnh sửa" className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400 hover:text-gray-600 transition-colors"><Edit2 className="w-4 h-4" /></button>
                        <button onClick={() => handleDelete(item.id_khuyenmai)} disabled={deleting === item.id_khuyenmai} title="Xóa"
                          className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-gray-400 hover:text-red-500 transition-colors">
                          {deleting === item.id_khuyenmai ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                        </button>
                      </>
                    ) : (
                      <button onClick={() => handleCopy(item)} title="Sao chép" className="p-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 text-gray-400 hover:text-blue-500 transition-colors flex items-center gap-1 text-xs pr-2">
                        <Copy className="w-4 h-4" /><span className="hidden sm:inline">Sao chép</span>
                      </button>
                    )}
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-2">
                    <div className="text-gray-400 mb-0.5">Giảm giá</div>
                    <div className="font-bold text-lg text-yellow-600 dark:text-primary">
                      {item.loai_giam === "phan_tram" ? `-${item.gia_tri}%` : `-${fmtCurrency(item.gia_tri)}`}
                    </div>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-2">
                    <div className="text-gray-400 mb-0.5">Áp dụng</div>
                    <div className="font-medium text-gray-700 dark:text-gray-200">
                      {item.ap_dung_tat_ca ? "Tất cả xe" : `${(item.id_xe_list || []).length} xe`}
                    </div>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-2">
                    <div className="text-gray-400 mb-0.5">Bắt đầu</div>
                    <div className="font-medium text-gray-700 dark:text-gray-200">{fmtDate(item.ngay_ap_dung)}</div>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-2">
                    <div className="text-gray-400 mb-0.5">{isActive ? "Còn lại" : "Kết thúc"}</div>
                    {isActive ? <CountdownBadge endDate={item.ngay_ket_thuc} /> : <div className="font-medium text-gray-700 dark:text-gray-200">{fmtDate(item.ngay_ket_thuc)}</div>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item: any) => (
            <div key={item.id_khuyenmai} className="bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-xl p-4 hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start mb-2">
                <span className="font-bold text-yellow-600 dark:text-primary text-lg">{item.ten_ma}</span>
                <div className="flex gap-1 items-center">
                  {canPause(item) && (
                    <button onClick={() => handleToggleTrangThai(item)} disabled={toggling === item.id_khuyenmai} title="Tạm dừng"
                      className="p-1 rounded hover:bg-orange-50 dark:hover:bg-orange-900/20 text-gray-400 hover:text-orange-500">
                      {toggling === item.id_khuyenmai ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <PauseCircle className="w-3.5 h-3.5" />}
                    </button>
                  )}
                  {isTamDung(item) && (
                    <button onClick={() => handleToggleTrangThai(item)} disabled={toggling === item.id_khuyenmai} title="Kích hoạt lại"
                      className="p-1 rounded hover:bg-emerald-50 dark:hover:bg-emerald-900/20 text-gray-400 hover:text-emerald-500">
                      {toggling === item.id_khuyenmai ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <PlayCircle className="w-3.5 h-3.5" />}
                    </button>
                  )}
                  {canEditDelete(item) ? (
                    <>
                      <button onClick={() => openEdit(item)} title="Chỉnh sửa" className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400"><Edit2 className="w-3.5 h-3.5" /></button>
                      <button onClick={() => handleDelete(item.id_khuyenmai)} disabled={deleting === item.id_khuyenmai} title="Xóa" className="p-1 rounded hover:bg-red-50 dark:hover:bg-red-900/20 text-gray-400 hover:text-red-500">
                        {deleting === item.id_khuyenmai ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                      </button>
                    </>
                  ) : (
                    <button onClick={() => handleCopy(item)} title="Sao chép" className="p-1 rounded hover:bg-blue-50 dark:hover:bg-blue-900/20 text-gray-400 hover:text-blue-500 flex items-center gap-1 text-xs pr-1">
                      <Copy className="w-3.5 h-3.5" /><span>Sao chép</span>
                    </button>
                  )}
                </div>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-3 min-h-[20px]">{item.mo_ta || "—"}</p>
              <div className="flex justify-between text-xs text-gray-500 mb-2">
                <span>Giảm: <strong className="text-gray-700 dark:text-gray-200">{item.loai_giam === "phan_tram" ? `${item.gia_tri}%` : fmtCurrency(item.gia_tri)}</strong></span>
                <span>HSD: {item.ngay_ket_thuc ? fmtDate(item.ngay_ket_thuc) : "—"}</span>
              </div>
              <div className="flex items-center justify-between">
                <SaleStatusBadge item={item} />
                <span className="text-xs text-gray-400">{item.ap_dung_tat_ca ? "Tất cả xe" : `${(item.id_xe_list || []).length} xe cụ thể`}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Flash Sale Add/Edit Modal */}
      <Modal open={showAdd && tab === "flash_sale"} onClose={() => { setShowAdd(false); setEditItem(null); }}
        title={editItem ? "Sửa Flash Sale" : "⚡ Tạo Flash Sale"}>
        <FieldInput label="Tên chương trình" value={flashForm.ten_ma} onChange={v => setFlashForm(p => ({ ...p, ten_ma: v }))} required placeholder="VD: Hè Rực Rỡ 2025" />
        <FieldTextarea label="Mô tả" value={flashForm.mo_ta} onChange={v => setFlashForm(p => ({ ...p, mo_ta: v }))} placeholder="Mô tả ngắn gọn về chương trình..." />
        <div className="grid grid-cols-2 gap-3">
          <FieldSelect label="Loại giảm" value={flashForm.loai_giam} onChange={v => setFlashForm(p => ({ ...p, loai_giam: v }))}
            options={[{ value: "phan_tram", label: "Phần trăm (%)" }, { value: "so_tien", label: "Số tiền (VNĐ)" }]} />
          <FieldInput label={flashForm.loai_giam === "phan_tram" ? "Mức giảm (%)" : "Số tiền giảm (đ)"}
            value={flashForm.gia_tri} onChange={v => setFlashForm(p => ({ ...p, gia_tri: v }))} type="number"
            placeholder={flashForm.loai_giam === "phan_tram" ? "VD: 20" : "VD: 50000"} required />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <FieldInput label="Bắt đầu" value={flashForm.ngay_ap_dung} onChange={v => setFlashForm(p => ({ ...p, ngay_ap_dung: v }))} type="datetime-local" required />
          <FieldInput label="Kết thúc" value={flashForm.ngay_ket_thuc} onChange={v => setFlashForm(p => ({ ...p, ngay_ket_thuc: v }))} type="datetime-local" required />
        </div>
        <div className="space-y-2">
          <label className="text-xs font-medium text-gray-600 dark:text-gray-400 block">Áp dụng cho</label>
          <div className="flex gap-2">
            {[{ v: true, l: "Tất cả xe" }, { v: false, l: "Xe được chọn" }].map(({ v, l }) => (
              <button key={String(v)} onClick={() => setFlashForm(p => ({ ...p, ap_dung_tat_ca: v }))}
                className={`flex-1 py-2 text-sm rounded-lg border-2 transition-colors font-medium ${flashForm.ap_dung_tat_ca === v ? "border-primary bg-primary/10 text-primary" : "border-gray-200 dark:border-gray-600 hover:border-gray-300"}`}>
                {l}
              </button>
            ))}
          </div>
          {!flashForm.ap_dung_tat_ca && (
            <button onClick={() => setShowXePicker(true)}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-dashed border-gray-300 dark:border-gray-600 hover:border-primary hover:text-primary text-sm transition-colors text-gray-500">
              <span className="flex items-center gap-2"><Bike className="w-4 h-4" />Đã chọn {flashForm.id_xe_list.length} xe</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
        <div className="flex gap-2 mt-4 justify-end">
          <Btn variant="secondary" onClick={() => { setShowAdd(false); setEditItem(null); }}>Hủy</Btn>
          <Btn onClick={handleSaveFlash} disabled={saving || !flashForm.ten_ma || !flashForm.gia_tri || !flashForm.ngay_ap_dung || !flashForm.ngay_ket_thuc}>
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
            {editItem ? "Lưu thay đổi" : "Tạo Flash Sale"}
          </Btn>
        </div>
      </Modal>

      {/* Coupon Add/Edit Modal */}
      <Modal open={showAdd && tab === "ma_giam_gia"} onClose={() => { setShowAdd(false); setEditItem(null); }}
        title={editItem ? "Sửa mã giảm giá" : "🏷️ Tạo mã giảm giá"}>
        <FieldInput label="Mã giảm giá" value={couponForm.ten_ma} onChange={v => setCouponForm(p => ({ ...p, ten_ma: v }))} required placeholder="VD: SUMMER25" />
        <FieldTextarea label="Mô tả" value={couponForm.mo_ta} onChange={v => setCouponForm(p => ({ ...p, mo_ta: v }))} />
        <div className="grid grid-cols-2 gap-3">
          <FieldSelect label="Loại giảm" value={couponForm.loai_giam} onChange={v => setCouponForm(p => ({ ...p, loai_giam: v }))}
            options={[{ value: "phan_tram", label: "Phần trăm (%)" }, { value: "so_tien", label: "Số tiền (VNĐ)" }]} />
          <FieldInput label={couponForm.loai_giam === "phan_tram" ? "Mức giảm (%)" : "Số tiền giảm (đ)"}
            value={couponForm.gia_tri} onChange={v => setCouponForm(p => ({ ...p, gia_tri: v }))} type="number" required />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <FieldInput label="Bắt đầu" value={couponForm.ngay_ap_dung} onChange={v => setCouponForm(p => ({ ...p, ngay_ap_dung: v }))} type="datetime-local" required />
          <FieldInput label="Hết hạn" value={couponForm.ngay_ket_thuc} onChange={v => setCouponForm(p => ({ ...p, ngay_ket_thuc: v }))} type="datetime-local" required />
        </div>
        <div className="space-y-2">
          <label className="text-xs font-medium text-gray-600 dark:text-gray-400 block">Áp dụng cho</label>
          <div className="flex gap-2">
            {[{ v: true, l: "Tất cả xe" }, { v: false, l: "Xe được chọn" }].map(({ v, l }) => (
              <button key={String(v)} onClick={() => setCouponForm(p => ({ ...p, ap_dung_tat_ca: v }))}
                className={`flex-1 py-2 text-sm rounded-lg border-2 transition-colors font-medium ${couponForm.ap_dung_tat_ca === v ? "border-primary bg-primary/10 text-primary" : "border-gray-200 dark:border-gray-600 hover:border-gray-300"}`}>
                {l}
              </button>
            ))}
          </div>
          {!couponForm.ap_dung_tat_ca && (
            <button onClick={() => setShowCouponXePicker(true)}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-dashed border-gray-300 dark:border-gray-600 hover:border-primary hover:text-primary text-sm transition-colors text-gray-500">
              <span className="flex items-center gap-2"><Bike className="w-4 h-4" />Đã chọn {couponForm.id_xe_list.length} xe</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
        <div className="flex gap-2 mt-4 justify-end">
          <Btn variant="secondary" onClick={() => { setShowAdd(false); setEditItem(null); }}>Hủy</Btn>
          <Btn onClick={handleSaveCoupon} disabled={saving || !couponForm.ten_ma || !couponForm.gia_tri || !couponForm.ngay_ap_dung || !couponForm.ngay_ket_thuc}>
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Tag className="w-4 h-4" />}
            {editItem ? "Lưu thay đổi" : "Tạo mã"}
          </Btn>
        </div>
      </Modal>

      {/* Xe Picker — Flash Sale */}
      <XePickerModal open={showXePicker} onClose={() => setShowXePicker(false)}
        selected={flashForm.id_xe_list}
        onSave={ids => setFlashForm(p => ({ ...p, id_xe_list: ids }))} />

      {/* Xe Picker — Mã giảm giá */}
      <XePickerModal open={showCouponXePicker} onClose={() => setShowCouponXePicker(false)}
        selected={couponForm.id_xe_list}
        onSave={ids => setCouponForm(p => ({ ...p, id_xe_list: ids }))} />
    </div>
  );
}
