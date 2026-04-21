import { useLocation } from "wouter";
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

const ADMIN_NOTIF_LOAI: Record<string, { label: string; colorCls: string }> = {
  don_moi:      { label: "Đơn mới",    colorCls: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300" },
  gia_han:      { label: "Gia hạn",    colorCls: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-300" },
  tin_nhan_moi: { label: "Tin nhắn",   colorCls: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300" },
  ticket_moi:   { label: "Ticket",     colorCls: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300" },
  hop_dong_ky:  { label: "Hợp đồng",  colorCls: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300" },
  dat_coc:      { label: "Đặt cọc",   colorCls: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300" },
  giay_to_moi:  { label: "Giấy tờ",   colorCls: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300" },
  danh_gia_moi: { label: "Đánh giá",  colorCls: "bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-300" },
};

function getNotifLink(n: any): string | null {
  switch (n.loai) {
    case "don_moi":
    case "gia_han":
    case "hop_dong_ky":
    case "dat_coc":
      if (n.id_don) return `/admin/orders/${n.id_don}`;
      break;
    case "danh_gia_moi":
      if (n.id_lien_ket) return `/admin/danh-gia?review=${n.id_lien_ket}`;
      return `/admin/danh-gia`;
    case "ticket_moi":
      if (n.id_lien_ket) return `/admin/ticket?id=${n.id_lien_ket}`;
      return `/admin/ticket`;
    case "tin_nhan_moi":
      return `/admin/tin-nhan`;
    case "giay_to_moi":
      return `/admin/giay-to`;
  }
  return null;
}

export function ThongBaoPanel() {
  const [filterLoai, setFilterLoai] = useState("all");
  const [page, setPage] = useState(1);
  const [, setLocation] = useLocation();
  const url = `${API}/thongbaoadmin?limit=20&page=${page}${filterLoai !== "all" ? `&loai=${filterLoai}` : ""}`;
  const { data, refresh } = useFetch<any>(url, [page, filterLoai]);
  const notifs: any[] = data?.data || [];
  const total: number = data?.total || 0;
  const chuaDoc: number = data?.chua_doc ?? 0;

  const handleNotifClick = async (n: any) => {
    if (!n.da_doc) {
      await authFetch(`${API}/thongbaoadmin/${n.id_thongbao_admin}/doc`, "PUT");
      refresh();
      window.dispatchEvent(new Event("admin-notif-read"));
    }
    const link = getNotifLink(n);
    if (link) setLocation(link);
  };

  const markAllRead = async () => {
    await authFetch(`${API}/thongbaoadmin/doc-tat-ca`, "PUT");
    refresh();
    window.dispatchEvent(new Event("admin-notif-read"));
  };

  const loaiOptions = [
    { value: "all", label: "Tất cả" },
    { value: "don_moi", label: "Đơn mới" },
    { value: "gia_han", label: "Gia hạn" },
    { value: "tin_nhan_moi", label: "Tin nhắn" },
    { value: "ticket_moi", label: "Ticket" },
    { value: "hop_dong_ky", label: "Hợp đồng" },
    { value: "dat_coc", label: "Đặt cọc" },
    { value: "giay_to_moi", label: "Giấy tờ" },
    { value: "danh_gia_moi", label: "Đánh giá" },
  ];

  return (
    <div>
      <SectionHeader title="Thông Báo Nội Bộ" action={
        <div className="flex items-center gap-2">
          {chuaDoc > 0 && (
            <button onClick={markAllRead} className="px-3 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-1.5">
              <Check className="w-3 h-3" />
              Đánh dấu tất cả đã đọc ({chuaDoc})
            </button>
          )}
          <button onClick={refresh} className="p-1.5 rounded-lg border border-gray-200 dark:border-gray-600 text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-700">
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      } />
      <div className="flex gap-2 flex-wrap mb-4">
        {loaiOptions.map(o => (
          <button key={o.value} onClick={() => { setFilterLoai(o.value); setPage(1); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${filterLoai === o.value ? "bg-primary text-black border-primary" : "border-gray-200 dark:border-gray-600 text-gray-500 dark:text-gray-400 hover:border-primary hover:text-primary"}`}>
            {o.label}
          </button>
        ))}
      </div>
      <div className="space-y-2">
        {notifs.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            <Bell className="w-10 h-10 mx-auto mb-2 opacity-20" />
            <p className="text-sm">Không có thông báo nào</p>
          </div>
        )}
        {notifs.map(n => {
          const info = ADMIN_NOTIF_LOAI[n.loai] || { label: n.loai, colorCls: "bg-gray-100 text-gray-700" };
          const hasLink = !!getNotifLink(n);
          return (
            <div key={n.id_thongbao_admin} onClick={() => handleNotifClick(n)}
              className={`flex gap-3 items-start rounded-xl p-4 border transition-all cursor-pointer ${n.da_doc ? "bg-white dark:bg-gray-800 border-gray-100 dark:border-gray-700 opacity-60 hover:opacity-80" : "bg-blue-50/40 dark:bg-blue-900/10 border-blue-100 dark:border-blue-800/30 hover:bg-blue-50 dark:hover:bg-blue-900/20"}`}>
              <div className="flex-shrink-0 mt-0.5">
                {!n.da_doc && <span className="block w-2 h-2 rounded-full bg-blue-500" />}
                {n.da_doc && <span className="block w-2 h-2 rounded-full bg-gray-200 dark:bg-gray-600" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <span className={`px-2 py-0.5 rounded-md text-xs font-medium flex-shrink-0 ${info.colorCls}`}>{info.label}</span>
                  <span className="text-xs font-semibold text-gray-800 dark:text-gray-200">{n.tieu_de}</span>
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-400">{n.noi_dung}</p>
                <p className="text-xs text-gray-400 mt-1">{fmtTime(n.thoi_gian)} · {fmtDate(n.thoi_gian)}</p>
              </div>
              {hasLink && (
                <div className="flex-shrink-0 self-center ml-1">
                  <ArrowRight className="w-3.5 h-3.5 text-gray-400 group-hover:text-primary" />
                </div>
              )}
            </div>
          );
        })}
      </div>
      {total > 20 && (
        <div className="flex items-center justify-center gap-2 mt-4">
          <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="px-3 py-1.5 text-xs rounded-lg border disabled:opacity-40">← Trước</button>
          <span className="text-xs text-gray-400">{page} / {Math.ceil(total / 20)}</span>
          <button disabled={page >= Math.ceil(total / 20)} onClick={() => setPage(p => p + 1)} className="px-3 py-1.5 text-xs rounded-lg border disabled:opacity-40">Sau →</button>
        </div>
      )}
    </div>
  );
}

// ===== WELCOME POPUP =====
