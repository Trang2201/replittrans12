import { useState, useEffect, useRef, Fragment } from "react";
import { X, Star, ChevronLeft, ChevronRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  format, addMonths, subMonths, startOfMonth, endOfMonth,
  eachDayOfInterval, getDay, isSameDay, isBefore, startOfDay,
} from "date-fns";
import { vi } from "date-fns/locale";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export type FilterState = {
  loai_xe: string;
  hang_xe: string;
  gia_min: string;
  gia_max: string;
  danh_gia: number | null;
  ngay_bat_dau: Date | null;
  gio_bat_dau: string;
  phut_bat_dau: string;
  ngay_ket_thuc: Date | null;
  gio_ket_thuc: string;
  phut_ket_thuc: string;
  trong_luong_loai: string;
  muc_dich: string;
  cc_min: string;
  cc_max: string;
};

export const emptyFilter = (): FilterState => ({
  loai_xe: "", hang_xe: "",
  gia_min: "", gia_max: "",
  danh_gia: null,
  ngay_bat_dau: null, gio_bat_dau: "08", phut_bat_dau: "00",
  ngay_ket_thuc: null, gio_ket_thuc: "08", phut_ket_thuc: "00",
  trong_luong_loai: "",
  muc_dich: "",
  cc_min: "", cc_max: "",
});

const GIA_PRESETS = [
  { label: "0 – 100.000đ", min: "0", max: "100000" },
  { label: "100.000 – 200.000đ", min: "100000", max: "200000" },
  { label: "200.000 – 300.000đ", min: "200000", max: "300000" },
];

const LOAI_XE_LABEL: Record<string, string> = {
  "xe ga": "Xe ga",
  "xe so": "Xe số",
  "xe con tay": "Xe côn tay",
  "xe dien": "Xe điện",
};

const TRONG_LUONG_OPTIONS = [
  { id: "nhe", label: "Xe nhẹ", desc: "< 110 kg" },
  { id: "trung_binh", label: "Xe trung bình", desc: "110 – 140 kg" },
  { id: "nang", label: "Xe nặng", desc: "> 150 kg" },
];

const MUC_DICH_OPTIONS = [
  { id: "di_pho", label: "Đi phố", icon: "🏙️", desc: "Di chuyển nội thành" },
  { id: "di_phuot", label: "Đi phượt", icon: "⛺", desc: "Địa hình đa dạng" },
  { id: "di_xa", label: "Đi xa", desc: "Đường trường, liên tỉnh", icon: "🛣️" },
];

const CRITERIA = [
  { id: "loai_xe", label: "Loại xe" },
  { id: "hang_xe", label: "Hãng xe" },
  { id: "khoang_gia", label: "Khoảng giá" },
  { id: "danh_gia", label: "Đánh giá" },
  { id: "trong_luong", label: "Trọng lượng" },
  { id: "muc_dich", label: "Mục đích" },
  { id: "xi_lanh", label: "Dung tích xi-lanh" },
  { id: "thoi_gian", label: "Thời gian thuê" },
];

type MiniCalendarProps = {
  value: Date | null;
  onChange: (d: Date) => void;
  label: string;
};

function MiniCalendar({ value, onChange, label }: MiniCalendarProps) {
  const [month, setMonth] = useState(() => value ? startOfMonth(value) : startOfMonth(new Date()));
  const today = startOfDay(new Date());

  const days = eachDayOfInterval({ start: startOfMonth(month), end: endOfMonth(month) });
  const firstDow = getDay(startOfMonth(month));
  const blanks = Array(firstDow === 0 ? 6 : firstDow - 1).fill(null);

  return (
    <div className="select-none">
      <div className="text-xs font-medium text-muted-foreground mb-2">{label}</div>
      <div className="flex items-center justify-between mb-2">
        <button onClick={() => setMonth(m => subMonths(m, 1))} className="p-1 rounded hover:bg-muted transition-colors">
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="text-sm font-semibold">
          {format(month, "MMMM yyyy", { locale: vi })}
        </span>
        <button onClick={() => setMonth(m => addMonths(m, 1))} className="p-1 rounded hover:bg-muted transition-colors">
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-0.5 text-center mb-1">
        {["T2","T3","T4","T5","T6","T7","CN"].map(d => (
          <div key={d} className="text-xs text-muted-foreground font-medium py-1">{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-0.5">
        {blanks.map((_, i) => <div key={`b${i}`} />)}
        {days.map(day => {
          const isPast = isBefore(day, today);
          const isSelected = value && isSameDay(day, value);
          return (
            <button
              key={day.toISOString()}
              disabled={isPast}
              onClick={() => onChange(day)}
              className={`text-xs rounded-lg py-1.5 transition-colors ${
                isSelected
                  ? "bg-primary text-primary-foreground font-semibold"
                  : isPast
                  ? "text-muted-foreground/40 cursor-not-allowed"
                  : "hover:bg-muted text-foreground"
              }`}
            >
              {format(day, "d")}
            </button>
          );
        })}
      </div>
    </div>
  );
}

type TimeSelectorProps = {
  gio: string; phut: string;
  onGio: (v: string) => void; onPhut: (v: string) => void;
  label: string;
};

function TimeSelector({ gio, phut, onGio, onPhut, label }: TimeSelectorProps) {
  const hours = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
  const mins = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));
  return (
    <div>
      <div className="text-xs font-medium text-muted-foreground mb-2">{label}</div>
      <div className="flex items-center gap-2">
        <div className="flex-1">
          <div className="text-xs text-muted-foreground mb-1">Giờ</div>
          <div className="h-32 overflow-y-auto border border-border rounded-lg">
            {hours.map(h => (
              <button key={h} onClick={() => onGio(h)}
                className={`w-full text-center text-sm py-1.5 hover:bg-muted transition-colors ${h === gio ? "bg-primary text-primary-foreground font-semibold" : ""}`}>
                {h}
              </button>
            ))}
          </div>
        </div>
        <div className="text-lg font-bold text-muted-foreground">:</div>
        <div className="flex-1">
          <div className="text-xs text-muted-foreground mb-1">Phút</div>
          <div className="h-32 overflow-y-auto border border-border rounded-lg">
            {mins.map(m => (
              <button key={m} onClick={() => onPhut(m)}
                className={`w-full text-center text-sm py-1.5 hover:bg-muted transition-colors ${m === phut ? "bg-primary text-primary-foreground font-semibold" : ""}`}>
                {m}
              </button>
            ))}
          </div>
        </div>
      </div>
      {gio && phut && <div className="text-center text-sm font-semibold mt-2 text-primary">{gio}:{phut}</div>}
    </div>
  );
}

type Props = {
  open: boolean;
  onClose: () => void;
  onApply: (f: FilterState) => void;
  initial: FilterState;
};

export default function FilterPopup({ open, onClose, onApply, initial }: Props) {
  const [active, setActive] = useState("loai_xe");
  const [filter, setFilter] = useState<FilterState>(initial);
  const [meta, setMeta] = useState<{ hang_xe: string[]; loai_xe: string[] }>({ hang_xe: [], loai_xe: [] });
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setFilter(initial);
      fetch(`${BASE}/api/xe/meta`).then(r => r.json()).then(setMeta).catch(() => {});
    }
  }, [open]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose]);

  if (!open) return null;

  const set = (key: keyof FilterState, val: any) => setFilter(f => ({ ...f, [key]: val }));

  const activeCount = [
    filter.loai_xe, filter.hang_xe,
    (filter.gia_min || filter.gia_max) ? "1" : "",
    filter.danh_gia != null ? "1" : "",
    filter.trong_luong_loai,
    filter.muc_dich,
    (filter.cc_min || filter.cc_max) ? "1" : "",
    (filter.ngay_bat_dau || filter.ngay_ket_thuc) ? "1" : "",
  ].filter(Boolean).length;

  const getCriteriaCount = (id: string) => {
    if (id === "loai_xe") return filter.loai_xe ? 1 : 0;
    if (id === "hang_xe") return filter.hang_xe ? 1 : 0;
    if (id === "khoang_gia") return (filter.gia_min || filter.gia_max) ? 1 : 0;
    if (id === "danh_gia") return filter.danh_gia != null ? 1 : 0;
    if (id === "trong_luong") return filter.trong_luong_loai ? 1 : 0;
    if (id === "muc_dich") return filter.muc_dich ? 1 : 0;
    if (id === "xi_lanh") return (filter.cc_min || filter.cc_max) ? 1 : 0;
    if (id === "thoi_gian") return (filter.ngay_bat_dau || filter.ngay_ket_thuc) ? 1 : 0;
    return 0;
  };

  const loaiXeList = ["xe ga", "xe so", "xe con tay", "xe dien"];

  const radioRow = (selected: boolean, onClick: () => void, label: string, sub?: string) => (
    <button onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border-2 text-left text-sm transition-colors ${
        selected ? "border-primary bg-primary/5 text-primary font-medium" : "border-border hover:border-muted-foreground"
      }`}>
      <div className={`w-4 h-4 rounded-full border-2 flex-shrink-0 flex items-center justify-center ${selected ? "border-primary bg-primary" : "border-muted-foreground"}`}>
        {selected && <Check className="w-2.5 h-2.5 text-primary-foreground" />}
      </div>
      <span className="flex-1">{label}</span>
      {sub && <span className="text-xs text-muted-foreground">{sub}</span>}
    </button>
  );

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={e => { if (e.target === overlayRef.current) onClose(); }}
    >
      <div className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-2xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border/60">
          <div>
            <h2 className="font-semibold text-lg">Bộ lọc tìm kiếm</h2>
            {activeCount > 0 && (
              <p className="text-xs text-muted-foreground mt-0.5">{activeCount} tiêu chí đang được áp dụng</p>
            )}
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-muted transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body: two panels */}
        <div className="flex flex-1 overflow-hidden">
          {/* Left: criteria list */}
          <div className="w-44 border-r border-border/60 flex-shrink-0 py-2 overflow-y-auto">
            {CRITERIA.map(c => {
              const count = getCriteriaCount(c.id);
              return (
                <button
                  key={c.id}
                  onClick={() => setActive(c.id)}
                  className={`w-full text-left px-4 py-3 text-sm font-medium flex items-center justify-between transition-colors ${
                    active === c.id
                      ? "bg-primary/10 text-primary border-r-2 border-primary"
                      : "text-foreground hover:bg-muted"
                  }`}
                >
                  <span>{c.label}</span>
                  {count > 0 && (
                    <span className="w-5 h-5 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center flex-shrink-0">
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Right: options */}
          <div className="flex-1 overflow-y-auto p-5">

            {/* Loại xe */}
            {active === "loai_xe" && (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground mb-3">Chọn loại xe bạn muốn thuê</p>
                {radioRow(!filter.loai_xe, () => set("loai_xe", ""), "Tất cả loại xe")}
                {loaiXeList.map(lx => <Fragment key={lx}>{radioRow(filter.loai_xe === lx, () => set("loai_xe", lx), LOAI_XE_LABEL[lx] || lx)}</Fragment>)}
              </div>
            )}

            {/* Hãng xe */}
            {active === "hang_xe" && (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground mb-3">Chọn hãng xe</p>
                {radioRow(!filter.hang_xe, () => set("hang_xe", ""), "Tất cả hãng")}
                {meta.hang_xe.map(h => <Fragment key={h}>{radioRow(filter.hang_xe === h, () => set("hang_xe", h), h)}</Fragment>)}
                {meta.hang_xe.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-6">Đang tải...</p>
                )}
              </div>
            )}

            {/* Khoảng giá */}
            {active === "khoang_gia" && (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground mb-1">Chọn khoảng giá thuê / ngày</p>
                <div className="space-y-2">
                  {GIA_PRESETS.map(p => {
                    const selected = filter.gia_min === p.min && filter.gia_max === p.max;
                    return <Fragment key={p.label}>{radioRow(selected, () => { set("gia_min", selected ? "" : p.min); set("gia_max", selected ? "" : p.max); }, p.label)}</Fragment>;
                  })}
                </div>
                <div className="border-t border-border/60 pt-4">
                  <p className="text-sm font-medium mb-3">Hoặc nhập khoảng giá tùy chỉnh</p>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Giá tối thiểu (đ)</label>
                      <Input type="number" min="0" step="10000" value={filter.gia_min}
                        onChange={e => set("gia_min", e.target.value)} placeholder="VD: 50000" className="h-10 rounded-xl text-sm" />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Giá tối đa (đ)</label>
                      <Input type="number" min="0" step="10000" value={filter.gia_max}
                        onChange={e => set("gia_max", e.target.value)} placeholder="VD: 250000" className="h-10 rounded-xl text-sm" />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Đánh giá */}
            {active === "danh_gia" && (
              <div>
                <p className="text-sm text-muted-foreground mb-4">Chọn đánh giá tối thiểu</p>
                <div className="space-y-2">
                  <button onClick={() => set("danh_gia", null)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border-2 text-left text-sm transition-colors ${
                      filter.danh_gia == null ? "border-primary bg-primary/5 font-medium" : "border-border hover:border-muted-foreground"
                    }`}>
                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${filter.danh_gia == null ? "border-primary bg-primary" : "border-muted-foreground"}`}>
                      {filter.danh_gia == null && <Check className="w-2.5 h-2.5 text-primary-foreground" />}
                    </div>
                    Tất cả đánh giá
                  </button>
                  {[5, 4, 3, 2, 1].map(s => (
                    <button key={s} onClick={() => set("danh_gia", s)}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border-2 text-left text-sm transition-colors ${
                        filter.danh_gia === s ? "border-primary bg-primary/5 font-medium" : "border-border hover:border-muted-foreground"
                      }`}>
                      <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${filter.danh_gia === s ? "border-primary bg-primary" : "border-muted-foreground"}`}>
                        {filter.danh_gia === s && <Check className="w-2.5 h-2.5 text-primary-foreground" />}
                      </div>
                      <div className="flex items-center gap-1">
                        {Array.from({ length: s }).map((_, i) => (
                          <Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                        ))}
                        {Array.from({ length: 5 - s }).map((_, i) => (
                          <Star key={i} className="w-4 h-4 text-muted-foreground/30" />
                        ))}
                        <span className="ml-1 text-muted-foreground text-xs">
                          {s === 5 ? "5 sao" : `${s} sao trở lên`}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Trọng lượng */}
            {active === "trong_luong" && (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground mb-3">Lọc theo trọng lượng xe</p>
                {radioRow(!filter.trong_luong_loai, () => set("trong_luong_loai", ""), "Tất cả trọng lượng")}
                {TRONG_LUONG_OPTIONS.map(o =>
                  <Fragment key={o.id}>{radioRow(filter.trong_luong_loai === o.id, () => set("trong_luong_loai", o.id), o.label, o.desc)}</Fragment>
                )}
              </div>
            )}

            {/* Mục đích */}
            {active === "muc_dich" && (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground mb-3">Chọn mục đích sử dụng xe</p>
                {radioRow(!filter.muc_dich, () => set("muc_dich", ""), "Tất cả mục đích")}
                {MUC_DICH_OPTIONS.map(o => (
                  <button key={o.id} onClick={() => set("muc_dich", o.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border-2 text-left text-sm transition-colors ${
                      filter.muc_dich === o.id ? "border-primary bg-primary/5 text-primary font-medium" : "border-border hover:border-muted-foreground"
                    }`}>
                    <div className={`w-4 h-4 rounded-full border-2 flex-shrink-0 flex items-center justify-center ${filter.muc_dich === o.id ? "border-primary bg-primary" : "border-muted-foreground"}`}>
                      {filter.muc_dich === o.id && <Check className="w-2.5 h-2.5 text-primary-foreground" />}
                    </div>
                    <span className="text-lg mr-1">{o.icon}</span>
                    <span className="flex-1 font-medium">{o.label}</span>
                    <span className="text-xs text-muted-foreground">{o.desc}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Dung tích xi-lanh */}
            {active === "xi_lanh" && (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">Nhập khoảng dung tích xi-lanh (cc)</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Tối thiểu (cc)</label>
                    <Input type="number" min="0" step="25" value={filter.cc_min}
                      onChange={e => set("cc_min", e.target.value)} placeholder="VD: 50" className="h-10 rounded-xl text-sm" />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Tối đa (cc)</label>
                    <Input type="number" min="0" step="25" value={filter.cc_max}
                      onChange={e => set("cc_max", e.target.value)} placeholder="VD: 150" className="h-10 rounded-xl text-sm" />
                  </div>
                </div>
                {(filter.cc_min || filter.cc_max) && (
                  <div className="bg-primary/5 border border-primary/20 rounded-xl px-4 py-3 text-sm text-primary font-medium">
                    {filter.cc_min ? `${filter.cc_min} cc` : "0 cc"} – {filter.cc_max ? `${filter.cc_max} cc` : "không giới hạn"}
                  </div>
                )}
                <div className="border-t border-border/60 pt-3">
                  <p className="text-xs text-muted-foreground mb-2 font-medium">Gợi ý nhanh</p>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { label: "≤ 50cc", min: "", max: "50" },
                      { label: "50 – 100cc", min: "50", max: "100" },
                      { label: "100 – 150cc", min: "100", max: "150" },
                      { label: "150 – 250cc", min: "150", max: "250" },
                      { label: "> 250cc", min: "250", max: "" },
                    ].map(p => {
                      const active = filter.cc_min === p.min && filter.cc_max === p.max;
                      return (
                        <button key={p.label}
                          onClick={() => { set("cc_min", active ? "" : p.min); set("cc_max", active ? "" : p.max); }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${active ? "bg-primary text-primary-foreground border-primary" : "border-border hover:border-muted-foreground"}`}>
                          {p.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Thời gian thuê */}
            {active === "thoi_gian" && (
              <div className="space-y-5">
                <p className="text-sm text-muted-foreground">Chọn ngày và giờ bắt đầu / kết thúc</p>
                <div className="border border-border/60 rounded-xl p-4">
                  <h4 className="text-sm font-semibold mb-3 text-primary">Bắt đầu thuê</h4>
                  <div className="flex gap-4">
                    <div className="flex-1">
                      <MiniCalendar label="Chọn ngày" value={filter.ngay_bat_dau} onChange={d => set("ngay_bat_dau", d)} />
                    </div>
                    <div className="w-28 flex-shrink-0">
                      <TimeSelector label="Chọn giờ" gio={filter.gio_bat_dau} phut={filter.phut_bat_dau} onGio={v => set("gio_bat_dau", v)} onPhut={v => set("phut_bat_dau", v)} />
                    </div>
                  </div>
                  {filter.ngay_bat_dau && (
                    <div className="mt-2 text-xs text-muted-foreground bg-muted/40 rounded-lg px-3 py-1.5">
                      Bắt đầu: <strong>{format(filter.ngay_bat_dau, "dd/MM/yyyy")} lúc {filter.gio_bat_dau}:{filter.phut_bat_dau}</strong>
                    </div>
                  )}
                </div>
                <div className="border border-border/60 rounded-xl p-4">
                  <h4 className="text-sm font-semibold mb-3 text-primary">Kết thúc thuê</h4>
                  <div className="flex gap-4">
                    <div className="flex-1">
                      <MiniCalendar label="Chọn ngày" value={filter.ngay_ket_thuc} onChange={d => set("ngay_ket_thuc", d)} />
                    </div>
                    <div className="w-28 flex-shrink-0">
                      <TimeSelector label="Chọn giờ" gio={filter.gio_ket_thuc} phut={filter.phut_ket_thuc} onGio={v => set("gio_ket_thuc", v)} onPhut={v => set("phut_ket_thuc", v)} />
                    </div>
                  </div>
                  {filter.ngay_ket_thuc && (
                    <div className="mt-2 text-xs text-muted-foreground bg-muted/40 rounded-lg px-3 py-1.5">
                      Kết thúc: <strong>{format(filter.ngay_ket_thuc, "dd/MM/yyyy")} lúc {filter.gio_ket_thuc}:{filter.phut_ket_thuc}</strong>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-border/60 flex items-center justify-between gap-3 bg-muted/20">
          <Button variant="ghost" className="text-muted-foreground hover:text-destructive" onClick={() => setFilter(emptyFilter())}>
            Xóa bộ lọc
          </Button>
          <Button className="px-8 font-semibold" onClick={() => { onApply(filter); onClose(); }}>
            Áp dụng {activeCount > 0 ? `(${activeCount})` : ""}
          </Button>
        </div>
      </div>
    </div>
  );
}
