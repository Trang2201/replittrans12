import { useState, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

const ALL_HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const ALL_MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));

export function TimePicker24h({
  value,
  onChange,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const hourRef = useRef<HTMLDivElement>(null);
  const minRef = useRef<HTMLDivElement>(null);
  const [hh, mm] = (value || "00:00").split(":");

  useEffect(() => {
    if (!open) return;
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const hIdx = parseInt(hh, 10);
    const mIdx = parseInt(mm, 10);
    if (hourRef.current) hourRef.current.scrollTop = hIdx * 36 - 36;
    if (minRef.current) minRef.current.scrollTop = mIdx * 36 - 36;
  }, [open, hh, mm]);

  return (
    <div ref={ref} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="text-sm font-semibold tabular-nums hover:text-primary transition-colors outline-none"
      >
        {hh}:{mm}
      </button>

      {open && (
        <div
          className="absolute top-full left-1/2 -translate-x-1/2 mt-2 z-50 bg-white dark:bg-gray-900 border border-border rounded-xl shadow-xl overflow-hidden flex"
          style={{ width: 128 }}
        >
          <div className="flex-1 flex flex-col">
            <div className="text-[10px] font-semibold text-center text-muted-foreground py-1 border-b border-border">
              Giờ
            </div>
            <div ref={hourRef} className="overflow-y-auto" style={{ height: 180 }}>
              {ALL_HOURS.map(h => (
                <div
                  key={h}
                  onClick={() => onChange(`${h}:${mm}`)}
                  className={cn(
                    "h-9 flex items-center justify-center text-sm cursor-pointer select-none transition-colors",
                    h === hh
                      ? "bg-primary text-primary-foreground font-bold"
                      : "hover:bg-secondary text-foreground"
                  )}
                >
                  {h}
                </div>
              ))}
            </div>
          </div>

          <div className="w-px bg-border" />

          <div className="flex-1 flex flex-col">
            <div className="text-[10px] font-semibold text-center text-muted-foreground py-1 border-b border-border">
              Phút
            </div>
            <div ref={minRef} className="overflow-y-auto" style={{ height: 180 }}>
              {ALL_MINUTES.map(m => (
                <div
                  key={m}
                  onClick={() => { onChange(`${hh}:${m}`); setOpen(false); }}
                  className={cn(
                    "h-9 flex items-center justify-center text-sm cursor-pointer select-none transition-colors",
                    m === mm
                      ? "bg-primary text-primary-foreground font-bold"
                      : "hover:bg-secondary text-foreground"
                  )}
                >
                  {m}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface DateTimePicker24hProps {
  value: string;
  onChange: (v: string) => void;
  min?: string;
  className?: string;
}

export function DateTimePicker24h({ value, onChange, min, className }: DateTimePicker24hProps) {
  const datePart = value?.slice(0, 10) || "";
  const timePart = value?.length >= 16 ? value.slice(11, 16) : "08:00";
  const minDate = min?.slice(0, 10) || "";

  const handleDate = (d: string) => {
    if (!d) return;
    onChange(`${d}T${timePart}`);
  };

  const handleTime = (t: string) => {
    if (!datePart) return;
    onChange(`${datePart}T${t}`);
  };

  return (
    <div
      className={cn(
        "flex items-center gap-2 w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground text-sm focus-within:ring-2 focus-within:ring-primary/40",
        className
      )}
    >
      <input
        type="date"
        value={datePart}
        min={minDate}
        onChange={e => handleDate(e.target.value)}
        className="bg-transparent outline-none flex-1 min-w-0 text-sm text-foreground cursor-pointer"
      />
      <div className="w-px h-4 bg-border flex-shrink-0" />
      <TimePicker24h value={timePart} onChange={handleTime} className="flex-shrink-0" />
    </div>
  );
}
