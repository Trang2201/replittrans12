import { cn } from "@/lib/utils";

const statusMap: Record<string, { label: string; color: string; dot: string }> = {
  san_sang:        { label: "Sẵn sàng",        color: "bg-white text-emerald-600 border-emerald-300", dot: "bg-emerald-500" },
  da_dat:          { label: "Đã đặt",           color: "bg-blue-500/15 text-blue-400 border-blue-500/30",         dot: "bg-blue-400" },
  dang_su_dung:    { label: "Đang sử dụng",     color: "bg-amber-500/15 text-amber-400 border-amber-500/30",      dot: "bg-amber-400" },
  dang_bao_tri:    { label: "Đang bảo trì",     color: "bg-white text-red-600 border-red-300",                   dot: "bg-red-500" },
  ngung_hoat_dong: { label: "Ngừng hoạt động",  color: "bg-zinc-500/15 text-zinc-400 border-zinc-500/30",         dot: "bg-zinc-400" },

  cho_xac_nhan:    { label: "Chờ xác nhận",     color: "bg-amber-500/15 text-amber-400 border-amber-500/30",      dot: "bg-amber-400" },
  cho_ky_hop_dong: { label: "Chờ ký hợp đồng",        color: "bg-purple-500/15 text-purple-400 border-purple-500/30",   dot: "bg-purple-400" },
  cho_nhan_xe:     { label: "Chờ nhận xe",       color: "bg-sky-500/15 text-sky-500 border-sky-500/30",            dot: "bg-sky-500" },
  dang_thue:       { label: "Đang thuê",         color: "bg-white text-indigo-600 border-indigo-300",             dot: "bg-indigo-500" },
  khong_kha_dung:  { label: "Không khả dụng",   color: "bg-red-500/15 text-red-400 border-red-500/30",            dot: "bg-red-400" },
  hoan_tat:        { label: "Hoàn tất",          color: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30", dot: "bg-emerald-400" },
  huy:             { label: "Đã hủy",            color: "bg-zinc-500/15 text-zinc-400 border-zinc-500/30",         dot: "bg-zinc-400" },

  default:         { label: "Không rõ",          color: "bg-zinc-500/15 text-zinc-400 border-zinc-500/30",         dot: "bg-zinc-400" },
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const config = statusMap[status] || { label: status, ...statusMap.default };

  return (
    <span className={cn(
      "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border backdrop-blur-sm",
      config.color,
      className
    )}>
      <span className={cn("w-1.5 h-1.5 rounded-full flex-shrink-0", config.dot)} />
      {config.label}
    </span>
  );
}
