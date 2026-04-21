import { useState, useEffect, useMemo } from "react";
import { useLocation } from "wouter";
import { ChevronLeft, ChevronRight, X, Search, RefreshCw } from "lucide-react";
import { API, authFetch, Spinner, fmtCurrency, Btn } from "./shared";

const VI_MONTHS = ["Tháng 1","Tháng 2","Tháng 3","Tháng 4","Tháng 5","Tháng 6","Tháng 7","Tháng 8","Tháng 9","Tháng 10","Tháng 11","Tháng 12"];
const DOW_SHORT = ["T2","T3","T4","T5","T6","T7","CN"];

const XE_COL = 168; // px – vehicle name column
const DAY_W  = 34;  // px – each day column
const ROW_H  = 46;  // px – vehicle row height
const BAR_H  = 26;  // px – gantt bar height

const STATUS_CFG: Record<string, { label: string; bar: string; badge: string; dot: string }> = {
  cho_xac_nhan: { label: "Đã đặt",    bar: "bg-blue-500",   badge: "bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800",         dot: "bg-blue-500"   },
  cho_ky_hd:    { label: "Đã đặt",    bar: "bg-blue-500",   badge: "bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800",         dot: "bg-blue-500"   },
  cho_nhan_xe:  { label: "Đã đặt",    bar: "bg-blue-500",   badge: "bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800",         dot: "bg-blue-500"   },
  dang_thue:    { label: "Đang thuê", bar: "bg-yellow-400", badge: "bg-yellow-50 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-300 border border-yellow-200 dark:border-yellow-800", dot: "bg-yellow-400" },
  hoan_tat:     { label: "Hoàn tất",  bar: "bg-green-500",  badge: "bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 border border-green-200 dark:border-green-800",     dot: "bg-green-500"  },
  huy:          { label: "Đã hủy",    bar: "bg-red-400",    badge: "bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800",                 dot: "bg-red-400"    },
};

function dow(y: number, m: number, d: number) {
  const v = new Date(y, m, d).getDay();
  return v === 0 ? 6 : v - 1; // Mon=0 … Sun=6
}

export function LichCongViecPanel() {
  const today    = new Date();
  const [, navigate] = useLocation();
  const [year, setYear]     = useState(today.getFullYear());
  const [month, setMonth]   = useState(today.getMonth());
  const [donList, setDonList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterDonId, setFilterDonId]   = useState<number | null>(null);
  const [filterDonXeId, setFilterDonXeId] = useState<number | null>(null);
  const [search, setSearch] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const r = await authFetch(`${API}/donthue?limit=500`);
      const d = await r.json();
      setDonList(d.data || []);
    } catch {}
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const prevMonth = () => { if (month === 0) { setYear(y => y-1); setMonth(11); } else setMonth(m => m-1); };
  const nextMonth = () => { if (month === 11) { setYear(y => y+1); setMonth(0); } else setMonth(m => m+1); };

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const days        = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const monthStart  = useMemo(() => new Date(year, month, 1),            [year, month]);
  const monthEnd    = useMemo(() => new Date(year, month + 1, 0, 23, 59, 59), [year, month]);

  /* ── Derive unique vehicles from donList ──────────────────────────────── */
  const vehicles = useMemo(() => {
    const map = new Map<number, { id_xe: number; ten_xe: string; bien_so: string }>();
    for (const d of donList) {
      if (d.id_xe && !map.has(d.id_xe))
        map.set(d.id_xe, { id_xe: d.id_xe, ten_xe: d.ten_xe || `Xe #${d.id_xe}`, bien_so: d.bien_so || "" });
    }
    return Array.from(map.values()).sort((a, b) => a.id_xe - b.id_xe);
  }, [donList]);

  /* ── Rentals per vehicle that overlap current month ─────────────────── */
  const rentalsByXe = useMemo(() => {
    const map: Record<number, any[]> = {};
    for (const d of donList) {
      if (!d.ngay_thue || !d.id_xe) continue;
      const s = new Date(d.ngay_thue);
      const e = d.ngay_tra ? new Date(d.ngay_tra) : new Date(d.ngay_thue);
      if (s > monthEnd || e < monthStart) continue;
      if (!map[d.id_xe]) map[d.id_xe] = [];
      map[d.id_xe].push(d);
    }
    return map;
  }, [donList, monthStart, monthEnd]);

  const fmtMaDon = (id: number) => `DH${String(id).padStart(5, "0")}`;
  const hasFilter = filterDonId !== null;

  const toggleFilter = (id_don: number, id_xe: number) => {
    if (filterDonId === id_don) { setFilterDonId(null); setFilterDonXeId(null); }
    else { setFilterDonId(id_don); setFilterDonXeId(id_xe); }
  };

  /* ── Table: filter by exact order when a bar is selected ────────────── */
  const tableData = useMemo(() => donList.filter(d => {
    if (hasFilter) return d.id_don === filterDonId;
    if (search) {
      const q = search.toLowerCase();
      return fmtMaDon(d.id_don).toLowerCase().includes(q)
        || (d.ten_khach || "").toLowerCase().includes(q)
        || (d.ten_xe    || "").toLowerCase().includes(q)
        || (d.sdt       || "").includes(q)
        || (d.bien_so   || "").toLowerCase().includes(q);
    }
    return true;
  }), [donList, filterDonId, hasFilter, search]);

  const totalW = XE_COL + daysInMonth * DAY_W;

  return (
    <div className="space-y-6">

      {/* ── Resource Calendar ───────────────────────────────────────────── */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border dark:border-gray-700 overflow-hidden">

        {/* Navigation */}
        <div className="flex items-center justify-between px-5 py-3 border-b dark:border-gray-700">
          <button onClick={prevMonth} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 transition-colors">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-3 flex-wrap justify-center">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white">{VI_MONTHS[month]} {year}</h3>
            {hasFilter && (
              <span className="flex items-center gap-1 text-xs bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 px-2 py-0.5 rounded-full font-medium">
                <span>{fmtMaDon(filterDonId!)}</span>
                <button onClick={() => { setFilterDonId(null); setFilterDonXeId(null); }}><X className="w-3 h-3" /></button>
              </span>
            )}
          </div>
          <button onClick={nextMonth} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 transition-colors">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="py-16 flex items-center justify-center"><Spinner /></div>
        ) : (
          <div className="overflow-x-auto">
            <div style={{ minWidth: totalW }}>

              {/* ── Header row ── */}
              <div className="flex border-b dark:border-gray-700 bg-gray-50/60 dark:bg-gray-700/20 sticky top-0 z-20">
                {/* Vehicle column header */}
                <div
                  style={{ width: XE_COL, minWidth: XE_COL }}
                  className="flex-shrink-0 px-3 py-2 text-xs font-medium text-gray-500 dark:text-gray-400 border-r dark:border-gray-700 bg-gray-50/60 dark:bg-gray-700/20">
                  Xe / Biển số
                </div>
                {/* Day headers */}
                <div className="flex">
                  {days.map(d => {
                    const wd = dow(year, month, d);
                    const isWeekend = wd >= 5;
                    const isToday   = d === today.getDate() && year === today.getFullYear() && month === today.getMonth();
                    return (
                      <div key={d}
                        style={{ width: DAY_W, minWidth: DAY_W }}
                        className={`flex-shrink-0 text-center border-r dark:border-gray-700/40 py-1.5
                          ${isToday ? "bg-yellow-50 dark:bg-yellow-900/20" : isWeekend ? "bg-red-50/40 dark:bg-red-900/10" : ""}`}>
                        <div className={`text-[11px] font-bold leading-tight
                          ${isToday ? "text-primary" : isWeekend ? "text-red-400 dark:text-red-400" : "text-gray-700 dark:text-gray-300"}`}>
                          {d}
                        </div>
                        <div className={`text-[9px] leading-tight
                          ${isToday ? "text-primary/70" : isWeekend ? "text-red-300" : "text-gray-400"}`}>
                          {DOW_SHORT[wd]}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* ── Vehicle rows ── */}
              {vehicles.length === 0 ? (
                <div className="py-12 text-center text-sm text-gray-400">Không có dữ liệu</div>
              ) : vehicles.map(xe => {
                const isXeSelected = filterDonXeId === xe.id_xe;
                const rentals    = rentalsByXe[xe.id_xe] || [];
                const dim        = false; // dim handled per-bar below

                return (
                  <div key={xe.id_xe}
                    style={{ height: ROW_H, position: "relative" }}
                    className={`flex border-b dark:border-gray-700/50 group transition-colors
                      ${isXeSelected ? "bg-blue-50/40 dark:bg-blue-900/10" : "hover:bg-gray-50/40 dark:hover:bg-gray-700/10"}`}>

                    {/* Vehicle name cell */}
                    <div
                      style={{ width: XE_COL, minWidth: XE_COL }}
                      className={`flex-shrink-0 flex flex-col justify-center px-3 border-r dark:border-gray-700 z-10 transition-colors
                        ${isXeSelected
                          ? "bg-blue-50/80 dark:bg-blue-900/20 border-l-2 border-l-blue-400"
                          : "bg-white dark:bg-gray-800"
                        }`}>
                      <span className="text-xs font-medium text-gray-800 dark:text-gray-200 truncate leading-tight">{xe.ten_xe}</span>
                      <span className="text-[10px] text-gray-400 leading-tight">{xe.bien_so}</span>
                    </div>

                    {/* Day background cells */}
                    <div className="flex absolute" style={{ left: XE_COL, top: 0, height: ROW_H }}>
                      {days.map(d => {
                        const wd = dow(year, month, d);
                        const isWeekend = wd >= 5;
                        const isToday   = d === today.getDate() && year === today.getFullYear() && month === today.getMonth();
                        return (
                          <div key={d}
                            style={{ width: DAY_W, minWidth: DAY_W, height: ROW_H }}
                            className={`flex-shrink-0 border-r dark:border-gray-700/40
                              ${isToday   ? "bg-yellow-50/40 dark:bg-yellow-900/5"
                              : isWeekend ? "bg-red-50/20 dark:bg-red-900/5"
                              : ""}`} />
                        );
                      })}
                    </div>

                    {/* Gantt bars */}
                    {rentals.map(rental => {
                      const s  = new Date(rental.ngay_thue);
                      const e  = rental.ngay_tra ? new Date(rental.ngay_tra) : new Date(rental.ngay_thue);
                      const cd = Math.max(1, s < monthStart ? 1 : s.getDate());
                      const ce = Math.min(daysInMonth, e > monthEnd ? daysInMonth : e.getDate());
                      const clamped_start = s < monthStart;
                      const clamped_end   = e > monthEnd;

                      const cfg     = STATUS_CFG[rental.trang_thai] || STATUS_CFG.cho_xac_nhan;
                      const barLeft = XE_COL + (cd - 1) * DAY_W + (!clamped_start ? 3 : 0);
                      const barW    = (ce - cd + 1) * DAY_W - (!clamped_start ? 3 : 0) - (!clamped_end ? 3 : 0);
                      const barTop  = (ROW_H - BAR_H) / 2;

                      const isBarSelected = filterDonId === rental.id_don;
                      const isBarDimmed   = hasFilter && !isBarSelected;

                      return (
                        <button
                          key={rental.id_don}
                          style={{ position: "absolute", left: barLeft, width: Math.max(barW, 6), top: barTop, height: BAR_H }}
                          onClick={() => toggleFilter(rental.id_don, xe.id_xe)}
                          title={`${fmtMaDon(rental.id_don)} · ${rental.ten_khach || ""} · ${rental.ngay_thue ? new Date(rental.ngay_thue).toLocaleDateString("vi-VN") : ""} → ${rental.ngay_tra ? new Date(rental.ngay_tra).toLocaleDateString("vi-VN") : ""}`}
                          className={`overflow-hidden cursor-pointer transition-all
                            ${!clamped_start ? "rounded-l-full" : "rounded-l-none"}
                            ${!clamped_end   ? "rounded-r-full" : "rounded-r-none"}
                            ${isBarDimmed
                              ? "bg-gray-300 dark:bg-gray-600 opacity-20 grayscale"
                              : `${cfg.bar} ${isBarSelected ? "opacity-100 ring-1 ring-white/60 shadow-sm" : "opacity-80 hover:opacity-100"}`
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
        <div className="px-4 py-2.5 border-t dark:border-gray-700 bg-gray-50/50 dark:bg-gray-700/10 flex flex-wrap gap-x-5 gap-y-1.5 items-center">
          {[
            { label: "Đã đặt",    dot: "bg-blue-500"   },
            { label: "Đang thuê", dot: "bg-yellow-400"  },
            { label: "Hoàn tất",  dot: "bg-green-500"   },
            { label: "Đã hủy",    dot: "bg-red-400"     },
          ].map(l => (
            <div key={l.label} className="flex items-center gap-1.5">
              <span className={`w-3 h-3 rounded-sm flex-shrink-0 ${l.dot}`} />
              <span className="text-xs text-gray-500 dark:text-gray-400">{l.label}</span>
            </div>
          ))}
          <span className="text-xs text-gray-400 dark:text-gray-500 ml-auto hidden sm:block italic">
            Bấm vào thanh xe để lọc đơn bên dưới
          </span>
        </div>
      </div>

      {/* ── Table ──────────────────────────────────────────────────────── */}
      <div>
        <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-wrap">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white whitespace-nowrap">
              Danh sách đơn thuê
              <span className="ml-1.5 text-xs font-normal text-gray-400">({tableData.length})</span>
            </h3>
            {hasFilter && (
              <span className="flex items-center gap-1 text-xs bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 px-2 py-0.5 rounded-full font-medium">
                <span>{fmtMaDon(filterDonId!)}</span>
                <button onClick={() => { setFilterDonId(null); setFilterDonXeId(null); }}><X className="w-3 h-3" /></button>
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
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
            <Btn variant="ghost" onClick={load} title="Làm mới"><RefreshCw className="w-3.5 h-3.5" /></Btn>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-2xl border dark:border-gray-700 overflow-hidden">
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
                    {hasFilter ? `Không có đơn thuê nào trong ${VI_MONTHS[month]} ${year}` : "Không có đơn thuê nào"}
                  </td></tr>
                ) : tableData.map(d => {
                  const cfg = STATUS_CFG[d.trang_thai] || STATUS_CFG.cho_xac_nhan;
                  return (
                    <tr key={d.id_don}
                      onClick={() => navigate(`/admin/orders/${d.id_don}`)}
                      className="border-b dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors cursor-pointer">
                      <td className="py-2.5 px-4"><span className="text-xs font-semibold text-gray-700 dark:text-gray-300">{fmtMaDon(d.id_don)}</span></td>
                      <td className="py-2.5 px-4 font-medium text-gray-900 dark:text-white whitespace-nowrap">{d.ten_khach || "—"}</td>
                      <td className="py-2.5 px-4 text-xs text-gray-500">{d.sdt || "—"}</td>
                      <td className="py-2.5 px-4 text-gray-700 dark:text-gray-300 whitespace-nowrap">{d.ten_xe || "—"}</td>
                      <td className="py-2.5 px-4 text-xs text-gray-500">{d.bien_so || "—"}</td>
                      <td className="py-2.5 px-4 text-xs text-gray-500 whitespace-nowrap">{d.ngay_thue ? new Date(d.ngay_thue).toLocaleDateString("vi-VN") : "—"}</td>
                      <td className="py-2.5 px-4 text-xs text-gray-500 whitespace-nowrap">{d.ngay_tra ? new Date(d.ngay_tra).toLocaleDateString("vi-VN") : "—"}</td>
                      <td className="py-2.5 px-4 text-gray-700 dark:text-gray-300 whitespace-nowrap text-xs font-medium">{d.tong_tien_thue ? fmtCurrency(d.tong_tien_thue) : "—"}</td>
                      <td className="py-2.5 px-4"><span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${cfg.badge}`}>{cfg.label}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
