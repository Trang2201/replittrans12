import { useState, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/lib/auth-context";
import {
  Bike, ClipboardList, TrendingUp, CheckCircle, Users, AlertTriangle,
  ChevronLeft, ChevronRight, Calendar, RefreshCw, ExternalLink,
  Trophy, Wrench, Clock, AlertCircle, MessageCircle, FileCheck, Receipt, FileSignature, LifeBuoy,
} from "lucide-react";
import {
  API, fmtCurrency, fmtDate, fmtTime,
  STATUS_LABELS, STATUS_COLORS,
  StatCard, Spinner,
  useFetch,
  VN_MONTHS, VN_DAYS,
} from "./shared";

function toDateStr(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const VN_DOW = ["Chủ Nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];
function todayLabel() {
  const d = new Date();
  return `${VN_DOW[d.getDay()]}, Ngày ${d.getDate()} Tháng ${d.getMonth() + 1} Năm ${d.getFullYear()}`;
}

function CalendarMonth({ year, month, startDate, endDate, hoverDate, onDayClick, onDayHover }: {
  year: number; month: number; startDate: string; endDate: string; hoverDate: string;
  onDayClick: (d: string) => void; onDayHover: (d: string) => void;
}) {
  const firstDay = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const startDow = (firstDay.getDay() + 6) % 7;
  const cells: (string | null)[] = Array(startDow).fill(null);
  for (let d = 1; d <= daysInMonth; d++)
    cells.push(`${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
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
          const inRange = !!(rangeStart && rangeEnd && d > rangeStart && d < rangeEnd);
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

function DateRangeFilter({ tuNgay, denNgay, quickLabel, onQuickChange, onCustomChange }: {
  tuNgay: string; denNgay: string; quickLabel: string;
  onQuickChange: (label: string, tu: string, den: string) => void;
  onCustomChange: (tu: string, den: string) => void;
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
  const QUICK: { label: string; tu: string; den: string }[] = [
    { label: "Hôm nay", tu: toDateStr(now), den: toDateStr(now) },
    {
      label: "Hôm qua", tu: (() => { const y = new Date(now); y.setDate(y.getDate() - 1); return toDateStr(y); })(),
      den: (() => { const y = new Date(now); y.setDate(y.getDate() - 1); return toDateStr(y); })(),
    },
    {
      label: "Tuần này",
      tu: (() => { const d = new Date(now); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return toDateStr(d); })(),
      den: (() => { const d = new Date(now); d.setDate(d.getDate() - (d.getDay() + 6) % 7 + 6); return toDateStr(d); })(),
    },
    { label: "Đầu tháng đến hiện tại", tu: toDateStr(new Date(now.getFullYear(), now.getMonth(), 1)), den: toDateStr(now) },
    {
      label: "Tháng này",
      tu: toDateStr(new Date(now.getFullYear(), now.getMonth(), 1)),
      den: toDateStr(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
    },
    {
      label: "Tháng trước",
      tu: toDateStr(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
      den: toDateStr(new Date(now.getFullYear(), now.getMonth(), 0)),
    },
    { label: "Năm này", tu: `${now.getFullYear()}-01-01`, den: `${now.getFullYear()}-12-31` },
    { label: "Năm trước", tu: `${now.getFullYear() - 1}-01-01`, den: `${now.getFullYear() - 1}-12-31` },
  ];

  const handleDayClick = (d: string) => {
    if (step === 0) { setTempTu(d); setTempDen(""); setStep(1); }
    else { if (d < tempTu) { setTempDen(tempTu); setTempTu(d); } else { setTempDen(d); } setStep(0); }
  };

  return (
    <div className="relative" ref={pickerRef}>
      <button type="button" onClick={() => { setIsOpen(o => !o); setTempTu(tuNgay); setTempDen(denNgay); setStep(0); }}
        className="flex items-center gap-2 px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:border-primary transition-colors font-medium">
        <Calendar className="w-4 h-4" />
        <span>{quickLabel}</span>
      </button>

      {isOpen && (
        <div className="absolute top-full right-0 mt-1 z-50 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-2xl overflow-hidden">
          <div className="flex">
            <div className="w-44 border-r border-gray-100 dark:border-gray-700 p-3 flex flex-col gap-0.5">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Chọn nhanh</p>
              {QUICK.map(o => (
                <button key={o.label} type="button"
                  onClick={() => { onQuickChange(o.label, o.tu, o.den); setIsOpen(false); }}
                  className={`text-left px-2 py-1.5 text-xs rounded-md transition-colors
                    ${quickLabel === o.label ? "bg-primary/10 text-primary font-semibold" : "hover:bg-primary/10 hover:text-primary text-gray-700 dark:text-gray-300"}`}>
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
              <div className="flex gap-6">
                <CalendarMonth {...viewMonth} startDate={tempTu} endDate={tempDen} hoverDate={hoverDate} onDayClick={handleDayClick} onDayHover={setHoverDate} />
                <CalendarMonth {...nextMon} startDate={tempTu} endDate={tempDen} hoverDate={hoverDate} onDayClick={handleDayClick} onDayHover={setHoverDate} />
              </div>
              <div className="flex justify-end gap-2 mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
                <button type="button" onClick={() => setIsOpen(false)}
                  className="px-4 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700">
                  Đóng
                </button>
                <button type="button"
                  onClick={() => { onCustomChange(tempTu, tempDen); setIsOpen(false); }}
                  disabled={!tempTu || !tempDen}
                  className="px-4 py-1.5 text-sm rounded-lg bg-primary text-black font-semibold hover:bg-primary/90 disabled:opacity-40">
                  Xác nhận
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function DashboardPanel() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  const now = new Date();
  const defaultTu = toDateStr(new Date(now.getFullYear(), now.getMonth(), 1));
  const defaultDen = toDateStr(new Date(now.getFullYear(), now.getMonth() + 1, 0));

  const [tuNgay, setTuNgay] = useState(defaultTu);
  const [denNgay, setDenNgay] = useState(defaultDen);
  const [quickLabel, setQuickLabel] = useState("Tháng này");
  const [refreshKey, setRefreshKey] = useState(0);

  const { data: stats, loading } = useFetch<any>(`${API}/dashboard/stats?from=${tuNgay}&to=${denNgay}&_k=${refreshKey}`);
  const { data: recentNotifs } = useFetch<any>(`${API}/thongbaoadmin?limit=5&_k=${refreshKey}`);
  const { data: activeOrders } = useFetch<any>(`${API}/donthue?limit=50&_k=${refreshKey}`);
  const { data: topXeData } = useFetch<any>(`${API}/dashboard/top-xe?limit=5&_k=${refreshKey}`);
  const { data: baotriData } = useFetch<any>(`${API}/baotri?_k=${refreshKey}`);
  const { data: pendingItems } = useFetch<any>(`${API}/dashboard/pending-items?_k=${refreshKey}`);

  if (loading) return <Spinner />;

  const ty_le = stats ? Math.round((stats.don_hoan_tat / Math.max(stats.tong_don, 1)) * 100) : 0;
  const filteredActive = (activeOrders?.data || []).filter(
    (d: any) => !["huy", "da_huy", "hoan_tat", "hoan_thanh"].includes(d.trang_thai)
  );

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const in3days = new Date(today); in3days.setDate(today.getDate() + 3);
  const expiringSoon = filteredActive.filter((d: any) => {
    if (!d.ngay_tra) return false;
    const tra = new Date(d.ngay_tra); tra.setHours(0, 0, 0, 0);
    return tra >= today && tra <= in3days;
  }).sort((a: any, b: any) => new Date(a.ngay_tra).getTime() - new Date(b.ngay_tra).getTime());

  const pendingBaotri = (baotriData?.data || []).filter(
    (b: any) => ["chua_bat_dau", "dang_thuc_hien"].includes(b.trang_thai)
  );

  const topXe = topXeData?.data || [];
  const maxLuot = topXe[0]?.so_luot || 1;

  const userName = user?.ten || user?.ten_tai_khoan || "Admin";

  return (
    <div className="space-y-6">
      {/* Greeting + Filter */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Xin chào, {userName}! 👋
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{todayLabel()}</p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <DateRangeFilter
            tuNgay={tuNgay} denNgay={denNgay} quickLabel={quickLabel}
            onQuickChange={(label, tu, den) => { setQuickLabel(label); setTuNgay(tu); setDenNgay(den); }}
            onCustomChange={(tu, den) => {
              setTuNgay(tu); setDenNgay(den);
              const fmt = (s: string) => s.split("-").reverse().join("/");
              setQuickLabel(tu === den ? fmt(tu) : `${fmt(tu)} – ${fmt(den)}`);
            }}
          />
          <button onClick={() => setRefreshKey(k => k + 1)} title="Làm mới"
            className="p-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-500 hover:text-primary hover:border-primary transition-colors">
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* KPI Row 1 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Tổng xe" value={stats?.tong_xe || 0} sub={`${stats?.xe_san_sang || 0} sẵn sàng`} icon={Bike} color="bg-blue-500" />
        <StatCard title="Đơn thuê" value={stats?.tong_don || 0} sub={`${stats?.don_dang_thue || 0} đang thuê`} icon={ClipboardList} color="bg-green-500" />
        <StatCard title="Doanh thu tháng" value={fmtCurrency(stats?.doanh_thu_thang || 0)} sub="Tháng hiện tại" icon={TrendingUp} color="bg-purple-500" />
        <StatCard title="Tỷ lệ hoàn thành" value={`${ty_le}%`} sub={`${stats?.don_hoan_tat || 0} đơn HT`} icon={CheckCircle} color="bg-orange-500" />
      </div>

      {/* KPI Row 2 */}
      <div className="grid grid-cols-2 gap-4">
        <StatCard title="Khách hàng tháng này" value={stats?.khach_hang_thang ?? stats?.tong_khach ?? 0} sub="Khách mới trong tháng" icon={Users} color="bg-cyan-500" />
        <StatCard title="Đơn thuê tháng này" value={stats?.don_thue_thang ?? 0} sub="Trong kỳ được chọn" icon={ClipboardList} color="bg-indigo-500" />
      </div>

      {/* Việc cần xử lý — 5 danh sách chi tiết */}
      {pendingItems && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-orange-500" />
            <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">Việc cần xử lý</h3>
            {(() => {
              const total = (pendingItems.open_tickets_count || 0) + (pendingItems.unread_convs_count || 0) + (pendingItems.pending_giayto_count || 0) + (pendingItems.unpaid_hoadon_count || 0) + (pendingItems.unsigned_hopdong_count || 0);
              return total > 0 ? <span className="text-xs bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400 px-2 py-0.5 rounded-full font-semibold">{total} mục</span> : null;
            })()}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">

            {/* Ticket đang mở */}
            <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border dark:border-gray-700">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <LifeBuoy className="w-4 h-4 text-red-500" />
                  <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-200">Ticket đang mở</h4>
                  {(pendingItems.open_tickets_count || 0) > 0 && (
                    <span className="text-xs bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400 px-1.5 py-0.5 rounded-full font-semibold">{pendingItems.open_tickets_count}</span>
                  )}
                </div>
                <button onClick={() => setLocation("/admin/ticket")} className="flex items-center gap-1 text-xs text-primary hover:underline">
                  Xem tất cả <ExternalLink className="w-3 h-3" />
                </button>
              </div>
              {(pendingItems.open_tickets || []).length === 0 ? (
                <div className="text-center py-4"><CheckCircle className="w-5 h-5 text-green-400 mx-auto mb-1" /><p className="text-xs text-gray-400">Không có ticket nào</p></div>
              ) : (
                <div className="space-y-2">
                  {(pendingItems.open_tickets || []).slice(0, 5).map((t: any) => (
                    <button key={t.id_ticket} onClick={() => setLocation("/admin/ticket")}
                      className="w-full flex items-start gap-2 p-2 rounded-lg bg-gray-50 dark:bg-gray-700/50 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors text-left">
                      <div className={`w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0 ${t.trang_thai === "dang_xu_ly" ? "bg-blue-500" : t.trang_thai === "da_tiep_nhan" ? "bg-yellow-500" : "bg-red-400"}`} />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-gray-800 dark:text-gray-200 truncate">{t.tieu_de || `Ticket #${t.id_ticket}`}</p>
                        <p className="text-xs text-gray-500 truncate">{t.ten_khach || "—"} · {fmtTime(t.thoi_gian_tao)}</p>
                      </div>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded flex-shrink-0 font-medium
                        ${t.trang_thai === "dang_xu_ly" ? "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400" : t.trang_thai === "da_tiep_nhan" ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-600"}`}>
                        {t.trang_thai === "dang_xu_ly" ? "Đang xử lý" : t.trang_thai === "da_tiep_nhan" ? "Đã tiếp nhận" : "Chờ"}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Tin nhắn chưa phản hồi */}
            <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border dark:border-gray-700">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <MessageCircle className="w-4 h-4 text-blue-500" />
                  <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-200">Tin nhắn chưa trả lời</h4>
                  {(pendingItems.unread_convs_count || 0) > 0 && (
                    <span className="text-xs bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400 px-1.5 py-0.5 rounded-full font-semibold">{pendingItems.unread_convs_count}</span>
                  )}
                </div>
                <button onClick={() => setLocation("/admin/tin-nhan")} className="flex items-center gap-1 text-xs text-primary hover:underline">
                  Xem tất cả <ExternalLink className="w-3 h-3" />
                </button>
              </div>
              {(pendingItems.unread_convs || []).length === 0 ? (
                <div className="text-center py-4"><CheckCircle className="w-5 h-5 text-green-400 mx-auto mb-1" /><p className="text-xs text-gray-400">Không có tin nhắn mới</p></div>
              ) : (
                <div className="space-y-2">
                  {(pendingItems.unread_convs || []).slice(0, 5).map((m: any) => (
                    <button key={m.id_khach} onClick={() => setLocation("/admin/tin-nhan")}
                      className="w-full flex items-start gap-2 p-2 rounded-lg bg-gray-50 dark:bg-gray-700/50 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors text-left">
                      <div className="w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0 bg-blue-500" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-gray-800 dark:text-gray-200 truncate">{m.ten_khach || "Khách ẩn danh"}</p>
                        <p className="text-xs text-gray-500 truncate">{m.noi_dung || "—"}</p>
                        <p className="text-[10px] text-gray-400">{fmtTime(m.thoi_gian_gui)}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Giấy tờ chờ duyệt */}
            <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border dark:border-gray-700">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <FileCheck className="w-4 h-4 text-yellow-500" />
                  <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-200">Giấy tờ chờ duyệt</h4>
                  {(pendingItems.pending_giayto_count || 0) > 0 && (
                    <span className="text-xs bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400 px-1.5 py-0.5 rounded-full font-semibold">{pendingItems.pending_giayto_count}</span>
                  )}
                </div>
                <button onClick={() => setLocation("/admin/khach-hang")} className="flex items-center gap-1 text-xs text-primary hover:underline">
                  Xem tất cả <ExternalLink className="w-3 h-3" />
                </button>
              </div>
              {(pendingItems.pending_giayto || []).length === 0 ? (
                <div className="text-center py-4"><CheckCircle className="w-5 h-5 text-green-400 mx-auto mb-1" /><p className="text-xs text-gray-400">Không có giấy tờ nào</p></div>
              ) : (
                <div className="space-y-2">
                  {(pendingItems.pending_giayto || []).slice(0, 5).map((g: any) => (
                    <button key={g.id_giayto} onClick={() => setLocation("/admin/khach-hang")}
                      className="w-full flex items-start gap-2 p-2 rounded-lg bg-gray-50 dark:bg-gray-700/50 hover:bg-yellow-50 dark:hover:bg-yellow-900/20 transition-colors text-left">
                      <div className="w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0 bg-yellow-500" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-gray-800 dark:text-gray-200 truncate">{g.loai_giay_to || `Giấy tờ #${g.id_giayto}`}</p>
                        <p className="text-[10px] text-gray-400">{fmtTime(g.thoi_gian_cap_nhat)}</p>
                      </div>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400 flex-shrink-0">Chờ duyệt</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Hóa đơn chưa thanh toán */}
            <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border dark:border-gray-700">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-orange-500" />
                  <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-200">Hóa đơn chưa thanh toán</h4>
                  {(pendingItems.unpaid_hoadon_count || 0) > 0 && (
                    <span className="text-xs bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400 px-1.5 py-0.5 rounded-full font-semibold">{pendingItems.unpaid_hoadon_count}</span>
                  )}
                </div>
                <button onClick={() => setLocation("/admin/hoa-don")} className="flex items-center gap-1 text-xs text-primary hover:underline">
                  Xem tất cả <ExternalLink className="w-3 h-3" />
                </button>
              </div>
              {(pendingItems.unpaid_hoadon || []).length === 0 ? (
                <div className="text-center py-4"><CheckCircle className="w-5 h-5 text-green-400 mx-auto mb-1" /><p className="text-xs text-gray-400">Không có hóa đơn nào</p></div>
              ) : (
                <div className="space-y-2">
                  {pendingItems.tong_no_chua_thu > 0 && (
                    <div className="flex items-center justify-between px-2 py-1 bg-orange-50 dark:bg-orange-900/20 rounded-lg mb-1">
                      <span className="text-[10px] text-orange-700 dark:text-orange-400 font-medium">Tổng chưa thu</span>
                      <span className="text-xs font-bold text-orange-600 dark:text-orange-400">{fmtCurrency(pendingItems.tong_no_chua_thu)}</span>
                    </div>
                  )}
                  {(pendingItems.unpaid_hoadon || []).slice(0, 5).map((h: any) => (
                    <button key={h.id_hoadon} onClick={() => setLocation(`/admin/orders/${h.id_don}`)}
                      className="w-full flex items-start gap-2 p-2 rounded-lg bg-gray-50 dark:bg-gray-700/50 hover:bg-orange-50 dark:hover:bg-orange-900/20 transition-colors text-left">
                      <div className="w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0 bg-orange-500" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-gray-800 dark:text-gray-200 truncate">{h.ten_khach || "—"} · Đơn #{h.id_don}</p>
                        <p className="text-[10px] text-gray-400">{fmtTime(h.thoi_gian)}</p>
                      </div>
                      <span className="text-xs font-bold text-orange-600 dark:text-orange-400 flex-shrink-0">{fmtCurrency(h.tong_tien)}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Hợp đồng chưa ký */}
            <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border dark:border-gray-700">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <FileSignature className="w-4 h-4 text-purple-500" />
                  <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-200">Hợp đồng chưa ký</h4>
                  {(pendingItems.unsigned_hopdong_count || 0) > 0 && (
                    <span className="text-xs bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400 px-1.5 py-0.5 rounded-full font-semibold">{pendingItems.unsigned_hopdong_count}</span>
                  )}
                </div>
                <button onClick={() => setLocation("/admin/hop-dong")} className="flex items-center gap-1 text-xs text-primary hover:underline">
                  Xem tất cả <ExternalLink className="w-3 h-3" />
                </button>
              </div>
              {(pendingItems.unsigned_hopdong || []).length === 0 ? (
                <div className="text-center py-4"><CheckCircle className="w-5 h-5 text-green-400 mx-auto mb-1" /><p className="text-xs text-gray-400">Không có hợp đồng nào</p></div>
              ) : (
                <div className="space-y-2">
                  {(pendingItems.unsigned_hopdong || []).slice(0, 5).map((hd: any) => (
                    <button key={hd.id_hopdong} onClick={() => setLocation(`/admin/orders/${hd.id_don}`)}
                      className="w-full flex items-start gap-2 p-2 rounded-lg bg-gray-50 dark:bg-gray-700/50 hover:bg-purple-50 dark:hover:bg-purple-900/20 transition-colors text-left">
                      <div className="w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0 bg-purple-500" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-gray-800 dark:text-gray-200 truncate">{hd.ten_khach || "—"} · Đơn #{hd.id_don}</p>
                        <p className="text-xs text-gray-500 truncate">{hd.ten_xe || "—"}</p>
                        <p className="text-[10px] text-gray-400">{fmtTime(hd.ngay_tao)}</p>
                      </div>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400 flex-shrink-0">Chưa ký</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

          </div>
        </div>
      )}

      {/* Cảnh báo đơn sắp hết hạn */}
      {expiringSoon.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <AlertCircle className="w-4 h-4 text-amber-500 flex-shrink-0" />
            <h3 className="text-sm font-semibold text-amber-800 dark:text-amber-300">
              Đơn sắp hết hạn ({expiringSoon.length} đơn trong 3 ngày tới)
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {expiringSoon.slice(0, 6).map((d: any) => {
              const tra = new Date(d.ngay_tra); tra.setHours(0, 0, 0, 0);
              const diffDays = Math.round((tra.getTime() - today.getTime()) / 86400000);
              return (
                <button key={d.id_don}
                  onClick={() => setLocation(`/admin/orders/${d.id_don}`)}
                  className="flex items-center gap-3 bg-white dark:bg-amber-900/30 border border-amber-100 dark:border-amber-700/50 rounded-lg px-3 py-2 hover:border-amber-300 transition-colors text-left">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 font-bold text-xs
                    ${diffDays === 0 ? "bg-red-100 text-red-600" : diffDays === 1 ? "bg-orange-100 text-orange-600" : "bg-amber-100 text-amber-600"}`}>
                    {diffDays === 0 ? "HN" : `+${diffDays}`}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-gray-800 dark:text-gray-200 truncate">#{d.id_don} · {d.ten_khach || "—"}</p>
                    <p className="text-xs text-gray-500 truncate">{d.ten_xe || "—"} · Trả {fmtDate(d.ngay_tra)}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Top xe + Bảo trì + Thông báo */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Top xe được thuê nhiều nhất */}
        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border dark:border-gray-700">
          <div className="flex items-center gap-2 mb-3">
            <Trophy className="w-4 h-4 text-amber-500" />
            <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">Top xe được thuê</h3>
          </div>
          {topXe.length === 0 ? (
            <p className="text-xs text-gray-400 text-center py-4">Chưa có dữ liệu</p>
          ) : (
            <div className="space-y-2.5">
              {topXe.map((xe: any, i: number) => (
                <div key={xe.id_xe} className="flex items-center gap-2">
                  <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0
                    ${i === 0 ? "bg-amber-400 text-amber-900" : i === 1 ? "bg-gray-300 text-gray-700" : i === 2 ? "bg-orange-300 text-orange-800" : "bg-gray-100 dark:bg-gray-700 text-gray-500"}`}>
                    {i + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5">
                      <p className="text-xs font-medium text-gray-800 dark:text-gray-200 truncate">{xe.ten_xe || "—"}</p>
                      <span className="text-xs text-gray-500 flex-shrink-0 ml-1">{xe.so_luot} lượt</span>
                    </div>
                    <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-1.5">
                      <div className="bg-primary rounded-full h-1.5 transition-all"
                        style={{ width: `${Math.round((xe.so_luot / maxLuot) * 100)}%` }} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bảo trì đang chờ */}
        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border dark:border-gray-700">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Wrench className="w-4 h-4 text-orange-500" />
              <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">Bảo trì đang chờ</h3>
              {pendingBaotri.length > 0 && (
                <span className="text-xs bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400 px-1.5 py-0.5 rounded-full font-semibold">
                  {pendingBaotri.length}
                </span>
              )}
            </div>
            <button onClick={() => setLocation("/admin/bao-tri")}
              className="flex items-center gap-1 text-xs text-primary hover:underline">
              Xem tất cả <ExternalLink className="w-3 h-3" />
            </button>
          </div>
          {pendingBaotri.length === 0 ? (
            <div className="text-center py-4">
              <CheckCircle className="w-6 h-6 text-green-400 mx-auto mb-1" />
              <p className="text-xs text-gray-400">Không có bảo trì chờ xử lý</p>
            </div>
          ) : (
            <div className="space-y-2">
              {pendingBaotri.slice(0, 5).map((b: any) => (
                <div key={b.id_baotri} className="flex items-start gap-2 p-2 rounded-lg bg-gray-50 dark:bg-gray-700/50">
                  <div className={`w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0
                    ${b.trang_thai === "dang_thuc_hien" ? "bg-blue-500" : "bg-gray-400"}`} />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-gray-800 dark:text-gray-200 truncate">{b.ten_xe || `Xe #${b.id_xe}`}</p>
                    <p className="text-xs text-gray-500 truncate">{b.loai_bao_tri || b.mo_ta_nguyen_nhan || "—"}</p>
                    <div className="flex items-center gap-1 mt-0.5">
                      <Clock className="w-3 h-3 text-gray-400" />
                      <span className="text-[10px] text-gray-400">{fmtDate(b.ngay_bat_dau) || "Chưa lên lịch"}</span>
                      <span className={`text-[10px] px-1 rounded ${b.trang_thai === "dang_thuc_hien" ? "bg-blue-100 text-blue-600 dark:bg-blue-900/30" : "bg-gray-100 text-gray-500 dark:bg-gray-600 dark:text-gray-400"}`}>
                        {b.trang_thai === "dang_thuc_hien" ? "Đang làm" : "Chưa bắt đầu"}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Thông báo nội bộ */}
        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border dark:border-gray-700">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">Thông báo nội bộ</h3>
            <button onClick={() => setLocation("/admin/thong-bao")}
              className="flex items-center gap-1 text-xs text-primary hover:underline">
              Xem tất cả <ExternalLink className="w-3 h-3" />
            </button>
          </div>
          <div className="space-y-1">
            {(recentNotifs?.data || []).length === 0 && (
              <p className="text-xs text-gray-400 text-center py-3">Chưa có thông báo nào</p>
            )}
            {(recentNotifs?.data || []).slice(0, 5).map((n: any) => (
              <button key={n.id_thongbao_admin} onClick={() => setLocation("/admin/thong-bao")}
                className="w-full flex gap-2 items-start text-left hover:bg-gray-50 dark:hover:bg-gray-700/50 rounded-lg px-2 py-1.5 transition-colors">
                <span className={`w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0 ${n.da_doc ? "bg-gray-300" : "bg-blue-500"}`} />
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-gray-700 dark:text-gray-300 truncate">{n.noi_dung}</p>
                  <p className="text-xs text-gray-400">{fmtTime(n.thoi_gian)}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Active Orders Table */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b dark:border-gray-700">
          <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
            Đơn thuê đang hoạt động
            {filteredActive.length > 0 && (
              <span className="ml-2 text-xs font-normal text-gray-400">({filteredActive.length} đơn)</span>
            )}
          </h3>
          <button onClick={() => setLocation("/admin/don-thue")}
            className="flex items-center gap-1 text-xs text-primary hover:underline">
            Xem tất cả <ExternalLink className="w-3 h-3" />
          </button>
        </div>
        {filteredActive.length === 0 ? (
          <p className="text-center text-xs text-gray-400 py-8">Không có đơn thuê đang hoạt động</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-700/50 text-gray-500 dark:text-gray-400">
                  <th className="px-4 py-2.5 text-left font-medium">Mã đơn</th>
                  <th className="px-4 py-2.5 text-left font-medium">Khách hàng</th>
                  <th className="px-4 py-2.5 text-left font-medium">Xe</th>
                  <th className="px-4 py-2.5 text-left font-medium">Bắt đầu</th>
                  <th className="px-4 py-2.5 text-left font-medium">Kết thúc</th>
                  <th className="px-4 py-2.5 text-left font-medium">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700/50">
                {filteredActive.slice(0, 20).map((d: any) => (
                  <tr key={d.id_don} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors cursor-pointer"
                    onClick={() => setLocation(`/admin/orders/${d.id_don}`)}>
                    <td className="px-4 py-2.5 font-medium text-gray-900 dark:text-white">#{d.id_don}</td>
                    <td className="px-4 py-2.5 text-gray-600 dark:text-gray-300">{d.ten_khach || d.ten_tai_khoan || "—"}</td>
                    <td className="px-4 py-2.5 text-gray-600 dark:text-gray-300">{d.ten_xe || "—"}</td>
                    <td className="px-4 py-2.5 text-gray-500">{fmtDate(d.ngay_thue)}</td>
                    <td className="px-4 py-2.5 text-gray-500">{fmtDate(d.ngay_tra)}</td>
                    <td className="px-4 py-2.5">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${STATUS_COLORS[d.trang_thai] || "bg-gray-100 text-gray-700"}`}>
                        {STATUS_LABELS[d.trang_thai] || d.trang_thai}
                      </span>
                    </td>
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
