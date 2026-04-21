import { useState, useCallback } from "react";
import {
  format, startOfMonth, endOfMonth, eachDayOfInterval,
  isSameDay, isBefore, isAfter, addMonths, subMonths,
  getDay, startOfDay, endOfDay, addDays, addHours, isToday,
  parseISO, isWithinInterval,
} from "date-fns";
import { CalendarDays, ChevronLeft, ChevronRight, Loader2, Info } from "lucide-react";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

export type BlockedRange = { start: string; end: string };

export function isDateFullyBlocked(date: Date, blocked: BlockedRange[]): boolean {
  const dayStart = startOfDay(date);
  const dayEnd = startOfDay(addDays(date, 1));
  return blocked.some(range => {
    const s = parseISO(range.start);
    const e = parseISO(range.end);
    return !isAfter(s, dayStart) && !isBefore(e, dayEnd);
  });
}

export function isDatePartiallyBlocked(date: Date, blocked: BlockedRange[]): boolean {
  if (isDateFullyBlocked(date, blocked)) return false;
  const dayStart = startOfDay(date);
  const dayEnd = endOfDay(date);
  return blocked.some(range => {
    const s = parseISO(range.start);
    const e = parseISO(range.end);
    return isBefore(s, dayEnd) && isAfter(e, dayStart);
  });
}

export function doesAnyRangeStartOnDay(date: Date, blocked: BlockedRange[]): boolean {
  return blocked.some(range => isSameDay(parseISO(range.start), date));
}

// Ngày mà xe đang còn bị thuê carry-over từ hôm trước vào (range bắt đầu trước 00:00 của ngày, kết thúc sau 00:00) → không được chọn làm start
export function doesAnyRangeCarryOverIntoDay(date: Date, blocked: BlockedRange[]): boolean {
  const dayStart = startOfDay(date);
  return blocked.some(range => {
    const s = parseISO(range.start);
    const e = parseISO(range.end);
    return isBefore(s, dayStart) && isAfter(e, dayStart);
  });
}

export function rangeOverlapsBlocked(start: Date, end: Date, blocked: BlockedRange[]): boolean {
  const interiorStart = addDays(startOfDay(start), 1);
  const interiorEnd = addDays(startOfDay(end), -1);
  if (isAfter(interiorStart, interiorEnd)) return false;
  return eachDayOfInterval({ start: interiorStart, end: interiorEnd })
    .some(d => isDateFullyBlocked(d, blocked));
}

export function datetimeConflicts(startDT: Date, endDT: Date, blocked: BlockedRange[]): BlockedRange | null {
  for (const range of blocked) {
    const s = parseISO(range.start);
    const e = parseISO(range.end);
    if (isBefore(startDT, e) && isAfter(endDT, s)) return range;
  }
  return null;
}

interface BookingCalendarProps {
  blocked: BlockedRange[];
  loading?: boolean;
  selectedStart: Date | null;
  selectedEnd: Date | null;
  onRangeSelect: (start: Date, end: Date) => void;
  conflictStart?: Date | null;
  conflictEnd?: Date | null;
  compact?: boolean;
}

export function BookingCalendar({
  blocked,
  loading = false,
  selectedStart,
  selectedEnd,
  onRangeSelect,
  conflictStart,
  conflictEnd,
  compact = false,
}: BookingCalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(() => startOfMonth(new Date()));
  const [hoverDate, setHoverDate] = useState<Date | null>(null);
  const [pickingStart, setPickingStart] = useState(true);
  const [internalStart, setInternalStart] = useState<Date | null>(selectedStart ?? null);
  const [internalEnd, setInternalEnd] = useState<Date | null>(selectedEnd ?? null);
  const [tooltip, setTooltip] = useState<{ date: Date; x: number; y: number } | null>(null);

  const days = eachDayOfInterval({ start: startOfMonth(currentMonth), end: endOfMonth(currentMonth) });
  const startPad = getDay(startOfMonth(currentMonth));

  const bufferedBlocked = blocked.map(r => ({
    start: r.start,
    end: addHours(parseISO(r.end), 2).toISOString(),
  }));

  const handleDayClick = useCallback((day: Date) => {
    const today = startOfDay(new Date());
    if (isBefore(day, today)) return;
    // Block nếu ngày bị blocked cứng (fully blocked hoặc có booking bắt đầu ngay ngày này)
    if (isDateFullyBlocked(day, bufferedBlocked)) return;
    if (doesAnyRangeStartOnDay(day, blocked)) return;

    if (pickingStart || !internalStart) {
      setInternalStart(day);
      setInternalEnd(null);
      setPickingStart(false);
    } else {
      // Nếu click trước start: reset start
      if (isBefore(day, internalStart!)) {
        setInternalStart(day);
        setInternalEnd(null);
        setPickingStart(false);
        return;
      }
      // Nếu range nội tâm đi qua ngày bị block: reset start
      if (rangeOverlapsBlocked(internalStart!, day, bufferedBlocked)) {
        setInternalStart(day);
        setInternalEnd(null);
        setPickingStart(false);
        return;
      }
      // Same-day click: giữ pickingStart=false (không reset) để user thấy ngày đã chọn
      const sameDay = isSameDay(day, internalStart!);
      setInternalEnd(day);
      setPickingStart(sameDay ? false : true);
      onRangeSelect(internalStart!, day);
    }
  }, [pickingStart, internalStart, blocked, bufferedBlocked, onRangeSelect]);

  const getPreviewEnd = useCallback(() => {
    if (!internalStart || internalEnd || !hoverDate) return null;
    if (isBefore(hoverDate, internalStart)) return null;
    // Không preview đến ngày bị hard-blocked (fully hoặc start-blocked)
    if (isDateFullyBlocked(hoverDate, bufferedBlocked)) return null;
    if (doesAnyRangeStartOnDay(hoverDate, blocked)) return null;
    if (rangeOverlapsBlocked(internalStart, hoverDate, bufferedBlocked)) return null;
    return hoverDate;
  }, [internalStart, internalEnd, hoverDate, blocked, bufferedBlocked]);

  const previewEnd = getPreviewEnd();

  const getDayState = useCallback((day: Date) => {
    const today = startOfDay(new Date());
    const isPast = isBefore(day, today);
    const isFullBlocked = isDateFullyBlocked(day, bufferedBlocked);
    const isPartialBlocked = isDatePartiallyBlocked(day, bufferedBlocked);
    const isStartBlockedDay = doesAnyRangeStartOnDay(day, blocked);
    // Ngày mà rental từ hôm trước carry over vào (xe vẫn đang được thuê lúc đầu ngày)
    const isCarryOver = doesAnyRangeCarryOverIntoDay(day, bufferedBlocked);
    const isStart = internalStart != null && isSameDay(day, internalStart);
    const isEnd = internalEnd != null && isSameDay(day, internalEnd);
    const isPreviewEnd = previewEnd != null && isSameDay(day, previewEnd);

    let isInRange = false;
    let isInPreview = false;
    if (internalStart && internalEnd) {
      isInRange = isWithinInterval(day, { start: internalStart, end: internalEnd });
    }
    if (internalStart && previewEnd && !internalEnd) {
      isInPreview = isWithinInterval(day, { start: internalStart, end: previewEnd });
    }

    return { isPast, isFullBlocked, isPartialBlocked, isStartBlockedDay, isCarryOver, isStart, isEnd, isInRange, isInPreview, isPreviewEnd, isToday: isToday(day) };
  }, [blocked, bufferedBlocked, internalStart, internalEnd, previewEnd]);

  // Dùng bufferedBlocked để cảnh báo kể cả khi chọn giờ nằm trong 2h buffer sau khi trả xe
  const timeConflict = conflictStart && conflictEnd
    ? datetimeConflicts(conflictStart, conflictEnd, bufferedBlocked)
    : null;

  return (
    <div className={cn("bg-card border border-border rounded-2xl shadow-sm", compact ? "p-4" : "p-6")}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <CalendarDays className={cn("text-primary", compact ? "w-4 h-4" : "w-5 h-5")} />
          <h3 className={cn("font-semibold", compact ? "text-base" : "text-lg")}>Lịch đặt xe</h3>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setCurrentMonth(m => subMonths(m, 1))}
            className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-secondary transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-medium w-28 text-center">
            {format(currentMonth, "MM/yyyy")}
          </span>
          <button
            onClick={() => setCurrentMonth(m => addMonths(m, 1))}
            className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-secondary transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-48">
          <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-7 mb-1">
            {WEEKDAYS.map(d => (
              <div key={d} className="text-center text-xs font-semibold text-muted-foreground py-1.5">{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-y-1 relative">
            {Array.from({ length: startPad }).map((_, i) => <div key={`pad-${i}`} />)}

            {days.map(day => {
              const {
                isPast, isFullBlocked, isPartialBlocked, isStartBlockedDay, isCarryOver,
                isStart, isEnd, isInRange, isInPreview, isPreviewEnd, isToday: today,
              } = getDayState(day);
              const isSelected = isStart || isEnd;
              const isRangeEdge = isStart || isEnd || isPreviewEnd;
              const inHighlight = isInRange || isInPreview;
              const isHardBlocked = isFullBlocked || isStartBlockedDay;
              const isDisabled = isPast || isHardBlocked;

              return (
                <div key={day.toISOString()} className="relative flex items-center justify-center">
                  {inHighlight && !isRangeEdge && (
                    <div className="absolute inset-y-0 inset-x-0 bg-amber-100 dark:bg-amber-900/30" />
                  )}
                  {isStart && (inHighlight || isInPreview) && (
                    <div className="absolute inset-y-0 right-0 left-1/2 bg-amber-100 dark:bg-amber-900/30" />
                  )}
                  {(isEnd || isPreviewEnd) && (
                    <div className="absolute inset-y-0 left-0 right-1/2 bg-amber-100 dark:bg-amber-900/30" />
                  )}
                  {inHighlight && !isStart && !isEnd && !isPreviewEnd && (
                    <div className="absolute inset-y-0 inset-x-0 bg-amber-100 dark:bg-amber-900/30" />
                  )}

                  <button
                    disabled={isDisabled}
                    onClick={() => handleDayClick(startOfDay(day))}
                    onMouseEnter={(e) => {
                      setHoverDate(startOfDay(day));
                      if ((isFullBlocked || isStartBlockedDay) && !isPast) {
                        setTooltip({ date: day, x: e.clientX, y: e.clientY });
                      } else if (isPartialBlocked && !isPast) {
                        setTooltip({ date: day, x: e.clientX, y: e.clientY });
                      }
                    }}
                    onMouseLeave={() => { setHoverDate(null); setTooltip(null); }}
                    className={cn(
                      "relative z-10 w-8 h-8 rounded-full text-sm font-medium transition-all select-none overflow-hidden",
                      isDisabled && "cursor-not-allowed opacity-40",
                      // Selected/preview styles — chỉ áp dụng khi KHÔNG bị hard-blocked
                      isSelected && !isHardBlocked && "bg-amber-500 text-white shadow-md shadow-amber-200 dark:shadow-amber-900",
                      isPreviewEnd && !isEnd && !isHardBlocked && "bg-amber-300 dark:bg-amber-700 text-foreground",
                      isPartialBlocked && !isHardBlocked && !isSelected && !isPast && "text-orange-700 dark:text-orange-400",
                      !isDisabled && !isSelected && "hover:bg-amber-200 dark:hover:bg-amber-800/50",
                      today && !isSelected && !isHardBlocked && "ring-2 ring-primary ring-offset-1",
                      // Hard-blocked styles cuối cùng — luôn override tất cả styles trên
                      isHardBlocked && "bg-zinc-200 dark:bg-zinc-700 text-zinc-400 dark:text-zinc-500 opacity-100 cursor-not-allowed",
                    )}
                  >
                    {isPartialBlocked && !isHardBlocked && !isSelected && !isPast && (
                      <span
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          background: "repeating-linear-gradient(135deg, transparent, transparent 3px, rgba(251,146,60,0.25) 3px, rgba(251,146,60,0.25) 6px)"
                        }}
                      />
                    )}
                    <span className="relative">{format(day, "d")}</span>
                  </button>
                </div>
              );
            })}
          </div>

          {tooltip && (
            <div
              className="fixed z-50 pointer-events-none bg-popover text-popover-foreground text-xs px-2.5 py-1.5 rounded-lg shadow-lg border border-border -translate-x-1/2 -translate-y-full -mt-2"
              style={{ left: tooltip.x, top: tooltip.y - 8 }}
            >
              {isDateFullyBlocked(tooltip.date, bufferedBlocked) || doesAnyRangeStartOnDay(tooltip.date, blocked) || doesAnyRangeCarryOverIntoDay(tooltip.date, bufferedBlocked)
                ? "Xe đã được đặt — không thể chọn ngày này"
                : "Xe bận một phần — kiểm tra giờ"}
            </div>
          )}

          {timeConflict && (() => {
            // timeConflict lấy từ bufferedBlocked nên .end đã cộng sẵn 2h buffer
            // .start của range gốc (blocked) để hiển thị ngày thuê thực
            const origRange = blocked.find(r => {
              const buffEnd = addHours(parseISO(r.end), 2);
              return Math.abs(buffEnd.getTime() - parseISO(timeConflict.end).getTime()) < 1000;
            });
            const displayStart = origRange ? parseISO(origRange.start) : parseISO(timeConflict.start);
            const displayEnd = origRange ? parseISO(origRange.end) : addHours(parseISO(timeConflict.end), -2);
            const earliest = parseISO(timeConflict.end); // đã buffer +2h sẵn
            return (
              <div className="mt-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-xl px-3 py-2.5 text-xs text-red-700 dark:text-red-400 space-y-1">
                <div className="flex items-center gap-1.5 font-semibold">
                  <Info className="w-3.5 h-3.5 flex-shrink-0" />
                  Trùng lịch đặt xe!
                </div>
                <p>Xe đã đặt từ <span className="font-medium">{format(displayStart, "dd/MM/yyyy HH:mm")}</span> đến <span className="font-medium">{format(displayEnd, "dd/MM/yyyy HH:mm")}</span>.</p>
                <p>Vui lòng chọn từ <span className="font-semibold text-red-800 dark:text-red-300">{format(earliest, "HH:mm 'ngày' dd/MM/yyyy")}</span> trở đi (sau 2h kiểm tra xe).</p>
              </div>
            );
          })()}

          <div className="mt-3 pt-3 border-t border-border/60 flex flex-wrap gap-3 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <div className="w-3.5 h-3.5 rounded-full bg-zinc-200 dark:bg-zinc-700" />
              <span>Đã đặt cả ngày</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3.5 h-3.5 rounded-full overflow-hidden border border-orange-300"
                style={{ background: "repeating-linear-gradient(135deg, white 0px, white 3px, rgba(251,146,60,0.35) 3px, rgba(251,146,60,0.35) 6px)" }} />
              <span>Bận một phần</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3.5 h-3.5 rounded-full bg-amber-500" />
              <span>Đang chọn</span>
            </div>
          </div>

          {internalStart && !internalEnd && (
            <p className="mt-2 text-xs text-amber-600 dark:text-amber-400 text-center">
              Đã chọn ngày nhận — bấm ngày trả để xác nhận
            </p>
          )}
          {internalStart && internalEnd && (
            <button
              onClick={() => { setInternalStart(null); setInternalEnd(null); setPickingStart(true); }}
              className="mt-2 w-full text-xs text-muted-foreground hover:text-foreground underline transition-colors"
            >
              Xóa lựa chọn
            </button>
          )}
        </>
      )}
    </div>
  );
}
