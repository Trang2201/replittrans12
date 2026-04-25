import { useState, useEffect, useRef, useCallback, Fragment } from "react";
import { useLocation, useSearch } from "wouter";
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
  exportXLSX, VN_MONTHS, VN_DAYS,
} from "./shared";

function toDateStr(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function CalendarMonthKH({ year, month, startDate, endDate, hoverDate, onDayClick, onDayHover }: {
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
          const isStart = d === rangeStart, isEnd = d === rangeEnd;
          const isSelected = isStart || isEnd;
          const inRange = !!(rangeStart && rangeEnd && d > rangeStart && d < rangeEnd);
          const isToday = d === today;
          return (
            <button key={i} type="button" onClick={() => onDayClick(d)} onMouseEnter={() => onDayHover(d)}
              className={`h-7 w-full flex items-center justify-center text-xs transition-colors
                ${isSelected ? "bg-primary text-black font-bold rounded-md" : ""}
                ${inRange ? "bg-primary/20 text-primary" : ""}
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

function KHDateRangePicker({ tuNgay, denNgay, quickLabel, onQuickChange, onCustomChange }: {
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
  const nextMon = viewMonth.month === 11 ? { year: viewMonth.year + 1, month: 0 } : { year: viewMonth.year, month: viewMonth.month + 1 };
  const prevMon = viewMonth.month === 0 ? { year: viewMonth.year - 1, month: 11 } : { year: viewMonth.year, month: viewMonth.month - 1 };

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) setIsOpen(false);
    };
    if (isOpen) document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [isOpen]);

  const now = new Date();
  const QUICK = [
    { label: "Hôm nay", tu: toDateStr(now), den: toDateStr(now) },
    { label: "Hôm qua", tu: (() => { const y = new Date(now); y.setDate(y.getDate() - 1); return toDateStr(y); })(), den: (() => { const y = new Date(now); y.setDate(y.getDate() - 1); return toDateStr(y); })() },
    { label: "Tuần này", tu: (() => { const d = new Date(now); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return toDateStr(d); })(), den: (() => { const d = new Date(now); d.setDate(d.getDate() - (d.getDay() + 6) % 7 + 6); return toDateStr(d); })() },
    { label: "Tháng này", tu: toDateStr(new Date(now.getFullYear(), now.getMonth(), 1)), den: toDateStr(new Date(now.getFullYear(), now.getMonth() + 1, 0)) },
    { label: "Tháng trước", tu: toDateStr(new Date(now.getFullYear(), now.getMonth() - 1, 1)), den: toDateStr(new Date(now.getFullYear(), now.getMonth(), 0)) },
    { label: "Năm này", tu: `${now.getFullYear()}-01-01`, den: `${now.getFullYear()}-12-31` },
    { label: "Năm trước", tu: `${now.getFullYear() - 1}-01-01`, den: `${now.getFullYear() - 1}-12-31` },
  ];

  const handleDayClick = (d: string) => {
    if (step === 0) { setTempTu(d); setTempDen(""); setStep(1); }
    else { if (d < tempTu) { setTempDen(tempTu); setTempTu(d); } else { setTempDen(d); } setStep(0); }
  };

  const active = !!(tuNgay || denNgay);
  const fmtD = (s: string) => s ? s.split("-").reverse().join("/") : "?";

  return (
    <div className="relative" ref={pickerRef}>
      <button type="button" onClick={() => { setIsOpen(o => !o); setTempTu(tuNgay); setTempDen(denNgay); setStep(0); }}
        className={`flex items-center gap-1.5 px-3 py-2 text-sm rounded-lg border transition-colors whitespace-nowrap
          ${active ? "border-primary bg-primary/5 text-primary" : "border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-400"}
          hover:border-primary/60`}>
        <Calendar className="w-3.5 h-3.5 flex-shrink-0" />
        <span>{active ? (tuNgay === denNgay ? fmtD(tuNgay) : `${fmtD(tuNgay)} – ${fmtD(denNgay)}`) : quickLabel}</span>
        {active && (
          <span onMouseDown={e => { e.stopPropagation(); onCustomChange("", ""); }}
            className="ml-0.5 opacity-60 hover:opacity-100 text-base leading-none">×</span>
        )}
      </button>
      {isOpen && (
        <div className="absolute top-full right-0 mt-1 z-50 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-2xl overflow-hidden">
          <div className="flex">
            <div className="w-36 border-r border-gray-100 dark:border-gray-700 p-3 flex flex-col gap-0.5">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Chọn nhanh</p>
              {QUICK.map(o => (
                <button key={o.label} type="button"
                  onClick={() => { onQuickChange(o.label, o.tu, o.den); setIsOpen(false); }}
                  className={`text-left px-2 py-1.5 text-xs rounded-md transition-colors
                    ${quickLabel === o.label && active ? "bg-primary/10 text-primary font-semibold" : "hover:bg-primary/10 hover:text-primary text-gray-700 dark:text-gray-300"}`}>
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
                <CalendarMonthKH {...viewMonth} startDate={tempTu} endDate={tempDen} hoverDate={hoverDate} onDayClick={handleDayClick} onDayHover={setHoverDate} />
                <CalendarMonthKH {...nextMon} startDate={tempTu} endDate={tempDen} hoverDate={hoverDate} onDayClick={handleDayClick} onDayHover={setHoverDate} />
              </div>
              <div className="flex justify-end gap-2 mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
                <button type="button" onClick={() => setIsOpen(false)}
                  className="px-4 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700">Đóng</button>
                <button type="button" onClick={() => { onCustomChange(tempTu, tempDen); setIsOpen(false); }}
                  disabled={!tempTu || !tempDen}
                  className="px-4 py-1.5 text-sm rounded-lg bg-primary text-black font-semibold hover:bg-primary/90 disabled:opacity-40">Xác nhận</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function renderTemplate(tpl: string, data: Record<string, any>): string {
  return tpl.replace(/\{\{(\w+)\}\}/g, (_, key) => String(data[key] ?? `{{${key}}}`));
}

const TEMPLATE_FIELDS = [
  { key: "ten_khach", label: "Tên khách hàng", group: "Khách hàng" },
  { key: "sdt", label: "Số điện thoại", group: "Khách hàng" },
  { key: "email", label: "Email", group: "Khách hàng" },
  { key: "gioi_tinh", label: "Giới tính", group: "Khách hàng" },
  { key: "quoc_tich", label: "Quốc tịch", group: "Khách hàng" },
  { key: "dia_chi", label: "Địa chỉ", group: "Khách hàng" },
  { key: "tong_tien", label: "Tổng tiền thuê", group: "Đơn thuê" },
  { key: "so_don", label: "Số lần thuê", group: "Đơn thuê" },
];

function highlightVars(text: string) {
  const parts = text.split(/({{[^}]+}})/g);
  return parts.map((part, i) =>
    part.startsWith("{{") && part.endsWith("}}")
      ? <span key={i} className="bg-primary/20 text-primary rounded px-0.5 text-xs">{part}</span>
      : <span key={i}>{part}</span>
  );
}

interface EmailCtx {
  mode: "segment" | "single";
  segmentId?: number;
  segmentName?: string;
  customer?: any;
}

function EmailTemplateModal({ ctx, onClose, getSegCustomers }: {
  ctx: EmailCtx | null;
  onClose: () => void;
  getSegCustomers: (id: number) => Promise<any[]>;
}) {
  const [subject, setSubject] = useState("Ưu đãi dành riêng cho {{ten_khach}}");
  const [body, setBody] = useState(
    "Chào {{ten_khach}},\n\nChúng tôi gửi đến bạn ưu đãi đặc biệt!\n\nThống kê của bạn:\n- Số lần thuê: {{so_don}}\n- Tổng chi tiêu: {{tong_tien}}\n\nGiảm 10% cho đơn thuê tiếp theo của bạn.\n\nTrân trọng,\nHưng Thịnh"
  );
  const [activeTab, setActiveTab] = useState<"editor" | "preview">("editor");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [dropdownFilter, setDropdownFilter] = useState("");
  const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0 });
  const [dropdownIdx, setDropdownIdx] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [slashStart, setSlashStart] = useState(-1);
  const [previewData, setPreviewData] = useState<Record<string, any> | null>(null);
  const [sending, setSending] = useState(false);
  const [sentCount, setSentCount] = useState<number | null>(null);

  useEffect(() => {
    if (!ctx) return;
    setSentCount(null);
    fetch(`${API}/khachhang?limit=1`).then(r => r.json()).then(d => {
      const c = d.data?.[0];
      if (c) setPreviewData({
        ten_khach: c.ten || "Nguyễn Văn A",
        sdt: c.sdt || "0901234567",
        email: c.email || "khach@example.com",
        gioi_tinh: c.gioi_tinh || "Nam",
        quoc_tich: c.quoc_tich || "Việt Nam",
        dia_chi: c.dia_chi || "Hà Nội",
        tong_tien: fmtCurrency(Number(c.tong_chi_tieu) || 500000),
        so_don: String(c.so_don ?? 1),
      });
      else setPreviewData({ ten_khach: "Nguyễn Văn A", sdt: "0901234567", email: "khach@example.com", gioi_tinh: "Nam", quoc_tich: "Việt Nam", dia_chi: "Hà Nội", tong_tien: "500.000 đ", so_don: "2" });
    });
  }, [ctx]);

  const filteredFields = TEMPLATE_FIELDS.filter(f =>
    !dropdownFilter || f.key.includes(dropdownFilter) || f.label.toLowerCase().includes(dropdownFilter.toLowerCase())
  );

  const getCaretXY = (ta: HTMLTextAreaElement, pos: number) => {
    const mirror = document.createElement("div");
    const style = window.getComputedStyle(ta);
    ["font", "fontSize", "fontFamily", "fontWeight", "letterSpacing", "lineHeight", "padding", "border", "boxSizing", "width"].forEach(p => { (mirror.style as any)[p] = style.getPropertyValue(p); });
    mirror.style.position = "absolute"; mirror.style.top = "-9999px"; mirror.style.whiteSpace = "pre-wrap"; mirror.style.wordBreak = "break-word";
    const before = document.createTextNode(ta.value.substring(0, pos));
    const span = document.createElement("span");
    span.textContent = ta.value[pos] || ".";
    mirror.appendChild(before); mirror.appendChild(span);
    document.body.appendChild(mirror);
    const taRect = ta.getBoundingClientRect();
    const spanRect = span.getBoundingClientRect();
    document.body.removeChild(mirror);
    return { top: spanRect.top - taRect.top + ta.scrollTop + 20, left: Math.min(spanRect.left - taRect.left, ta.offsetWidth - 260) };
  };

  const handleBodyChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setBody(val);
    const pos = e.target.selectionStart;
    const before = val.substring(0, pos);
    const slashIdx = before.lastIndexOf("/");
    if (slashIdx !== -1 && !before.substring(slashIdx + 1).includes(" ") && !before.substring(slashIdx + 1).includes("\n")) {
      setSlashStart(slashIdx);
      setDropdownFilter(before.substring(slashIdx + 1));
      setDropdownIdx(0);
      setDropdownOpen(true);
      setDropdownPos(getCaretXY(e.target, slashIdx));
    } else { setDropdownOpen(false); setSlashStart(-1); }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!dropdownOpen) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setDropdownIdx(i => Math.min(i + 1, filteredFields.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setDropdownIdx(i => Math.max(i - 1, 0)); }
    else if (e.key === "Enter" && filteredFields.length > 0) { e.preventDefault(); insertField(filteredFields[dropdownIdx].key); }
    else if (e.key === "Escape") setDropdownOpen(false);
  };

  const insertField = (key: string) => {
    if (!textareaRef.current) return;
    const curPos = textareaRef.current.selectionStart;
    const nb = body.substring(0, slashStart) + `{{${key}}}` + body.substring(curPos);
    setBody(nb);
    setDropdownOpen(false); setSlashStart(-1);
    const newPos = slashStart + key.length + 4;
    setTimeout(() => { textareaRef.current!.selectionStart = textareaRef.current!.selectionEnd = newPos; textareaRef.current!.focus(); }, 0);
  };

  const insertAtCursor = (key: string) => {
    if (!textareaRef.current) return;
    const pos = textareaRef.current.selectionStart;
    const nb = body.substring(0, pos) + `{{${key}}}` + body.substring(pos);
    setBody(nb);
    setTimeout(() => { textareaRef.current!.selectionStart = textareaRef.current!.selectionEnd = pos + key.length + 4; textareaRef.current!.focus(); }, 0);
  };

  const sendEmails = async () => {
    setSending(true);
    try {
      let customers: any[] = [];
      if (ctx?.mode === "segment" && ctx.segmentId) customers = await getSegCustomers(ctx.segmentId);
      else if (ctx?.mode === "single" && ctx.customer) customers = [ctx.customer];
      let count = 0;
      for (const c of customers) {
        const data = { ten_khach: c.ten, sdt: c.sdt || "", email: c.email || "", gioi_tinh: c.gioi_tinh || "", quoc_tich: c.quoc_tich || "", dia_chi: c.dia_chi || "", tong_tien: fmtCurrency(Number(c.tong_chi_tieu) || 0), so_don: String(c.so_don ?? 0) };
        console.info(`[Email] To: ${c.email} | ${renderTemplate(subject, data)} | ${renderTemplate(body, data)}`);
        count++;
      }
      setSentCount(count);
    } finally { setSending(false); }
  };

  if (!ctx) return null;
  return (
    <Modal open={!!ctx} onClose={onClose} title="Soạn email" wide>
      <div className="flex border-b dark:border-gray-700 px-6">
        {(["editor", "preview"] as const).map(t => (
          <button key={t} onClick={() => setActiveTab(t)}
            className={`py-3 px-3 text-sm font-medium transition-colors ${activeTab === t ? "text-primary border-b-2 border-primary" : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"}`}>
            {t === "editor" ? "Soạn thảo" : "Xem trước"}
          </button>
        ))}
      </div>

      <div className="p-6 overflow-y-auto" style={{ maxHeight: "55vh" }}>
        {activeTab === "editor" ? (
          <div className="space-y-4">
            {ctx.mode === "segment" && (
              <div className="flex items-center gap-2 px-3 py-2 bg-blue-50 dark:bg-blue-900/10 rounded-lg text-xs text-blue-700 dark:text-blue-300">
                <Mail className="w-3.5 h-3.5 shrink-0" />
                Gửi tới toàn bộ khách trong phân khúc: <span className="font-bold ml-1">{ctx.segmentName}</span>
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Tiêu đề email</label>
              <input value={subject} onChange={e => setSubject(e.target.value)} placeholder="Tiêu đề..."
                className="w-full px-3 py-2 text-sm border dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30" />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-gray-500 dark:text-gray-400">Nội dung</label>
                <span className="text-xs text-gray-400">Gõ <kbd className="mx-0.5 px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400">/</kbd> để chèn trường dữ liệu</span>
              </div>
              <div className="relative">
                <textarea ref={textareaRef} rows={10} value={body}
                  onChange={handleBodyChange} onKeyDown={handleKeyDown}
                  className="w-full px-3 py-2.5 text-sm border dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none leading-relaxed"
                  placeholder="Soạn nội dung email..." />
                {dropdownOpen && filteredFields.length > 0 && (
                  <div className="absolute z-50 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-xl shadow-2xl overflow-hidden w-64"
                    style={{ top: dropdownPos.top, left: Math.max(0, dropdownPos.left) }}>
                    <div className="px-3 py-2 border-b dark:border-gray-700 bg-gray-50 dark:bg-gray-700/60">
                      <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">Chèn trường dữ liệu</p>
                    </div>
                    <div className="max-h-52 overflow-y-auto">
                      {(() => { let lastGroup = ""; return filteredFields.map((f, i) => {
                        const showGroup = f.group !== lastGroup; lastGroup = f.group;
                        return (<div key={f.key}>{showGroup && <p className="px-3 py-1.5 text-xs font-bold text-gray-400 uppercase tracking-wider bg-gray-50 dark:bg-gray-700/40">{f.group}</p>}
                          <button onMouseDown={e => { e.preventDefault(); insertField(f.key); }}
                            className={`w-full text-left px-3 py-2 text-sm flex items-center justify-between transition-colors ${i === dropdownIdx ? "bg-primary/10 text-primary" : "hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300"}`}>
                            <span>{f.label}</span>
                            <code className="text-xs text-gray-400">{`{{${f.key}}}`}</code>
                          </button>
                        </div>);
                      }); })()}
                    </div>
                  </div>
                )}
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {TEMPLATE_FIELDS.map(f => (
                  <button key={f.key} type="button" onMouseDown={e => { e.preventDefault(); insertAtCursor(f.key); }}
                    title={`Chèn ${f.label}`}
                    className="px-2 py-0.5 text-xs rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-colors">
                    {`{{${f.key}}}`}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-2 px-3 py-2 bg-amber-50 dark:bg-amber-900/10 rounded-lg text-xs text-amber-700 dark:text-amber-300">
              <Eye className="w-3.5 h-3.5" /> Xem trước với dữ liệu khách hàng mẫu
            </div>
            {!previewData ? <div className="flex justify-center py-8"><Spinner /></div> : (
              <>
                <div className="border dark:border-gray-600 rounded-xl overflow-hidden">
                  <div className="bg-gray-50 dark:bg-gray-700/60 px-4 py-3 border-b dark:border-gray-600">
                    <p className="text-xs text-gray-400 mb-0.5">Tiêu đề:</p>
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">{renderTemplate(subject, previewData)}</p>
                  </div>
                  <div className="p-4">
                    <p className="text-xs text-gray-400 mb-2">Nội dung:</p>
                    <div className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap leading-relaxed">
                      {highlightVars(renderTemplate(body, previewData))}
                    </div>
                  </div>
                </div>
                <div className="rounded-xl border dark:border-gray-600 p-3">
                  <p className="text-xs font-semibold text-gray-400 mb-2">Dữ liệu mẫu được dùng:</p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1">
                    {Object.entries(previewData).map(([k, v]) => (
                      <span key={k} className="text-xs text-gray-500 dark:text-gray-400">
                        <code className="bg-gray-100 dark:bg-gray-700 px-1 rounded">{`{{${k}}}`}</code>
                        {" → "}<span className="text-gray-700 dark:text-gray-300">{String(v)}</span>
                      </span>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between px-6 py-4 border-t dark:border-gray-700">
        <Btn variant="secondary" onClick={onClose}>Hủy</Btn>
        <div className="flex gap-2">
          <Btn variant="secondary" onClick={() => setActiveTab("preview")}><Eye className="w-3 h-3" />Xem trước</Btn>
          {sentCount !== null ? (
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-green-50 dark:bg-green-900/10 text-green-600 text-sm rounded-lg border border-green-200 dark:border-green-800">
              <CheckCircle className="w-4 h-4" /> Đã gửi {sentCount} email!
            </div>
          ) : (
            <Btn disabled={sending} onClick={sendEmails}>
              {sending ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Mail className="w-3.5 h-3.5" />}
              {ctx.mode === "segment" ? "Gửi cho phân khúc" : "Gửi email"}
            </Btn>
          )}
        </div>
      </div>
    </Modal>
  );
}

// ===== KHACH HANG (CRM) =====
const SEG_META: Record<string, { color: string; icon: string; suggestion: string }> = {
  "VIP Customers": {
    color: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300",
    icon: "🟢",
    suggestion: "👑 Ưu đãi riêng, chăm sóc đặc biệt 24/7 và quà tặng sinh nhật để giữ chân nhóm khách giá trị nhất.",
  },
  "Loyal Customers": {
    color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
    icon: "🔵",
    suggestion: "⭐ Tích điểm đổi quà, nhân đôi điểm tháng này – khuyến khích tăng tần suất thuê để tiến lên VIP.",
  },
  "At Risk Customers": {
    color: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300",
    icon: "🟠",
    suggestion: "🔔 Gửi email/SMS nhắc nhở kèm ưu đãi giảm giá đặc biệt để kéo họ quay lại trước khi mất hoàn toàn.",
  },
  "Low Value Customers": {
    color: "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400",
    icon: "⚪",
    suggestion: "🎁 Giảm 10–15% cho đơn thuê đầu tiên, combo ưu đãi để nuôi dưỡng và tăng mức độ gắn bó.",
  },
};
const SEG_COLORS = [
  SEG_META["VIP Customers"].color,
  SEG_META["Loyal Customers"].color,
  SEG_META["At Risk Customers"].color,
  SEG_META["Low Value Customers"].color,
];
function getAiSuggestion(seg: any): string {
  return SEG_META[seg.ten]?.suggestion ?? "💡 Phân tích hành vi và cá nhân hóa ưu đãi phù hợp với nhóm khách này.";
}
function fmtMaKH(id: number) { return "KH" + String(id).padStart(5, "0"); }
function fmtMaDon(id: number) { return "DH" + String(id).padStart(5, "0"); }

export function KhachHangPanel() {
  const [, navigate] = useLocation();
  const searchStr = useSearch();
  const initQ = new URLSearchParams(searchStr).get("q") || "";
  const [tab, setTab] = useState<"customers" | "segments">("customers");

  // ── Customer list ──────────────────────────────────────────────────
  const [customers, setCustomers] = useState<any[]>([]);
  const [stats, setStats] = useState({ tong_khach: 0, khach_moi_thang: 0, tong_doanh_thu: 0 });
  const [listLoading, setListLoading] = useState(true);
  const [searchInput, setSearchInput] = useState(initQ);
  const [search, setSearch] = useState(initQ);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [tuNgay, setTuNgay] = useState("");
  const [denNgay, setDenNgay] = useState("");
  const [quickLabel, setQuickLabel] = useState("Lọc theo ngày");

  // ── Customer detail ────────────────────────────────────────────────
  const [detail, setDetail] = useState<any>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailTab, setDetailTab] = useState<"info" | "orders">("info");
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState<any>({});
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // ── Create customer ────────────────────────────────────────────────
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({ ten: "", sdt: "", email: "", gioi_tinh: "", quoc_tich: "", dia_chi: "", ngay_tao: "" });
  const [creating, setCreating] = useState(false);

  // ── Segments ───────────────────────────────────────────────────────
  const [segments, setSegments] = useState<any[]>([]);
  const [segLoading, setSegLoading] = useState(true);
  const [showCreateSeg, setShowCreateSeg] = useState(false);
  const [createSegForm, setCreateSegForm] = useState({ ten: "", mo_ta: "" });
  const [creatingSeg, setCreatingSeg] = useState(false);
  const [segPopup, setSegPopup] = useState<any>(null);
  const [segCustomers, setSegCustomers] = useState<any[]>([]);
  const [segCustLoading, setSegCustLoading] = useState(false);
  const [segReturnTo, setSegReturnTo] = useState<any>(null);
  const [running, setRunning] = useState(false);
  const [aiVisible, setAiVisible] = useState<Record<number, boolean>>({});

  // ── Messaging ─────────────────────────────────────────────────────
  const [msgTarget, setMsgTarget] = useState<{ id_khach: number; ten: string; sdt: string | null; email: string | null } | null>(null);
  const [msgText, setMsgText] = useState("");
  const [sending, setSending] = useState(false);

  // ── Email template ────────────────────────────────────────────────
  const [emailCtx, setEmailCtx] = useState<EmailCtx | null>(null);

  // ── Mailchimp sync ────────────────────────────────────────────────
  const [mailchimpSyncing, setMailchimpSyncing] = useState<number | null>(null);
  const [mailchimpResult, setMailchimpResult] = useState<{ segmentId: number; data: any } | null>(null);

  const syncMailchimp = async (seg: any) => {
    setMailchimpSyncing(seg.id_phankhuc);
    setMailchimpResult(null);
    try {
      const r = await authFetch(`${API}/khachhang/phankhuc/${seg.id_phankhuc}/mailchimp-sync`, "POST");
      const data = await r.json();
      setMailchimpResult({ segmentId: seg.id_phankhuc, data });
    } catch (e: any) {
      setMailchimpResult({ segmentId: seg.id_phankhuc, data: { error: e?.message ?? "Lỗi không xác định" } });
    } finally {
      setMailchimpSyncing(null);
    }
  };

  const loadCustomers = useCallback(async () => {
    setListLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (search) params.set("search", search);
      if (tuNgay) params.set("from", tuNgay);
      if (denNgay) params.set("to", denNgay);
      const r = await authFetch(`${API}/khachhang?${params}`);
      const d = await r.json();
      setCustomers(d.data || []);
      setTotalPages(d.total_pages || 1);
      setTotal(d.total || 0);
      if (d.stats) setStats(d.stats);
    } finally { setListLoading(false); }
  }, [page, search, tuNgay, denNgay]);

  useEffect(() => { loadCustomers(); }, [loadCustomers]);

  const loadSegments = useCallback(async () => {
    setSegLoading(true);
    try {
      const r = await authFetch(`${API}/khachhang/phankhuc/list`);
      const d = await r.json();
      setSegments(d.data || []);
    } finally { setSegLoading(false); }
  }, []);

  useEffect(() => { if (tab === "segments") loadSegments(); }, [tab, loadSegments]);

  const openDetail = async (id: number) => {
    setDetail(null); setDetailLoading(true); setDetailTab("info"); setEditing(false); setConfirmDelete(false);
    try {
      const r = await authFetch(`${API}/khachhang/${id}`);
      const d = await r.json();
      setDetail(d); setEditForm(d);
    } finally { setDetailLoading(false); }
  };

  const saveEdit = async () => {
    setSaving(true);
    try {
      await authFetch(`${API}/khachhang/${detail.id_khach}`, "PATCH", { ten: editForm.ten, sdt: editForm.sdt, email: editForm.email, gioi_tinh: editForm.gioi_tinh, quoc_tich: editForm.quoc_tich, dia_chi: editForm.dia_chi });
      setEditing(false); openDetail(detail.id_khach); loadCustomers();
    } finally { setSaving(false); }
  };

  const doDelete = async () => {
    setDeleting(true);
    try {
      await authFetch(`${API}/khachhang/${detail.id_khach}`, "DELETE");
      setDetail(null); loadCustomers();
    } finally { setDeleting(false); setConfirmDelete(false); }
  };

  const createCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.ten.trim()) return;
    setCreating(true);
    try {
      await authFetch(`${API}/khachhang`, "POST", createForm);
      setShowCreate(false); setCreateForm({ ten: "", sdt: "", email: "", gioi_tinh: "", quoc_tich: "", dia_chi: "", ngay_tao: "" });
      loadCustomers();
    } finally { setCreating(false); }
  };

  const createSegment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createSegForm.ten.trim()) return;
    setCreatingSeg(true);
    try {
      await authFetch(`${API}/khachhang/phankhuc/create`, "POST", createSegForm);
      setShowCreateSeg(false); setCreateSegForm({ ten: "", mo_ta: "" });
      loadSegments();
    } finally { setCreatingSeg(false); }
  };

  const runSegmentation = async () => {
    setRunning(true);
    try {
      await authFetch(`${API}/khachhang/phankhuc/run`, "POST");
      loadSegments(); loadCustomers();
    } finally { setRunning(false); }
  };

  const openSegPopup = async (seg: any) => {
    setSegPopup(seg); setSegCustLoading(true); setSegCustomers([]);
    try {
      const r = await authFetch(`${API}/khachhang/phankhuc/${seg.id_phankhuc}/khach`);
      const d = await r.json();
      setSegCustomers(d.data || []);
    } finally { setSegCustLoading(false); }
  };

  const getSegCustomers = async (segmentId: number): Promise<any[]> => {
    const r = await authFetch(`${API}/khachhang/phankhuc/${segmentId}/khach`);
    const d = await r.json();
    return d.data || [];
  };

  const sendMessage = async () => {
    if (!msgText.trim() || !msgTarget) return;
    setSending(true);
    try {
      await authFetch(`${API}/tinnhan`, "POST", { id_khach: msgTarget.id_khach, noi_dung: msgText.replace("{{ten}}", msgTarget.ten) });
      setMsgTarget(null); setMsgText("");
    } finally { setSending(false); }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Quản lý Khách Hàng</h2>
        <Btn onClick={() => setShowCreate(true)}><UserPlus className="w-3.5 h-3.5" /> Thêm khách hàng</Btn>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <StatCard title="Tổng khách hàng" value={stats.tong_khach.toLocaleString("vi-VN")} icon={Users} color="bg-blue-500" />
        <StatCard title="Khách mới tháng này" value={stats.khach_moi_thang.toLocaleString("vi-VN")} icon={TrendingUp} color="bg-green-500" />
        <StatCard title="Tổng doanh thu" value={fmtCurrency(stats.tong_doanh_thu)} icon={DollarSign} color="bg-primary" />
      </div>

      {/* Tabs */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 overflow-hidden">
        <div className="flex border-b border-gray-100 dark:border-gray-700">
          {[["customers", Users, "Thông tin khách hàng"], ["segments", Tag, "Phân khúc khách hàng"]] .map(([id, Icon, label]) => (
            <button key={id as string} onClick={() => setTab(id as any)}
              className={`flex items-center gap-2 px-5 py-3.5 text-sm font-medium transition-colors ${tab === id ? "text-primary border-b-2 border-primary" : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"}`}>
              {/* @ts-ignore */}
              <Icon className="w-4 h-4" />{label as string}
            </button>
          ))}
        </div>

        {/* ── CUSTOMER LIST TAB ── */}
        {tab === "customers" && (
          <div>
            <div className="p-4 border-b border-gray-100 dark:border-gray-700">
              <form onSubmit={e => { e.preventDefault(); setSearch(searchInput); setPage(1); }} className="flex gap-2 flex-wrap items-center">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                  <input type="text" placeholder="Tìm theo tên, SĐT, email..." value={searchInput}
                    onChange={e => setSearchInput(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 text-sm border dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30" />
                </div>
                <Btn><Search className="w-3 h-3" />Tìm</Btn>
                {search && <Btn variant="ghost" onClick={() => { setSearch(""); setSearchInput(""); setPage(1); }}><X className="w-3 h-3" />Xóa lọc</Btn>}
                <KHDateRangePicker
                  tuNgay={tuNgay} denNgay={denNgay} quickLabel={quickLabel}
                  onQuickChange={(label, tu, den) => { setQuickLabel(label); setTuNgay(tu); setDenNgay(den); setPage(1); }}
                  onCustomChange={(tu, den) => {
                    if (!tu && !den) { setTuNgay(""); setDenNgay(""); setQuickLabel("Lọc theo ngày"); }
                    else { setTuNgay(tu); setDenNgay(den); const f = (s: string) => s.split("-").reverse().join("/"); setQuickLabel(tu === den ? f(tu) : `${f(tu)} – ${f(den)}`); }
                    setPage(1);
                  }}
                />
                <Btn variant="secondary" onClick={() => exportXLSX(`khach-hang-${new Date().toISOString().slice(0,10)}.xlsx`,
                  customers.map(c => ({
                    "Mã KH": `KH${String(c.id_khach).padStart(5,"0")}`,
                    "Tên": c.ten||"", "SĐT": c.sdt||"", "Email": c.email||"",
                    "Giới tính": c.gioi_tinh||"", "Quốc tịch": c.quoc_tich||"", "Địa chỉ": c.dia_chi||"",
                    "Số đơn": c.so_don||0,
                    "Tổng chi tiêu": c.tong_chi_tieu ? Number(c.tong_chi_tieu) : 0,
                  })), "Khách hàng")}>
                  <Download className="w-3 h-3" />Xuất Excel
                </Btn>
              </form>
            </div>
            <div className="overflow-x-auto mt-2 px-2 -mx-2">
              <div className="min-w-[960px] space-y-1.5">
                {/* Header card */}
                <div className="grid grid-cols-[90px_100px_2fr_1fr_1fr_70px_85px_1fr_70px_115px] gap-x-4 items-center px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-900">
                  {["Ngày tạo","Mã KH","Tên khách hàng","SĐT","Email","Giới tính","Quốc tịch","Địa chỉ","Số đơn","Tổng chi tiêu"].map((h, i) => (
                    <span key={i} className="text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wide whitespace-nowrap">{h}</span>
                  ))}
                </div>
                {/* Data rows */}
                {listLoading ? [...Array(5)].map((_, i) => (
                  <div key={i} className="grid grid-cols-[90px_100px_2fr_1fr_1fr_70px_85px_1fr_70px_115px] gap-x-4 items-center px-4 py-3 rounded-xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800">
                    {[...Array(10)].map((_, j) => <div key={j} className="h-4 bg-gray-100 dark:bg-gray-700 rounded animate-pulse" />)}
                  </div>
                )) : customers.length === 0 ? (
                  <div className="px-4 py-14 text-center text-gray-400 text-sm">
                    <Users className="w-8 h-8 mx-auto mb-2 opacity-20" />
                    {search ? "Không tìm thấy khách hàng" : "Chưa có khách hàng nào"}
                  </div>
                ) : customers.map((c) => (
                  <div key={c.id_khach} onClick={() => openDetail(c.id_khach)}
                    className="grid grid-cols-[90px_100px_2fr_1fr_1fr_70px_85px_1fr_70px_115px] gap-x-4 items-center px-4 py-3 rounded-xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 cursor-pointer transition-all duration-200 hover:border-[#E4EC04] hover:shadow-[0_0_14px_5px_rgba(228,236,4,0.2)] dark:hover:shadow-[0_0_14px_5px_rgba(228,236,4,0.13)]">
                    <span className="text-gray-500 dark:text-gray-400 text-xs whitespace-nowrap">{c.ngay_tao ? new Date(c.ngay_tao).toLocaleDateString("vi-VN") : "—"}</span>
                    <span className="text-xs text-primary font-semibold whitespace-nowrap">{fmtMaKH(c.id_khach)}</span>
                    <span className="font-medium text-gray-900 dark:text-white truncate">{c.ten}</span>
                    <span className="text-gray-600 dark:text-gray-400 text-sm whitespace-nowrap">{c.sdt || "—"}</span>
                    <span className="text-gray-600 dark:text-gray-400 text-sm truncate">{c.email || "—"}</span>
                    <span className="text-gray-600 dark:text-gray-400 text-sm">{c.gioi_tinh || "—"}</span>
                    <span className="text-gray-600 dark:text-gray-400 text-sm truncate">{c.quoc_tich || "—"}</span>
                    <span className="text-gray-600 dark:text-gray-400 text-sm truncate">{c.dia_chi || "—"}</span>
                    <span className="font-semibold text-gray-900 dark:text-white text-sm">{c.so_don}</span>
                    <span className="font-medium text-gray-800 dark:text-gray-200 text-sm whitespace-nowrap">{fmtCurrency(c.tong_chi_tieu || 0)}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between mt-3">
              <p className="text-xs text-gray-400">Tổng: {total} khách hàng</p>
              <Pagination page={page} totalPages={totalPages} onPage={setPage} />
            </div>
          </div>
        )}

        {/* ── SEGMENT TAB ── */}
        {tab === "segments" && (
          <div className="p-5">
            <div className="flex items-center justify-between mb-5">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Tự động gán phân khúc theo số đơn và chi tiêu</p>
              </div>
              <div className="flex gap-2">
                <Btn variant="secondary" onClick={() => setShowCreateSeg(true)}><Plus className="w-3.5 h-3.5" /> Thêm phân khúc</Btn>
                <Btn onClick={runSegmentation} disabled={running}>
                  {running ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                  Phân khúc khách hàng
                </Btn>
              </div>
            </div>
            {segLoading ? <Spinner /> : segments.length === 0 ? (
              <div className="text-center py-14 text-gray-400 text-sm">
                <Tag className="w-8 h-8 mx-auto mb-2 opacity-20" />
                Chưa có phân khúc. Bấm "Thêm phân khúc" để tạo mới.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                {segments.map((seg, idx) => (
                  <div key={seg.id_phankhuc} className="rounded-xl border border-gray-100 dark:border-gray-700 p-4 hover:border-primary/30 transition-colors">
                    <div className="flex items-start justify-between mb-3">
                      <span className={`px-2.5 py-1 text-xs font-bold rounded-lg ${SEG_META[seg.ten]?.color ?? SEG_COLORS[idx % SEG_COLORS.length]}`}>
                        {SEG_META[seg.ten]?.icon ?? ""} {seg.ten}
                      </span>
                      <div className="text-right">
                        <p className="text-2xl font-bold text-gray-900 dark:text-white">{seg.so_khach}</p>
                        <p className="text-xs text-gray-400">khách hàng</p>
                      </div>
                    </div>
                    {seg.mo_ta && <p className="text-xs text-gray-400 mb-3">{seg.mo_ta}</p>}
                    {/* AI Suggestion */}
                    {aiVisible[seg.id_phankhuc] ? (
                      <div className="mb-3 p-2.5 rounded-lg bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800">
                        <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 mb-1 flex items-center gap-1"><Sparkles className="w-3 h-3" /> Gợi ý AI</p>
                        <p className="text-xs text-amber-800 dark:text-amber-300">{getAiSuggestion(seg)}</p>
                      </div>
                    ) : null}
                    {mailchimpResult?.segmentId === seg.id_phankhuc && (
                      <div className={`flex items-start gap-2 px-3 py-2 rounded-lg text-xs border ${mailchimpResult.data.error ? "bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-800 text-red-700 dark:text-red-400" : "bg-green-50 dark:bg-green-900/10 border-green-200 dark:border-green-800 text-green-700 dark:text-green-400"}`}>
                        {mailchimpResult.data.error ? (
                          <><AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" /><span>Lỗi: {mailchimpResult.data.error}</span></>
                        ) : (
                          <div className="flex-1">
                            <div className="flex items-center gap-1.5 font-medium"><CheckCircle2 className="w-3.5 h-3.5" /> Đã sync lên Mailchimp</div>
                            <div className="mt-1 text-green-600 dark:text-green-400">
                              {mailchimpResult.data.synced} khách · Tag: <b>{mailchimpResult.data.tag}</b>
                              {mailchimpResult.data.skipped_no_email > 0 && <span className="ml-2 text-amber-600">({mailchimpResult.data.skipped_no_email} bỏ qua vì thiếu email)</span>}
                            </div>
                            <a href={mailchimpResult.data.mailchimp_url} target="_blank" rel="noreferrer"
                              className="inline-flex items-center gap-1 mt-1.5 text-blue-600 underline">
                              Mở Mailchimp tạo campaign <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>
                        )}
                      </div>
                    )}
                    <div className="flex gap-2">
                      <button onClick={() => openSegPopup(seg)}
                        className="flex-1 py-1.5 text-xs font-medium border border-gray-200 dark:border-gray-600 rounded-lg hover:border-primary/40 hover:text-primary transition-colors">
                        Xem khách →
                      </button>
                      <button
                        onClick={() => syncMailchimp(seg)}
                        disabled={mailchimpSyncing === seg.id_phankhuc}
                        className="flex items-center gap-1 px-2.5 py-1.5 text-xs border border-blue-200 dark:border-blue-700 text-blue-600 dark:text-blue-400 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors disabled:opacity-50 disabled:cursor-wait">
                        {mailchimpSyncing === seg.id_phankhuc
                          ? <><Loader2 className="w-3 h-3 animate-spin" /> Đang sync...</>
                          : <><Mail className="w-3 h-3" /> Gửi email</>}
                      </button>
                      <button onClick={() => setAiVisible(v => ({ ...v, [seg.id_phankhuc]: !v[seg.id_phankhuc] }))}
                        className="flex items-center gap-1 px-2.5 py-1.5 text-xs border border-amber-300 dark:border-amber-700 text-amber-600 dark:text-amber-400 rounded-lg hover:bg-amber-50 dark:hover:bg-amber-900/20 transition-colors">
                        <Sparkles className="w-3 h-3" /> Gợi ý AI
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── CUSTOMER DETAIL MODAL ── */}
      <Modal open={!!detail || detailLoading} onClose={() => { setDetail(null); setEditing(false); setConfirmDelete(false); setSegReturnTo(null); }} title="" wide>
        {detailLoading ? <div className="flex justify-center py-12"><Spinner /></div> : detail && (
          <div>
            {/* Modal header */}
            <div className="flex items-center justify-between px-6 py-4 border-b dark:border-gray-700">
              <div className="flex items-center gap-2">
                {segReturnTo && (
                  <button
                    onClick={() => { setDetail(null); setEditing(false); setConfirmDelete(false); setSegPopup(segReturnTo); setSegReturnTo(null); }}
                    className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-300 transition-colors mr-1"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" /> Quay lại
                  </button>
                )}
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-lg">{detail.ten?.charAt(0)?.toUpperCase()}</div>
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white">{detail.ten}</p>
                    <p className="text-xs text-gray-400">{fmtMaKH(detail.id_khach)}</p>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {!editing ? (
                  <>
                    <Btn variant="secondary" onClick={() => { setEditing(true); setEditForm(detail); }}><Pencil className="w-3 h-3" /> Sửa</Btn>
                    {confirmDelete
                      ? <><Btn variant="danger" disabled={deleting} onClick={doDelete}>{deleting ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />} Xác nhận xóa</Btn><Btn variant="ghost" onClick={() => setConfirmDelete(false)}>Hủy</Btn></>
                      : <Btn variant="danger" onClick={() => setConfirmDelete(true)}><Trash2 className="w-3 h-3" /> Xóa</Btn>}
                  </>
                ) : (
                  <>
                    <Btn disabled={saving} onClick={saveEdit}>{saving ? <RefreshCw className="w-3 h-3 animate-spin" /> : <CheckCircle className="w-3 h-3" />} Lưu</Btn>
                    <Btn variant="ghost" onClick={() => setEditing(false)}>Hủy</Btn>
                  </>
                )}
                <button onClick={() => { setMsgTarget({ id_khach: detail.id_khach, ten: detail.ten, sdt: detail.sdt, email: detail.email }); setMsgText(`Chào ${detail.ten}, chúng tôi có ưu đãi dành riêng cho bạn...`); }}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs border border-blue-200 dark:border-blue-800 text-blue-600 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
                  <Send className="w-3 h-3" /> Nhắn tin
                </button>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex border-b dark:border-gray-700 px-6">
              {(["info","orders"] as const).map(t => (
                <button key={t} onClick={() => setDetailTab(t)}
                  className={`py-3 px-3 text-sm font-medium transition-colors ${detailTab === t ? "text-primary border-b-2 border-primary" : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"}`}>
                  {t === "info" ? "Thông tin" : "Đơn thuê"}
                </button>
              ))}
            </div>

            <div className="p-6 overflow-y-auto max-h-[55vh]">
              {detailTab === "info" ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-primary/5 dark:bg-primary/10 rounded-xl p-4 text-center">
                      <p className="text-2xl font-bold text-primary">{detail.so_don ?? 0}</p>
                      <p className="text-xs text-gray-500 mt-0.5">Tổng đơn thuê</p>
                    </div>
                    <div className="bg-green-50 dark:bg-green-900/10 rounded-xl p-4 text-center">
                      <p className="text-xl font-bold text-green-600">{fmtCurrency(detail.tong_chi_tieu ?? 0)}</p>
                      <p className="text-xs text-gray-500 mt-0.5">Tổng chi tiêu</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label: "Họ tên", key: "ten", required: true },
                      { label: "Số điện thoại", key: "sdt" },
                      { label: "Email", key: "email" },
                      { label: "Giới tính", key: "gioi_tinh", select: ["Nam", "Nữ", "Khác"] },
                      { label: "Quốc tịch", key: "quoc_tich" },
                    ].map(({ label, key, required, select }) => (
                      <div key={key}>
                        <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">{label}{required && <span className="text-red-500 ml-0.5">*</span>}</label>
                        {editing ? (
                          select ? (
                            <select value={editForm[key] || ""} onChange={e => setEditForm((f: any) => ({ ...f, [key]: e.target.value || null }))}
                              className="w-full px-3 py-2 text-sm border dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30">
                              <option value="">— Chọn —</option>{select.map(o => <option key={o}>{o}</option>)}
                            </select>
                          ) : <input type="text" value={editForm[key] || ""} onChange={e => setEditForm((f: any) => ({ ...f, [key]: e.target.value || null }))}
                              className="w-full px-3 py-2 text-sm border dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30" />
                        ) : <p className="text-sm text-gray-800 dark:text-white py-2 px-3 bg-gray-50 dark:bg-gray-700/60 rounded-lg">{(detail as any)[key] || "—"}</p>}
                      </div>
                    ))}
                    <div>
                      <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Ngày tạo</label>
                      <p className="text-sm text-gray-800 dark:text-white py-2 px-3 bg-gray-50 dark:bg-gray-700/60 rounded-lg">{detail.ngay_tao ? new Date(detail.ngay_tao).toLocaleDateString("vi-VN") : "—"}</p>
                    </div>
                    <div className="col-span-2">
                      <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Địa chỉ</label>
                      {editing
                        ? <textarea rows={2} value={editForm.dia_chi || ""} onChange={e => setEditForm((f: any) => ({ ...f, dia_chi: e.target.value || null }))}
                            className="w-full px-3 py-2 text-sm border dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none" />
                        : <p className="text-sm text-gray-800 dark:text-white py-2 px-3 bg-gray-50 dark:bg-gray-700/60 rounded-lg">{detail.dia_chi || "—"}</p>}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {(!detail.don_thue || detail.don_thue.length === 0) ? (
                    <div className="text-center py-10 text-gray-400 text-sm">
                      <ClipboardList className="w-8 h-8 mx-auto mb-2 opacity-20" />Khách hàng chưa có đơn thuê
                    </div>
                  ) : detail.don_thue.map((order: any) => (
                    <div key={order.id_don} className="rounded-xl border border-gray-100 dark:border-gray-700 p-4 hover:border-primary/30 transition-colors cursor-pointer group"
                      onClick={() => { setDetail(null); navigate(`/admin/orders/${order.id_don}`); }}>
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p className="font-semibold text-sm text-gray-900 dark:text-white group-hover:text-primary transition-colors">{fmtMaDon(order.id_don)}</p>
                          <p className="text-xs text-gray-400 mt-0.5">{order.ngay_dat ? new Date(order.ngay_dat).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }) : "—"}</p>
                        </div>
                        <Badge status={order.trang_thai || ""} />
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="text-sm">
                          <span className="text-gray-500 text-xs">Tổng tiền: </span>
                          <span className="font-semibold text-primary">{fmtCurrency(Number(order.tong_gia_thue || 0))}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* ── CREATE CUSTOMER MODAL ── */}
      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Thêm khách hàng mới">
        <form onSubmit={createCustomer} className="p-6 space-y-4">
          {[
            { label: "Họ tên khách hàng *", key: "ten", type: "text", required: true },
            { label: "Số điện thoại", key: "sdt" },
            { label: "Email", key: "email", type: "email" },
          ].map(({ label, key, type = "text", required }) => (
            <div key={key}>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">{label}</label>
              <input type={type} required={required} value={(createForm as any)[key]}
                onChange={e => setCreateForm((f: any) => ({ ...f, [key]: e.target.value }))}
                className="w-full px-3 py-2 text-sm border dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30" />
            </div>
          ))}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Giới tính</label>
              <select value={createForm.gioi_tinh} onChange={e => setCreateForm(f => ({ ...f, gioi_tinh: e.target.value }))}
                className="w-full px-3 py-2 text-sm border dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30">
                <option value="">— Chọn —</option><option>Nam</option><option>Nữ</option><option>Khác</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Quốc tịch</label>
              <input type="text" value={createForm.quoc_tich} onChange={e => setCreateForm(f => ({ ...f, quoc_tich: e.target.value }))}
                className="w-full px-3 py-2 text-sm border dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Địa chỉ</label>
            <input type="text" value={createForm.dia_chi} onChange={e => setCreateForm(f => ({ ...f, dia_chi: e.target.value }))}
              className="w-full px-3 py-2 text-sm border dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Ngày tạo (tùy chọn)</label>
            <input type="date" value={createForm.ngay_tao} onChange={e => setCreateForm(f => ({ ...f, ngay_tao: e.target.value }))}
              className="w-full px-3 py-2 text-sm border dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30" />
          </div>
          <div className="flex gap-3 pt-2">
            <Btn variant="secondary" onClick={() => setShowCreate(false)} className="flex-1 justify-center">Hủy</Btn>
            <button type="submit" disabled={creating}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 text-sm font-semibold bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50">
              {creating ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <UserPlus className="w-3.5 h-3.5" />}Thêm khách hàng
            </button>
          </div>
        </form>
      </Modal>

      {/* ── CREATE SEGMENT MODAL ── */}
      <Modal open={showCreateSeg} onClose={() => setShowCreateSeg(false)} title="Thêm phân khúc mới">
        <form onSubmit={createSegment} className="p-6 space-y-4">
          {[{ label: "Tên phân khúc *", key: "ten", required: true }, { label: "Mô tả", key: "mo_ta" }].map(({ label, key, required }) => (
            <div key={key}>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">{label}</label>
              <input type="text" required={required} value={(createSegForm as any)[key]} onChange={e => setCreateSegForm((f: any) => ({ ...f, [key]: e.target.value }))}
                className="w-full px-3 py-2 text-sm border dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30" />
            </div>
          ))}
          <div className="flex gap-3 pt-2">
            <Btn variant="secondary" onClick={() => setShowCreateSeg(false)} className="flex-1 justify-center">Hủy</Btn>
            <button type="submit" disabled={creatingSeg}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 text-sm font-semibold bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50">
              {creatingSeg ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}Thêm phân khúc
            </button>
          </div>
        </form>
      </Modal>

      {/* ── SEGMENT CUSTOMERS POPUP ── */}
      <Modal open={!!segPopup} onClose={() => setSegPopup(null)} title={segPopup ? `Khách hàng — ${segPopup.ten}` : ""} wide>
        {segPopup && !segCustLoading && segCustomers.length > 0 && (
          <div className="flex items-center justify-between px-4 py-2.5 border-b dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60">
            <span className="text-xs text-gray-500">{segCustomers.length} khách trong phân khúc</span>
            <button
              onClick={() => { setSegPopup(null); setEmailCtx({ mode: "segment", segmentId: segPopup.id_phankhuc, segmentName: segPopup.ten }); }}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
              <Mail className="w-3.5 h-3.5" /> Gửi email cho tất cả
            </button>
          </div>
        )}
        <div className="p-4 max-h-[55vh] overflow-y-auto">
          {segCustLoading ? <div className="flex justify-center py-8"><Spinner /></div>
            : segCustomers.length === 0 ? <p className="text-center py-8 text-sm text-gray-400">Chưa có khách trong phân khúc này</p>
            : <div className="space-y-3">
                {segCustomers.map((c: any) => (
                  <div key={c.id_khach} className="flex items-center gap-4 p-3.5 rounded-xl border border-gray-100 dark:border-gray-700 hover:border-primary/30 hover:bg-primary/5 transition-colors group">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold shrink-0">
                      {c.ten?.charAt(0)?.toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm text-gray-900 dark:text-white group-hover:text-primary transition-colors truncate">{c.ten}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs text-gray-400">{fmtMaKH(c.id_khach)}</span>
                        {c.sdt && <span className="text-xs text-gray-400">· {c.sdt}</span>}
                        {segPopup && <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${SEG_COLORS[segments.indexOf(segPopup) % SEG_COLORS.length]}`}>{segPopup.ten}</span>}
                      </div>
                    </div>
                    <div className="flex gap-1.5 shrink-0">
                      {c.sdt && (
                        <a href={`tel:${c.sdt}`}
                          className="p-1.5 rounded-lg border border-green-200 dark:border-green-800 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors"
                          onClick={e => e.stopPropagation()} title="Gọi điện">
                          <Phone className="w-3.5 h-3.5" />
                        </a>
                      )}
                      <button
                        onClick={() => { setMsgTarget({ id_khach: c.id_khach, ten: c.ten, sdt: c.sdt, email: c.email }); setMsgText(`Chào ${c.ten}, chúng tôi có ưu đãi dành riêng cho bạn...`); setSegPopup(null); }}
                        className="p-1.5 rounded-lg border border-blue-200 dark:border-blue-800 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors" title="Nhắn tin">
                        <Send className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => { setSegPopup(null); setEmailCtx({ mode: "single", customer: c }); }}
                        className="p-1.5 rounded-lg border border-indigo-200 dark:border-indigo-800 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-colors" title="Gửi email">
                        <Mail className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => { setSegReturnTo(segPopup); setSegPopup(null); openDetail(c.id_khach); }}
                        className="p-1.5 rounded-lg border border-gray-200 dark:border-gray-600 text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors" title="Xem chi tiết">
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>}
        </div>
      </Modal>

      {/* ── MESSAGING MODAL ── */}
      <Modal open={!!msgTarget} onClose={() => setMsgTarget(null)} title={msgTarget ? `Nhắn tin cho ${msgTarget.ten}` : ""}>
        <div className="p-6 space-y-4">
          <div className="flex gap-3">
            {msgTarget?.sdt && <a href={`tel:${msgTarget.sdt}`} className="flex items-center gap-1.5 px-3 py-2 text-xs border border-green-200 dark:border-green-800 text-green-600 rounded-lg hover:bg-green-50 transition-colors"><Phone className="w-3.5 h-3.5" />{msgTarget.sdt}</a>}
            {msgTarget?.email && <a href={`mailto:${msgTarget.email}`} className="flex items-center gap-1.5 px-3 py-2 text-xs border border-blue-200 dark:border-blue-800 text-blue-600 rounded-lg hover:bg-blue-50 transition-colors"><Mail className="w-3.5 h-3.5" />{msgTarget.email}</a>}
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Nội dung tin nhắn</label>
            <textarea rows={5} value={msgText} onChange={e => setMsgText(e.target.value)}
              className="w-full px-3 py-2 text-sm border dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none" />
          </div>
          <div className="flex gap-3">
            <Btn variant="secondary" onClick={() => setMsgTarget(null)} className="flex-1 justify-center">Hủy</Btn>
            <Btn disabled={sending || !msgText.trim()} onClick={sendMessage} className="flex-1 justify-center">
              {sending ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}Gửi
            </Btn>
          </div>
        </div>
      </Modal>

      {/* ── EMAIL TEMPLATE MODAL ── */}
      <EmailTemplateModal ctx={emailCtx} onClose={() => setEmailCtx(null)} getSegCustomers={getSegCustomers} />
    </div>
  );
}

// ===== GIAY TO =====
