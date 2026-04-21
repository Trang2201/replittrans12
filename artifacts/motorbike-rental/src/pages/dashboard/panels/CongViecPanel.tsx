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

export function CongViecPanel() {
  const [filterStatus, setFilterStatus] = useState("");
  const url = `${API}/congviec?limit=50${filterStatus ? `&trang_thai=${filterStatus}` : ""}`;
  const { data, loading, refresh } = useFetch<any>(url, [filterStatus]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ tieu_de: "", mo_ta: "", loai: "khac", do_uu_tien: "binh_thuong", ngay_cong_viec: "", ngay_ket_thuc: "" });
  const [completing, setCompleting] = useState<number | null>(null);
  const items: any[] = data?.data?.length ? data.data : [];

  const handleAdd = async () => {
    if (!form.ngay_cong_viec) return;
    await authFetch(`${API}/congviec`, "POST", {
      ...form,
      ngay_bat_dau: form.ngay_cong_viec,
      ngay_ket_thuc: form.ngay_ket_thuc || undefined,
      mo_ta: form.mo_ta || form.tieu_de,
    });
    refresh();
    setShowAdd(false);
  };

  const handleComplete = async (id: number, is_completed: boolean) => {
    setCompleting(id);
    await authFetch(`${API}/congviec/${id}`, "PUT", { is_completed });
    await refresh();
    setCompleting(null);
  };

  const CONGVIEC_FILTERS = [
    { value: "", label: "Tất cả" },
    { value: "chua_bat_dau", label: "Chưa bắt đầu" },
    { value: "dang_thuc_hien", label: "Đang thực hiện" },
    { value: "hoan_thanh", label: "Hoàn thành" },
    { value: "qua_han", label: "Quá hạn" },
  ];

  const statusBadge = (tt: string) => {
    const cls =
      tt === "hoan_thanh"    ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400" :
      tt === "dang_thuc_hien"? "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400" :
      tt === "qua_han"       ? "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400" :
                               "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400";
    const label =
      tt === "hoan_thanh" ? "Hoàn thành" :
      tt === "dang_thuc_hien" ? "Đang thực hiện" :
      tt === "qua_han" ? "Quá hạn" : "Chưa bắt đầu";
    return <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${cls}`}>{label}</span>;
  };

  return (
    <div>
      <SectionHeader title="Quản lý Công Việc" action={<Btn onClick={() => setShowAdd(true)}><Plus className="w-4 h-4" />Tạo</Btn>} />
      <FilterPills value={filterStatus} onChange={v => setFilterStatus(v)} options={CONGVIEC_FILTERS} />
      {loading && !items.length ? <Spinner /> : (
        <Table
          cols={["#", "Mô tả", "Loại", "Ngày CV", "Trạng thái", "Hoàn thành"]}
          rows={items.map((c: any) => [
            c.id_congviec,
            c.tieu_de || c.mo_ta || "—",
            c.loai || "—",
            fmtDate(c.ngay_cong_viec || c.ngay_bat_dau),
            statusBadge(c.trang_thai),
            <label className={`flex items-center justify-center gap-1.5 cursor-pointer ${completing === c.id_congviec ? "opacity-50 pointer-events-none" : ""}`}>
              <div className={`w-[18px] h-[18px] rounded border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
                c.is_completed ? "bg-green-500 border-green-500" : "border-gray-300 dark:border-gray-500 bg-white dark:bg-gray-700"
              }`} onClick={() => handleComplete(c.id_congviec, !c.is_completed)}>
                {c.is_completed && <Check className="w-3 h-3 text-white" />}
              </div>
            </label>,
          ])}
        />
      )}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Tạo Công Việc">
        <FieldInput label="Tiêu đề / Mô tả *" value={form.tieu_de} onChange={v => setForm(p => ({ ...p, tieu_de: v }))} required />
        <FieldTextarea label="Chi tiết" value={form.mo_ta} onChange={v => setForm(p => ({ ...p, mo_ta: v }))} />
        <FieldSelect label="Loại" value={form.loai} onChange={v => setForm(p => ({ ...p, loai: v }))} options={[{ value: "bao_tri", label: "Bảo trì" }, { value: "ve_sinh", label: "Vệ sinh" }, { value: "kiem_ke", label: "Kiểm kê" }, { value: "khac", label: "Khác" }]} />
        <FieldSelect label="Độ ưu tiên" value={form.do_uu_tien} onChange={v => setForm(p => ({ ...p, do_uu_tien: v }))} options={[{ value: "cao", label: "Cao" }, { value: "binh_thuong", label: "Bình thường" }, { value: "thap", label: "Thấp" }]} />
        <FieldInput label="Ngày công việc *" value={form.ngay_cong_viec} onChange={v => setForm(p => ({ ...p, ngay_cong_viec: v }))} type="date" />
        <FieldInput label="Ngày kết thúc" value={form.ngay_ket_thuc} onChange={v => setForm(p => ({ ...p, ngay_ket_thuc: v }))} type="date" />
        <div className="flex gap-2 mt-4 justify-end">
          <Btn variant="secondary" onClick={() => setShowAdd(false)}>Hủy</Btn>
          <Btn onClick={handleAdd} disabled={!form.tieu_de || !form.ngay_cong_viec}><Plus className="w-4 h-4" />Tạo</Btn>
        </div>
      </Modal>
    </div>
  );
}

// ===== BAO TRI =====
const CHI_PHI_LOAI_LABEL: Record<string, string> = {
  bao_duong: "Bảo dưỡng", sua_chua: "Sửa chữa", thay_the: "Thay thế", rua_xe: "Rửa xe",
};
const CHI_PHI_LOAI_OPTIONS = [
  { value: "bao_duong", label: "Bảo dưỡng" },
  { value: "sua_chua", label: "Sửa chữa" },
  { value: "thay_the", label: "Thay thế" },
  { value: "rua_xe", label: "Rửa xe" },
];
const CHI_PHI_HANG_MUC_LABEL: Record<string, string> = {
  dong_co: "Động cơ", truyen_dong: "Truyền động", banh_xe: "Bánh xe", phanh: "Phanh",
  dien: "Điện", guong: "Gương", khung_xe: "Khung xe", vo_xe: "Vỏ xe", yen_xe: "Yên xe", ve_sinh: "Vệ sinh",
};
const CHI_PHI_HANG_MUC_OPTIONS = [
  { value: "dong_co", label: "Động cơ" }, { value: "truyen_dong", label: "Truyền động" },
  { value: "banh_xe", label: "Bánh xe" }, { value: "phanh", label: "Phanh" },
  { value: "dien", label: "Điện" }, { value: "guong", label: "Gương" },
  { value: "khung_xe", label: "Khung xe" }, { value: "vo_xe", label: "Vỏ xe" },
  { value: "yen_xe", label: "Yên xe" }, { value: "ve_sinh", label: "Vệ sinh" },
];
const BAOTRI_LOAI_LABEL: Record<string, string> = {
  dinh_ky: "Định kỳ", khac: "Khác",
};
const BAOTRI_LOAI_OPTIONS = [
  { value: "dinh_ky", label: "Định kỳ" },
  { value: "khac", label: "Khác" },
];
const BAOTRI_TRANG_THAI_OPTIONS = [
  { value: "chua_bat_dau", label: "Chưa bắt đầu" },
  { value: "dang_thuc_hien", label: "Đang thực hiện" },
  { value: "hoan_thanh", label: "Hoàn thành" },
  { value: "qua_han", label: "Quá hạn" },
  { value: "huy", label: "Hủy" },
];
const BAOTRI_TT_COLOR: Record<string, string> = {
  chua_bat_dau:    "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300",
  dang_thuc_hien:  "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300",
  hoan_thanh:      "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400",
  qua_han:         "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400",
  huy:             "bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500",
};
