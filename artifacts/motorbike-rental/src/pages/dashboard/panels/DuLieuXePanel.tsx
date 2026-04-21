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

export function DuLieuXePanel() {
  const { data: xeData } = useFetch<any>(`${API}/xe?limit=200`);
  const { data, loading, refresh } = useFetch<any>(`${API}/dulieu?limit=100`);
  const [showAdd, setShowAdd] = useState(false);
  const [searchDL, setSearchDL] = useState("");
  const [editRow, setEditRow] = useState<any | null>(null);
  const [deleteRow, setDeleteRow] = useState<any | null>(null);
  const [donList, setDonList] = useState<any[]>([]);
  const [loadingDon, setLoadingDon] = useState(false);
  const emptyForm = { id_xe: "", id_don: "", km_bat_dau: "", km_ket_thuc: "" };
  const [form, setForm] = useState<typeof emptyForm>(emptyForm);

  const fetchDon = async (id_xe: string) => {
    if (!id_xe) { setDonList([]); return; }
    setLoadingDon(true);
    try {
      const r = await authFetch(`${API}/dulieu/don-theo-xe/${id_xe}`);
      const d = await r.json();
      setDonList(d.data || []);
    } finally { setLoadingDon(false); }
  };

  const handleXeChange = (v: string) => {
    setForm(p => ({ ...p, id_xe: v, id_don: "" }));
    fetchDon(v);
  };

  const tongQD = form.km_bat_dau && form.km_ket_thuc
    ? (Number(form.km_ket_thuc) - Number(form.km_bat_dau))
    : null;

  const handleAdd = async () => {
    await authFetch(`${API}/dulieu`, "POST", {
      id_xe: Number(form.id_xe),
      id_don: form.id_don ? Number(form.id_don) : undefined,
      km_ban_dau: form.km_bat_dau ? Number(form.km_bat_dau) : undefined,
      km_ket_thuc: form.km_ket_thuc ? Number(form.km_ket_thuc) : undefined,
    });
    refresh(); setShowAdd(false); setForm(emptyForm); setDonList([]);
  };

  const openEdit = async (d: any) => {
    setEditRow(d);
    setForm({ id_xe: String(d.id_xe), id_don: d.id_don ? String(d.id_don) : "", km_bat_dau: d.km_ban_dau ? String(d.km_ban_dau) : "", km_ket_thuc: d.km_ket_thuc ? String(d.km_ket_thuc) : "" });
    await fetchDon(String(d.id_xe));
  };

  const handleEdit = async () => {
    if (!editRow) return;
    await authFetch(`${API}/dulieu/${editRow.id_dulieu}`, "PUT", {
      id_don: form.id_don ? Number(form.id_don) : null,
      km_ban_dau: form.km_bat_dau ? Number(form.km_bat_dau) : null,
      km_ket_thuc: form.km_ket_thuc ? Number(form.km_ket_thuc) : null,
    });
    refresh(); setEditRow(null); setForm(emptyForm); setDonList([]);
  };

  const handleDelete = async () => {
    if (!deleteRow) return;
    await authFetch(`${API}/dulieu/${deleteRow.id_dulieu}`, "DELETE");
    refresh(); setDeleteRow(null);
  };

  const fmtMaDon2 = (id: number | null) => id ? `DH${String(id).padStart(5, "0")}` : "—";

  const donOptions = [
    { value: "", label: loadingDon ? "Đang tải..." : "-- Không chọn --" },
    ...donList.map((o: any) => ({
      value: String(o.id_don),
      label: `${fmtMaDon2(o.id_don)} — ${o.ten_khach || "Khách"} (${o.trang_thai || ""})`,
    })),
  ];

  const sharedFormFields = (
    <>
      <FieldSelect label="Đơn thuê liên quan" value={form.id_don} onChange={v => setForm(p => ({ ...p, id_don: v }))} options={donOptions} />
      <FieldInput label="KM bắt đầu (odometer)" value={form.km_bat_dau} onChange={v => setForm(p => ({ ...p, km_bat_dau: v }))} type="number" />
      <FieldInput label="KM kết thúc (odometer)" value={form.km_ket_thuc} onChange={v => setForm(p => ({ ...p, km_ket_thuc: v }))} type="number" />
      <div className="px-1 py-2 rounded-lg bg-gray-50 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 flex items-center justify-between">
        <span className="text-sm text-gray-500 dark:text-gray-400">Tổng quãng đường (tự tính)</span>
        <span className="font-semibold text-primary text-sm">
          {tongQD !== null ? (tongQD < 0 ? <span className="text-red-500">Sai dữ liệu</span> : `${tongQD.toLocaleString()} km`) : "—"}
        </span>
      </div>
    </>
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <h2 className="text-base font-semibold text-gray-900 dark:text-white">Dữ Liệu Xe</h2>
        <div className="flex gap-2">
          <Btn variant="ghost" onClick={refresh}><RefreshCw className="w-3 h-3" /></Btn>
          <Btn onClick={() => { setShowAdd(true); setForm(emptyForm); setDonList([]); }}><Plus className="w-4 h-4" />Ghi nhận</Btn>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 mb-3">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
          <input value={searchDL} onChange={e => setSearchDL(e.target.value)}
            placeholder="Tìm tên xe, biển số, mã đơn..."
            className="w-full pl-8 pr-3 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/40" />
          {searchDL && <button onClick={() => setSearchDL("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"><X className="w-3.5 h-3.5" /></button>}
        </div>
      </div>
      {loading ? <Spinner /> : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b dark:border-gray-700">
                {["#", "Xe", "Biển số", "Mã đơn thuê", "KM bắt đầu", "KM kết thúc", "Tổng quãng đường", "Ngày ghi", ""].map(h => (
                  <th key={h} className="text-left py-2 px-3 text-xs font-medium text-gray-500 dark:text-gray-400 whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(() => {
                const dlList = searchDL
                  ? (data?.data || []).filter((d: any) => {
                      const q = searchDL.toLowerCase();
                      return (d.ten_xe || "").toLowerCase().includes(q) || (d.bien_so || "").toLowerCase().includes(q) || (d.id_don ? fmtMaDon2(d.id_don).toLowerCase().includes(q) : false);
                    })
                  : (data?.data || []);
                if (dlList.length === 0) return <tr><td colSpan={9} className="text-center py-8 text-gray-400 text-sm">Chưa có dữ liệu</td></tr>;
                return dlList.map((d: any) => (
                <tr key={d.id_dulieu} className="border-b dark:border-gray-700/50 border-l-4 border-l-transparent hover:bg-yellow-50/30 dark:hover:bg-yellow-900/5 hover:border-l-[#E4EC04] transition-colors">
                  <td className="py-2 px-3 text-gray-400">{d.id_dulieu}</td>
                  <td className="py-2 px-3 font-medium">{d.ten_xe || `Xe #${d.id_xe}`}</td>
                  <td className="py-2 px-3 text-gray-500">{d.bien_so || "—"}</td>
                  <td className="py-2 px-3">
                    {d.id_don ? <span className="text-xs bg-yellow-50 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 px-2 py-0.5 rounded">{fmtMaDon2(d.id_don)}</span> : <span className="text-gray-400">—</span>}
                  </td>
                  <td className="py-2 px-3 text-gray-700 dark:text-gray-300">{d.km_ban_dau != null ? d.km_ban_dau.toLocaleString() + " km" : "—"}</td>
                  <td className="py-2 px-3 text-gray-700 dark:text-gray-300">{d.km_ket_thuc != null ? d.km_ket_thuc.toLocaleString() + " km" : "—"}</td>
                  <td className="py-2 px-3">
                    {d.tong_quang_duong != null
                      ? <span className="font-semibold text-primary">{d.tong_quang_duong.toLocaleString()} km</span>
                      : <span className="text-gray-400">—</span>}
                  </td>
                  <td className="py-2 px-3 text-gray-400 whitespace-nowrap">{fmtDate(d.thoi_gian_tao)}</td>
                  <td className="py-2 px-3">
                    <div className="flex gap-1 justify-end">
                      <button onClick={() => openEdit(d)} className="p-1.5 rounded hover:bg-blue-50 dark:hover:bg-blue-900/30 text-blue-600 dark:text-blue-400 transition-colors" title="Chỉnh sửa">
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => setDeleteRow(d)} className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-900/30 text-red-500 dark:text-red-400 transition-colors" title="Xóa">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ));
              })()}
            </tbody>
          </table>
        </div>
      )}

      {/* Add modal */}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Ghi Nhận Dữ Liệu Xe">
        <FieldSelect label="Xe" value={form.id_xe} onChange={handleXeChange}
          options={[{ value: "", label: "-- Chọn xe --" }, ...(xeData?.data || []).map((x: any) => ({ value: String(x.id_xe), label: `${x.ten_xe} (${x.bien_so})` }))]} />
        {sharedFormFields}
        <div className="flex gap-2 mt-4 justify-end">
          <Btn variant="secondary" onClick={() => setShowAdd(false)}>Hủy</Btn>
          <Btn onClick={handleAdd} disabled={!form.id_xe}><Plus className="w-4 h-4" />Ghi nhận</Btn>
        </div>
      </Modal>

      {/* Edit modal */}
      <Modal open={!!editRow} onClose={() => { setEditRow(null); setForm(emptyForm); setDonList([]); }} title="Chỉnh Sửa Dữ Liệu Xe">
        {editRow && (
          <>
            <div className="mb-3 px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-700/50 text-sm">
              <span className="text-gray-500">Xe: </span>
              <span className="font-medium">{editRow.ten_xe} ({editRow.bien_so})</span>
            </div>
            {sharedFormFields}
            <div className="flex gap-2 mt-4 justify-end">
              <Btn variant="secondary" onClick={() => { setEditRow(null); setForm(emptyForm); setDonList([]); }}>Hủy</Btn>
              <Btn onClick={handleEdit}><Pencil className="w-4 h-4" />Cập nhật</Btn>
            </div>
          </>
        )}
      </Modal>

      {/* Delete confirm modal */}
      <Modal open={!!deleteRow} onClose={() => setDeleteRow(null)} title="Xác Nhận Xóa">
        {deleteRow && (
          <>
            <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
              Bạn có chắc muốn xóa bản ghi <span className="font-semibold">#{deleteRow.id_dulieu}</span> của xe <span className="font-semibold">{deleteRow.ten_xe}</span>?
            </p>
            <div className="flex gap-2 justify-end">
              <Btn variant="secondary" onClick={() => setDeleteRow(null)}>Hủy</Btn>
              <Btn onClick={handleDelete} className="bg-red-500 hover:bg-red-600 text-white"><Trash2 className="w-4 h-4" />Xóa</Btn>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}

// ===== TIN NHAN =====
