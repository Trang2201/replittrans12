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

const PK_EMPTY_FORM = { id_xe: "", ten_phu_kien: "", trang_thai: "san_sang", gia: "" };
const PK_TRANG_THAI_OPTS = [
  { value: "san_sang", label: "Sẵn sàng" },
  { value: "dang_thue", label: "Đang thuê" },
  { value: "khong_kha_dung", label: "Không khả dụng" },
];

export function PhuKienPanel() {
  const { data, loading, refresh } = useFetch<any>(`${API}/phukien?limit=200`);
  const { data: xeData } = useFetch<any>(`${API}/xe?limit=50`);
  const xeList: any[] = xeData?.data || [];
  const [showAdd, setShowAdd] = useState(false);
  const [editItem, setEditItem] = useState<any>(null);
  const [form, setForm] = useState<any>(PK_EMPTY_FORM);

  const handleAdd = async () => {
    if (!form.id_xe || !form.ten_phu_kien) return;
    await fetch(`${API}/phukien`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id_xe: Number(form.id_xe), ten_phu_kien: form.ten_phu_kien, trang_thai: form.trang_thai, gia: form.gia ? Number(form.gia) : null }) });
    refresh(); setShowAdd(false); setForm(PK_EMPTY_FORM);
  };
  const handleEditSave = async () => {
    await fetch(`${API}/phukien/${editItem.id_phukien}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ten_phu_kien: form.ten_phu_kien, trang_thai: form.trang_thai, gia: form.gia ? Number(form.gia) : null }) });
    refresh(); setEditItem(null); setForm(PK_EMPTY_FORM);
  };
  const handleDelete = async (id: number) => { await fetch(`${API}/phukien/${id}`, { method: "DELETE" }); refresh(); };
  const openEdit = (p: any) => {
    setEditItem(p);
    setForm({ id_xe: String(p.id_xe), ten_phu_kien: p.ten_phu_kien || "", trang_thai: p.trang_thai || "san_sang", gia: p.gia != null ? String(p.gia) : "" });
  };

  const [filterTrangThai, setFilterTrangThai] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const allItems: any[] = data?.data || [];

  // counts for filter cards (computed from full unfiltered list)
  const countTrangThai = (v: string) => v ? allItems.filter(i => i.trang_thai === v).length : allItems.length;
  const items = allItems.filter(i => {
    if (filterTrangThai && i.trang_thai !== filterTrangThai) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      if (!(i.ten_phu_kien?.toLowerCase().includes(q) || i.ten_xe?.toLowerCase().includes(q) || i.bien_so?.toLowerCase().includes(q))) return false;
    }
    return true;
  });

  const groups: { id_xe: number; ten_xe: string; bien_so: string; items: any[] }[] = [];
  const seenXe: Record<number, number> = {};
  for (const item of items) {
    if (seenXe[item.id_xe] === undefined) {
      seenXe[item.id_xe] = groups.length;
      groups.push({ id_xe: item.id_xe, ten_xe: item.ten_xe || "—", bien_so: item.bien_so || "—", items: [] });
    }
    groups[seenXe[item.id_xe]].items.push(item);
  }
  let stt = 0;

  return (
    <div>
      <SectionHeader title="Quản lý Phụ Kiện" action={<Btn onClick={() => setShowAdd(true)}><Plus className="w-4 h-4" />Thêm</Btn>} />

      <FilterPills label="Trạng thái" value={filterTrangThai} onChange={v => setFilterTrangThai(f => f === v ? "" : v)} options={[
        { value: "", label: "Tất cả" },
        { value: "san_sang", label: "Sẵn sàng" },
        { value: "dang_thue", label: "Đang thuê" },
        { value: "khong_kha_dung", label: "Không khả dụng" },
      ]} />
      {/* Search */}
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          placeholder="Tìm theo tên phụ kiện, xe, biển số..."
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          className="w-full pl-9 pr-4 py-2.5 text-sm rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
        />
        {searchQuery && (
          <button onClick={() => setSearchQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {loading && !allItems.length ? <Spinner /> : items.length === 0 ? (
        <div className="text-center py-10 text-gray-400 text-sm">Không có phụ kiện nào phù hợp</div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-100 dark:border-gray-700">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 dark:bg-gray-800/60 border-b border-gray-100 dark:border-gray-700">
                {["STT", "Mã phụ kiện", "Tên phụ kiện", "Xe", "Biển số", "Trạng thái", "Giá", ""].map((c, i) => (
                  <th key={i} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider whitespace-nowrap">{c}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-700/50">
              {groups.map(group => (
                <Fragment key={`group-${group.id_xe}`}>
                  <tr className="bg-blue-50/60 dark:bg-blue-900/10 border-l-4 border-l-primary">
                    <td colSpan={8} className="px-4 py-2">
                      <span className="font-semibold text-primary text-xs">{group.ten_xe}</span>
                      <span className="ml-2 text-xs text-gray-500">{group.bien_so}</span>
                      <span className="ml-2 text-xs text-gray-400">({group.items.length} phụ kiện)</span>
                    </td>
                  </tr>
                  {group.items.map(p => { stt++; return (
                    <tr key={p.id_phukien} className="bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-750 transition-colors">
                      <td className="px-4 py-3 text-gray-500">{stt}</td>
                      <td className="px-4 py-3 text-xs text-gray-500">#PK{String(p.id_phukien).padStart(4, "0")}</td>
                      <td className="px-4 py-3 font-medium text-gray-800 dark:text-gray-200">{p.ten_phu_kien}</td>
                      <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{group.ten_xe}</td>
                      <td className="px-4 py-3 text-xs text-gray-500">{group.bien_so}</td>
                      <td className="px-4 py-3"><Badge status={p.trang_thai} /></td>
                      <td className="px-4 py-3 text-gray-700 dark:text-gray-300 whitespace-nowrap">{p.gia != null ? fmtCurrency(Number(p.gia)) : "—"}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <Btn size="sm" variant="secondary" onClick={() => openEdit(p)}><Pencil className="w-3 h-3" /></Btn>
                          <Btn size="sm" variant="danger" onClick={() => handleDelete(p.id_phukien)}><Trash2 className="w-3 h-3" /></Btn>
                        </div>
                      </td>
                    </tr>
                  ); })}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={showAdd} onClose={() => { setShowAdd(false); setForm(PK_EMPTY_FORM); }} title="Thêm Phụ Kiện">
        <FieldSelect label="Xe" value={form.id_xe} onChange={v => setForm((p: any) => ({ ...p, id_xe: v }))} options={[{ value: "", label: "— Chọn xe —" }, ...xeList.map((x: any) => ({ value: String(x.id_xe), label: `${x.ten_xe} — ${x.bien_so}` }))]} />
        <FieldInput label="Tên phụ kiện" value={form.ten_phu_kien} onChange={v => setForm((p: any) => ({ ...p, ten_phu_kien: v }))} required />
        <FieldInput label="Giá (VNĐ)" value={form.gia} onChange={v => setForm((p: any) => ({ ...p, gia: v }))} type="number" />
        <FieldSelect label="Trạng thái" value={form.trang_thai} onChange={v => setForm((p: any) => ({ ...p, trang_thai: v }))} options={PK_TRANG_THAI_OPTS} />
        <div className="flex gap-2 mt-4 justify-end">
          <Btn variant="secondary" onClick={() => { setShowAdd(false); setForm(PK_EMPTY_FORM); }}>Hủy</Btn>
          <Btn onClick={handleAdd} disabled={!form.id_xe || !form.ten_phu_kien}><Plus className="w-4 h-4" />Thêm</Btn>
        </div>
      </Modal>

      <Modal open={!!editItem} onClose={() => { setEditItem(null); setForm(PK_EMPTY_FORM); }} title="Chỉnh sửa Phụ Kiện">
        <FieldInput label="Tên phụ kiện" value={form.ten_phu_kien} onChange={v => setForm((p: any) => ({ ...p, ten_phu_kien: v }))} required />
        <FieldInput label="Giá (VNĐ)" value={form.gia} onChange={v => setForm((p: any) => ({ ...p, gia: v }))} type="number" />
        <FieldSelect label="Trạng thái" value={form.trang_thai} onChange={v => setForm((p: any) => ({ ...p, trang_thai: v }))} options={PK_TRANG_THAI_OPTS} />
        <div className="flex gap-2 mt-4 justify-end">
          <Btn variant="secondary" onClick={() => { setEditItem(null); setForm(PK_EMPTY_FORM); }}>Hủy</Btn>
          <Btn onClick={handleEditSave}><Save className="w-4 h-4" />Lưu</Btn>
        </div>
      </Modal>
    </div>
  );
}

// ===== HINH ANH XE =====
