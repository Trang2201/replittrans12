import { useState, useEffect, useRef, useCallback, useMemo, Fragment } from "react";
import { useLocation } from "wouter";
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
  XE_LOAI_LBL, PIE_COLORS, REPORT_TABS,
  BAOTRI_LOAI_LBL, CONGVIEC_LOAI_LBL,
  PRIORITY_LBL, PRIORITY_COLOR,
  DON_STATUS_LBL, XE_STATUS_LBL, TICKET_STATUS_LBL, BAOTRI_STATUS_LBL, CONGVIEC_STATUS_LBL,
  exportXLSXMulti,
} from "./shared";

function ChartCard({ title, children, className = "" }: { title: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-white dark:bg-gray-800 rounded-xl p-5 border border-gray-100 dark:border-gray-700 ${className}`}>
      <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-4">{title}</h3>
      {children}
    </div>
  );
}

function PieLegend({ data, colors }: { data: { name: string; value: number }[]; colors: string[] }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <div className="flex flex-col justify-center gap-1.5 min-w-0">
      {data.map((d, i) => (
        <div key={i} className="flex items-center gap-2 text-xs min-w-0">
          <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: colors[i % colors.length] }} />
          <span className="text-gray-600 dark:text-gray-400 truncate flex-1">{d.name}</span>
          <span className="font-semibold text-gray-800 dark:text-gray-200 flex-shrink-0">{d.value}</span>
          <span className="text-gray-400 flex-shrink-0">({total > 0 ? Math.round((d.value / total) * 100) : 0}%)</span>
        </div>
      ))}
    </div>
  );
}

// ── Filter Bar ───────────────────────────────────────────────────────────────
interface FilterState { start: Date; end: Date; }

function defaultFilter(): FilterState {
  const now = new Date();
  const start = new Date(now); start.setDate(now.getDate() - 29); start.setHours(0, 0, 0, 0);
  return { start, end: new Date() };
}

function FilterBar({ filter, onChange }: { filter: FilterState; onChange: (f: FilterState) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const fn = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", fn);
    return () => document.removeEventListener("mousedown", fn);
  }, []);

  const toStr = (d: Date) => d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });
  const toInput = (d: Date) => { try { return d.toISOString().slice(0, 10); } catch { return ""; } };
  const set = (s: Date, e: Date) => { onChange({ ...filter, start: s, end: e }); setOpen(false); };
  const now = new Date();

  const presets = [
    { label: "Hôm nay", fn: () => { const s = new Date(now); s.setHours(0,0,0,0); set(s, new Date()); } },
    { label: "Hôm qua", fn: () => { const d = new Date(now); d.setDate(d.getDate()-1); const s = new Date(d); s.setHours(0,0,0,0); const e = new Date(d); e.setHours(23,59,59,999); set(s, e); } },
    { label: "7 ngày qua", fn: () => { const s = new Date(now); s.setDate(s.getDate()-6); s.setHours(0,0,0,0); set(s, new Date()); } },
    { label: "30 ngày qua", fn: () => { const s = new Date(now); s.setDate(s.getDate()-29); s.setHours(0,0,0,0); set(s, new Date()); } },
    { label: "Tháng này", fn: () => { const s = new Date(now.getFullYear(), now.getMonth(), 1); const e = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999); set(s, e); } },
    { label: "Tháng trước", fn: () => { const s = new Date(now.getFullYear(), now.getMonth()-1, 1); const e = new Date(now.getFullYear(), now.getMonth(), 0); e.setHours(23,59,59,999); set(s, e); } },
    { label: "Quý này", fn: () => { const q = Math.floor(now.getMonth()/3); const s = new Date(now.getFullYear(), q*3, 1); set(s, new Date()); } },
    { label: "Năm nay", fn: () => { const s = new Date(now.getFullYear(), 0, 1); set(s, new Date()); } },
  ];

  return (
    <div className="flex flex-wrap items-center gap-2" ref={ref}>
      <div className="relative">
        <button onClick={() => setOpen(o => !o)}
          className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:border-primary/50 transition-colors shadow-sm">
          <Calendar className="w-3.5 h-3.5 text-gray-400" />
          <span>{toStr(filter.start)} — {toStr(filter.end)}</span>
          <ChevronDown className="w-3 h-3 text-gray-400" />
        </button>
        {open && (
          <div className="absolute top-full left-0 mt-1 z-50 flex bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-xl shadow-2xl overflow-hidden min-w-max">
            <div className="w-36 border-r border-gray-100 dark:border-gray-700 py-2">
              <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 px-3 py-1 uppercase tracking-wide">Lọc nhanh</p>
              {presets.map(p => (
                <button key={p.label} onClick={p.fn}
                  className="w-full text-left text-xs px-3 py-2 hover:bg-primary/5 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 transition-colors">
                  {p.label}
                </button>
              ))}
            </div>
            <div className="p-4 space-y-3 w-52">
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">Chọn khoảng ngày</p>
              <div>
                <p className="text-xs text-gray-400 mb-1">Từ ngày</p>
                <input type="date" value={toInput(filter.start)}
                  onChange={e => e.target.value && onChange({ ...filter, start: new Date(e.target.value + "T00:00:00") })}
                  className="w-full text-xs border border-gray-200 dark:border-gray-600 rounded-lg px-2 py-1.5 bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-1 focus:ring-primary/40" />
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-1">Đến ngày</p>
                <input type="date" value={toInput(filter.end)}
                  onChange={e => { if (e.target.value) { const d = new Date(e.target.value + "T23:59:59"); onChange({ ...filter, end: d }); } }}
                  className="w-full text-xs border border-gray-200 dark:border-gray-600 rounded-lg px-2 py-1.5 bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-1 focus:ring-primary/40" />
              </div>
              <button onClick={() => setOpen(false)}
                className="w-full py-1.5 text-xs font-medium rounded-lg bg-primary text-white hover:bg-primary/90 transition-colors">
                Áp dụng
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function GrowthBadge({ v }: { v: number }) {
  if (!v && v !== 0) return null;
  const up = v >= 0;
  return (
    <span className={`inline-flex items-center gap-0.5 text-xs font-semibold px-1.5 py-0.5 rounded-full ${up ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"}`}>
      {up ? "▲" : "▼"} {Math.abs(v)}%
    </span>
  );
}

// ── Tab: Tổng quan ───────────────────────────────────────────────────────────
const XE_STATUS_COLORS: Record<string, string> = { san_sang: "#22c55e", da_dat: "#eab308", dang_thue: "#3b82f6", dang_bao_tri: "#f97316", ngung_hoat_dong: "#6b7280" };
const DON_STATUS_COLORS: Record<string, string> = { cho_xac_nhan: "#eab308", cho_ky_hop_dong: "#8b5cf6", cho_nhan_xe: "#06b6d4", dang_thue: "#3b82f6", hoan_tat: "#22c55e", huy: "#ef4444" };
const BAOTRI_STATUS_COLORS: Record<string, string> = { chua_bat_dau: "#6b7280", dang_thuc_hien: "#3b82f6", hoan_thanh: "#22c55e", qua_han: "#ef4444", huy: "#9ca3af" };

function StarRow({ n }: { n: number }) {
  return (
    <span className="flex gap-0.5">
      {[1,2,3,4,5].map(i => (
        <Star key={i} className={`w-3 h-3 ${i <= n ? "fill-yellow-400 text-yellow-400" : "text-gray-300 dark:text-gray-600"}`} />
      ))}
    </span>
  );
}

function PendingCard({ icon: Icon, label, count, sub, color, urgent }: { icon: any; label: string; count: number; sub?: string; color: string; urgent?: boolean }) {
  return (
    <div className={`bg-white dark:bg-gray-800 border rounded-xl p-4 flex items-start gap-3 ${urgent && count > 0 ? "border-red-200 dark:border-red-800" : "border-gray-100 dark:border-gray-700"}`}>
      <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${color}`}>
        <Icon className="w-4 h-4 text-white" />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
        <p className={`text-xl font-bold ${urgent && count > 0 ? "text-red-600 dark:text-red-400" : "text-gray-900 dark:text-white"}`}>{count}</p>
        {sub && <p className="text-xs text-gray-400 truncate">{sub}</p>}
      </div>
    </div>
  );
}

function DonutCard({ title, data, colorMap, labelMap }: { title: string; data: { trang_thai: string; value: number }[]; colorMap: Record<string, string>; labelMap: Record<string, string> }) {
  const pieData = data.map(d => ({ name: labelMap[d.trang_thai] || d.trang_thai, value: d.value, key: d.trang_thai }));
  const total = pieData.reduce((s, d) => s + d.value, 0);
  return (
    <ChartCard title={title}>
      <div className="flex items-center gap-4">
        <ResponsiveContainer width={120} height={120}>
          <PieChart>
            <Pie data={pieData} cx="50%" cy="50%" innerRadius={35} outerRadius={55} dataKey="value" strokeWidth={1}>
              {pieData.map((d, i) => <Cell key={i} fill={colorMap[d.key] || PIE_COLORS[i % PIE_COLORS.length]} />)}
            </Pie>
            <Tooltip formatter={(v: any, name: string) => [v, name]} />
          </PieChart>
        </ResponsiveContainer>
        <div className="flex-1 space-y-1.5 min-w-0">
          {pieData.map((d, i) => (
            <div key={i} className="flex items-center gap-2 text-xs">
              <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: colorMap[d.key] || PIE_COLORS[i % PIE_COLORS.length] }} />
              <span className="text-gray-600 dark:text-gray-400 flex-1 truncate">{d.name}</span>
              <span className="font-semibold text-gray-800 dark:text-gray-200">{d.value}</span>
              <span className="text-gray-400">({total > 0 ? Math.round((d.value / total) * 100) : 0}%)</span>
            </div>
          ))}
        </div>
      </div>
    </ChartCard>
  );
}

function TabTongQuan({ data, stats }: { data?: any; stats: any }) {
  const { data: pending } = useFetch<any>(`${API}/dashboard/pending-items`);
  const trend = data?.trend || [];
  const revByHang = (data?.revenue_by_hang || []).map((x: any) => ({ name: x.hang_xe || "Khác", value: Number(x.doanh_thu) }));
  const revByKhach = (data?.revenue_by_khach || []).map((x: any) => ({ name: x.ten || "Ẩn danh", value: Number(x.doanh_thu) }));
  const xeByStatus: { trang_thai: string; value: number }[] = data?.xe_by_status || [];
  const donByStatus: { trang_thai: string; value: number }[] = data?.don_by_status || [];
  const baotriRecent: any[] = data?.baotri_recent || [];
  const dgSummary = data?.danhgia_summary || { avg_sao: 0, tong: 0 };
  const dgRecent: any[] = data?.danhgia_recent || [];
  const kmActiveCount: number = data?.khuyenmai_active_count ?? 0;

  const csvData = trend.map((r: any) => ({ "Kỳ": r.label, "Doanh thu": r.doanh_thu, "Số đơn": r.don }));

  return (
    <div className="space-y-5">
      {/* KPI stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard title="Doanh thu kỳ này" value={fmtCurrency(data?.summary?.doanh_thu ?? stats?.doanh_thu_thang ?? 0)} icon={DollarSign} color="bg-green-500" />
        <StatCard title="Đơn thuê kỳ này" value={data?.summary?.don ?? stats?.tong_don ?? 0} sub={`${stats?.don_dang_thue || 0} đang thuê`} icon={ClipboardList} color="bg-blue-500" />
        <StatCard title="Khách hàng" value={data?.summary?.khach ?? stats?.tong_khach ?? 0} icon={Users} color="bg-cyan-500" />
        <StatCard title="Tổng xe" value={data?.summary?.xe ?? stats?.tong_xe ?? 0} sub={`${stats?.xe_san_sang || 0} sẵn sàng`} icon={Bike} color="bg-purple-500" />
        <StatCard title="Ticket đang mở" value={stats?.ticket_chua_xu_ly ?? 0} icon={AlertCircle} color="bg-red-500" />
      </div>

      {/* Việc cần xử lý */}
      <div>
        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-3">Việc cần xử lý</h3>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <PendingCard icon={AlertCircle} label="Ticket chờ xử lý" count={pending?.open_tickets_count ?? 0} sub={pending?.open_tickets?.[0]?.tieu_de} color="bg-red-500" urgent />
          <PendingCard icon={MessageSquare} label="Tin nhắn chờ phản hồi" count={pending?.unread_convs_count ?? 0} sub={pending?.unread_convs?.[0]?.ten_khach} color="bg-blue-500" />
          <PendingCard icon={CreditCard} label="Hóa đơn chưa thu" count={pending?.unpaid_hoadon_count ?? 0} sub={pending?.tong_no_chua_thu ? fmtCurrency(pending.tong_no_chua_thu) : undefined} color="bg-orange-500" urgent />
          <PendingCard icon={FileText} label="Hợp đồng chưa ký" count={pending?.unsigned_hopdong_count ?? 0} sub={pending?.unsigned_hopdong?.[0]?.ten_khach} color="bg-yellow-500" />
        </div>
      </div>

      {/* Biểu đồ doanh thu */}
      <ChartCard title="Doanh thu & Số đơn theo thời gian">
        <ResponsiveContainer width="100%" height={220}>
          <ComposedChart data={trend} margin={{ top: 0, right: 10, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="grTQ" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#22c55e" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
            <XAxis dataKey="label" tick={{ fontSize: 10 }} />
            <YAxis yAxisId="left" tick={{ fontSize: 10 }} tickFormatter={v => fmt(v)} />
            <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10 }} />
            <Tooltip formatter={(v: any, name: string) => name === "doanh_thu" ? [fmtCurrency(Number(v)), "Doanh thu"] : [v, "Số đơn"]} />
            <Legend formatter={(v: string) => v === "doanh_thu" ? "Doanh thu" : "Số đơn"} />
            <Area yAxisId="left" type="monotone" dataKey="doanh_thu" stroke="#22c55e" fill="url(#grTQ)" strokeWidth={2} />
            <Bar yAxisId="right" dataKey="don" fill="#3b82f6" opacity={0.7} radius={[3,3,0,0]} barSize={14} />
          </ComposedChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* Donut charts: xe status + don status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {xeByStatus.length > 0 && (
          <DonutCard title="Trạng thái đội xe" data={xeByStatus} colorMap={XE_STATUS_COLORS} labelMap={XE_STATUS_LBL} />
        )}
        {donByStatus.length > 0 && (
          <DonutCard title="Trạng thái đơn thuê (kỳ này)" data={donByStatus} colorMap={DON_STATUS_COLORS} labelMap={DON_STATUS_LBL} />
        )}
      </div>

      {/* Doanh số theo hãng + khách hàng */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {revByHang.length > 0 && (
          <ChartCard title="Doanh số theo hãng xe">
            <ResponsiveContainer width="100%" height={Math.max(160, revByHang.length * 30)}>
              <BarChart data={revByHang} layout="vertical" margin={{ top: 0, right: 10, left: 5, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
                <XAxis type="number" tick={{ fontSize: 9 }} tickFormatter={v => fmt(v)} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={65} />
                <Tooltip formatter={(v: any) => [fmtCurrency(v), "Doanh thu"]} />
                <Bar dataKey="value" fill="#3b82f6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}
        {revByKhach.length > 0 && (
          <ChartCard title="Doanh thu theo khách hàng">
            <ResponsiveContainer width="100%" height={Math.max(160, revByKhach.length * 30)}>
              <BarChart data={revByKhach} layout="vertical" margin={{ top: 0, right: 10, left: 5, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
                <XAxis type="number" tick={{ fontSize: 9 }} tickFormatter={v => fmt(v)} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={80} />
                <Tooltip formatter={(v: any) => [fmtCurrency(v), "Doanh thu"]} />
                <Bar dataKey="value" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}
      </div>

      {/* Bảo trì + Đánh giá + Khuyến mãi */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Bảo trì gần đây */}
        <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-3 flex items-center gap-2">
            <Wrench className="w-4 h-4 text-orange-500" />Bảo trì gần đây
          </h3>
          {baotriRecent.length === 0 ? (
            <p className="text-xs text-gray-400 py-4 text-center">Không có dữ liệu</p>
          ) : (
            <div className="space-y-2">
              {baotriRecent.map((b: any, i: number) => (
                <div key={i} className="flex items-center gap-3 py-1.5 border-b border-gray-50 dark:border-gray-700 last:border-0">
                  <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: BAOTRI_STATUS_COLORS[b.trang_thai] || "#6b7280" }} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-gray-800 dark:text-gray-200 truncate">{b.ten_xe} <span className="text-gray-400">· {b.bien_so}</span></p>
                    <p className="text-xs text-gray-400">{BAOTRI_LOAI_LBL[b.loai_bao_tri] || b.loai_bao_tri}</p>
                  </div>
                  <span className="text-xs px-2 py-0.5 rounded-full flex-shrink-0" style={{ backgroundColor: `${BAOTRI_STATUS_COLORS[b.trang_thai]}20`, color: BAOTRI_STATUS_COLORS[b.trang_thai] || "#6b7280" }}>
                    {BAOTRI_STATUS_LBL[b.trang_thai] || b.trang_thai}
                  </span>
                  <span className="text-xs text-gray-400 flex-shrink-0">{b.ngay_bat_dau ? fmtDate(b.ngay_bat_dau) : "—"}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Đánh giá & Khuyến mãi */}
        <div className="space-y-4">
          {/* Đánh giá tổng quan */}
          <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-3 flex items-center gap-2">
              <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />Đánh giá khách hàng
            </h3>
            <div className="flex items-center gap-4 mb-3">
              <div className="text-center">
                <p className="text-3xl font-bold text-yellow-500">{Number(dgSummary.avg_sao).toFixed(1)}</p>
                <StarRow n={Math.round(dgSummary.avg_sao)} />
                <p className="text-xs text-gray-400 mt-0.5">{dgSummary.tong} đánh giá</p>
              </div>
              <div className="flex-1 space-y-2">
                {dgRecent.slice(0, 3).map((r: any, i: number) => (
                  <div key={i} className="flex items-start gap-2">
                    <StarRow n={r.so_sao} />
                    <p className="text-xs text-gray-600 dark:text-gray-400 truncate flex-1">{r.noi_dung || <span className="italic text-gray-400">Không có nội dung</span>}</p>
                    <span className="text-xs text-gray-400 flex-shrink-0">{r.ten_khach}</span>
                  </div>
                ))}
                {dgRecent.length === 0 && <p className="text-xs text-gray-400">Chưa có đánh giá trong kỳ</p>}
              </div>
            </div>
          </div>

          {/* Khuyến mãi */}
          <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl p-4 flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-pink-500 flex items-center justify-center flex-shrink-0">
              <Tag className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400">Khuyến mãi đang hoạt động</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{kmActiveCount}</p>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}

// ── Tab: Doanh thu ───────────────────────────────────────────────────────────
function TabDoanhThu({ data }: { data: any }) {
  const trend = data?.trend || [];
  const byHangXeRaw: any[] = data?.by_hang_xe || [];
  const byLoaiXeRaw: any[] = data?.by_loai_xe || [];
  const byKhachRaw: any[] = data?.by_khach || [];
  const revByXeRaw: any[] = data?.rev_by_xe || [];
  const growth = data?.growth ?? 0;
  const duKien = data?.du_kien_doanh_thu ?? 0;
  const donThueList: any[] = data?.don_thue_list || [];

  const byHangXeMapped = byHangXeRaw.map(x => ({ name: x.hang_xe || "Khác", key: x.hang_xe || "Khác", value: Number(x.doanh_thu) }));
  const byLoaiXeMapped = byLoaiXeRaw.map(x => ({ name: XE_LOAI_LBL[x.loai_xe] || x.loai_xe || "Khác", key: x.loai_xe || "Khác", value: Number(x.doanh_thu) }));
  const byKhachMapped = byKhachRaw.map(x => ({ name: x.ten || "Ẩn danh", key: x.ten || "Ẩn danh", value: Number(x.doanh_thu) }));
  const revByXeMapped = revByXeRaw.map(x => ({ name: x.ten_xe || x.bien_so || "—", key: x.ten_xe || x.bien_so || "—", value: Number(x.doanh_thu) }));

  const DOW_LBL = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
  const byThuData = (() => {
    const map: Record<number, { doanh_thu: number; so_don: number }> = {};
    (data?.by_thu || []).forEach((x: any) => { map[Number(x.dow)] = x; });
    return [1, 2, 3, 4, 5, 6, 0].map(dow => ({
      name: DOW_LBL[dow], key: DOW_LBL[dow],
      value: Number(map[dow]?.doanh_thu || 0),
      so_don: Number(map[dow]?.so_don || 0),
    }));
  })();

  const DURATION_BUCKETS = ["1 ngày", "2 ngày", "3–5 ngày", "6–10 ngày", "11–30 ngày", "30+ ngày"];
  const byThoiLuongData = (() => {
    const buckets = [0, 0, 0, 0, 0, 0];
    (data?.by_thoiluong || []).forEach((x: any) => {
      const d = Number(x.so_ngay); const n = Number(x.so_don);
      if (d <= 1) buckets[0] += n;
      else if (d === 2) buckets[1] += n;
      else if (d <= 5) buckets[2] += n;
      else if (d <= 10) buckets[3] += n;
      else if (d <= 30) buckets[4] += n;
      else buckets[5] += n;
    });
    return DURATION_BUCKETS.map((name, i) => ({ name, key: name, value: buckets[i] })).filter(b => b.value > 0);
  })();

  const phiPhatSinhRaw: any[] = data?.phi_phat_sinh || [];
  const tongPhiPhatSinh = phiPhatSinhRaw.reduce((s: number, x: any) => s + Number(x.tong_tien), 0);

  const [sortDTHangXe,     setSortDTHangXe]     = useState<"desc"|"asc">("desc");
  const [sortDTLoaiXe,     setSortDTLoaiXe]     = useState<"desc"|"asc">("desc");
  const [sortDTKhach,      setSortDTKhach]      = useState<"desc"|"asc">("desc");
  const [sortDTRevXe,      setSortDTRevXe]      = useState<"desc"|"asc">("desc");
  const [sortDTPhiPS,      setSortDTPhiPS]      = useState<"desc"|"asc">("desc");
  const [sortDTThu,        setSortDTThu]        = useState<"desc"|"asc">("desc");
  const [sortDTThoiLuong,  setSortDTThoiLuong]  = useState<"desc"|"asc">("desc");

  const byHangXe      = [...byHangXeMapped].sort((a,b)    => sortDTHangXe    === "desc" ? b.value - a.value : a.value - b.value);
  const byLoaiXe      = [...byLoaiXeMapped].sort((a,b)    => sortDTLoaiXe    === "desc" ? b.value - a.value : a.value - b.value);
  const byKhach       = [...byKhachMapped].sort((a,b)     => sortDTKhach     === "desc" ? b.value - a.value : a.value - b.value);
  const revByXe       = [...revByXeMapped].sort((a,b)     => sortDTRevXe     === "desc" ? b.value - a.value : a.value - b.value);
  const byThuSorted   = [...byThuData].sort((a,b)         => sortDTThu       === "desc" ? b.value - a.value : a.value - b.value);
  const byTLSorted    = [...byThoiLuongData].sort((a,b)   => sortDTThoiLuong === "desc" ? b.value - a.value : a.value - b.value);
  const byPhiPS    = [...phiPhatSinhRaw]
    .map((x: any) => ({
      name: x.ten_chi_phi,
      value: Number(x.tong_tien),
      so_lan: Number(x.so_lan),
      ten_xe: x.ten_xe || null,
      bien_so: x.bien_so || null,
      ten_phukien: x.ten_phukien || null,
      ten_xe_phukien: x.ten_xe_phukien || null,
      bien_so_phukien: x.bien_so_phukien || null,
    }))
    .sort((a, b) => sortDTPhiPS === "desc" ? b.value - a.value : a.value - b.value);

  const [chartFilter, setChartFilter] = useState<{ dim: string; key: string; label: string } | null>(null);

  const handleBarClick = (dim: string, entry: any) => {
    if (chartFilter?.dim === dim && chartFilter?.key === entry.key) {
      setChartFilter(null);
    } else {
      setChartFilter({ dim, key: entry.key, label: entry.name });
    }
  };

  const DOW_NAME_MAP = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
  const getDurationBucket = (ngay_thue: any, ngay_tra: any): string => {
    if (!ngay_thue || !ngay_tra) return "";
    const days = Math.round((new Date(ngay_tra).getTime() - new Date(ngay_thue).getTime()) / 86400000);
    if (days <= 1) return "1 ngày";
    if (days === 2) return "2 ngày";
    if (days <= 5) return "3–5 ngày";
    if (days <= 10) return "6–10 ngày";
    if (days <= 30) return "11–30 ngày";
    return "30+ ngày";
  };

  const filteredList = chartFilter ? donThueList.filter(t => {
    if (chartFilter.dim === "hang_xe") return (t.hang_xe || "Khác") === chartFilter.key;
    if (chartFilter.dim === "loai_xe") return (t.loai_xe || "Khác") === chartFilter.key;
    if (chartFilter.dim === "ten_khach") return t.ten_khach === chartFilter.key;
    if (chartFilter.dim === "ten_xe") return t.ten_xe === chartFilter.key;
    if (chartFilter.dim === "thu") return t.ngay_dat && DOW_NAME_MAP[new Date(t.ngay_dat).getDay()] === chartFilter.key;
    if (chartFilter.dim === "thoiluong") return getDurationBucket(t.ngay_thue, t.ngay_tra) === chartFilter.key;
    return true;
  }) : donThueList;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        <StatCard title="Tổng doanh thu"  value={fmtCurrency(data?.tong_doanh_thu ?? 0)} icon={DollarSign}    color="bg-green-500" />
        <StatCard title="Số đơn thuê"     value={data?.so_don ?? 0}                        icon={ClipboardList} color="bg-blue-500" />
        <StatCard title="Giá trị đơn trung bình"  value={fmtCurrency(data?.avg_don ?? 0)}          icon={TrendingUp}    color="bg-purple-500" />
        <StatCard title="Tăng trưởng doanh thu"  value={`${growth >= 0 ? "+" : ""}${growth}%`}   sub="so kỳ trước"   icon={Activity}      color={growth >= 0 ? "bg-green-500" : "bg-red-500"} />
        <StatCard title="Dự kiến tháng tới" value={fmtCurrency(duKien)}                    sub="từ đơn đang chạy" icon={Zap}          color="bg-blue-500" />
      </div>

      <ChartCard title="Doanh thu theo thời gian">
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={trend} margin={{ top: 0, right: 0, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="grDT2" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#22c55e" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
            <XAxis dataKey="label" tick={{ fontSize: 10 }} />
            <YAxis tick={{ fontSize: 10 }} tickFormatter={v => fmt(v)} />
            <Tooltip formatter={(v: any) => [fmtCurrency(v), "Doanh thu"]} />
            <Area type="monotone" dataKey="doanh_thu" stroke="#22c55e" fill="url(#grDT2)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* Doanh thu theo thứ + Phân bố thời lượng thuê */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ChartCard title={<span className="flex items-center">Doanh thu theo thứ trong tuần<SortToggle dir={sortDTThu} onToggle={() => setSortDTThu(d => d === "desc" ? "asc" : "desc")} /></span>}>
          <p className="text-[10px] text-gray-400 mb-1">Bấm vào thanh để lọc đơn thuê bên dưới</p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={byThuSorted} margin={{ top: 0, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 9 }} tickFormatter={v => fmt(v)} />
              <Tooltip
                formatter={(v: any, _: any, props: any) => [fmtCurrency(v), `${props.payload.so_don} đơn`]}
                labelFormatter={l => `Thứ: ${l}`}
              />
              <Bar dataKey="value" radius={[4, 4, 0, 0]} cursor="pointer" onClick={(entry) => handleBarClick("thu", entry)}>
                {byThuSorted.map((entry, i) => {
                  const isSelected = chartFilter?.dim === "thu" && chartFilter.key === entry.key;
                  const isOtherSelected = chartFilter?.dim === "thu" && chartFilter.key !== entry.key;
                  const maxVal = Math.max(...byThuSorted.map(d => d.value));
                  const isMax = entry.value === maxVal && maxVal > 0;
                  return <Cell key={i} fill={isSelected ? "#15803d" : isMax && !chartFilter ? "#16a34a" : "#4ade80"} opacity={isOtherSelected ? 0.4 : 1} />;
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {byThoiLuongData.length > 0 && (
          <ChartCard title={<span className="flex items-center">Phân bố thời lượng thuê<SortToggle dir={sortDTThoiLuong} onToggle={() => setSortDTThoiLuong(d => d === "desc" ? "asc" : "desc")} /></span>}>
            <p className="text-[10px] text-gray-400 mb-1">Bấm vào thanh để lọc đơn thuê bên dưới</p>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={byTLSorted} margin={{ top: 0, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 9 }} allowDecimals={false} />
                <Tooltip formatter={(v: any) => [`${v} đơn`, "Số đơn"]} labelFormatter={l => `Thời lượng: ${l}`} />
                <Bar dataKey="value" radius={[4, 4, 0, 0]} cursor="pointer" onClick={(entry) => handleBarClick("thoiluong", entry)}>
                  {byTLSorted.map((entry, i) => {
                    const isSelected = chartFilter?.dim === "thoiluong" && chartFilter.key === entry.key;
                    const isOtherSelected = chartFilter?.dim === "thoiluong" && chartFilter.key !== entry.key;
                    const maxVal = Math.max(...byTLSorted.map(d => d.value));
                    const isMax = entry.value === maxVal && maxVal > 0;
                    return <Cell key={i} fill={isSelected ? "#5b21b6" : isMax && !chartFilter ? "#7c3aed" : "#a78bfa"} opacity={isOtherSelected ? 0.4 : 1} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}
      </div>

      {/* 4-chart grid — click a bar to filter the table below */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {byHangXe.length > 0 && (
          <ChartCard title={<span className="flex items-center">Doanh thu theo hãng xe<SortToggle dir={sortDTHangXe} onToggle={() => setSortDTHangXe(d => d === "desc" ? "asc" : "desc")} /></span>}>
            <p className="text-[10px] text-gray-400 mb-1">Bấm vào thanh để lọc đơn thuê bên dưới</p>
            <ResponsiveContainer width="100%" height={Math.max(160, byHangXe.length * 32)}>
              <BarChart data={byHangXe} layout="vertical" margin={{ top: 0, right: 10, left: 5, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
                <XAxis type="number" tick={{ fontSize: 9 }} tickFormatter={v => fmt(v)} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={70} />
                <Tooltip formatter={(v: any) => [fmtCurrency(v), "Doanh thu"]} />
                <Bar dataKey="value" radius={[0, 4, 4, 0]} cursor="pointer" onClick={(entry) => handleBarClick("hang_xe", entry)}>
                  {byHangXe.map((entry, i) => (
                    <Cell key={i} fill={chartFilter?.dim === "hang_xe" && chartFilter.key === entry.key ? "#16a34a" : "#22c55e"} opacity={chartFilter && chartFilter.dim === "hang_xe" && chartFilter.key !== entry.key ? 0.4 : 1} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}
        {byLoaiXe.length > 0 && (
          <ChartCard title={<span className="flex items-center">Doanh thu theo loại xe<SortToggle dir={sortDTLoaiXe} onToggle={() => setSortDTLoaiXe(d => d === "desc" ? "asc" : "desc")} /></span>}>
            <p className="text-[10px] text-gray-400 mb-1">Bấm vào thanh để lọc đơn thuê bên dưới</p>
            <ResponsiveContainer width="100%" height={Math.max(160, byLoaiXe.length * 32)}>
              <BarChart data={byLoaiXe} layout="vertical" margin={{ top: 0, right: 10, left: 5, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
                <XAxis type="number" tick={{ fontSize: 9 }} tickFormatter={v => fmt(v)} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={70} />
                <Tooltip formatter={(v: any) => [fmtCurrency(v), "Doanh thu"]} />
                <Bar dataKey="value" radius={[0, 4, 4, 0]} cursor="pointer" onClick={(entry) => handleBarClick("loai_xe", entry)}>
                  {byLoaiXe.map((entry, i) => (
                    <Cell key={i} fill={chartFilter?.dim === "loai_xe" && chartFilter.key === entry.key ? "#c2410c" : "#f97316"} opacity={chartFilter && chartFilter.dim === "loai_xe" && chartFilter.key !== entry.key ? 0.4 : 1} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}
        {byKhach.length > 0 && (
          <ChartCard title={<span className="flex items-center">Doanh thu theo khách hàng<SortToggle dir={sortDTKhach} onToggle={() => setSortDTKhach(d => d === "desc" ? "asc" : "desc")} /></span>}>
            <p className="text-[10px] text-gray-400 mb-1">Bấm vào thanh để lọc đơn thuê bên dưới</p>
            <ResponsiveContainer width="100%" height={Math.max(160, byKhach.length * 28)}>
              <BarChart data={byKhach} layout="vertical" margin={{ top: 0, right: 10, left: 5, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
                <XAxis type="number" tick={{ fontSize: 9 }} tickFormatter={v => fmt(v)} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 9 }} width={80} />
                <Tooltip formatter={(v: any) => [fmtCurrency(v), "Doanh thu"]} />
                <Bar dataKey="value" radius={[0, 4, 4, 0]} cursor="pointer" onClick={(entry) => handleBarClick("ten_khach", entry)}>
                  {byKhach.map((entry, i) => (
                    <Cell key={i} fill={chartFilter?.dim === "ten_khach" && chartFilter.key === entry.key ? "#6d28d9" : "#8b5cf6"} opacity={chartFilter && chartFilter.dim === "ten_khach" && chartFilter.key !== entry.key ? 0.4 : 1} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}
        {revByXe.length > 0 && (
          <ChartCard title={<span className="flex items-center">Doanh thu theo từng xe<SortToggle dir={sortDTRevXe} onToggle={() => setSortDTRevXe(d => d === "desc" ? "asc" : "desc")} /></span>}>
            <p className="text-[10px] text-gray-400 mb-1">Bấm vào thanh để lọc đơn thuê bên dưới</p>
            <ResponsiveContainer width="100%" height={Math.max(160, revByXe.length * 28)}>
              <BarChart data={revByXe} layout="vertical" margin={{ top: 0, right: 10, left: 5, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
                <XAxis type="number" tick={{ fontSize: 9 }} tickFormatter={v => fmt(v)} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 9 }} width={110} />
                <Tooltip formatter={(v: any) => [fmtCurrency(v), "Doanh thu"]} />
                <Bar dataKey="value" radius={[0, 4, 4, 0]} cursor="pointer" onClick={(entry) => handleBarClick("ten_xe", entry)}>
                  {revByXe.map((entry, i) => (
                    <Cell key={i} fill={chartFilter?.dim === "ten_xe" && chartFilter.key === entry.key ? "#0891b2" : "#06b6d4"} opacity={chartFilter && chartFilter.dim === "ten_xe" && chartFilter.key !== entry.key ? 0.4 : 1} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}
      </div>

      {/* Phí phát sinh theo loại */}
      {byPhiPS.length > 0 && (
        <ChartCard title={
          <span className="flex items-center">
            Doanh thu theo loại phí phát sinh
            <SortToggle dir={sortDTPhiPS} onToggle={() => setSortDTPhiPS(d => d === "desc" ? "asc" : "desc")} />
            <span className="ml-auto text-xs font-normal text-gray-400">Tổng: {fmtCurrency(tongPhiPhatSinh)}</span>
          </span>
        }>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b dark:border-gray-700">
                  <th className="text-left py-2 px-2 font-semibold text-gray-500 dark:text-gray-400">Loại phí</th>
                  <th className="text-left py-2 px-2 font-semibold text-gray-500 dark:text-gray-400">Xe</th>
                  <th className="text-left py-2 px-2 font-semibold text-gray-500 dark:text-gray-400">Phụ kiện</th>
                  <th className="text-right py-2 px-2 font-semibold text-gray-500 dark:text-gray-400">Số lần</th>
                  <th className="text-right py-2 px-2 font-semibold text-gray-500 dark:text-gray-400">Tổng tiền</th>
                  <th className="py-2 px-2 w-32"></th>
                </tr>
              </thead>
              <tbody>
                {byPhiPS.map((row, i) => {
                  const pct = tongPhiPhatSinh > 0 ? Math.round((row.value / tongPhiPhatSinh) * 100) : 0;
                  const xeLabel = row.ten_xe ? `${row.ten_xe}${row.bien_so ? ` (${row.bien_so})` : ""}` : null;
                  const pkLabel = row.ten_phukien || null;
                  const pkXeLabel = row.ten_xe_phukien ? `${row.ten_xe_phukien}${row.bien_so_phukien ? ` (${row.bien_so_phukien})` : ""}` : null;
                  return (
                    <tr key={i} className="border-b dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/30">
                      <td className="py-2 px-2 font-medium text-gray-800 dark:text-gray-200 whitespace-nowrap">{row.name}</td>
                      <td className="py-2 px-2 text-gray-600 dark:text-gray-300">
                        {xeLabel ? (
                          <span className="inline-flex flex-col gap-0.5">
                            <span>{row.ten_xe}</span>
                            {row.bien_so && <span className="text-[10px] text-gray-400 font-mono">{row.bien_so}</span>}
                          </span>
                        ) : <span className="text-gray-300 dark:text-gray-600">—</span>}
                      </td>
                      <td className="py-2 px-2 text-gray-600 dark:text-gray-300">
                        {pkLabel ? (
                          <span className="inline-flex flex-col gap-0.5">
                            <span>{pkLabel}</span>
                            {pkXeLabel && <span className="text-[10px] text-gray-400">của {row.ten_xe_phukien}</span>}
                          </span>
                        ) : <span className="text-gray-300 dark:text-gray-600">—</span>}
                      </td>
                      <td className="py-2 px-2 text-right text-gray-500">{row.so_lan}x</td>
                      <td className="py-2 px-2 text-right font-semibold text-rose-600 dark:text-rose-400 whitespace-nowrap">{fmtCurrency(row.value)}</td>
                      <td className="py-2 px-2">
                        <div className="flex items-center gap-1.5">
                          <div className="flex-1 bg-gray-100 dark:bg-gray-700 rounded-full h-1.5">
                            <div className="bg-rose-500 h-1.5 rounded-full transition-all" style={{ width: `${pct}%` }} />
                          </div>
                          <span className="text-[10px] text-gray-400 w-7 text-right">{pct}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </ChartCard>
      )}

      {/* Bảng tổng hợp toàn bộ đơn thuê */}
      <ChartCard title={
        <div className="flex items-center gap-2 flex-wrap">
          <span>Danh sách tổng hợp đơn thuê ({filteredList.length}{chartFilter ? `/${donThueList.length}` : ""} đơn)</span>
          {chartFilter && (
            <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-primary/10 text-primary border border-primary/20">
              Lọc: {chartFilter.label}
              <button onClick={() => setChartFilter(null)} className="ml-1 hover:text-red-500 transition-colors">✕</button>
            </span>
          )}
        </div>
      }>
        <div className="overflow-x-auto max-h-96 overflow-y-auto">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-white dark:bg-gray-800 z-10">
              <tr className="border-b dark:border-gray-700">
                {["Mã đơn", "Khách hàng", "Xe", "Biển số", "Loại xe", "Ngày đặt", "Ngày thuê", "Ngày trả", "Tổng tiền thuê", "Trạng thái"].map(h => (
                  <th key={h} className="text-left py-2 px-2 font-semibold text-gray-500 dark:text-gray-400 whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredList.length === 0 ? (
                <tr><td colSpan={10} className="text-center py-6 text-gray-400">Không có dữ liệu</td></tr>
              ) : filteredList.map((t: any, i: number) => (
                <tr key={i} className="border-b dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/30">
                  <td className="py-2 px-2 text-primary font-medium">DH{String(t.id_don).padStart(5,"0")}</td>
                  <td className="py-2 px-2 font-medium text-gray-800 dark:text-gray-200 whitespace-nowrap">{t.ten_khach || "—"}</td>
                  <td className="py-2 px-2 text-gray-700 dark:text-gray-300 whitespace-nowrap">{t.ten_xe || "—"}</td>
                  <td className="py-2 px-2 text-gray-500">{t.bien_so || "—"}</td>
                  <td className="py-2 px-2 text-gray-500">{XE_LOAI_LBL[t.loai_xe] || t.loai_xe || "—"}</td>
                  <td className="py-2 px-2 text-gray-500 whitespace-nowrap">{t.ngay_dat ? fmtDate(t.ngay_dat) : "—"}</td>
                  <td className="py-2 px-2 text-gray-500 whitespace-nowrap">{t.ngay_thue ? fmtDate(t.ngay_thue) : "—"}</td>
                  <td className="py-2 px-2 text-gray-500 whitespace-nowrap">{t.ngay_tra ? fmtDate(t.ngay_tra) : "—"}</td>
                  <td className="py-2 px-2 font-semibold text-green-600 dark:text-green-400 whitespace-nowrap">{fmtCurrency(t.tong_gia_thue)}</td>
                  <td className="py-2 px-2">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${STATUS_COLORS[t.trang_thai] || "bg-gray-100 text-gray-700 dark:bg-gray-700/50 dark:text-gray-300"}`}>
                      {DON_STATUS_LBL[t.trang_thai] || t.trang_thai}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ChartCard>
    </div>
  );
}

// ── Tab: Đơn thuê ────────────────────────────────────────────────────────────
function TabDonThue({ data }: { data: any }) {
  const [sortHangXe, setSortHangXe] = useState<"desc"|"asc">("desc");
  const [sortLoaiXe, setSortLoaiXe] = useState<"desc"|"asc">("desc");
  const [sortKhach,  setSortKhach]  = useState<"desc"|"asc">("desc");

  const trend      = data?.trend || [];
  const byStatus   = (data?.by_status || []).map((x: any) => ({ name: DON_STATUS_LBL[x.trang_thai] || x.trang_thai, value: x.value }));
  const byHangXe   = [...(data?.by_hang_xe || []).map((x: any) => ({ name: x.hang_xe || "Khác", value: Number(x.so_don) }))].sort((a,b) => sortHangXe === "desc" ? b.value - a.value : a.value - b.value);
  const byLoaiXe   = [...(data?.by_loai_xe || []).map((x: any) => ({ name: XE_LOAI_LBL[x.loai_xe] || x.loai_xe || "Khác", value: Number(x.so_don) }))].sort((a,b) => sortLoaiXe === "desc" ? b.value - a.value : a.value - b.value);
  const byKhach    = [...(data?.by_khach || []).map((x: any) => ({ name: x.ten || "Ẩn danh", value: Number(x.so_don) }))].sort((a,b) => sortKhach === "desc" ? b.value - a.value : a.value - b.value);

  const tong            = data?.tong ?? 0;
  const hoanTat         = data?.hoan_tat ?? 0;
  const huy             = data?.huy ?? 0;
  const growth          = data?.growth ?? 0;
  const tyLeHoanThanh   = tong > 0 ? Math.round((hoanTat / tong) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* 6 stat cards — đồng nhất style */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard title="Tổng đơn thuê"      value={tong}                                               icon={ClipboardList} color="bg-blue-500" />
        <StatCard title="Đang thuê"           value={data?.dang_thue ?? 0}                              icon={Bike}          color="bg-cyan-500" />
        <StatCard title="Hoàn thành"          value={hoanTat}                                            icon={CheckCircle2}  color="bg-green-500" />
        <StatCard title="Đã hủy"              value={huy}                                                icon={Ban}           color="bg-red-500" />
        <StatCard title="Tỷ lệ hoàn thành"   value={`${tyLeHoanThanh}%`}   sub="trên tổng đơn"         icon={CheckCircle2}  color="bg-emerald-500" />
        <StatCard title="Tăng trưởng"         value={`${growth >= 0 ? "+" : ""}${growth}%`} sub="so kỳ trước" icon={TrendingUp} color={growth >= 0 ? "bg-green-500" : "bg-red-500"} />
      </div>

      {/* Trend chart — full width */}
      <ChartCard title="Đơn thuê theo thời gian">
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={trend} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
            <XAxis dataKey="label" tick={{ fontSize: 10 }} />
            <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
            <Tooltip formatter={(v: any) => [v, "Đơn"]} />
            <Bar dataKey="don" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Đơn" />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* Hàng 1: Phân bố trạng thái + Hãng xe */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ChartCard title="Phân bố trạng thái đơn">
          <div className="flex items-center gap-4">
            <ResponsiveContainer width="45%" height={160}>
              <PieChart>
                <Pie data={byStatus} cx="50%" cy="50%" innerRadius={35} outerRadius={58} dataKey="value" paddingAngle={2}>
                  {byStatus.map((_: any, i: number) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <PieLegend data={byStatus} colors={PIE_COLORS} />
          </div>
        </ChartCard>
        {byHangXe.length > 0 && (
          <ChartCard title={<span className="flex items-center">Đơn thuê theo hãng xe<SortToggle dir={sortHangXe} onToggle={() => setSortHangXe(d => d === "desc" ? "asc" : "desc")} /></span>}>
            <ResponsiveContainer width="100%" height={Math.max(160, byHangXe.length * 32)}>
              <BarChart data={byHangXe} layout="vertical" margin={{ top: 0, right: 10, left: 5, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
                <XAxis type="number" tick={{ fontSize: 9 }} allowDecimals={false} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={65} />
                <Tooltip formatter={(v: any) => [v, "Số đơn"]} />
                <Bar dataKey="value" fill="#3b82f6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}
      </div>

      {/* Hàng 2: Loại xe + Khách hàng */}
      {(byLoaiXe.length > 0 || byKhach.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {byLoaiXe.length > 0 && (
            <ChartCard title={<span className="flex items-center">Đơn thuê theo loại xe<SortToggle dir={sortLoaiXe} onToggle={() => setSortLoaiXe(d => d === "desc" ? "asc" : "desc")} /></span>}>
              <ResponsiveContainer width="100%" height={Math.max(160, byLoaiXe.length * 32)}>
                <BarChart data={byLoaiXe} layout="vertical" margin={{ top: 0, right: 10, left: 5, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
                  <XAxis type="number" tick={{ fontSize: 9 }} allowDecimals={false} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={80} />
                  <Tooltip formatter={(v: any) => [v, "Số đơn"]} />
                  <Bar dataKey="value" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          )}
          {byKhach.length > 0 && (
            <ChartCard title={<span className="flex items-center">Đơn thuê theo khách hàng<SortToggle dir={sortKhach} onToggle={() => setSortKhach(d => d === "desc" ? "asc" : "desc")} /></span>}>
              <ResponsiveContainer width="100%" height={Math.max(160, byKhach.length * 32)}>
                <BarChart data={byKhach} layout="vertical" margin={{ top: 0, right: 10, left: 5, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
                  <XAxis type="number" tick={{ fontSize: 9 }} allowDecimals={false} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={80} />
                  <Tooltip formatter={(v: any) => [v, "Số đơn"]} />
                  <Bar dataKey="value" fill="#ec4899" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          )}
        </div>
      )}


    </div>
  );
}

// ── Tab: Khách hàng ──────────────────────────────────────────────────────────
const GT_MAP: Record<string, string> = { nam: "Nam", nu: "Nữ", khac: "Khác" };
const GT_REV: Record<string, string> = { Nam: "nam", Nữ: "nu", Khác: "khac" };
const PHAN_KHUC_COLORS = ["#22c55e", "#3b82f6", "#f97316", "#9ca3af"];
const PHAN_KHUC_BADGE: Record<string, string> = {
  "VIP Customers":       "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300",
  "Loyal Customers":     "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
  "At Risk Customers":   "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300",
  "Low Value Customers": "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300",
  "VIP":       "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300",
  "Loyal":     "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
  "At Risk":   "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300",
  "Low Value": "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300",
};
const PHAN_KHUC_ICON: Record<string, string> = {
  "VIP Customers": "🟢", "Loyal Customers": "🔵", "At Risk Customers": "🟠", "Low Value Customers": "⚪",
  "VIP": "🟢", "Loyal": "🔵", "At Risk": "🟠", "Low Value": "⚪",
};

function TabKhachHang({ data }: { data: any }) {
  const [activeFilter, setActiveFilter] = useState<{ type: string; value: string } | null>(null);
  const [sortRevKhach, setSortRevKhach] = useState<"desc"|"asc">("desc");
  const [sortDonKhach, setSortDonKhach] = useState<"desc"|"asc">("desc");
  const [sortQuocTich, setSortQuocTich] = useState<"desc"|"asc">("desc");

  const byGioiTinh = useMemo(() => (data?.by_gioi_tinh || []).map((x: any) => ({
    name: GT_MAP[x.gioi_tinh] || x.gioi_tinh || "Chưa rõ", value: Number(x.value),
    raw: x.gioi_tinh,
  })), [data]);
  const byQuocTichRaw = useMemo(() => (data?.by_quoc_tich || []).map((x: any) => ({ name: x.quoc_tich || "Chưa rõ", value: Number(x.value) })), [data]);
  const byPhanKhuc = useMemo(() => (data?.by_phan_khuc || []).map((x: any) => ({ name: x.phan_khuc, value: Number(x.value) })), [data]);
  const revByKhachRaw = useMemo(() => (data?.rev_by_khach || []).map((x: any) => ({ name: x.ten || "Ẩn danh", value: Number(x.doanh_thu) })), [data]);
  const donByKhachRaw = useMemo(() => (data?.don_by_khach || []).map((x: any) => ({ name: x.ten || "Ẩn danh", value: Number(x.so_don) })), [data]);

  const byQuocTich = useMemo(() => [...byQuocTichRaw].sort((a,b) => sortQuocTich === "desc" ? b.value - a.value : a.value - b.value), [byQuocTichRaw, sortQuocTich]);
  const revByKhach = useMemo(() => [...revByKhachRaw].sort((a,b) => sortRevKhach === "desc" ? b.value - a.value : a.value - b.value), [revByKhachRaw, sortRevKhach]);
  const donByKhach = useMemo(() => [...donByKhachRaw].sort((a,b) => sortDonKhach === "desc" ? b.value - a.value : a.value - b.value), [donByKhachRaw, sortDonKhach]);
  const list: any[] = data?.list || [];
  const tyLe = data?.ty_le_quay_lai ?? 0;
  const now = new Date();

  const toggle = (type: string, value: string) =>
    setActiveFilter(prev => prev?.type === type && prev?.value === value ? null : { type, value });

  const filteredList = useMemo(() => {
    if (!activeFilter) return list;
    const { type, value } = activeFilter;
    if (type === "gioi_tinh") {
      const raw = GT_REV[value] ?? null;
      return list.filter(k => (k.gioi_tinh ?? null) === raw || (raw === null && !k.gioi_tinh));
    }
    if (type === "phan_khuc") return list.filter(k => k.loai_khach === value);
    if (type === "khach") return list.filter(k => k.ten === value);
    if (type === "quoc_tich") return list.filter(k => (k.quoc_tich || "Chưa rõ") === value);
    if (type === "khach_period") {
      if (value === "moi") return list.filter(k => k.active_in_ky && Number(k.so_don) === 1);
      if (value === "quay_lai") return list.filter(k => k.active_in_ky && Number(k.so_don) > 1);
      if (value === "tat_ca") return list;
    }
    return list;
  }, [list, activeFilter]);

  const avgChi = list.length > 0 ? Math.round(list.reduce((s: number, k: any) => s + Number(k.tong_chi || 0), 0) / list.length) : 0;

  const chartClickProps = (type: string, nameKey = "name") => ({
    style: { cursor: "pointer" },
    onClick: (entry: any) => entry && toggle(type, entry[nameKey] ?? entry.name),
  });

  // Segment activity — active in period vs not
  const SEG_ORDER_ACT = ["VIP", "Loyal", "At Risk", "Low Value"];
  const segActivity = useMemo(() => {
    const acc: Record<string, { active: number; inactive: number }> = {};
    for (const s of SEG_ORDER_ACT) acc[s] = { active: 0, inactive: 0 };
    for (const k of list) {
      const s = k.loai_khach || "Low Value";
      if (acc[s]) { if (k.active_in_ky) acc[s].active++; else acc[s].inactive++; }
    }
    return SEG_ORDER_ACT.map(s => ({
      name: s,
      fullName: s,
      active: acc[s].active,
      inactive: acc[s].inactive,
      total: acc[s].active + acc[s].inactive,
    }));
  }, [list]);

  // Insight cards
  const insights = useMemo(() => {
    const atRisk = list.filter((k: any) => k.loai_khach === "At Risk");
    const vip    = list.filter((k: any) => k.loai_khach === "VIP");
    const loyal  = list.filter((k: any) => k.loai_khach === "Loyal");
    const inactive = list.filter((k: any) => !k.active_in_ky);
    const avgDaysFn = (arr: any[]) => arr.length === 0 ? 0 : Math.round(
      arr.reduce((s: number, k: any) => s + (k.lan_cuoi ? Math.floor((now.getTime() - new Date(k.lan_cuoi).getTime()) / 86400000) : 999), 0) / arr.length
    );
    const atRiskActiveInKy = atRisk.filter((k: any) => k.active_in_ky).length;
    const vipActiveInKy    = vip.filter((k: any) => k.active_in_ky).length;
    const loyalRisk = loyal.filter((k: any) => !k.active_in_ky);
    const cards = [];

    if (atRisk.length > 0) {
      const avgDays = avgDaysFn(atRisk);
      cards.push({
        color: "border-orange-400 bg-orange-50 dark:bg-orange-900/10",
        icon: "🟠",
        title: `${atRisk.length} khách At Risk`,
        desc: `Trung bình chưa thuê ${avgDays} ngày. ${atRiskActiveInKy > 0 ? `${atRiskActiveInKy} người vẫn hoạt động trong kỳ.` : "Không ai hoạt động trong kỳ này."}`,
        action: "Gửi ưu đãi comeback",
        actionColor: "text-orange-600 dark:text-orange-400",
      });
    }
    if (vip.length > 0) {
      const pct = Math.round((vipActiveInKy / vip.length) * 100);
      cards.push({
        color: "border-green-400 bg-green-50 dark:bg-green-900/10",
        icon: "🟢",
        title: `${vip.length} khách VIP`,
        desc: `${pct}% hoạt động trong kỳ. TB chi tiêu ${fmtCurrency(vip.reduce((s: number, k: any) => s + k.tong_chi, 0) / vip.length)}/khách.`,
        action: pct < 50 ? "Ưu tiên giữ chân VIP ngay" : "Duy trì chương trình VIP",
        actionColor: pct < 50 ? "text-red-600 dark:text-red-400" : "text-green-600 dark:text-green-400",
      });
    }
    if (loyalRisk.length > 0) {
      cards.push({
        color: "border-blue-400 bg-blue-50 dark:bg-blue-900/10",
        icon: "🔵",
        title: `${loyalRisk.length} khách Loyal không hoạt động`,
        desc: `Trung bình ${avgDaysFn(loyalRisk)} ngày chưa thuê — có nguy cơ trở thành At Risk.`,
        action: "Nhắc nhở & ưu đãi tái kích hoạt",
        actionColor: "text-blue-600 dark:text-blue-400",
      });
    }
    if (inactive.length > 0 && atRisk.length === 0 && loyalRisk.length === 0) {
      cards.push({
        color: "border-gray-300 bg-gray-50 dark:bg-gray-800/60",
        icon: "⚪",
        title: `${inactive.length} khách chưa thuê trong kỳ`,
        desc: `Trong đó ${inactive.filter((k: any) => k.loai_khach === "Low Value").length} khách Low Value.`,
        action: "Cân nhắc chiến dịch re-engagement",
        actionColor: "text-gray-500 dark:text-gray-400",
      });
    }
    if (cards.length === 0) {
      cards.push({
        color: "border-green-400 bg-green-50 dark:bg-green-900/10",
        icon: "✅",
        title: "Tình trạng khách hàng tốt",
        desc: `Tất cả ${list.length} khách đều hoạt động trong kỳ này.`,
        action: "Tiếp tục duy trì chất lượng dịch vụ",
        actionColor: "text-green-600 dark:text-green-400",
      });
    }
    return cards;
  }, [list, now]);

  return (
    <div className="space-y-5">
      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard title="Tổng khách hàng" value={data?.tong ?? 0} icon={Users} color="bg-blue-500"
          onClick={() => setActiveFilter(null)}
          active={!activeFilter} />
        <StatCard title="Khách mới" value={data?.khach_moi ?? 0} icon={UserPlus} color="bg-cyan-500"
          onClick={() => toggle("khach_period", "moi")}
          active={activeFilter?.type === "khach_period" && activeFilter.value === "moi"} />
        <StatCard title="Khách quay lại" value={data?.khach_quay_lai ?? 0} icon={RotateCcw} color="bg-purple-500"
          onClick={() => toggle("khach_period", "quay_lai")}
          active={activeFilter?.type === "khach_period" && activeFilter.value === "quay_lai"} />
        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-100 dark:border-gray-700 flex flex-col justify-between">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-8 h-8 rounded-lg bg-pink-500 flex items-center justify-center">
              <Activity className="w-4 h-4 text-white" />
            </div>
            <span className="text-xs text-gray-500 dark:text-gray-400">Tỷ lệ quay lại</span>
          </div>
          <span className="text-xl font-bold text-gray-800 dark:text-white">{tyLe}%</span>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-100 dark:border-gray-700 flex flex-col justify-between">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center">
              <DollarSign className="w-4 h-4 text-white" />
            </div>
            <span className="text-xs text-gray-500 dark:text-gray-400">Chi tiêu TB/khách</span>
          </div>
          <span className="text-xl font-bold text-gray-800 dark:text-white">{fmtCurrency(avgChi)}</span>
        </div>
      </div>

      {/* Insight panel */}
      {insights.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Đề xuất hành động</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {insights.map((card, i) => (
              <div key={i} className={`rounded-xl border-l-4 p-4 ${card.color}`}>
                <div className="flex items-start gap-2">
                  <span className="text-base leading-none mt-0.5">{card.icon}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-800 dark:text-gray-100 leading-snug">{card.title}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 leading-relaxed">{card.desc}</p>
                    <p className={`text-xs font-semibold mt-2 ${card.actionColor}`}>→ {card.action}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Row 1: Pie charts — clickable */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {byGioiTinh.length > 0 && (
          <ChartCard title="Phân bố giới tính  •  nhấn để lọc">
            <div className="flex items-center gap-4">
              <ResponsiveContainer width="44%" height={140}>
                <PieChart>
                  <Pie data={byGioiTinh} cx="50%" cy="50%" innerRadius={30} outerRadius={52} dataKey="value" paddingAngle={3}
                    style={{ cursor: "pointer" }}
                    onClick={(entry: any) => entry && toggle("gioi_tinh", entry.name)}>
                    {byGioiTinh.map((e: any, i: number) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]}
                        opacity={activeFilter?.type === "gioi_tinh" && activeFilter.value !== e.name ? 0.35 : 1} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-col gap-1.5">
                {byGioiTinh.map((e: any, i: number) => (
                  <button key={i} onClick={() => toggle("gioi_tinh", e.name)}
                    className={`flex items-center gap-2 text-xs px-2 py-1 rounded-lg transition-colors ${activeFilter?.type === "gioi_tinh" && activeFilter.value === e.name ? "bg-primary/10 font-semibold" : "hover:bg-gray-100 dark:hover:bg-gray-700"}`}>
                    <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                    <span className="text-gray-700 dark:text-gray-300">{e.name}</span>
                    <span className="ml-auto font-semibold text-gray-500">{e.value}</span>
                  </button>
                ))}
              </div>
            </div>
          </ChartCard>
        )}
        {byPhanKhuc.length > 0 && (
          <ChartCard title="Phân khúc khách hàng  •  nhấn để lọc">
            <div className="flex items-center gap-4">
              <ResponsiveContainer width="44%" height={140}>
                <PieChart>
                  <Pie data={byPhanKhuc} cx="50%" cy="50%" innerRadius={30} outerRadius={52} dataKey="value" paddingAngle={3}
                    style={{ cursor: "pointer" }}
                    onClick={(entry: any) => entry && toggle("phan_khuc", entry.name)}>
                    {byPhanKhuc.map((e: any, i: number) => (
                      <Cell key={i} fill={PHAN_KHUC_COLORS[i % PHAN_KHUC_COLORS.length]}
                        opacity={activeFilter?.type === "phan_khuc" && activeFilter.value !== e.name ? 0.35 : 1} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-col gap-1.5">
                {byPhanKhuc.map((e: any, i: number) => (
                  <button key={i} onClick={() => toggle("phan_khuc", e.name)}
                    className={`flex items-center gap-1.5 text-xs px-2 py-1 rounded-lg transition-colors text-left ${activeFilter?.type === "phan_khuc" && activeFilter.value === e.name ? "bg-primary/10 font-semibold" : "hover:bg-gray-100 dark:hover:bg-gray-700"}`}>
                    <span className="text-gray-700 dark:text-gray-300">{e.name}</span>
                    <span className="ml-auto font-bold" style={{ color: PHAN_KHUC_COLORS[i % PHAN_KHUC_COLORS.length] }}>{e.value}</span>
                  </button>
                ))}
              </div>
            </div>
          </ChartCard>
        )}
      </div>

      {/* Row 2: Bar charts — clickable */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {donByKhach.length > 0 && (
          <ChartCard title={<span className="flex items-center">Số đơn theo khách hàng  •  nhấn để lọc<SortToggle dir={sortDonKhach} onToggle={() => setSortDonKhach(d => d === "desc" ? "asc" : "desc")} /></span>}>
            <ResponsiveContainer width="100%" height={Math.max(140, donByKhach.length * 30)}>
              <BarChart data={donByKhach} layout="vertical" margin={{ top: 0, right: 10, left: 5, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
                <XAxis type="number" tick={{ fontSize: 9 }} allowDecimals={false} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 9 }} width={90} />
                <Tooltip formatter={(v: any) => [v, "Số đơn"]} />
                <Bar dataKey="value" radius={[0, 4, 4, 0]} {...chartClickProps("khach")}>
                  {donByKhach.map((e: any, i: number) => (
                    <Cell key={i} fill="#3b82f6"
                      opacity={activeFilter?.type === "khach" && activeFilter.value !== e.name ? 0.3 : 1} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}
        {revByKhach.length > 0 && (
          <ChartCard title={<span className="flex items-center">Doanh thu theo khách hàng  •  nhấn để lọc<SortToggle dir={sortRevKhach} onToggle={() => setSortRevKhach(d => d === "desc" ? "asc" : "desc")} /></span>}>
            <ResponsiveContainer width="100%" height={Math.max(140, revByKhach.length * 30)}>
              <BarChart data={revByKhach} layout="vertical" margin={{ top: 0, right: 10, left: 5, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
                <XAxis type="number" tick={{ fontSize: 9 }} tickFormatter={v => fmt(v)} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 9 }} width={90} />
                <Tooltip formatter={(v: any) => [fmtCurrency(v), "Doanh thu"]} />
                <Bar dataKey="value" radius={[0, 4, 4, 0]} {...chartClickProps("khach")}>
                  {revByKhach.map((e: any, i: number) => (
                    <Cell key={i} fill="#8b5cf6"
                      opacity={activeFilter?.type === "khach" && activeFilter.value !== e.name ? 0.3 : 1} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}
      </div>

      {byQuocTich.length > 0 && (
        <ChartCard title={<span className="flex items-center">Quốc tịch khách hàng  •  nhấn để lọc<SortToggle dir={sortQuocTich} onToggle={() => setSortQuocTich(d => d === "desc" ? "asc" : "desc")} /></span>}>
          <ResponsiveContainer width="100%" height={Math.max(100, byQuocTich.length * 28)}>
            <BarChart data={byQuocTich} layout="vertical" margin={{ top: 0, right: 10, left: 5, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
              <XAxis type="number" tick={{ fontSize: 9 }} allowDecimals={false} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 9 }} width={65} />
              <Tooltip />
              <Bar dataKey="value" radius={[0, 4, 4, 0]} {...chartClickProps("quoc_tich")}>
                {byQuocTich.map((e: any, i: number) => (
                  <Cell key={i} fill="#06b6d4"
                    opacity={activeFilter?.type === "quoc_tich" && activeFilter.value !== e.name ? 0.3 : 1} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      )}

      {/* Chuyển dịch phân khúc — activity per segment in period */}
      <ChartCard title="Chuyển dịch phân khúc  •  hoạt động trong kỳ">
        <div className="flex flex-col gap-3">
          <p className="text-xs text-gray-400 dark:text-gray-500">Mỗi phân khúc: số khách có đơn trong kỳ vs chưa hoạt động — phát hiện sớm nguy cơ chuyển xuống phân khúc thấp hơn.</p>
          <div className="space-y-2.5">
            {segActivity.map((seg, i) => {
              const pct = seg.total > 0 ? Math.round((seg.active / seg.total) * 100) : 0;
              const color = PHAN_KHUC_COLORS[i] ?? "#9ca3af";
              return (
                <div key={i} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-gray-700 dark:text-gray-300">{seg.name}</span>
                    <span className="text-gray-400 text-[11px]">{seg.active}/{seg.total} hoạt động · {pct}%</span>
                  </div>
                  <div className="h-5 rounded-full overflow-hidden bg-gray-100 dark:bg-gray-700 flex">
                    {seg.active > 0 && (
                      <div className="h-full flex items-center justify-center text-[10px] font-semibold text-white transition-all duration-500"
                        style={{ width: `${pct}%`, backgroundColor: color, minWidth: pct > 0 ? "1.5rem" : 0 }}>
                        {pct >= 20 ? `${seg.active}` : ""}
                      </div>
                    )}
                    {seg.inactive > 0 && (
                      <div className="h-full flex items-center justify-center text-[10px] text-gray-400 flex-1"
                        style={{ minWidth: "1rem" }}>
                        {pct < 80 ? seg.inactive : ""}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex items-center gap-4 text-[11px] text-gray-400 pt-1">
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm inline-block bg-green-500" />Hoạt động trong kỳ</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm inline-block bg-gray-200 dark:bg-gray-600" />Không hoạt động</span>
          </div>
        </div>
      </ChartCard>

      {/* Customer list — filtered */}
      <ChartCard title={
        <div className="flex items-center justify-between w-full">
          <span>Danh sách khách hàng</span>
          <span className="text-xs text-gray-400 font-normal">{filteredList.length}/{list.length} khách</span>
        </div>
      }>
        {/* Segment quick-filter pills */}
        <div className="flex flex-wrap gap-2 mb-3">
          <button onClick={() => setActiveFilter(null)}
            className={`flex items-center gap-1 px-3 py-1 text-xs rounded-full font-medium border transition-colors ${!activeFilter ? "bg-gray-800 dark:bg-gray-200 text-white dark:text-gray-900 border-transparent" : "bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700"}`}>
            Tất cả <span className="opacity-70">({list.length})</span>
          </button>
          {byPhanKhuc.map((e: any, i: number) => {
            const isActive = activeFilter?.type === "phan_khuc" && activeFilter.value === e.name;
            return (
              <button key={i} onClick={() => toggle("phan_khuc", e.name)}
                className={`flex items-center gap-1 px-3 py-1 text-xs rounded-full font-medium border transition-colors ${isActive ? (PHAN_KHUC_BADGE[e.name] ?? "bg-gray-100 text-gray-700") + " border-transparent" : "bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700"}`}>
                <span>{e.name}</span>
                <span className="opacity-60">({e.value})</span>
              </button>
            );
          })}
          {activeFilter && activeFilter.type !== "phan_khuc" && (
            <span className="flex items-center gap-1 px-3 py-1 text-xs rounded-full bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-700 font-medium">
              Lọc: <strong>{activeFilter.value}</strong>
              <button onClick={() => setActiveFilter(null)} className="ml-1 hover:text-red-500 transition-colors"><X className="w-3 h-3" /></button>
            </span>
          )}
        </div>
        <div className="overflow-x-auto max-h-80 overflow-y-auto">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-white dark:bg-gray-800 z-10">
              <tr className="border-b dark:border-gray-700">
                {["Tên khách hàng", "Số đơn", "Chi tiêu", "TB/đơn", "Lần thuê cuối", "Phân khúc"].map(h => (
                  <th key={h} className="text-left py-2 px-2 font-semibold text-gray-500 dark:text-gray-400 whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredList.length === 0 && (
                <tr><td colSpan={6} className="text-center py-8 text-gray-400">Không có khách hàng phù hợp</td></tr>
              )}
              {filteredList.map((k: any, i: number) => {
                const daysSince = k.lan_cuoi ? Math.floor((now.getTime() - new Date(k.lan_cuoi).getTime()) / 86400000) : 999;
                const isAtRisk = daysSince > 60;
                return (
                  <tr key={i} className="border-b dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/30">
                    <td className="py-2 px-2">
                      <div className="flex items-center gap-1.5">
                        <span className="font-medium text-gray-800 dark:text-gray-200">{k.ten}</span>
                        {isAtRisk && (
                          <span className="px-1.5 py-0.5 text-[9px] rounded bg-orange-100 text-orange-600 dark:bg-orange-900/20 dark:text-orange-400 font-medium">Nguy cơ mất</span>
                        )}
                      </div>
                      {k.gioi_tinh && <div className="text-gray-400 text-[10px]">{GT_MAP[k.gioi_tinh] || k.gioi_tinh}</div>}
                    </td>
                    <td className="py-2 px-2 text-center font-bold text-blue-600 dark:text-blue-400">{k.so_don}</td>
                    <td className="py-2 px-2 font-semibold text-green-600 dark:text-green-400">{fmtCurrency(k.tong_chi)}</td>
                    <td className="py-2 px-2 text-gray-500">{k.avg_don ? fmtCurrency(k.avg_don) : "—"}</td>
                    <td className="py-2 px-2 text-gray-500 whitespace-nowrap">{k.lan_cuoi ? fmtDate(k.lan_cuoi) : "—"}</td>
                    <td className="py-2 px-2">
                      <span className={`px-2.5 py-1 text-xs font-bold rounded-lg whitespace-nowrap ${PHAN_KHUC_BADGE[k.loai_khach] ?? "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300"}`}>
                        {k.loai_khach}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </ChartCard>
    </div>
  );
}

// ── Tab: Xe ──────────────────────────────────────────────────────────────────
// ── Lịch thuê xe (Gantt) embedded in TabXe ────────────────────────────────────
const G_XE_COL  = 160;
const G_DAY_W   = 34;
const G_ROW_H   = 44;
const G_BAR_H   = 24;
const G_VI_MONTHS = ["Tháng 1","Tháng 2","Tháng 3","Tháng 4","Tháng 5","Tháng 6","Tháng 7","Tháng 8","Tháng 9","Tháng 10","Tháng 11","Tháng 12"];
const G_DOW     = ["T2","T3","T4","T5","T6","T7","CN"];
const G_STATUS: Record<string, { label: string; bar: string }> = {
  cho_xac_nhan: { label: "Đã đặt",    bar: "bg-blue-500"   },
  cho_ky_hd:    { label: "Đã đặt",    bar: "bg-blue-500"   },
  cho_nhan_xe:  { label: "Đã đặt",    bar: "bg-blue-500"   },
  dang_thue:    { label: "Đang thuê", bar: "bg-yellow-400" },
  hoan_tat:     { label: "Hoàn tất",  bar: "bg-green-500"  },
  huy:          { label: "Đã hủy",    bar: "bg-red-400"    },
};
function gDow(y: number, m: number, d: number) { const v = new Date(y, m, d).getDay(); return v === 0 ? 6 : v - 1; }

function XeGanttCalendar({ filterXeId, filterXeName }: { filterXeId?: number | null; filterXeName?: string }) {
  const today = new Date();
  const [year, setYear]   = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [donList, setDonList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterDonId, setFilterDonId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [, navigate] = useLocation();

  useEffect(() => {
    setLoading(true);
    authFetch(`${API}/donthue?limit=500`).then(r => r.json()).then(d => setDonList(d.data || [])).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const prevM = () => { if (month === 0) { setYear(y => y - 1); setMonth(11); } else setMonth(m => m - 1); };
  const nextM = () => { if (month === 11) { setYear(y => y + 1); setMonth(0); } else setMonth(m => m + 1); };

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const mStart = useMemo(() => new Date(year, month, 1), [year, month]);
  const mEnd   = useMemo(() => new Date(year, month + 1, 0, 23, 59, 59), [year, month]);

  const vehicles = useMemo(() => {
    const map = new Map<number, { id_xe: number; ten_xe: string; bien_so: string }>();
    for (const d of donList) {
      const key = Number(d.id_xe);
      if (key && !map.has(key))
        map.set(key, { id_xe: key, ten_xe: d.ten_xe || `Xe #${key}`, bien_so: d.bien_so || "" });
    }
    const all = Array.from(map.values()).sort((a, b) => a.id_xe - b.id_xe);
    if (filterXeId !== null) {
      const filtered = all.filter(v => v.id_xe === filterXeId);
      // Xe có trong chart nhưng chưa có đơn trong donList → vẫn tạo row placeholder
      if (filtered.length === 0 && filterXeId > 0) {
        const parts = (filterXeName || "").split(" (");
        const ten = parts[0] || `Xe #${filterXeId}`;
        const bs = parts[1] ? parts[1].replace(/\)$/, "") : "";
        return [{ id_xe: filterXeId, ten_xe: ten, bien_so: bs }];
      }
      return filtered;
    }
    return all;
  }, [donList, filterXeId, filterXeName]);

  const rentalsByXe = useMemo(() => {
    const map: Record<number, any[]> = {};
    for (const d of donList) {
      if (!d.ngay_thue || !d.id_xe) continue;
      const s = new Date(d.ngay_thue);
      const e = d.ngay_tra ? new Date(d.ngay_tra) : new Date(d.ngay_thue);
      if (s > mEnd || e < mStart) continue;
      if (!map[d.id_xe]) map[d.id_xe] = [];
      map[d.id_xe].push(d);
    }
    return map;
  }, [donList, mStart, mEnd]);

  const allVisibleRentals = useMemo(() =>
    vehicles.flatMap(xe => rentalsByXe[xe.id_xe] || []),
    [vehicles, rentalsByXe]);

  const tableData = useMemo(() => {
    let rows = filterDonId !== null
      ? allVisibleRentals.filter(d => d.id_don === filterDonId)
      : allVisibleRentals;
    if (search.trim()) {
      const q = search.toLowerCase();
      rows = rows.filter(d =>
        `DH${String(d.id_don).padStart(5,"0")}`.toLowerCase().includes(q)
        || (d.ten_khach || "").toLowerCase().includes(q)
        || (d.ten_xe || "").toLowerCase().includes(q)
        || (d.bien_so || "").toLowerCase().includes(q)
        || (d.sdt || "").toLowerCase().includes(q)
      );
    }
    return rows;
  }, [allVisibleRentals, filterDonId, search]);

  const toggleBar = (donId: number) =>
    setFilterDonId(prev => prev === donId ? null : donId);

  const totalW = G_XE_COL + daysInMonth * G_DAY_W;
  const fmtMaDon = (id: number) => `DH${String(id).padStart(5, "0")}`;

  return (
  <>
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 border-b dark:border-gray-700">
        <button onClick={prevM} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 transition-colors">
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div className="flex items-center gap-3">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Lịch thuê xe — {G_VI_MONTHS[month]} {year}</h3>
          {filterXeName && (
            <span className="text-xs bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 px-2 py-0.5 rounded-full font-medium">
              {filterXeName}
            </span>
          )}
        </div>
        <button onClick={nextM} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 transition-colors">
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {loading ? (
        <div className="py-16 flex items-center justify-center"><Spinner /></div>
      ) : (
        <div className="overflow-x-auto">
          <div style={{ minWidth: totalW }}>
            {/* Header row */}
            <div className="flex border-b dark:border-gray-700 bg-gray-50/60 dark:bg-gray-700/20 sticky top-0 z-20">
              <div style={{ width: G_XE_COL, minWidth: G_XE_COL }}
                className="flex-shrink-0 px-3 py-2 text-xs font-medium text-gray-500 dark:text-gray-400 border-r dark:border-gray-700 bg-gray-50/60 dark:bg-gray-700/20">
                Xe / Biển số
              </div>
              <div className="flex">
                {days.map(d => {
                  const wd = gDow(year, month, d);
                  const isWe = wd >= 5;
                  const isToday = d === today.getDate() && year === today.getFullYear() && month === today.getMonth();
                  return (
                    <div key={d} style={{ width: G_DAY_W, minWidth: G_DAY_W }}
                      className={`flex-shrink-0 text-center border-r dark:border-gray-700/40 py-1.5 ${isToday ? "bg-yellow-50 dark:bg-yellow-900/20" : isWe ? "bg-red-50/40 dark:bg-red-900/10" : ""}`}>
                      <div className={`text-[11px] font-bold leading-tight ${isToday ? "text-primary" : isWe ? "text-red-400" : "text-gray-700 dark:text-gray-300"}`}>{d}</div>
                      <div className={`text-[9px] leading-tight ${isToday ? "text-primary/70" : isWe ? "text-red-300" : "text-gray-400"}`}>{G_DOW[wd]}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Vehicle rows */}
            {vehicles.length === 0 ? (
              <div className="py-12 text-center text-sm text-gray-400">Không có dữ liệu</div>
            ) : vehicles.map(xe => {
              const rentals = rentalsByXe[xe.id_xe] || [];
              const isHighlight = filterXeId !== null && filterXeId === xe.id_xe;
              return (
                <div key={xe.id_xe} style={{ height: G_ROW_H, position: "relative" }}
                  className={`flex border-b dark:border-gray-700/50 transition-colors ${isHighlight ? "bg-blue-50/40 dark:bg-blue-900/10" : "hover:bg-gray-50/40 dark:hover:bg-gray-700/10"}`}>
                  <div style={{ width: G_XE_COL, minWidth: G_XE_COL }}
                    className={`flex-shrink-0 flex flex-col justify-center px-3 border-r dark:border-gray-700 z-10 transition-colors ${isHighlight ? "bg-blue-50/80 dark:bg-blue-900/20 border-l-2 border-l-blue-400" : "bg-white dark:bg-gray-800"}`}>
                    <span className="text-xs font-medium text-gray-800 dark:text-gray-200 truncate leading-tight">{xe.ten_xe}</span>
                    <span className="text-[10px] text-gray-400 leading-tight">{xe.bien_so}</span>
                  </div>
                  {/* Day bg */}
                  <div className="flex absolute" style={{ left: G_XE_COL, top: 0, height: G_ROW_H }}>
                    {days.map(d => {
                      const wd = gDow(year, month, d);
                      const isWe = wd >= 5;
                      const isToday = d === today.getDate() && year === today.getFullYear() && month === today.getMonth();
                      return (
                        <div key={d} style={{ width: G_DAY_W, minWidth: G_DAY_W, height: G_ROW_H }}
                          className={`flex-shrink-0 border-r dark:border-gray-700/40 ${isToday ? "bg-yellow-50/40 dark:bg-yellow-900/5" : isWe ? "bg-red-50/20 dark:bg-red-900/5" : ""}`} />
                      );
                    })}
                  </div>
                  {/* Gantt bars */}
                  {rentals.map((rental: any) => {
                    const s = new Date(rental.ngay_thue);
                    const e = rental.ngay_tra ? new Date(rental.ngay_tra) : new Date(rental.ngay_thue);
                    const cd = Math.max(1, s < mStart ? 1 : s.getDate());
                    const ce = Math.min(daysInMonth, e > mEnd ? daysInMonth : e.getDate());
                    const clampS = s < mStart;
                    const clampE = e > mEnd;
                    const cfg = G_STATUS[rental.trang_thai] || G_STATUS.cho_xac_nhan;
                    const barLeft = G_XE_COL + (cd - 1) * G_DAY_W + (!clampS ? 3 : 0);
                    const barW = (ce - cd + 1) * G_DAY_W - (!clampS ? 3 : 0) - (!clampE ? 3 : 0);
                    const barTop = (G_ROW_H - G_BAR_H) / 2;
                    const isSelected = filterDonId === rental.id_don;
                    const isDimmed = filterDonId !== null && !isSelected;
                    return (
                      <button key={rental.id_don}
                        style={{ position: "absolute", left: barLeft, width: Math.max(barW, 6), top: barTop, height: G_BAR_H }}
                        onClick={() => toggleBar(rental.id_don)}
                        title={`${fmtMaDon(rental.id_don)} · ${rental.ten_khach || ""} · ${rental.ngay_thue ? new Date(rental.ngay_thue).toLocaleDateString("vi-VN") : ""} → ${rental.ngay_tra ? new Date(rental.ngay_tra).toLocaleDateString("vi-VN") : ""}`}
                        className={`overflow-hidden cursor-pointer transition-all
                          ${!clampS ? "rounded-l-full" : ""} ${!clampE ? "rounded-r-full" : ""}
                          ${isDimmed
                            ? "bg-gray-300 dark:bg-gray-600 opacity-20 grayscale"
                            : `${cfg.bar} ${isSelected ? "opacity-100 ring-1 ring-white/60 shadow-md" : "opacity-80 hover:opacity-100"}`
                          }`}
                      />
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      )}
      {/* Legend */}
      <div className="px-5 py-3 border-t dark:border-gray-700 flex flex-wrap gap-4 items-center">
        {Object.entries(G_STATUS).filter(([k]) => ["cho_xac_nhan","dang_thue","hoan_tat","huy"].includes(k)).map(([, v]) => (
          <div key={v.label} className="flex items-center gap-1.5">
            <span className={`w-3 h-3 rounded-sm ${v.bar}`} />
            <span className="text-xs text-gray-500 dark:text-gray-400">{v.label}</span>
          </div>
        ))}
        <span className="text-xs text-gray-400 dark:text-gray-500 ml-auto hidden sm:block italic">
          Bấm vào thanh xe để lọc đơn bên dưới
        </span>
      </div>
    </div>

    {/* ── Order list below calendar ─────────────────────────────────── */}
    <div className="mt-5">
      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-wrap">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white whitespace-nowrap">
            Danh sách đơn thuê
            <span className="ml-1.5 text-xs font-normal text-gray-400">({tableData.length})</span>
          </h3>
          {filterDonId !== null && (
            <span className="flex items-center gap-1 text-xs bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 px-2 py-0.5 rounded-full font-medium">
              <span>{fmtMaDon(filterDonId)}</span>
              <button onClick={() => setFilterDonId(null)}><X className="w-3 h-3" /></button>
            </span>
          )}
        </div>
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Tìm mã đơn, khách hàng, xe..."
            className="pl-8 pr-8 py-1.5 text-sm rounded-lg border dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white w-60 focus:outline-none focus:ring-2 focus:ring-primary/40" />
          {search && (
            <button onClick={() => setSearch("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
      <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b dark:border-gray-700 bg-gray-50/50 dark:bg-gray-700/20">
                {["Mã đơn","Khách hàng","SĐT","Xe","Biển số","Ngày thuê","Ngày trả","Tổng tiền","Trạng thái"].map(h => (
                  <th key={h} className="text-left py-2.5 px-4 text-xs font-medium text-gray-500 dark:text-gray-400 whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={9} className="py-12 text-center"><Spinner /></td></tr>
              ) : tableData.length === 0 ? (
                <tr><td colSpan={9} className="py-14 text-center text-sm text-gray-400">
                  {filterDonId !== null ? "Không tìm thấy đơn thuê" : "Không có đơn thuê nào trong tháng này"}
                </td></tr>
              ) : tableData.map(d => (
                <tr key={d.id_don}
                  onClick={() => navigate(`/admin/orders/${d.id_don}`)}
                  className="border-b dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors cursor-pointer">
                  <td className="py-2.5 px-4">
                    <span className="text-xs font-semibold text-primary">{fmtMaDon(d.id_don)}</span>
                  </td>
                  <td className="py-2.5 px-4 font-medium text-gray-900 dark:text-white whitespace-nowrap">{d.ten_khach || "—"}</td>
                  <td className="py-2.5 px-4 text-xs text-gray-500">{d.sdt || "—"}</td>
                  <td className="py-2.5 px-4 text-gray-700 dark:text-gray-300 whitespace-nowrap">{d.ten_xe || "—"}</td>
                  <td className="py-2.5 px-4 text-xs text-gray-500">{d.bien_so || "—"}</td>
                  <td className="py-2.5 px-4 text-xs text-gray-500 whitespace-nowrap">{d.ngay_thue ? new Date(d.ngay_thue).toLocaleDateString("vi-VN") : "—"}</td>
                  <td className="py-2.5 px-4 text-xs text-gray-500 whitespace-nowrap">{d.ngay_tra ? new Date(d.ngay_tra).toLocaleDateString("vi-VN") : "—"}</td>
                  <td className="py-2.5 px-4 text-gray-700 dark:text-gray-300 whitespace-nowrap text-xs font-medium">{d.tong_tien_thue ? fmtCurrency(d.tong_tien_thue) : "—"}</td>
                  <td className="py-2.5 px-4">
                    <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[d.trang_thai] || "bg-gray-100 text-gray-600 dark:bg-gray-700/50 dark:text-gray-300"}`}>
                      {DON_STATUS_LBL[d.trang_thai] || d.trang_thai}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </>
  );
}

const TOP_THUE_COLORS = ["#f59e0b","#ef4444","#8b5cf6","#06b6d4","#22c55e","#3b82f6","#ec4899","#10b981","#f97316","#6366f1"];

function SortToggle({ dir, onToggle }: { dir: "desc" | "asc"; onToggle: () => void }) {
  return (
    <button onClick={(e) => { e.stopPropagation(); onToggle(); }}
      className="flex items-center gap-1 text-[10px] font-normal text-gray-400 hover:text-primary border border-gray-200 dark:border-gray-600 rounded-md px-1.5 py-0.5 transition-colors ml-1">
      {dir === "desc" ? "↓ Giảm dần" : "↑ Tăng dần"}
    </button>
  );
}

const XE_KPI_CONFIG: { key: string; label: string; icon: any; color: string; ring: string; textColor: string }[] = [
  { key: "",             label: "Tổng số xe",    icon: Bike,          color: "bg-blue-500",   ring: "ring-blue-400",   textColor: "text-blue-600 dark:text-blue-400" },
  { key: "dang_thue",   label: "Đang thuê",     icon: Activity,      color: "bg-green-500",  ring: "ring-green-400",  textColor: "text-green-700 dark:text-green-400" },
  { key: "da_dat",      label: "Đã đặt",        icon: CheckCircle,   color: "bg-amber-500",  ring: "ring-amber-400",  textColor: "text-amber-700 dark:text-amber-400" },
  { key: "san_sang",    label: "Sẵn sàng",      icon: CheckCircle2,  color: "bg-cyan-500",   ring: "ring-cyan-400",   textColor: "text-cyan-700 dark:text-cyan-400" },
  { key: "dang_bao_tri",label: "Đang bảo trì",  icon: Wrench,        color: "bg-orange-500", ring: "ring-orange-400", textColor: "text-orange-700 dark:text-orange-400" },
];

function TabXe({ data }: { data: any }) {
  const [filterKPI, setFilterKPI] = useState<string>("");
  const [filterXeId, setFilterXeId] = useState<number | null>(null);
  const [filterXeName, setFilterXeName] = useState<string>("");
  const [sortHang, setSortHang] = useState<"desc"|"asc">("desc");
  const [sortLoai, setSortLoai] = useState<"desc"|"asc">("desc");
  const [sortUtil, setSortUtil] = useState<"desc"|"asc">("desc");
  const [sortGia, setSortGia] = useState<"desc"|"asc">("desc");
  const [topMetric, setTopMetric] = useState<"so_luot"|"doanh_thu">("so_luot");
  const [sortTop, setSortTop] = useState<"desc"|"asc">("desc");
  const [searchXeList, setSearchXeList] = useState("");

  const { data: xeListData, loading: xeListLoading } = useFetch<any>(`${API}/xe?limit=200`, [], 60000);

  const byStatus = (data?.by_status || []).map((x: any) => ({ name: XE_STATUS_LBL[x.trang_thai] || x.trang_thai, value: x.value }));
  const byLoaiRaw = (data?.by_loai || []).map((x: any) => ({ name: XE_LOAI_LBL[x.loai_xe] || x.loai_xe, value: x.value }));
  const byHangRaw = (data?.by_hang || []).map((x: any) => ({ name: x.hang_xe || "Khác", value: Number(x.value) }));
  const giaByLoaiRaw = (data?.gia_by_loai || []).map((x: any) => ({ name: XE_LOAI_LBL[x.loai_xe] || x.loai_xe || "Khác", avg: Math.round(Number(x.avg)), min: Number(x.min), max: Number(x.max) }));
  const utilizationRaw: any[] = data?.utilization || [];
  const xeItThue: any[] = data?.xe_it_thue || [];
  const topThueRaw: any[] = data?.top_thue || [];
  const topThue = [...topThueRaw].sort((a, b) => sortTop === "desc" ? b[topMetric] - a[topMetric] : a[topMetric] - b[topMetric]);

  const byHang = [...byHangRaw].sort((a, b) => sortHang === "desc" ? b.value - a.value : a.value - b.value);
  const byLoai = [...byLoaiRaw].sort((a, b) => sortLoai === "desc" ? b.value - a.value : a.value - b.value);
  const utilization = [...utilizationRaw].sort((a, b) => sortUtil === "desc" ? b.ty_le - a.ty_le : a.ty_le - b.ty_le);
  const giaByLoai = [...giaByLoaiRaw].sort((a, b) => sortGia === "desc" ? b.avg - a.avg : a.avg - b.avg);

  const rawByStatus: any[] = data?.by_status || [];
  const daDatCount = rawByStatus.find((s: any) => s.trang_thai === "da_dat")?.value || 0;
  const thueMachineCount = rawByStatus.find((s: any) => s.trang_thai === "dang_thue")?.value || 0;
  const sanSangCount = rawByStatus.find((s: any) => s.trang_thai === "san_sang")?.value || 0;
  const baoTriCount = rawByStatus.find((s: any) => s.trang_thai === "dang_bao_tri")?.value || 0;
  const totalXe = byStatus.reduce((s: number, x: any) => s + x.value, 0);

  const kpiValues: Record<string, number> = {
    "": totalXe,
    dang_thue: thueMachineCount,
    da_dat: daDatCount,
    san_sang: sanSangCount,
    dang_bao_tri: baoTriCount,
  };

  const allXeList: any[] = xeListData?.data || [];
  const filteredXeList = allXeList.filter(x => {
    if (filterKPI && x.trang_thai !== filterKPI) return false;
    if (searchXeList) {
      const q = searchXeList.toLowerCase();
      return (x.bien_so || "").toLowerCase().includes(q) || (x.ten_xe || "").toLowerCase().includes(q) || (x.hang_xe || "").toLowerCase().includes(q);
    }
    return true;
  });

  const maxMetricVal = topThue[0]?.[topMetric] || 1;

  const handleXeClick = (id_xe: any, ten_xe: string, bien_so: string) => {
    const nId = Number(id_xe);
    if (filterXeId === nId) { setFilterXeId(null); setFilterXeName(""); }
    else { setFilterXeId(nId); setFilterXeName(`${ten_xe} (${bien_so})`); }
  };

  return (
    <div className="space-y-5">
      {/* Stat cards — clickable to filter vehicle list */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {XE_KPI_CONFIG.map(cfg => {
          const Icon = cfg.icon;
          const val = kpiValues[cfg.key] ?? 0;
          const isActive = filterKPI === cfg.key;
          return (
            <button key={cfg.key} onClick={() => setFilterKPI(cfg.key)}
              className={`text-left p-4 rounded-xl border-2 transition-all shadow-sm hover:shadow-md ${isActive ? `border-transparent ring-2 ${cfg.ring} bg-white dark:bg-gray-800` : "border-transparent bg-white dark:bg-gray-800 hover:border-gray-200 dark:hover:border-gray-600"}`}>
              <div className="flex items-center justify-between mb-2">
                <span className={`text-xs font-medium ${isActive ? cfg.textColor : "text-gray-500 dark:text-gray-400"}`}>{cfg.label}</span>
                <span className={`w-7 h-7 rounded-lg ${cfg.color} flex items-center justify-center`}>
                  <Icon className="w-3.5 h-3.5 text-white" />
                </span>
              </div>
              <p className={`text-2xl font-bold ${isActive ? cfg.textColor : "text-gray-900 dark:text-white"}`}>{val}</p>
              {isActive && <p className="text-[10px] text-gray-400 mt-1">Đang lọc ↓</p>}
            </button>
          );
        })}
      </div>

      {/* Phân bố hãng xe & loại xe */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {byHang.length > 0 && (
          <ChartCard title={<span className="flex items-center">Phân bố theo hãng xe<SortToggle dir={sortHang} onToggle={() => setSortHang(d => d === "desc" ? "asc" : "desc")} /></span>}>
            <ResponsiveContainer width="100%" height={Math.max(140, byHang.length * 30)}>
              <BarChart data={byHang} layout="vertical" margin={{ top: 0, right: 10, left: 5, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
                <XAxis type="number" tick={{ fontSize: 9 }} allowDecimals={false} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 9 }} width={65} />
                <Tooltip />
                <Bar dataKey="value" fill="#f59e0b" radius={[0, 4, 4, 0]} name="Số xe" />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}
        {byLoai.length > 0 && (
          <ChartCard title={<span className="flex items-center">Phân bố theo loại xe<SortToggle dir={sortLoai} onToggle={() => setSortLoai(d => d === "desc" ? "asc" : "desc")} /></span>}>
            <ResponsiveContainer width="100%" height={Math.max(140, byLoai.length * 30)}>
              <BarChart data={byLoai} layout="vertical" margin={{ top: 0, right: 10, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
                <XAxis type="number" tick={{ fontSize: 9 }} allowDecimals={false} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 9 }} width={70} />
                <Tooltip />
                <Bar dataKey="value" fill="#8b5cf6" radius={[0, 4, 4, 0]} name="Số xe" />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}
      </div>

      {/* Tỷ lệ sử dụng — clickable + sortable */}
      {utilizationRaw.length > 0 && (
        <ChartCard title={
          <span className="flex items-center gap-2 flex-wrap">
            Tỷ lệ sử dụng theo xe (%)
            <SortToggle dir={sortUtil} onToggle={() => setSortUtil(d => d === "desc" ? "asc" : "desc")} />
            <span className="text-[10px] font-normal text-gray-400">Bấm vào xe để lọc lịch bên dưới</span>
          </span>
        }>
          <div className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
            {utilization.map((x: any) => {
              const c = x.ty_le >= 70 ? "bg-green-500" : x.ty_le >= 40 ? "bg-amber-400" : "bg-red-400";
              const isActive = filterXeId === Number(x.id_xe);
              return (
                <button key={x.id_xe} onClick={() => handleXeClick(x.id_xe, x.ten_xe, x.bien_so)}
                  className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left transition-colors ${isActive ? "bg-blue-50 dark:bg-blue-900/20 ring-1 ring-blue-300" : "hover:bg-gray-50 dark:hover:bg-gray-700/40"}`}>
                  <span className="text-xs text-gray-700 dark:text-gray-300 w-32 truncate flex-shrink-0">{x.ten_xe}</span>
                  <span className="text-[10px] text-gray-400 w-20 flex-shrink-0">{x.bien_so}</span>
                  <div className="flex-1 bg-gray-100 dark:bg-gray-700 rounded-full h-2">
                    <div className={`${c} rounded-full h-2 transition-all`} style={{ width: `${x.ty_le}%` }} />
                  </div>
                  <span className={`text-xs font-semibold tabular-nums w-10 text-right flex-shrink-0 ${x.ty_le >= 70 ? "text-green-600" : x.ty_le >= 40 ? "text-amber-500" : "text-red-500"}`}>{x.ty_le}%</span>
                </button>
              );
            })}
          </div>
        </ChartCard>
      )}

      {/* Top xe được thuê — ranked list with metric + sort toggles */}
      {topThue.length > 0 && (
        <ChartCard title={
          <span className="flex items-center gap-2 flex-wrap">
            <TrendingUp className="w-4 h-4 text-amber-500" />
            Top xe trong kỳ
            <span className="flex gap-1 ml-auto">
              <button onClick={() => setTopMetric("so_luot")}
                className={`px-2 py-0.5 rounded text-[10px] font-medium border transition-colors ${topMetric === "so_luot" ? "bg-amber-500 text-white border-amber-500" : "border-gray-200 dark:border-gray-600 text-gray-500 hover:border-amber-300"}`}>
                Lượt thuê
              </button>
              <button onClick={() => setTopMetric("doanh_thu")}
                className={`px-2 py-0.5 rounded text-[10px] font-medium border transition-colors ${topMetric === "doanh_thu" ? "bg-amber-500 text-white border-amber-500" : "border-gray-200 dark:border-gray-600 text-gray-500 hover:border-amber-300"}`}>
                Doanh thu
              </button>
            </span>
            <SortToggle dir={sortTop} onToggle={() => setSortTop(d => d === "desc" ? "asc" : "desc")} />
            <span className="text-[10px] font-normal text-gray-400">Bấm để lọc lịch</span>
          </span>
        }>
          <div className="space-y-3">
            {topThue.map((xe: any, i: number) => {
              const isActive = filterXeId === Number(xe.id_xe);
              const metricVal = xe[topMetric];
              const metricLabel = topMetric === "so_luot"
                ? `${xe.so_luot} lượt`
                : fmtCurrency(xe.doanh_thu);
              return (
                <button key={xe.id_xe || i} onClick={() => handleXeClick(xe.id_xe, xe.ten_xe, xe.bien_so)}
                  className={`w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-left transition-colors ${isActive ? "bg-blue-50 dark:bg-blue-900/20 ring-1 ring-blue-300" : "hover:bg-gray-50 dark:hover:bg-gray-700/40"}`}>
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0
                    ${i === 0 ? "bg-amber-400 text-amber-900" : i === 1 ? "bg-gray-300 text-gray-700" : i === 2 ? "bg-orange-300 text-orange-800" : "bg-gray-100 dark:bg-gray-700 text-gray-500"}`}>
                    {i + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5">
                      <p className="text-xs font-medium text-gray-800 dark:text-gray-200 truncate">{xe.ten_xe}</p>
                      <span className="text-xs text-gray-500 flex-shrink-0 ml-1 tabular-nums">{metricLabel}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-gray-100 dark:bg-gray-700 rounded-full h-1.5">
                        <div className="rounded-full h-1.5 transition-all" style={{ width: `${Math.round((metricVal / maxMetricVal) * 100)}%`, backgroundColor: TOP_THUE_COLORS[i % TOP_THUE_COLORS.length] }} />
                      </div>
                      <span className="text-[10px] text-gray-400 flex-shrink-0">{xe.bien_so}</span>
                    </div>
                    {topMetric === "doanh_thu" && (
                      <p className="text-[10px] text-gray-400 mt-0.5">{xe.so_luot} lượt thuê</p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </ChartCard>
      )}

      {/* Giá thuê TB + sortable */}
      {giaByLoaiRaw.length > 0 && (
        <ChartCard title={<span className="flex items-center">Giá thuê trung bình theo loại xe (VND/ngày)<SortToggle dir={sortGia} onToggle={() => setSortGia(d => d === "desc" ? "asc" : "desc")} /></span>}>
          <ResponsiveContainer width="100%" height={Math.max(140, giaByLoai.length * 40)}>
            <BarChart data={giaByLoai} margin={{ top: 0, right: 0, left: -5, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
              <XAxis dataKey="name" tick={{ fontSize: 9 }} />
              <YAxis tick={{ fontSize: 9 }} tickFormatter={v => fmt(v)} />
              <Tooltip formatter={(v: any) => [fmtCurrency(v), "Giá TB/ngày"]} />
              <Bar dataKey="avg" fill="#06b6d4" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      )}

      {xeItThue.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-900/10 rounded-xl p-4 border border-amber-200 dark:border-amber-700/40">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <h3 className="text-sm font-semibold text-amber-800 dark:text-amber-300">Xe chưa được thuê trong kỳ</h3>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-2">
            {xeItThue.map((x: any) => (
              <div key={x.id_xe} className="flex items-center gap-2 p-2 bg-white dark:bg-gray-800 rounded-lg border border-amber-200 dark:border-amber-700/30">
                <Bike className="w-4 h-4 text-amber-500 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-gray-800 dark:text-gray-200 truncate">{x.ten_xe}</p>
                  <p className="text-xs text-gray-400">{x.bien_so}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Danh sách toàn bộ xe — filtered by KPI card */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 overflow-hidden">
        <div className="flex items-center justify-between px-4 pt-4 pb-3 gap-3 flex-wrap border-b border-gray-100 dark:border-gray-700/60">
          <div className="flex items-center gap-2">
            <Bike className="w-4 h-4 text-gray-400" />
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-200">
              Danh sách xe
              {filterKPI && (
                <span className={`ml-2 text-[11px] font-medium px-1.5 py-0.5 rounded-full ${XE_KPI_CONFIG.find(c => c.key === filterKPI)?.textColor || ""} bg-gray-100 dark:bg-gray-700`}>
                  {XE_KPI_CONFIG.find(c => c.key === filterKPI)?.label}
                </span>
              )}
            </h3>
          </div>
          <div className="flex items-center gap-2 flex-1 min-w-0 max-w-xs">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
              <input value={searchXeList} onChange={e => setSearchXeList(e.target.value)}
                placeholder="Tìm biển số, tên, hãng..."
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/40" />
            </div>
            {searchXeList && (
              <button onClick={() => setSearchXeList("")} className="text-gray-400 hover:text-gray-600 p-1 rounded">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {xeListLoading ? (
          <div className="flex justify-center py-8"><Spinner /></div>
        ) : filteredXeList.length === 0 ? (
          <div className="text-center py-10 text-sm text-gray-400">Không có xe nào</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-700/50 text-left">
                  {["#", "Biển số", "Hãng", "Tên xe", "Loại xe", "Giá/ngày", "ODO (km)", "Trạng thái"].map(h => (
                    <th key={h} className="py-2.5 px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700/50">
                {filteredXeList.map((x: any, i: number) => (
                  <tr key={x.id_xe} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                    <td className="py-2.5 px-4 text-xs text-gray-400">{i + 1}</td>
                    <td className="py-2.5 px-4 text-xs font-bold text-primary whitespace-nowrap">{x.bien_so || "—"}</td>
                    <td className="py-2.5 px-4 text-xs text-gray-600 dark:text-gray-400 whitespace-nowrap">{x.hang_xe || "—"}</td>
                    <td className="py-2.5 px-4 text-xs font-medium text-gray-800 dark:text-gray-200 whitespace-nowrap">{x.ten_xe || "—"}</td>
                    <td className="py-2.5 px-4 text-xs text-gray-500 whitespace-nowrap">{XE_LOAI_LBL[x.loai_xe] || x.loai_xe || "—"}</td>
                    <td className="py-2.5 px-4 text-xs font-medium text-gray-700 dark:text-gray-300 whitespace-nowrap">{fmtCurrency(Number(x.gia_thue || 0))}</td>
                    <td className="py-2.5 px-4 text-xs text-gray-500 whitespace-nowrap">{x.odo_hien_tai != null ? x.odo_hien_tai.toLocaleString("vi-VN") : "—"}</td>
                    <td className="py-2.5 px-4"><Badge status={x.trang_thai} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Tab: Bảo trì ─────────────────────────────────────────────────────────────
const BAOTRI_STATUS_BADGE: Record<string, string> = {
  chua_bat_dau:   "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300",
  dang_thuc_hien: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
  hoan_thanh:     "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300",
  qua_han:        "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300",
  huy:            "bg-gray-100 text-gray-400 dark:bg-gray-700 dark:text-gray-500",
};
const BAOTRI_STATUS_COLOR: Record<string, string> = {
  chua_bat_dau:   "#9ca3af",
  dang_thuc_hien: "#3b82f6",
  hoan_thanh:     "#10b981",
  qua_han:        "#ef4444",
  huy:            "#6b7280",
};

function TabBaoTri({ data }: { data: any }) {
  const byStatus = (data?.by_status || []).map((x: any) => ({
    name: BAOTRI_STATUS_LBL[x.trang_thai] || x.trang_thai,
    value: x.value,
    color: BAOTRI_STATUS_COLOR[x.trang_thai] || "#9ca3af",
  }));
  const byLoai = (data?.by_loai || []).map((x: any) => ({ name: BAOTRI_LOAI_LBL[x.loai] || x.loai, value: x.value }));
  const chiPhiPerXe  = (data?.chi_phi_per_xe  || []).map((x: any) => ({ name: x.ten_xe || x.bien_so, value: Number(x.chi_phi) }));
  const tanSuatPerXe = (data?.tan_suat_per_xe || []).map((x: any) => ({ name: x.ten_xe || x.bien_so, value: Number(x.so_lan) }));
  const trend = data?.trend || [];
  const list: any[] = data?.list || [];

  const [sortBTChiPhi,  setSortBTChiPhi]  = useState<"desc"|"asc">("desc");
  const [sortBTTanSuat, setSortBTTanSuat] = useState<"desc"|"asc">("desc");
  const [selectedXe, setSelectedXe] = useState<string | null>(null);

  const chiPhiSorted  = [...chiPhiPerXe].sort((a, b)  => sortBTChiPhi  === "desc" ? b.value - a.value : a.value - b.value);
  const tanSuatSorted = [...tanSuatPerXe].sort((a, b) => sortBTTanSuat === "desc" ? b.value - a.value : a.value - b.value);

  const filteredList = useMemo(() =>
    selectedXe ? list.filter((b: any) => b.ten_xe === selectedXe) : list,
  [list, selectedXe]);

  const mostMaintXe = tanSuatPerXe[0]?.name;
  const mostMaintBreakdown = useMemo(() => {
    const items = list.filter((b: any) => b.ten_xe === mostMaintXe);
    const acc: Record<string, number> = {};
    for (const b of items) {
      const lbl = BAOTRI_LOAI_LBL[b.loai_bao_tri] || b.loai_bao_tri || "Khác";
      acc[lbl] = (acc[lbl] || 0) + 1;
    }
    return Object.entries(acc).sort((a, b) => b[1] - a[1]);
  }, [list, mostMaintXe]);

  const mostCostXe = chiPhiPerXe[0]?.name;
  const mostCostBreakdown = useMemo(() => {
    const items = list.filter((b: any) => b.ten_xe === mostCostXe);
    const acc: Record<string, number> = {};
    for (const b of items) {
      const lbl = BAOTRI_LOAI_LBL[b.loai_bao_tri] || b.loai_bao_tri || "Khác";
      acc[lbl] = (acc[lbl] || 0) + Number(b.chi_phi);
    }
    return Object.entries(acc).sort((a, b) => b[1] - a[1]);
  }, [list, mostCostXe]);

  function toggleXe(name: string) {
    setSelectedXe(prev => prev === name ? null : name);
  }

  return (
    <div className="space-y-5">
      {/* Stat cards — 2 rows on mobile, 5 cols on desktop */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard title="Tổng yêu cầu bảo trì" value={data?.tong ?? 0} icon={Wrench} color="bg-orange-500" />
        <StatCard title="Đang thực hiện" value={data?.dang_thuc_hien ?? 0} icon={Clock} color="bg-blue-500" />
        <StatCard title="Đã hoàn thành" value={data?.hoan_thanh ?? 0} icon={CheckCircle2} color="bg-green-500" />
        <StatCard title="Quá hạn" value={data?.qua_han ?? 0} icon={AlertTriangle} color="bg-red-500" />
        <StatCard title="Tổng chi phí" value={fmtCurrency(data?.tong_chi_phi ?? 0)} icon={DollarSign} color="bg-purple-500" />
      </div>

      {/* Charts row 1: trạng thái + loại */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ChartCard title="Trạng thái bảo trì">
          {byStatus.length === 0
            ? <p className="text-xs text-gray-400 py-4 text-center">Không có dữ liệu</p>
            : <div className="flex items-center gap-4">
                <ResponsiveContainer width="45%" height={160}>
                  <PieChart>
                    <Pie data={byStatus} cx="50%" cy="50%" innerRadius={35} outerRadius={58} dataKey="value" paddingAngle={2}>
                      {byStatus.map((x: any, i: number) => <Cell key={i} fill={x.color} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex-1 space-y-1.5">
                  {byStatus.map((x: any, i: number) => (
                    <div key={i} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: x.color }} />
                        <span className="text-gray-600 dark:text-gray-300">{x.name}</span>
                      </div>
                      <span className="font-semibold text-gray-800 dark:text-white tabular-nums">{x.value}</span>
                    </div>
                  ))}
                </div>
              </div>
          }
        </ChartCard>
        <ChartCard title="Loại bảo trì">
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={byLoai} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="value" radius={[4, 4, 0, 0]} name="Số lần">
                {byLoai.map((_: any, i: number) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Số lượt bảo trì theo thời gian */}
      <ChartCard title="Số lượt bảo trì theo thời gian">
        <ResponsiveContainer width="100%" height={180}>
          <LineChart data={trend} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
            <XAxis dataKey="label" tick={{ fontSize: 10 }} />
            <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
            <Tooltip formatter={(v: any) => [v, "Số lượt"]} />
            <Line type="monotone" dataKey="so_lan" stroke="#f97316" strokeWidth={2} dot={false} name="Số lượt bảo trì" />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* Chi phí + tần suất theo xe — click để lọc */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {chiPhiPerXe.length > 0 && (
          <ChartCard title={<span className="flex items-center">Chi phí bảo trì theo xe<SortToggle dir={sortBTChiPhi} onToggle={() => setSortBTChiPhi(d => d === "desc" ? "asc" : "desc")} /></span>}>
            <p className="text-[10px] text-gray-400 mb-1">Nhấn vào thanh để lọc danh sách</p>
            <ResponsiveContainer width="100%" height={Math.max(140, chiPhiSorted.length * 28)}>
              <BarChart data={chiPhiSorted} layout="vertical" margin={{ top: 0, right: 10, left: 5, bottom: 0 }}
                style={{ cursor: "pointer" }}
                onClick={(d: any) => { const name = d?.activePayload?.[0]?.payload?.name; if (name) toggleXe(name); }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
                <XAxis type="number" tick={{ fontSize: 9 }} tickFormatter={v => fmt(v)} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 9 }} width={90} />
                <Tooltip formatter={(v: any) => [fmtCurrency(v), "Chi phí"]} />
                <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                  {chiPhiSorted.map((entry: any, i: number) => (
                    <Cell key={i}
                      fill={entry.name === selectedXe ? "#b91c1c" : "#ef4444"}
                      opacity={selectedXe && entry.name !== selectedXe ? 0.35 : 1}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}
        {tanSuatPerXe.length > 0 && (
          <ChartCard title={<span className="flex items-center">Tần suất bảo trì theo xe<SortToggle dir={sortBTTanSuat} onToggle={() => setSortBTTanSuat(d => d === "desc" ? "asc" : "desc")} /></span>}>
            <p className="text-[10px] text-gray-400 mb-1">Nhấn vào thanh để lọc danh sách</p>
            <ResponsiveContainer width="100%" height={Math.max(140, tanSuatSorted.length * 28)}>
              <BarChart data={tanSuatSorted} layout="vertical" margin={{ top: 0, right: 10, left: 5, bottom: 0 }}
                style={{ cursor: "pointer" }}
                onClick={(d: any) => { const name = d?.activePayload?.[0]?.payload?.name; if (name) toggleXe(name); }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
                <XAxis type="number" tick={{ fontSize: 9 }} allowDecimals={false} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 9 }} width={90} />
                <Tooltip formatter={(v: any) => [v, "Số lần BT"]} />
                <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                  {tanSuatSorted.map((entry: any, i: number) => (
                    <Cell key={i}
                      fill={entry.name === selectedXe ? "#c2410c" : "#f97316"}
                      opacity={selectedXe && entry.name !== selectedXe ? 0.35 : 1}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}
      </div>

      {/* Xe cần chú ý — có breakdown loại + click để lọc */}
      {(tanSuatPerXe.length > 0 || chiPhiPerXe.length > 0) && (
        <div className="bg-orange-50 dark:bg-orange-900/10 rounded-xl p-4 border border-orange-200 dark:border-orange-700/40">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle className="w-4 h-4 text-orange-600 dark:text-orange-400" />
            <h3 className="text-sm font-semibold text-orange-800 dark:text-orange-300">Xe cần chú ý</h3>
            <span className="text-[10px] text-orange-500 dark:text-orange-400 ml-1">— nhấn vào thẻ để lọc danh sách</span>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {tanSuatPerXe[0] && (
              <button onClick={() => toggleXe(tanSuatPerXe[0].name)}
                className={`p-3 bg-white dark:bg-gray-800 rounded-lg border text-left transition-all ${selectedXe === tanSuatPerXe[0].name ? "border-orange-400 ring-2 ring-orange-300 dark:ring-orange-600" : "border-orange-200 dark:border-orange-700/30 hover:border-orange-300"}`}>
                <p className="text-xs text-gray-500 mb-1">Bảo trì nhiều nhất</p>
                <p className="text-sm font-semibold text-gray-800 dark:text-white">{tanSuatPerXe[0].name}</p>
                <p className="text-xs text-orange-600 font-medium mb-2">{tanSuatPerXe[0].value} lần bảo trì</p>
                {mostMaintBreakdown.length > 0 && (
                  <div className="border-t border-orange-100 dark:border-orange-700/20 pt-2 space-y-1">
                    <p className="text-[10px] text-gray-400 font-medium uppercase tracking-wide mb-1">Gồm các loại</p>
                    {mostMaintBreakdown.map(([type, count]) => (
                      <div key={type} className="flex items-center justify-between text-xs">
                        <span className="text-gray-600 dark:text-gray-300">{type}</span>
                        <span className="font-semibold text-orange-600 dark:text-orange-400">{count} lần</span>
                      </div>
                    ))}
                  </div>
                )}
              </button>
            )}
            {chiPhiPerXe[0] && (
              <button onClick={() => toggleXe(chiPhiPerXe[0].name)}
                className={`p-3 bg-white dark:bg-gray-800 rounded-lg border text-left transition-all ${selectedXe === chiPhiPerXe[0].name ? "border-red-400 ring-2 ring-red-300 dark:ring-red-600" : "border-orange-200 dark:border-orange-700/30 hover:border-orange-300"}`}>
                <p className="text-xs text-gray-500 mb-1">Chi phí cao nhất</p>
                <p className="text-sm font-semibold text-gray-800 dark:text-white">{chiPhiPerXe[0].name}</p>
                <p className="text-xs text-red-600 font-medium mb-2">{fmtCurrency(chiPhiPerXe[0].value)}</p>
                {mostCostBreakdown.length > 0 && (
                  <div className="border-t border-orange-100 dark:border-orange-700/20 pt-2 space-y-1">
                    <p className="text-[10px] text-gray-400 font-medium uppercase tracking-wide mb-1">Chi phí theo loại</p>
                    {mostCostBreakdown.map(([type, cost]) => (
                      <div key={type} className="flex items-center justify-between text-xs">
                        <span className="text-gray-600 dark:text-gray-300">{type}</span>
                        <span className="font-semibold text-red-600 dark:text-red-400">{fmtCurrency(cost)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Bảng danh sách bảo trì */}
      <ChartCard title={
        selectedXe
          ? <span className="flex items-center gap-2">
              Danh sách bảo trì: <span className="font-bold text-orange-600">{selectedXe}</span>
              <span className="text-gray-400 font-normal">({filteredList.length})</span>
              <button onClick={() => setSelectedXe(null)}
                className="ml-1 flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors">
                <X className="w-3 h-3" /> Bỏ lọc
              </button>
            </span>
          : `Danh sách bảo trì trong kỳ (${list.length})`
      }>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b dark:border-gray-700">
                {["Mã BT", "Xe", "Loại", "Ngày bắt đầu", "Ngày kết thúc", "Trạng thái", "Chi phí"].map(h => (
                  <th key={h} className="text-left py-2 px-3 text-xs font-semibold text-gray-500 dark:text-gray-400">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredList.length === 0 && (
                <tr><td colSpan={7} className="text-center py-6 text-gray-400 text-xs">Không có bảo trì nào trong kỳ</td></tr>
              )}
              {filteredList.map((b: any) => (
                <tr key={b.id_baotri} className="border-b dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/30">
                  <td className="py-2 px-3 text-xs font-mono text-gray-400">#{b.id_baotri}</td>
                  <td className="py-2 px-3 text-xs">
                    <div className="font-medium text-gray-800 dark:text-gray-200">{b.ten_xe}</div>
                    <div className="text-gray-400 text-[10px]">{b.bien_so}</div>
                  </td>
                  <td className="py-2 px-3 text-xs">
                    {b.loai_bao_tri === "dinh_ky"
                      ? <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">Định kỳ</span>
                      : <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300">Khác</span>
                    }
                  </td>
                  <td className="py-2 px-3 text-xs text-gray-500 tabular-nums">{b.ngay_bat_dau ? fmtDate(new Date(b.ngay_bat_dau)) : "—"}</td>
                  <td className="py-2 px-3 text-xs text-gray-500 tabular-nums">{b.ngay_ket_thuc ? fmtDate(new Date(b.ngay_ket_thuc)) : "—"}</td>
                  <td className="py-2 px-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${BAOTRI_STATUS_BADGE[b.trang_thai] || ""}`}>
                      {BAOTRI_STATUS_LBL[b.trang_thai] || b.trang_thai}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-xs font-semibold tabular-nums text-right">
                    {b.chi_phi > 0 ? fmtCurrency(b.chi_phi) : <span className="text-gray-400 font-normal">—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ChartCard>
    </div>
  );
}

// ── Tab: Vận hành ────────────────────────────────────────────────────────────
function TabVanHanh({ data }: { data: any }) {
  const avgDuration = (data?.avg_duration_by_loai || []).map((x: any) => ({
    name: XE_LOAI_LBL[x.loai_xe] || x.loai_xe || "Khác",
    avg_days: Number(x.avg_days),
    so_luot: Number(x.so_luot),
  }));
  const monthly12m = data?.monthly_12m || [];
  const byDow = data?.by_dow || [];
  const heatmap = data?.heatmap || [];
  const weekdayCount = data?.weekday_count ?? 0;
  const weekendCount = data?.weekend_count ?? 0;
  const totalDow = weekdayCount + weekendCount;
  const weekendPct = totalDow > 0 ? Math.round((weekendCount / totalDow) * 100) : 0;
  const weekdayPct = totalDow > 0 ? Math.round((weekdayCount / totalDow) * 100) : 0;
  const maxDon = Math.max(1, ...heatmap.map((h: any) => h.don));

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Ngày thường" value={weekdayCount} sub={`${weekdayPct}% tổng đơn`} icon={Calendar} color="bg-blue-500" />
        <StatCard title="Cuối tuần" value={weekendCount} sub={`${weekendPct}% tổng đơn`} icon={Star} color="bg-purple-500" />
        <StatCard title="Tổng đơn 12 tháng" value={monthly12m.reduce((s: number, m: any) => s + m.don, 0)} sub="12 tháng qua" icon={ClipboardList} color="bg-green-500" />
        <StatCard title="Doanh thu 12 tháng" value={fmtCurrency(monthly12m.reduce((s: number, m: any) => s + m.doanh_thu, 0))} sub="12 tháng qua" icon={DollarSign} color="bg-orange-500" />
      </div>

      <ChartCard title="Xu hướng 12 tháng — Đơn thuê & Doanh thu">
        <ResponsiveContainer width="100%" height={220}>
          <ComposedChart data={monthly12m} margin={{ top: 0, right: 0, left: -10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
            <XAxis dataKey="thang" tick={{ fontSize: 9 }} />
            <YAxis yAxisId="left" tick={{ fontSize: 9 }} allowDecimals={false} />
            <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 9 }} tickFormatter={v => fmt(v)} />
            <Tooltip formatter={(v: any, name: string) => [name === "doanh_thu" ? fmtCurrency(v) : v, name === "doanh_thu" ? "Doanh thu" : "Số đơn"]} />
            <Legend formatter={(v: string) => v === "doanh_thu" ? "Doanh thu" : "Số đơn"} />
            <Bar yAxisId="left" dataKey="don" fill="#3b82f6" radius={[3, 3, 0, 0]} name="don" />
            <Line yAxisId="right" type="monotone" dataKey="doanh_thu" stroke="#22c55e" strokeWidth={2} dot={false} name="doanh_thu" />
          </ComposedChart>
        </ResponsiveContainer>
      </ChartCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ChartCard title="Phân bố đơn thuê theo thứ trong tuần">
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={byDow} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
              <Tooltip formatter={(v: any) => [v, "Số đơn"]} />
              <Bar dataKey="so_don" radius={[4, 4, 0, 0]}>
                {byDow.map((_: any, i: number) => (
                  <Cell key={i} fill={i === 0 || i === 6 ? "#8b5cf6" : "#3b82f6"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div className="flex gap-3 mt-2 text-xs text-gray-500 dark:text-gray-400 justify-center">
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-purple-500 inline-block" /> Cuối tuần</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-blue-500 inline-block" /> Ngày thường</span>
          </div>
        </ChartCard>

        {avgDuration.length > 0 && (
          <ChartCard title="Thời gian thuê TB theo loại xe (ngày)">
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={avgDuration} margin={{ top: 0, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} tickFormatter={v => `${v}n`} />
                <Tooltip formatter={(v: any, name: string) => [name === "avg_days" ? `${v} ngày` : v, name === "avg_days" ? "Thời gian TB" : "Số lượt"]} />
                <Bar dataKey="avg_days" fill="#f97316" radius={[4, 4, 0, 0]} name="avg_days" />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}
      </div>

      {heatmap.length > 0 && (
        <ChartCard title="Heatmap đơn thuê theo ngày">
          <div className="flex flex-wrap gap-1">
            {heatmap.map((h: any, i: number) => {
              const intensity = Math.round((h.don / maxDon) * 4);
              const colors = ["bg-gray-100 dark:bg-gray-700", "bg-blue-100 dark:bg-blue-900/30", "bg-blue-300 dark:bg-blue-800/50", "bg-blue-500", "bg-blue-700"];
              return (
                <div key={i} title={`${h.label}: ${h.don} đơn`}
                  className={`w-6 h-6 rounded ${colors[intensity]} flex items-center justify-center cursor-default`}>
                  {h.don > 0 && <span className={`text-[8px] font-bold ${intensity >= 3 ? "text-white" : "text-blue-800 dark:text-blue-300"}`}>{h.don}</span>}
                </div>
              );
            })}
          </div>
          <div className="flex items-center gap-2 mt-3 text-xs text-gray-500 dark:text-gray-400">
            <span>Ít</span>
            {["bg-gray-100 dark:bg-gray-700", "bg-blue-100 dark:bg-blue-900/30", "bg-blue-300 dark:bg-blue-800/50", "bg-blue-500", "bg-blue-700"].map((c, i) => (
              <div key={i} className={`w-4 h-4 rounded ${c}`} />
            ))}
            <span>Nhiều</span>
          </div>
        </ChartCard>
      )}
    </div>
  );
}

// ── Tab: Công việc ───────────────────────────────────────────────────────────
function TabCongViec({ data }: { data: any }) {
  const byStatus = (data?.by_status || []).map((x: any) => ({ name: CONGVIEC_STATUS_LBL[x.trang_thai] || x.trang_thai, value: x.value }));
  const byLoai = (data?.by_loai || []).map((x: any) => ({ name: CONGVIEC_LOAI_LBL[x.loai] || x.loai, value: x.value }));
  const trend = data?.trend || [];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard title="Tổng công việc" value={data?.tong ?? 0} icon={ClipboardList} color="bg-cyan-500" />
        <StatCard title="Hoàn thành" value={data?.hoan_thanh ?? 0} icon={CheckCircle2} color="bg-green-500" />
        <StatCard title="Đang làm" value={data?.dang_lam ?? 0} icon={Activity} color="bg-blue-500" />
        <StatCard title="Quá hạn" value={data?.qua_han ?? 0} icon={AlertCircle} color="bg-red-500" />
        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-100 dark:border-gray-700 flex flex-col justify-between">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-8 h-8 rounded-lg bg-purple-500 flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-white" />
            </div>
            <span className="text-xs text-gray-500 dark:text-gray-400">Tỷ lệ hoàn thành</span>
          </div>
          <span className="text-xl font-bold text-gray-800 dark:text-white">{data?.ty_le_hoan_thanh ?? 0}%</span>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ChartCard title="Trạng thái công việc">
          <div className="flex items-center gap-4">
            <ResponsiveContainer width="45%" height={160}>
              <PieChart>
                <Pie data={byStatus} cx="50%" cy="50%" innerRadius={35} outerRadius={58} dataKey="value" paddingAngle={2}>
                  {byStatus.map((_: any, i: number) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <PieLegend data={byStatus} colors={PIE_COLORS} />
          </div>
        </ChartCard>
        <ChartCard title="Loại công việc">
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={byLoai} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="value" fill="#06b6d4" radius={[4, 4, 0, 0]} name="Số việc" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
      <ChartCard title="Công việc theo thời gian">
        <ResponsiveContainer width="100%" height={180}>
          <LineChart data={trend} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
            <XAxis dataKey="label" tick={{ fontSize: 10 }} />
            <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
            <Tooltip formatter={(v: any) => [v, "Công việc"]} />
            <Line type="monotone" dataKey="so_viec" stroke="#06b6d4" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}

// ── Tab: Ticket ──────────────────────────────────────────────────────────────
const TICKET_STATUS_BADGE: Record<string, string> = {
  cho_tiep_nhan: "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300",
  da_tiep_nhan:  "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
  dang_xu_ly:    "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
  da_dong:       "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300",
};
const PRIORITY_BADGE: Record<string, string> = {
  binh_thuong: "bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400",
  cao:         "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300",
  khan_cap:    "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300",
};

function TabTicket({ data }: { data: any }) {
  const byStatus   = (data?.by_status   || []).map((x: any) => ({ key: x.trang_thai, name: TICKET_STATUS_LBL[x.trang_thai] || x.trang_thai, value: x.value }));
  const byPriority = (data?.by_priority || []).map((x: any) => ({ key: x.do_uu_tien || "binh_thuong", name: PRIORITY_LBL[x.do_uu_tien] || x.do_uu_tien, value: x.value, color: PRIORITY_COLOR[x.do_uu_tien] || "#6b7280" }));
  const trend = data?.trend || [];
  const avgHours: number | null = data?.avg_response_hours ?? null;
  const recent: any[] = data?.recent || [];

  const [filterStatus,   setFilterStatus]   = useState<string | null>(null);
  const [filterPriority, setFilterPriority] = useState<string | null>(null);

  const filteredRecent = useMemo(() =>
    recent.filter((t: any) =>
      (!filterStatus   || t.trang_thai  === filterStatus) &&
      (!filterPriority || (t.do_uu_tien || "binh_thuong") === filterPriority)
    ),
  [recent, filterStatus, filterPriority]);

  function toggleStatus(key: string)   { setFilterStatus(p   => p === key ? null : key); }
  function togglePriority(key: string) { setFilterPriority(p => p === key ? null : key); }

  const STATUS_KEYS   = ["cho_tiep_nhan", "da_tiep_nhan", "dang_xu_ly", "da_xu_ly", "da_dong"];
  const PRIORITY_KEYS = ["binh_thuong", "cao", "khan_cap"];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard title="Tổng ticket" value={data?.tong ?? 0} icon={MessageSquare} color="bg-pink-500" />
        <StatCard title="Đang mở" value={data?.dang_mo ?? 0} icon={AlertCircle} color="bg-orange-500" />
        <StatCard title="Đã đóng" value={data?.da_dong ?? 0} icon={CheckCircle2} color="bg-green-500" />
        <StatCard title="Khẩn cấp" value={data?.khan_cap ?? 0} icon={Zap} color="bg-red-500" />
        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-100 dark:border-gray-700 flex flex-col justify-between">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-8 h-8 rounded-lg bg-indigo-500 flex items-center justify-center">
              <Clock className="w-4 h-4 text-white" />
            </div>
            <span className="text-xs text-gray-500 dark:text-gray-400">Thời gian phản hồi TB</span>
          </div>
          <span className="text-xl font-bold text-gray-800 dark:text-white">
            {avgHours != null ? `${avgHours.toFixed(1)}h` : <span className="text-gray-400 text-base font-normal">Chưa có dữ liệu</span>}
          </span>
        </div>
      </div>

      {/* Charts: trạng thái + ưu tiên — click để lọc */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ChartCard title="Trạng thái ticket">
          <p className="text-[10px] text-gray-400 mb-1">Nhấn vào phần biểu đồ để lọc danh sách</p>
          <div className="flex items-center gap-4">
            <ResponsiveContainer width="45%" height={160}>
              <PieChart>
                <Pie data={byStatus} cx="50%" cy="50%" innerRadius={35} outerRadius={58} dataKey="value" paddingAngle={2}
                  style={{ cursor: "pointer" }}
                  onClick={(_: any, index: number) => { const key = byStatus[index]?.key; if (key) toggleStatus(key); }}>
                  {byStatus.map((x: any, i: number) => (
                    <Cell key={i}
                      fill={PIE_COLORS[i % PIE_COLORS.length]}
                      opacity={filterStatus && x.key !== filterStatus ? 0.3 : 1}
                      stroke={filterStatus === x.key ? "#1e293b" : "transparent"}
                      strokeWidth={filterStatus === x.key ? 2 : 0}
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex-1 space-y-1.5">
              {byStatus.map((x: any, i: number) => (
                <button key={i} onClick={() => toggleStatus(x.key)}
                  className={`w-full flex items-center justify-between text-xs px-2 py-1 rounded-lg transition-colors text-left ${filterStatus === x.key ? "bg-primary/10 font-semibold" : "hover:bg-gray-100 dark:hover:bg-gray-700"} ${filterStatus && filterStatus !== x.key ? "opacity-40" : ""}`}>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                    <span className="text-gray-700 dark:text-gray-300">{x.name}</span>
                  </div>
                  <span className="font-semibold tabular-nums">{x.value}</span>
                </button>
              ))}
            </div>
          </div>
        </ChartCard>
        <ChartCard title="Độ ưu tiên">
          <p className="text-[10px] text-gray-400 mb-1">Nhấn vào cột để lọc danh sách</p>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={byPriority} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}
              style={{ cursor: "pointer" }}
              onClick={(d: any) => { const key = d?.activePayload?.[0]?.payload?.key; if (key) togglePriority(key); }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="value" radius={[4, 4, 0, 0]} name="Số ticket">
                {byPriority.map((x: any, i: number) => (
                  <Cell key={i}
                    fill={x.color}
                    opacity={filterPriority && x.key !== filterPriority ? 0.3 : 1}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <ChartCard title="Ticket theo thời gian">
        <ResponsiveContainer width="100%" height={180}>
          <LineChart data={trend} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
            <XAxis dataKey="label" tick={{ fontSize: 10 }} />
            <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
            <Tooltip formatter={(v: any) => [v, "Ticket"]} />
            <Line type="monotone" dataKey="ticket" stroke="#ec4899" strokeWidth={2} dot={false} name="Tổng" />
            <Line type="monotone" dataKey="dong" stroke="#10b981" strokeWidth={2} dot={false} name="Đã đóng" strokeDasharray="4 2" />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* Danh sách ticket — có filter pills */}
      <ChartCard title={
        filterStatus || filterPriority
          ? <span className="flex items-center gap-2 flex-wrap">
              Danh sách ticket
              {filterStatus && <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${TICKET_STATUS_BADGE[filterStatus] || "bg-gray-100 text-gray-600"}`}>{TICKET_STATUS_LBL[filterStatus]}</span>}
              {filterPriority && <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${PRIORITY_BADGE[filterPriority] || "bg-gray-100 text-gray-600"}`}>{PRIORITY_LBL[filterPriority]}</span>}
              <span className="text-gray-400 font-normal">({filteredRecent.length})</span>
              <button onClick={() => { setFilterStatus(null); setFilterPriority(null); }}
                className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors">
                <X className="w-3 h-3" /> Xóa lọc
              </button>
            </span>
          : `Danh sách ticket trong kỳ (${recent.length})`
      }>
        {/* Filter pills */}
        <div className="flex flex-wrap gap-4 mb-3">
          <div className="flex flex-wrap gap-1.5 items-center">
            <span className="text-[10px] text-gray-400 font-medium uppercase tracking-wide">Trạng thái:</span>
            <button onClick={() => setFilterStatus(null)}
              className={`text-xs px-2 py-0.5 rounded-full border transition-colors ${!filterStatus ? "bg-gray-700 text-white border-gray-700 dark:bg-gray-200 dark:text-gray-800" : "bg-gray-50 dark:bg-gray-800 text-gray-500 border-gray-200 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700"}`}>
              Tất cả
            </button>
            {STATUS_KEYS.filter(k => byStatus.some((s: any) => s.key === k)).map(k => (
              <button key={k} onClick={() => toggleStatus(k)}
                className={`text-xs px-2 py-0.5 rounded-full border font-medium transition-colors ${filterStatus === k ? TICKET_STATUS_BADGE[k] + " border-transparent" : "bg-gray-50 dark:bg-gray-800 text-gray-500 border-gray-200 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700"}`}>
                {TICKET_STATUS_LBL[k]}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5 items-center">
            <span className="text-[10px] text-gray-400 font-medium uppercase tracking-wide">Ưu tiên:</span>
            <button onClick={() => setFilterPriority(null)}
              className={`text-xs px-2 py-0.5 rounded-full border transition-colors ${!filterPriority ? "bg-gray-700 text-white border-gray-700 dark:bg-gray-200 dark:text-gray-800" : "bg-gray-50 dark:bg-gray-800 text-gray-500 border-gray-200 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700"}`}>
              Tất cả
            </button>
            {PRIORITY_KEYS.map(k => (
              <button key={k} onClick={() => togglePriority(k)}
                className={`text-xs px-2 py-0.5 rounded-full border font-medium transition-colors ${filterPriority === k ? PRIORITY_BADGE[k] + " border-transparent" : "bg-gray-50 dark:bg-gray-800 text-gray-500 border-gray-200 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700"}`}>
                {PRIORITY_LBL[k]}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b dark:border-gray-700">
                {["Mã", "Tiêu đề", "Khách hàng", "Ưu tiên", "Trạng thái", "Ngày tạo"].map(h => (
                  <th key={h} className="text-left py-2 px-3 text-xs font-semibold text-gray-500 dark:text-gray-400">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredRecent.length === 0 && (
                <tr><td colSpan={6} className="text-center py-6 text-gray-400 text-xs">Không có ticket nào{filterStatus || filterPriority ? " phù hợp với bộ lọc" : " trong kỳ"}</td></tr>
              )}
              {filteredRecent.map((t: any) => (
                <tr key={t.id_ticket} className="border-b dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/30">
                  <td className="py-2 px-3 text-xs font-mono text-gray-400">#{t.id_ticket}</td>
                  <td className="py-2 px-3 text-xs font-medium text-gray-800 dark:text-gray-200 max-w-[200px] truncate">{t.tieu_de}</td>
                  <td className="py-2 px-3 text-xs text-gray-600 dark:text-gray-300">{t.ten_khach}</td>
                  <td className="py-2 px-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${PRIORITY_BADGE[t.do_uu_tien] || PRIORITY_BADGE.binh_thuong}`}>
                      {PRIORITY_LBL[t.do_uu_tien] || t.do_uu_tien}
                    </span>
                  </td>
                  <td className="py-2 px-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${TICKET_STATUS_BADGE[t.trang_thai] || ""}`}>
                      {TICKET_STATUS_LBL[t.trang_thai] || t.trang_thai}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-xs text-gray-400 tabular-nums">{t.thoi_gian_tao ? fmtDate(new Date(t.thoi_gian_tao)) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ChartCard>
    </div>
  );
}

// ── Tab: Khuyến mãi ──────────────────────────────────────────────────────────
function TabKhuyenMai({ data }: { data: any }) {
  const byMa = (data?.by_ma || []).map((x: any) => ({ name: x.ten || "Mã khác", value: Number(x.so_don) }));
  const list: any[] = data?.list || [];
  const now = new Date();
  const [filterStatus, setFilterStatus] = useState<"all" | "active" | "upcoming" | "expired">("all");

  const getStatus = (k: any) => {
    const start = k.ngay_ap_dung ? new Date(k.ngay_ap_dung) : null;
    const end = k.ngay_ket_thuc ? new Date(k.ngay_ket_thuc) : null;
    if (end && end < now) return "expired";
    if (start && end && start <= now && end >= now) return "active";
    return "upcoming";
  };

  const filteredList = filterStatus === "all" ? list : list.filter(k => getStatus(k) === filterStatus);

  const STATUS_FILTER_OPTS = [
    { key: "all", label: "Tất cả", count: list.length },
    { key: "active", label: "Đang chạy", count: list.filter(k => getStatus(k) === "active").length },
    { key: "upcoming", label: "Sắp tới", count: list.filter(k => getStatus(k) === "upcoming").length },
    { key: "expired", label: "Hết hạn", count: list.filter(k => getStatus(k) === "expired").length },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard title="Đang áp dụng" value={data?.dang_ap_dung ?? 0} icon={Tag} color="bg-green-500" />
        <StatCard title="Sắp diễn ra" value={data?.sap_dien_ra ?? 0} icon={Calendar} color="bg-blue-500" />
        <StatCard title="Hết hạn" value={data?.het_han ?? 0} icon={X} color="bg-gray-400" />
        <StatCard title="Tổng mã" value={data?.tong ?? 0} icon={Database} color="bg-purple-500" />
        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-100 dark:border-gray-700 flex flex-col justify-between">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-8 h-8 rounded-lg bg-pink-500 flex items-center justify-center">
              <Activity className="w-4 h-4 text-white" />
            </div>
            <span className="text-xs text-gray-500 dark:text-gray-400">Tỷ lệ sử dụng</span>
          </div>
          <div>
            <span className="text-xl font-bold text-gray-800 dark:text-white">{data?.ty_le_su_dung ?? 0}%</span>
            <p className="text-xs text-gray-400">{data?.don_co_ma ?? 0}/{data?.tong_don ?? 0} đơn có mã</p>
          </div>
        </div>
      </div>

      {byMa.length > 0 && (
        <ChartCard title="Mã được áp dụng nhiều nhất">
          <ResponsiveContainer width="100%" height={Math.max(140, byMa.length * 32)}>
            <BarChart data={byMa} layout="vertical" margin={{ top: 0, right: 10, left: 5, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
              <XAxis type="number" tick={{ fontSize: 9 }} allowDecimals={false} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={120} />
              <Tooltip formatter={(v: any) => [v, "Số đơn áp dụng"]} />
              <Bar dataKey="value" fill="#ec4899" radius={[0, 4, 4, 0]}>
                {byMa.map((_: any, i: number) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          {byMa[0] && (
            <div className="mt-3 p-3 bg-pink-50 dark:bg-pink-900/10 rounded-lg border border-pink-200 dark:border-pink-700/30">
              <p className="text-xs text-pink-600 dark:text-pink-400 font-semibold">🏆 Mã được dùng nhiều nhất: <span className="font-bold">{byMa[0].name}</span> ({byMa[0].value} đơn)</p>
            </div>
          )}
        </ChartCard>
      )}

      <ChartCard title="Danh sách mã khuyến mãi">
        {/* Filter buttons */}
        <div className="flex flex-wrap gap-2 mb-4">
          {STATUS_FILTER_OPTS.map(opt => (
            <button key={opt.key} onClick={() => setFilterStatus(opt.key as any)}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition-colors
                ${filterStatus === opt.key
                  ? opt.key === "active" ? "bg-green-500 text-white" : opt.key === "upcoming" ? "bg-blue-500 text-white" : opt.key === "expired" ? "bg-gray-400 text-white" : "bg-primary text-white"
                  : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
                }`}>
              {opt.label}
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${filterStatus === opt.key ? "bg-white/25" : "bg-gray-200 dark:bg-gray-600 text-gray-500 dark:text-gray-400"}`}>
                {opt.count}
              </span>
            </button>
          ))}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b dark:border-gray-700">
                {["Tên mã", "Loại giảm", "Giá trị", "Từ ngày", "Đến ngày", "Số đơn", "Trạng thái"].map(h => (
                  <th key={h} className="text-left py-2 px-3 text-xs font-semibold text-gray-500 dark:text-gray-400">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredList.length === 0 && <tr><td colSpan={7} className="text-center py-6 text-gray-400 text-xs">Không có mã nào</td></tr>}
              {filteredList.map((k: any, i: number) => {
                const start = k.ngay_ap_dung ? new Date(k.ngay_ap_dung) : null;
                const end = k.ngay_ket_thuc ? new Date(k.ngay_ket_thuc) : null;
                const st = getStatus(k);
                const isPhanTram = k.loai_giam === "phan_tram";
                const usedEntry = byMa.find((b: any) => b.name === k.ten_ma);
                return (
                  <tr key={i} className="border-b dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/30">
                    <td className="py-2 px-3 text-xs">
                      <div className="font-semibold text-primary">{k.ten_ma}</div>
                      {k.mo_ta && <div className="text-gray-400 dark:text-gray-500 text-[10px] mt-0.5">{k.mo_ta}</div>}
                    </td>
                    <td className="py-2 px-3 text-xs">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${isPhanTram ? "bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300" : "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"}`}>
                        {isPhanTram ? "%" : "₫"}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-xs font-semibold tabular-nums">
                      {isPhanTram ? `${k.gia_tri}%` : fmtCurrency(k.gia_tri)}
                    </td>
                    <td className="py-2 px-3 text-xs text-gray-500">{start ? fmtDate(start) : "—"}</td>
                    <td className="py-2 px-3 text-xs text-gray-500">{end ? fmtDate(end) : "—"}</td>
                    <td className="py-2 px-3 text-xs tabular-nums">{usedEntry ? <span className="font-semibold text-pink-600 dark:text-pink-400">{usedEntry.value}</span> : <span className="text-gray-400">0</span>}</td>
                    <td className="py-2 px-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${st === "expired" ? "bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400" : st === "active" ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" : "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"}`}>
                        {st === "expired" ? "Hết hạn" : st === "active" ? "Đang chạy" : "Sắp tới"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </ChartCard>
    </div>
  );
}

// ── Tab: Đánh giá ────────────────────────────────────────────────────────────
function TabDanhGia({ data }: { data: any }) {
  const byStar = data?.by_star || [1, 2, 3, 4, 5].map((s: number) => ({ so_sao: s, value: 0 }));
  const trend = data?.trend || [];
  const recent: any[] = data?.recent || [];
  const avgByXe = (data?.avg_by_xe || []).map((x: any) => ({ name: x.ten_xe || "Khác", value: Number(x.avg_sao) }));
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-4">
        <StatCard title="Đánh giá TB" value={`${data?.avg_sao ?? 0} ★`} sub="Toàn thời gian" icon={Star} color="bg-yellow-500" />
        <StatCard title="Tổng đánh giá" value={data?.tong ?? 0} sub="Tất cả" icon={MessageSquare} color="bg-blue-500" />
        <StatCard title="Đã phản hồi" value={data?.co_phan_hoi ?? 0} sub={`${data?.tong ? Math.round((data.co_phan_hoi / data.tong) * 100) : 0}%`} icon={Send} color="bg-green-500" />
      </div>
      <div className="grid grid-cols-2 gap-5">
        <ChartCard title="Phân bố số sao">
          <div className="space-y-2">
            {[5, 4, 3, 2, 1].map(s => {
              const row = byStar.find((b: any) => b.so_sao === s) || { value: 0 };
              const pct = data?.tong ? Math.round((row.value / data.tong) * 100) : 0;
              return (
                <div key={s} className="flex items-center gap-2 text-xs">
                  <span className="w-8 text-right text-gray-500">{s}★</span>
                  <div className="flex-1 h-4 bg-gray-100 dark:bg-gray-700 rounded overflow-hidden">
                    <div className="h-full bg-yellow-400 rounded transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="w-8 text-gray-600 dark:text-gray-400">{row.value}</span>
                </div>
              );
            })}
          </div>
        </ChartCard>
        <ChartCard title="Đánh giá theo thời gian">
          <ResponsiveContainer width="100%" height={160}>
            <LineChart data={trend} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
              <XAxis dataKey="label" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
              <Tooltip formatter={(v: any) => [v, "Đánh giá"]} />
              <Line type="monotone" dataKey="danh_gia" stroke="#eab308" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
      {avgByXe.length > 0 && (
        <ChartCard title="Đánh giá TB theo từng xe">
          <ResponsiveContainer width="100%" height={Math.max(160, avgByXe.length * 28)}>
            <BarChart data={avgByXe} layout="vertical" margin={{ top: 0, right: 30, left: 5, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-700" />
              <XAxis type="number" tick={{ fontSize: 9 }} domain={[0, 5]} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 9 }} width={100} />
              <Tooltip formatter={(v: any) => [`${Number(v).toFixed(1)} ★`, "Đánh giá TB"]} />
              <Bar dataKey="value" fill="#eab308" radius={[0, 4, 4, 0]}>
                {avgByXe.map((_: any, i: number) => {
                  const v = avgByXe[i].value;
                  const color = v >= 4.5 ? "#22c55e" : v >= 3.5 ? "#eab308" : v >= 2.5 ? "#f97316" : "#ef4444";
                  return <Cell key={i} fill={color} />;
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      )}
      <ChartCard title="Đánh giá gần đây">
        <div className="space-y-3">
          {recent.length === 0 && <p className="text-sm text-gray-400 text-center py-4">Chưa có đánh giá</p>}
          {recent.map((r: any, i: number) => (
            <div key={i} className="flex gap-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-medium text-gray-800 dark:text-gray-200">{r.ten_khach || "—"}</span>
                  <span className="text-xs text-yellow-500">{"★".repeat(r.so_sao)}{"☆".repeat(5 - r.so_sao)}</span>
                </div>
                {r.noi_dung && <p className="text-xs text-gray-600 dark:text-gray-400 truncate">{r.noi_dung}</p>}
              </div>
              <span className="text-xs text-gray-400 flex-shrink-0">{r.thoi_gian_tao ? new Date(r.thoi_gian_tao).toLocaleDateString("vi-VN") : "—"}</span>
            </div>
          ))}
        </div>
      </ChartCard>
    </div>
  );
}

// ── Main BaoCaoPanel ──────────────────────────────────────────────────────────
const POLL_MS = 30_000; // 30-second silent background refresh

export function BaoCaoPanel() {
  const [activeTab, setActiveTab] = useState("doanhthu");
  const [filter, setFilter] = useState<FilterState>(defaultFilter);
  const [isManualRefreshing, setIsManualRefreshing] = useState(false);
  const { data: stats, silentRefresh: refreshStats } = useFetch<any>(`${API}/dashboard/stats`, [], POLL_MS);

  const startISO = filter.start.toISOString().slice(0, 10);
  const endISO = filter.end.toISOString().slice(0, 10);
  const reportUrl = `${API}/dashboard/report?tab=${activeTab}&start=${startISO}&end=${endISO}`;
  const { data: reportData, loading, silentRefresh: refreshReport, lastUpdated } = useFetch<any>(reportUrl, [activeTab, startISO, endISO], POLL_MS);

  const handleManualRefresh = () => {
    setIsManualRefreshing(true);
    refreshReport();
    refreshStats();
    setTimeout(() => setIsManualRefreshing(false), 1000);
  };

  const handleExport = async () => {
    if (!reportData) { alert("Chưa có dữ liệu để xuất"); return; }
    const fname = `${activeTab}-${startISO}-${endISO}.xlsx`;
    switch (activeTab) {
      case "tongquan":
        await exportXLSXMulti(fname, [
          {
            sheetName: "Tóm tắt",
            rows: [
              { "Chỉ số": "Doanh thu kỳ này (đ)", "Giá trị": Number(reportData.summary?.doanh_thu ?? 0) },
              { "Chỉ số": "Đơn thuê kỳ này", "Giá trị": Number(reportData.summary?.don ?? 0) },
              { "Chỉ số": "Khách hàng", "Giá trị": Number(reportData.summary?.khach ?? 0) },
              { "Chỉ số": "Tổng xe", "Giá trị": Number(reportData.summary?.xe ?? 0) },
              { "Chỉ số": "Ticket đang mở", "Giá trị": Number(stats?.ticket_chua_xu_ly ?? 0) },
            ],
          },
          {
            sheetName: "Xu hướng DT & Đơn",
            rows: (reportData.trend || []).map((r: any) => ({
              "Kỳ": r.label,
              "Doanh thu (đ)": Number(r.doanh_thu || 0),
              "Số đơn thuê": Number(r.don || 0),
            })),
          },
          {
            sheetName: "DT theo hãng xe",
            rows: (reportData.revenue_by_hang || []).map((x: any) => ({
              "Hãng xe": x.hang_xe || "Khác",
              "Doanh thu (đ)": Number(x.doanh_thu || 0),
            })),
          },
          {
            sheetName: "DT theo khách hàng",
            rows: (reportData.revenue_by_khach || []).map((x: any) => ({
              "Khách hàng": x.ten || "Ẩn danh",
              "Doanh thu (đ)": Number(x.doanh_thu || 0),
            })),
          },
          {
            sheetName: "Trạng thái đội xe",
            rows: (reportData.xe_by_status || []).map((x: any) => ({
              "Trạng thái": XE_STATUS_LBL[x.trang_thai] || x.trang_thai,
              "Số xe": Number(x.value || 0),
            })),
          },
          {
            sheetName: "Trạng thái đơn thuê",
            rows: (reportData.don_by_status || []).map((x: any) => ({
              "Trạng thái": DON_STATUS_LBL[x.trang_thai] || x.trang_thai,
              "Số đơn": Number(x.value || 0),
            })),
          },
          {
            sheetName: "Bảo trì gần đây",
            rows: (reportData.baotri_recent || []).map((b: any) => ({
              "Xe": b.ten_xe || "—",
              "Biển số": b.bien_so || "—",
              "Loại": BAOTRI_LOAI_LBL[b.loai_bao_tri] || b.loai_bao_tri || "—",
              "Trạng thái": BAOTRI_STATUS_LBL[b.trang_thai] || b.trang_thai || "—",
              "Ngày bắt đầu": b.ngay_bat_dau || "—",
            })),
          },
        ]);
        return;
      case "doanhthu": {
        const _DOW_LBL = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
        const _dowMap: Record<number, any> = {};
        (reportData.by_thu || []).forEach((x: any) => { _dowMap[Number(x.dow)] = x; });
        const _DURATION_BUCKETS = ["1 ngày", "2 ngày", "3–5 ngày", "6–10 ngày", "11–30 ngày", "30+ ngày"];
        const _buckets = [0, 0, 0, 0, 0, 0];
        (reportData.by_thoiluong || []).forEach((x: any) => {
          const d = Number(x.so_ngay); const n = Number(x.so_don);
          if (d <= 1) _buckets[0] += n;
          else if (d === 2) _buckets[1] += n;
          else if (d <= 5) _buckets[2] += n;
          else if (d <= 10) _buckets[3] += n;
          else if (d <= 30) _buckets[4] += n;
          else _buckets[5] += n;
        });
        await exportXLSXMulti(fname, [
          {
            sheetName: "Tóm tắt",
            rows: [
              { "Chỉ số": "Tổng doanh thu (đ)", "Giá trị": Number(reportData.tong_doanh_thu ?? 0) },
              { "Chỉ số": "Số đơn thuê", "Giá trị": Number(reportData.so_don ?? 0) },
              { "Chỉ số": "Giá trị đơn trung bình (đ)", "Giá trị": Number(reportData.avg_don ?? 0) },
              { "Chỉ số": "Tăng trưởng so kỳ trước (%)", "Giá trị": Number(reportData.growth ?? 0) },
              { "Chỉ số": "Dự kiến doanh thu tháng tới (đ)", "Giá trị": Number(reportData.du_kien_doanh_thu ?? 0) },
            ],
          },
          {
            sheetName: "Xu hướng",
            rows: (reportData.trend || []).map((r: any) => ({
              "Kỳ": r.label,
              "Doanh thu (đ)": Number(r.doanh_thu || 0),
            })),
          },
          {
            sheetName: "Theo thứ trong tuần",
            rows: [1, 2, 3, 4, 5, 6, 0].map(dow => ({
              "Thứ": _DOW_LBL[dow],
              "Doanh thu (đ)": Number(_dowMap[dow]?.doanh_thu || 0),
              "Số đơn": Number(_dowMap[dow]?.so_don || 0),
            })),
          },
          {
            sheetName: "Thời lượng thuê",
            rows: _DURATION_BUCKETS.map((name, i) => ({
              "Nhóm thời lượng": name,
              "Số đơn": _buckets[i],
            })).filter(r => r["Số đơn"] > 0),
          },
          {
            sheetName: "Theo hãng xe",
            rows: [...(reportData.by_hang_xe || [])].sort((a: any, b: any) => b.doanh_thu - a.doanh_thu).map((x: any) => ({
              "Hãng xe": x.hang_xe || "Khác",
              "Doanh thu (đ)": Number(x.doanh_thu),
            })),
          },
          {
            sheetName: "Theo loại xe",
            rows: [...(reportData.by_loai_xe || [])].sort((a: any, b: any) => b.doanh_thu - a.doanh_thu).map((x: any) => ({
              "Loại xe": XE_LOAI_LBL[x.loai_xe] || x.loai_xe || "Khác",
              "Doanh thu (đ)": Number(x.doanh_thu),
            })),
          },
          {
            sheetName: "Theo khách hàng",
            rows: [...(reportData.by_khach || [])].sort((a: any, b: any) => b.doanh_thu - a.doanh_thu).map((x: any) => ({
              "Khách hàng": x.ten || "Ẩn danh",
              "Doanh thu (đ)": Number(x.doanh_thu),
            })),
          },
          {
            sheetName: "Theo từng xe",
            rows: [...(reportData.rev_by_xe || [])].sort((a: any, b: any) => b.doanh_thu - a.doanh_thu).map((x: any) => ({
              "Tên xe": x.ten_xe || "—",
              "Biển số": x.bien_so || "—",
              "Doanh thu (đ)": Number(x.doanh_thu),
            })),
          },
          {
            sheetName: "Phí phát sinh",
            rows: (reportData.phi_phat_sinh || []).map((x: any) => ({
              "Loại phí": x.ten_chi_phi || "—",
              "Xe": x.ten_xe ? `${x.ten_xe}${x.bien_so ? ` (${x.bien_so})` : ""}` : "—",
              "Phụ kiện": x.ten_phukien || "—",
              "Số lần": Number(x.so_lan || 0),
              "Tổng tiền (đ)": Number(x.tong_tien || 0),
            })),
          },
          {
            sheetName: "Danh sách đơn thuê",
            rows: (reportData.don_thue_list || []).map((t: any) => ({
              "Mã đơn": `DH${String(t.id_don).padStart(5, "0")}`,
              "Khách hàng": t.ten_khach || "—",
              "Xe": t.ten_xe || "—",
              "Biển số": t.bien_so || "—",
              "Loại xe": XE_LOAI_LBL[t.loai_xe] || t.loai_xe || "—",
              "Ngày đặt": t.ngay_dat || "—",
              "Ngày thuê": t.ngay_thue || "—",
              "Ngày trả": t.ngay_tra || "—",
              "Tổng tiền thuê (đ)": Number(t.tong_gia_thue || 0),
              "Trạng thái": DON_STATUS_LBL[t.trang_thai] || t.trang_thai || "—",
            })),
          },
        ]);
        return;
      }
      case "donthue":
        await exportXLSXMulti(fname, [
          {
            sheetName: "Tóm tắt",
            rows: [
              { "Chỉ số": "Tổng đơn thuê", "Giá trị": Number(reportData.tong ?? 0) },
              { "Chỉ số": "Đang thuê", "Giá trị": Number(reportData.dang_thue ?? 0) },
              { "Chỉ số": "Hoàn tất", "Giá trị": Number(reportData.hoan_tat ?? 0) },
              { "Chỉ số": "Đã hủy", "Giá trị": Number(reportData.huy ?? 0) },
            ],
          },
          {
            sheetName: "Xu hướng đơn",
            rows: (reportData.trend || []).map((r: any) => ({
              "Kỳ": r.label,
              "Tổng đơn": Number(r.don || 0),
              "Hoàn thành": Number(r.hoan_thanh || 0),
              "Hủy": Number(r.huy || 0),
            })),
          },
          {
            sheetName: "Trạng thái đơn",
            rows: (reportData.by_status || []).map((x: any) => ({
              "Trạng thái": DON_STATUS_LBL[x.trang_thai] || x.trang_thai,
              "Số đơn": Number(x.value || 0),
            })),
          },
          {
            sheetName: "Theo hãng xe",
            rows: (reportData.by_hang_xe || []).map((x: any) => ({
              "Hãng xe": x.hang_xe || "Khác",
              "Số đơn": Number(x.so_don || 0),
            })),
          },
          {
            sheetName: "Theo loại xe",
            rows: (reportData.by_loai_xe || []).map((x: any) => ({
              "Loại xe": XE_LOAI_LBL[x.loai_xe] || x.loai_xe,
              "Số đơn": Number(x.so_don || 0),
            })),
          },
          {
            sheetName: "Theo khách hàng",
            rows: (reportData.by_khach || []).map((x: any) => ({
              "Khách hàng": x.ten || "Ẩn danh",
              "Số đơn": Number(x.so_don || 0),
            })),
          },
        ]);
        return;
      case "khachhang":
        await exportXLSXMulti(fname, [
          {
            sheetName: "Tóm tắt",
            rows: [
              { "Chỉ số": "Tổng khách hàng", "Giá trị": Number(reportData.tong_khach ?? 0) },
              { "Chỉ số": "Khách mới trong kỳ", "Giá trị": Number(reportData.khach_moi ?? 0) },
              { "Chỉ số": "Khách quay lại", "Giá trị": Number(reportData.khach_quay_lai ?? 0) },
              { "Chỉ số": "Tỷ lệ quay lại (%)", "Giá trị": Number(reportData.ty_le_quay_lai ?? 0) },
            ],
          },
          {
            sheetName: "Danh sách khách hàng",
            rows: (reportData.list || []).map((k: any) => ({
              "Tên khách hàng": k.ten || "—",
              "Giới tính": GT_MAP[k.gioi_tinh] || "—",
              "Quốc tịch": k.quoc_tich || "—",
              "Số đơn thuê": Number(k.so_don || 0),
              "Tổng chi tiêu (đ)": Number(k.tong_chi || 0),
              "TB/đơn (đ)": Number(k.avg_don || 0),
              "Lần thuê cuối": k.lan_cuoi || "—",
              "Phân loại": k.loai_khach || "—",
            })),
          },
          {
            sheetName: "Theo giới tính",
            rows: (reportData.by_gioi_tinh || []).map((x: any) => ({
              "Giới tính": GT_MAP[x.gioi_tinh] || x.gioi_tinh || "Chưa rõ",
              "Số khách": Number(x.value || 0),
            })),
          },
          {
            sheetName: "Theo phân khúc",
            rows: (reportData.by_phan_khuc || []).map((x: any) => ({
              "Phân khúc": x.phan_khuc || "—",
              "Số khách": Number(x.value || 0),
            })),
          },
          {
            sheetName: "Theo quốc tịch",
            rows: (reportData.by_quoc_tich || []).map((x: any) => ({
              "Quốc tịch": x.quoc_tich || "Chưa rõ",
              "Số khách": Number(x.value || 0),
            })),
          },
          {
            sheetName: "Doanh thu theo khách",
            rows: (reportData.rev_by_khach || []).map((x: any) => ({
              "Khách hàng": x.ten || "Ẩn danh",
              "Doanh thu (đ)": Number(x.doanh_thu || 0),
            })),
          },
          {
            sheetName: "Số đơn theo khách",
            rows: (reportData.don_by_khach || []).map((x: any) => ({
              "Khách hàng": x.ten || "Ẩn danh",
              "Số đơn": Number(x.so_don || 0),
            })),
          },
        ]);
        return;
      case "xe":
        await exportXLSXMulti(fname, [
          {
            sheetName: "Tóm tắt",
            rows: (reportData.by_status || []).map((x: any) => ({
              "Trạng thái": XE_STATUS_LBL[x.trang_thai] || x.trang_thai,
              "Số xe": Number(x.value || 0),
            })),
          },
          {
            sheetName: "Theo hãng xe",
            rows: (reportData.by_hang || []).map((x: any) => ({
              "Hãng xe": x.hang_xe || "Khác",
              "Số xe": Number(x.value || 0),
            })),
          },
          {
            sheetName: "Theo loại xe",
            rows: (reportData.by_loai || []).map((x: any) => ({
              "Loại xe": XE_LOAI_LBL[x.loai_xe] || x.loai_xe,
              "Số xe": Number(x.value || 0),
            })),
          },
          {
            sheetName: "Tỷ lệ sử dụng",
            rows: (reportData.utilization || []).map((x: any) => ({
              "Tên xe": x.ten_xe || "—",
              "Biển số": x.bien_so || "—",
              "Số đơn thuê": Number(x.so_don || 0),
              "Tỷ lệ sử dụng (%)": Number(x.ty_le || 0),
              "Doanh thu (đ)": Number(x.doanh_thu || 0),
            })),
          },
          {
            sheetName: "Giá theo loại xe",
            rows: (reportData.gia_by_loai || []).map((x: any) => ({
              "Loại xe": XE_LOAI_LBL[x.loai_xe] || x.loai_xe || "Khác",
              "Giá TB (đ/ngày)": Number(x.avg || 0),
              "Giá thấp nhất (đ)": Number(x.min || 0),
              "Giá cao nhất (đ)": Number(x.max || 0),
            })),
          },
          {
            sheetName: "Top xe thuê nhiều",
            rows: (reportData.top_thue || []).map((x: any) => ({
              "Tên xe": x.ten_xe || "—",
              "Biển số": x.bien_so || "—",
              "Số lượt thuê": Number(x.so_luot || 0),
              "Doanh thu (đ)": Number(x.doanh_thu || 0),
            })),
          },
          {
            sheetName: "Xe ít thuê",
            rows: (reportData.xe_it_thue || []).map((x: any) => ({
              "Tên xe": x.ten_xe || "—",
              "Biển số": x.bien_so || "—",
              "Số đơn thuê": Number(x.so_don || 0),
              "Trạng thái": XE_STATUS_LBL[x.trang_thai] || x.trang_thai || "—",
            })),
          },
        ]);
        return;
      case "baotri":
        await exportXLSXMulti(fname, [
          {
            sheetName: "Tóm tắt",
            rows: [
              { "Chỉ số": "Tổng yêu cầu bảo trì", "Giá trị": Number(reportData.tong ?? 0) },
              { "Chỉ số": "Đang thực hiện", "Giá trị": Number(reportData.dang_thuc_hien ?? 0) },
              { "Chỉ số": "Đã hoàn thành", "Giá trị": Number(reportData.hoan_thanh ?? 0) },
              { "Chỉ số": "Quá hạn", "Giá trị": Number(reportData.qua_han ?? 0) },
              { "Chỉ số": "Tổng chi phí (đ)", "Giá trị": Number(reportData.tong_chi_phi ?? 0) },
            ],
          },
          {
            sheetName: "Xu hướng bảo trì",
            rows: (reportData.trend || []).map((r: any) => ({
              "Kỳ": r.label,
              "Số lượt bảo trì": Number(r.so_lan || 0),
            })),
          },
          {
            sheetName: "Trạng thái",
            rows: (reportData.by_status || []).map((x: any) => ({
              "Trạng thái": BAOTRI_STATUS_LBL[x.trang_thai] || x.trang_thai,
              "Số lượt": Number(x.value || 0),
            })),
          },
          {
            sheetName: "Loại bảo trì",
            rows: (reportData.by_loai || []).map((x: any) => ({
              "Loại": BAOTRI_LOAI_LBL[x.loai] || x.loai,
              "Số lượt": Number(x.value || 0),
            })),
          },
          {
            sheetName: "Chi phí theo xe",
            rows: (reportData.chi_phi_per_xe || []).map((x: any) => ({
              "Tên xe": x.ten_xe || "—",
              "Biển số": x.bien_so || "—",
              "Chi phí (đ)": Number(x.chi_phi || 0),
            })),
          },
          {
            sheetName: "Tần suất theo xe",
            rows: (reportData.tan_suat_per_xe || []).map((x: any) => ({
              "Tên xe": x.ten_xe || "—",
              "Biển số": x.bien_so || "—",
              "Số lần bảo trì": Number(x.so_lan || 0),
            })),
          },
          {
            sheetName: "Danh sách bảo trì",
            rows: (reportData.list || []).map((b: any) => ({
              "Mã BT": b.id_baotri || "—",
              "Xe": b.ten_xe || "—",
              "Biển số": b.bien_so || "—",
              "Loại": BAOTRI_LOAI_LBL[b.loai_bao_tri] || b.loai_bao_tri || "—",
              "Ngày bắt đầu": b.ngay_bat_dau || "—",
              "Ngày kết thúc": b.ngay_ket_thuc || "—",
              "Trạng thái": BAOTRI_STATUS_LBL[b.trang_thai] || b.trang_thai || "—",
              "Chi phí (đ)": Number(b.chi_phi || 0),
            })),
          },
        ]);
        return;
      case "congviec":
        await exportXLSXMulti(fname, [
          {
            sheetName: "Tóm tắt",
            rows: [
              { "Chỉ số": "Tổng công việc", "Giá trị": Number(reportData.tong ?? 0) },
              { "Chỉ số": "Hoàn thành", "Giá trị": Number(reportData.hoan_thanh ?? 0) },
              { "Chỉ số": "Đang làm", "Giá trị": Number(reportData.dang_lam ?? 0) },
              { "Chỉ số": "Quá hạn", "Giá trị": Number(reportData.qua_han ?? 0) },
              { "Chỉ số": "Tỷ lệ hoàn thành (%)", "Giá trị": Number(reportData.ty_le_hoan_thanh ?? 0) },
            ],
          },
          {
            sheetName: "Xu hướng công việc",
            rows: (reportData.trend || []).map((r: any) => ({
              "Kỳ": r.label,
              "Số công việc": Number(r.so_viec || 0),
            })),
          },
          {
            sheetName: "Trạng thái công việc",
            rows: (reportData.by_status || []).map((x: any) => ({
              "Trạng thái": CONGVIEC_STATUS_LBL[x.trang_thai] || x.trang_thai,
              "Số việc": Number(x.value || 0),
            })),
          },
          {
            sheetName: "Loại công việc",
            rows: (reportData.by_loai || []).map((x: any) => ({
              "Loại": CONGVIEC_LOAI_LBL[x.loai] || x.loai,
              "Số việc": Number(x.value || 0),
            })),
          },
        ]);
        return;
      case "ticket":
        await exportXLSXMulti(fname, [
          {
            sheetName: "Tóm tắt",
            rows: [
              { "Chỉ số": "Tổng ticket", "Giá trị": Number(reportData.tong ?? 0) },
              { "Chỉ số": "Đang mở", "Giá trị": Number(reportData.dang_mo ?? 0) },
              { "Chỉ số": "Đã đóng", "Giá trị": Number(reportData.da_dong ?? 0) },
              { "Chỉ số": "Khẩn cấp", "Giá trị": Number(reportData.khan_cap ?? 0) },
              { "Chỉ số": "Thời gian phản hồi TB (giờ)", "Giá trị": Number(reportData.avg_response_hours ?? 0) },
            ],
          },
          {
            sheetName: "Xu hướng ticket",
            rows: (reportData.trend || []).map((r: any) => ({
              "Kỳ": r.label,
              "Tổng ticket": Number(r.ticket || 0),
              "Đã đóng": Number(r.dong || 0),
            })),
          },
          {
            sheetName: "Trạng thái ticket",
            rows: (reportData.by_status || []).map((x: any) => ({
              "Trạng thái": TICKET_STATUS_LBL[x.trang_thai] || x.trang_thai,
              "Số ticket": Number(x.value || 0),
            })),
          },
          {
            sheetName: "Độ ưu tiên",
            rows: (reportData.by_priority || []).map((x: any) => ({
              "Độ ưu tiên": PRIORITY_LBL[x.do_uu_tien] || x.do_uu_tien,
              "Số ticket": Number(x.value || 0),
            })),
          },
          {
            sheetName: "Danh sách ticket",
            rows: (reportData.recent || []).map((t: any) => ({
              "Mã ticket": t.id_ticket || "—",
              "Tiêu đề": t.tieu_de || "—",
              "Khách hàng": t.ten_khach || "—",
              "Độ ưu tiên": PRIORITY_LBL[t.do_uu_tien] || t.do_uu_tien || "—",
              "Trạng thái": TICKET_STATUS_LBL[t.trang_thai] || t.trang_thai || "—",
              "Ngày tạo": t.thoi_gian_tao || "—",
            })),
          },
        ]);
        return;
      case "khuyenmai":
        await exportXLSXMulti(fname, [
          {
            sheetName: "Tóm tắt",
            rows: [
              { "Chỉ số": "Đang áp dụng", "Giá trị": Number(reportData.dang_ap_dung ?? 0) },
              { "Chỉ số": "Sắp diễn ra", "Giá trị": Number(reportData.sap_dien_ra ?? 0) },
              { "Chỉ số": "Hết hạn", "Giá trị": Number(reportData.het_han ?? 0) },
              { "Chỉ số": "Tổng mã", "Giá trị": Number(reportData.tong ?? 0) },
              { "Chỉ số": "Tỷ lệ sử dụng (%)", "Giá trị": Number(reportData.ty_le_su_dung ?? 0) },
              { "Chỉ số": "Đơn có mã / Tổng đơn", "Giá trị": `${reportData.don_co_ma ?? 0}/${reportData.tong_don ?? 0}` },
            ],
          },
          {
            sheetName: "Mã được dùng nhiều nhất",
            rows: (reportData.by_ma || []).map((x: any) => ({
              "Tên mã": x.ten || "—",
              "Số đơn áp dụng": Number(x.so_don || 0),
            })),
          },
          {
            sheetName: "Danh sách mã KM",
            rows: (reportData.list || []).map((k: any) => ({
              "Tên mã": k.ten_ma || "—",
              "Mô tả": k.mo_ta || "—",
              "Loại giảm": k.loai_giam === "phan_tram" ? "Phần trăm (%)" : "Số tiền (đ)",
              "Giá trị": k.loai_giam === "phan_tram" ? `${k.gia_tri}%` : Number(k.gia_tri || 0),
              "Từ ngày": k.ngay_ap_dung || "—",
              "Đến ngày": k.ngay_ket_thuc || "—",
            })),
          },
        ]);
        return;
      case "danhgia":
        await exportXLSXMulti(fname, [
          {
            sheetName: "Tóm tắt",
            rows: [
              { "Chỉ số": "Đánh giá TB (sao)", "Giá trị": Number(reportData.avg_sao ?? 0) },
              { "Chỉ số": "Tổng đánh giá", "Giá trị": Number(reportData.tong ?? 0) },
              { "Chỉ số": "Đã phản hồi", "Giá trị": Number(reportData.co_phan_hoi ?? 0) },
            ],
          },
          {
            sheetName: "Phân bố số sao",
            rows: (reportData.by_star || []).map((x: any) => ({
              "Số sao": `${x.so_sao} ★`,
              "Số đánh giá": Number(x.value || 0),
            })),
          },
          {
            sheetName: "Xu hướng đánh giá",
            rows: (reportData.trend || []).map((r: any) => ({
              "Kỳ": r.label,
              "Số đánh giá": Number(r.danh_gia || 0),
            })),
          },
          {
            sheetName: "TB đánh giá theo xe",
            rows: (reportData.avg_by_xe || []).map((x: any) => ({
              "Tên xe": x.ten_xe || "—",
              "Đánh giá TB (sao)": Number(x.avg_sao || 0),
            })),
          },
          {
            sheetName: "Đánh giá gần đây",
            rows: (reportData.recent || []).map((r: any) => ({
              "Khách hàng": r.ten_khach || "—",
              "Số sao": Number(r.so_sao || 0),
              "Nội dung": r.noi_dung || "—",
              "Ngày đánh giá": r.thoi_gian_tao || "—",
            })),
          },
        ]);
        return;
      default:
        alert("Không có dữ liệu để xuất cho tab này"); return;
    }
  };

  const tabContent = () => {
    if (loading) return (
      <div className="flex justify-center items-center py-20">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
    if (!reportData) return <div className="text-center py-10 text-gray-400 text-sm">Không có dữ liệu</div>;
    switch (activeTab) {
      case "tongquan": return <TabTongQuan data={reportData} stats={stats} />;
      case "doanhthu": return <TabDoanhThu data={reportData} />;
      case "donthue": return <TabDonThue data={reportData} />;
      case "khachhang": return <TabKhachHang data={reportData} />;
      case "xe": return <TabXe data={reportData} />;
      case "vanhanh": return <TabVanHanh data={reportData} />;
      case "baotri": return <TabBaoTri data={reportData} />;
      case "congviec": return <TabCongViec data={reportData} />;
      case "ticket": return <TabTicket data={reportData} />;
      case "khuyenmai": return <TabKhuyenMai data={reportData} />;
      case "danhgia": return <TabDanhGia data={reportData} />;
      default: return null;
    }
  };

  return (
    <div>
      <SectionHeader title="Báo Cáo & Thống Kê" action={
        <div className="flex items-center gap-2">
          {lastUpdated && (
            <span className="text-[10px] text-gray-400 dark:text-gray-500 hidden sm:inline">
              Cập nhật lúc {lastUpdated.getHours().toString().padStart(2,"0")}:{lastUpdated.getMinutes().toString().padStart(2,"0")}:{lastUpdated.getSeconds().toString().padStart(2,"0")}
            </span>
          )}
          <button onClick={handleManualRefresh} title="Làm mới dữ liệu"
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors">
            <RefreshCw className={`w-3.5 h-3.5 ${isManualRefreshing ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">Làm mới</span>
          </button>
          <FilterBar filter={filter} onChange={setFilter} />
          <button onClick={handleExport}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-primary text-white hover:bg-primary/90 transition-colors shadow-sm">
            <Download className="w-3.5 h-3.5" />Xuất Excel
          </button>
        </div>
      } />

      <div className="flex gap-1 mb-6 overflow-x-auto pb-1 scrollbar-hide">
        {REPORT_TABS.map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors flex-shrink-0
              ${activeTab === tab.key
                ? "bg-primary text-white shadow-sm"
                : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600"
              }`}>
            {tab.label}
          </button>
        ))}
      </div>

      <div>{tabContent()}</div>
    </div>
  );
}


// ===== ĐÁNH GIÁ =====
