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
  SharedDateRangePicker,
} from "./shared";

function StarDisplay({ count, max = 5, size = "sm" }: { count: number; max?: number; size?: "sm" | "md" }) {
  const s = size === "md" ? "w-4 h-4" : "w-3 h-3";
  return (
    <span className="flex items-center gap-0.5">
      {Array.from({ length: max }, (_, i) => (
        <Star key={i} className={`${s} ${i < count ? "fill-yellow-400 text-yellow-400" : "fill-gray-200 text-gray-200 dark:fill-gray-600 dark:text-gray-600"}`} />
      ))}
    </span>
  );
}

function DanhGiaDetail({ id, onClose, onDeleted }: { id: number; onClose: () => void; onDeleted: () => void }) {
  const { data: dg, loading, refresh } = useFetch<any>(`${API}/danhgia/${id}`);
  const [replyText, setReplyText] = useState("");
  const [editMode, setEditMode] = useState(false);
  const [editText, setEditText] = useState("");
  const [saving, setSaving] = useState(false);
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (dg?.phan_hoi) { setReplyText(dg.phan_hoi); }
  }, [dg]);

  const handleSubmitReply = async () => {
    if (!replyText.trim()) return;
    setSaving(true);
    await authFetch(`${API}/danhgia/${id}/phan-hoi`, "PUT", { phan_hoi: replyText.trim() });
    setSaving(false);
    refresh();
  };

  const handleSaveEdit = async () => {
    if (!editText.trim()) return;
    setSaving(true);
    await authFetch(`${API}/danhgia/${id}/phan-hoi`, "PUT", { phan_hoi: editText.trim() });
    setSaving(false);
    setEditMode(false);
    refresh();
  };

  const handleDeleteReply = async () => {
    if (!window.confirm("Xác nhận xóa phản hồi này?")) return;
    await authFetch(`${API}/danhgia/${id}/phan-hoi`, "DELETE");
    refresh();
  };

  const handleDeleteReview = async () => {
    if (!window.confirm("Xác nhận xóa đánh giá này? Hành động không thể hoàn tác.")) return;
    await authFetch(`${API}/danhgia/${id}`, "DELETE");
    onDeleted();
  };

  if (loading || !dg) return (
    <div className="flex items-center justify-center py-20">
      <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500">
          <ChevronLeft className="w-4 h-4" />
        </button>
        <h3 className="font-semibold text-gray-900 dark:text-white text-sm">
          Chi tiết đánh giá — <span className="text-primary">{`DG${String(dg.id_danhgia).padStart(5, "0")}`}</span>
        </h3>
        <div className="ml-auto">
          <Btn variant="danger" size="sm" onClick={handleDeleteReview}>
            <Trash2 className="w-3 h-3" />Xóa đánh giá
          </Btn>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 space-y-3">
          <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wide">Thông tin đánh giá</h4>
          <div className="flex items-center gap-2">
            <StarDisplay count={dg.so_sao} size="md" />
            <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">{dg.so_sao}/5 sao</span>
          </div>
          {dg.noi_dung && <p className="text-sm text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3 leading-relaxed">{dg.noi_dung}</p>}
          {!dg.noi_dung && <p className="text-sm text-gray-400 italic">Không có nội dung</p>}
          {dg.hinh_anh && (
            <div>
              <p className="text-xs text-gray-400 mb-1.5">Hình ảnh đính kèm:</p>
              <img src={dg.hinh_anh} alt="Đánh giá" className="rounded-lg max-h-48 object-cover border border-gray-200 dark:border-gray-600" />
            </div>
          )}
          <p className="text-xs text-gray-400">Ngày đánh giá: {dg.thoi_gian_tao ? new Date(dg.thoi_gian_tao).toLocaleString("vi-VN", { hour12: false }) : "—"}</p>
        </div>

        <div className="space-y-3">
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 space-y-2">
            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wide">Khách hàng</h4>
            {dg.khach ? (
              <>
                <p className="text-sm font-semibold text-gray-900 dark:text-white">{dg.khach.ten}</p>
                {dg.khach.sdt && <p className="text-xs text-gray-500 flex items-center gap-1"><Phone className="w-3 h-3" />{dg.khach.sdt}</p>}
                {dg.khach.email && <p className="text-xs text-gray-500 flex items-center gap-1"><Mail className="w-3 h-3" />{dg.khach.email}</p>}
              </>
            ) : <p className="text-sm text-gray-400">—</p>}
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 space-y-2">
            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wide">Đơn thuê</h4>
            {dg.don ? (
              <>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-gray-900 dark:text-white">{`DH${String(dg.don.id_don).padStart(5, "0")}`}</span>
                  <button
                    onClick={() => setLocation(`/admin/orders/${dg.don.id_don}`)}
                    className="text-xs text-primary hover:underline flex items-center gap-0.5"
                  >
                    <Eye className="w-3 h-3" />Xem đơn
                  </button>
                </div>
              </>
            ) : <p className="text-sm text-gray-400">—</p>}
          </div>

          {dg.xe && dg.xe.length > 0 && (
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 space-y-2">
              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wide">Xe thuê</h4>
              {dg.xe.map((x: any) => (
                <div key={x.id_xe} className="flex items-center gap-2 text-sm">
                  <Bike className="w-3.5 h-3.5 text-gray-400" />
                  <span className="font-medium text-gray-800 dark:text-gray-200">{x.ten_xe}</span>
                  <span className="text-xs text-gray-400 bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded">{x.bien_so}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
        <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-3">Phản hồi của admin</h4>
        {!dg.phan_hoi && !editMode && (
          <div className="space-y-2">
            <textarea
              rows={3}
              value={replyText}
              onChange={e => setReplyText(e.target.value)}
              placeholder="Nhập phản hồi đánh giá của khách hàng..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700/50 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none"
            />
            <div className="flex justify-end">
              <Btn onClick={handleSubmitReply} disabled={saving || !replyText.trim()}>
                <Send className="w-3 h-3" />{saving ? "Đang gửi..." : "Gửi phản hồi"}
              </Btn>
            </div>
          </div>
        )}
        {dg.phan_hoi && !editMode && (
          <div className="space-y-2">
            <div className="text-sm text-gray-700 dark:text-gray-300 bg-primary/5 border border-primary/20 rounded-lg p-3 leading-relaxed whitespace-pre-wrap">{dg.phan_hoi}</div>
            {dg.thoi_gian_phan_hoi && <p className="text-xs text-gray-400">Phản hồi lúc: {new Date(dg.thoi_gian_phan_hoi).toLocaleString("vi-VN", { hour12: false })}</p>}
            <div className="flex gap-2 justify-end">
              <Btn variant="ghost" onClick={() => { setEditMode(true); setEditText(dg.phan_hoi); }}>
                <Pencil className="w-3 h-3" />Chỉnh sửa
              </Btn>
              <Btn variant="danger" onClick={handleDeleteReply}>
                <Trash2 className="w-3 h-3" />Xóa phản hồi
              </Btn>
            </div>
          </div>
        )}
        {editMode && (
          <div className="space-y-2">
            <textarea
              rows={3}
              value={editText}
              onChange={e => setEditText(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700/50 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none"
            />
            <div className="flex gap-2 justify-end">
              <Btn variant="ghost" onClick={() => setEditMode(false)}>Hủy</Btn>
              <Btn onClick={handleSaveEdit} disabled={saving || !editText.trim()}>
                <Save className="w-3 h-3" />{saving ? "Đang lưu..." : "Lưu"}
              </Btn>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function DanhGiaListTab({ onSelect }: { onSelect: (id: number) => void }) {
  const [filterStar, setFilterStar] = useState<number | null>(null);
  const [filterHinhAnh, setFilterHinhAnh] = useState(false);
  const [filterChuaPhanHoi, setFilterChuaPhanHoi] = useState(false);
  const [tuNgay, setTuNgay] = useState("");
  const [denNgay, setDenNgay] = useState("");
  const [quickLabel, setQuickLabel] = useState("Lọc theo ngày");
  const [page, setPage] = useState(1);
  const LIMIT = 15;

  const buildUrl = () => {
    let url = `${API}/danhgia?`;
    if (filterStar !== null) url += `&so_sao=${filterStar}`;
    if (filterHinhAnh) url += `&co_hinh_anh=1`;
    if (filterChuaPhanHoi) url += `&chua_phan_hoi=1`;
    if (tuNgay) url += `&tu_ngay=${tuNgay}`;
    if (denNgay) url += `&den_ngay=${denNgay}`;
    return url;
  };

  const { data, loading, refresh } = useFetch<any>(buildUrl(), [filterStar, filterHinhAnh, filterChuaPhanHoi, tuNgay, denNgay]);
  const allRows: any[] = data?.data || [];
  const total = allRows.length;
  const rows = allRows.slice((page - 1) * LIMIT, page * LIMIT);
  const totalPages = Math.max(1, Math.ceil(total / LIMIT));

  const hasFilter = filterStar !== null || filterHinhAnh || filterChuaPhanHoi || tuNgay || denNgay;

  const clearFilters = () => {
    setFilterStar(null); setFilterHinhAnh(false); setFilterChuaPhanHoi(false);
    setTuNgay(""); setDenNgay(""); setQuickLabel("Lọc theo ngày"); setPage(1);
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-4">
        <div className="flex items-center gap-1 flex-wrap">
          <span className="text-xs text-gray-500 font-medium mr-1">Số sao:</span>
          {([null, 5, 4, 3, 2, 1] as (number | null)[]).map(s => (
            <button key={s ?? "all"} onClick={() => { setFilterStar(s); setPage(1); }}
              className={`flex items-center gap-1 px-2.5 py-1 text-xs rounded-full border transition-colors
                ${filterStar === s
                  ? "border-primary bg-primary/10 text-primary font-semibold"
                  : "border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:border-primary/60 bg-white dark:bg-gray-700"}`}>
              {s === null ? "Tất cả" : <><Star className="w-2.5 h-2.5 fill-yellow-400 text-yellow-400" />{s}</>}
            </button>
          ))}
        </div>

        <button onClick={() => { setFilterHinhAnh(p => !p); setPage(1); }}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border transition-colors
            ${filterHinhAnh ? "border-primary bg-primary/10 text-primary font-semibold" : "border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-400"}`}>
          <Image className="w-3 h-3" />Có hình ảnh
        </button>

        <button onClick={() => { setFilterChuaPhanHoi(p => !p); setPage(1); }}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border transition-colors
            ${filterChuaPhanHoi ? "border-orange-400 bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400 font-semibold" : "border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-400"}`}>
          <Bell className="w-3 h-3" />Chưa phản hồi
        </button>

        <SharedDateRangePicker
          tuNgay={tuNgay} denNgay={denNgay} quickLabel={quickLabel}
          onQuickChange={(label, tu, den) => { setQuickLabel(label); setTuNgay(tu); setDenNgay(den); setPage(1); }}
          onCustomChange={(tu, den) => { setQuickLabel("Tùy chỉnh"); setTuNgay(tu); setDenNgay(den); setPage(1); }}
        />

        {hasFilter && (
          <Btn variant="ghost" size="sm" onClick={clearFilters}><X className="w-3 h-3" />Xóa lọc</Btn>
        )}
        <div className="ml-auto">
          <Btn variant="ghost" onClick={refresh}><RefreshCw className="w-3 h-3" /></Btn>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : rows.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <Star className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">Không có đánh giá nào</p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto mt-2 px-2 -mx-2">
            <div className="min-w-[640px] space-y-1.5">
              <div className="grid grid-cols-[90px_110px_2fr_100px_2fr] gap-x-4 items-center px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-900">
                {["Mã ĐG", "Mã đơn thuê", "Tên khách hàng", "Số sao", "Nội dung"].map((h, i) => (
                  <span key={i} className="text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wide whitespace-nowrap">{h}</span>
                ))}
              </div>
              {rows.map((r: any) => (
                <div key={r.id_danhgia} onClick={() => onSelect(r.id_danhgia)}
                  className="grid grid-cols-[90px_110px_2fr_100px_2fr] gap-x-4 items-center px-4 py-3 rounded-xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 cursor-pointer transition-all duration-200 hover:border-[#E4EC04] hover:shadow-[0_0_14px_5px_rgba(228,236,4,0.2)] dark:hover:shadow-[0_0_14px_5px_rgba(228,236,4,0.13)]">
                  <span className="text-xs font-bold text-primary whitespace-nowrap">{`DG${String(r.id_danhgia).padStart(5, "0")}`}</span>
                  <span className="text-xs font-semibold text-gray-600 dark:text-gray-300 whitespace-nowrap">{`DH${String(r.id_don).padStart(5, "0")}`}</span>
                  <span className="font-medium text-gray-900 dark:text-white text-sm truncate">{r.ten_khach || "—"}</span>
                  <StarDisplay count={r.so_sao} />
                  <span className="text-xs text-gray-600 dark:text-gray-400 truncate">{r.noi_dung || <span className="italic text-gray-300">—</span>}</span>
                </div>
              ))}
            </div>
          </div>
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-3">
              <span className="text-xs text-gray-400">{total} đánh giá</span>
              <div className="flex items-center gap-1">
                <Btn variant="ghost" size="sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}><ChevronLeft className="w-3 h-3" /></Btn>
                <span className="text-xs px-2">{page}/{totalPages}</span>
                <Btn variant="ghost" size="sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}><ChevronRight className="w-3 h-3" /></Btn>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

type ChatMessage = { role: "user" | "assistant"; content: string; streaming?: boolean };

async function streamSSE(
  url: string,
  body: object,
  onChunk: (text: string) => void,
  onDone: () => void,
  onError: (msg: string) => void,
) {
  const token = localStorage.getItem("token") || "";
  let resp: Response;
  try {
    resp = await fetch(url, {
      method: "POST",
      headers: { "Authorization": `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    onError("Lỗi kết nối mạng."); return;
  }
  if (!resp.ok || !resp.body) { onError("Lỗi khi kết nối AI."); return; }
  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const lines = buf.split("\n");
    buf = lines.pop() || "";
    for (const line of lines) {
      if (!line.startsWith("data: ")) continue;
      try {
        const evt = JSON.parse(line.slice(6));
        if (evt.content) onChunk(evt.content);
        if (evt.done) onDone();
        if (evt.error) onError(evt.error);
      } catch { /* skip */ }
    }
  }
  onDone();
}

function DanhGiaStatsTab() {
  const { data, loading } = useFetch<any>(`${API}/danhgia`);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const reviews: any[] = data?.data || [];
  const total = reviews.length;
  const good = reviews.filter(r => r.so_sao >= 4).length;
  const bad = reviews.filter(r => r.so_sao <= 2).length;
  const avg = data?.avg_so_sao ?? null;

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const appendAssistantStream = useCallback((chunk: string) => {
    setMessages(prev => {
      const last = prev[prev.length - 1];
      if (last?.role === "assistant" && last.streaming) {
        return [...prev.slice(0, -1), { ...last, content: last.content + chunk }];
      }
      return [...prev, { role: "assistant", content: chunk, streaming: true }];
    });
  }, []);

  const finalizeAssistant = useCallback(() => {
    setMessages(prev => {
      const last = prev[prev.length - 1];
      if (last?.role === "assistant") return [...prev.slice(0, -1), { ...last, streaming: false }];
      return prev;
    });
    setChatLoading(false);
    setTimeout(() => inputRef.current?.focus(), 50);
  }, []);

  const handleStartAnalysis = useCallback(async () => {
    if (chatLoading) return;
    setChatLoading(true);
    setMessages([]);
    await streamSSE(
      `${API}/danhgia/ai-phan-tich`, {},
      appendAssistantStream, finalizeAssistant,
      (msg) => { setMessages([{ role: "assistant", content: msg }]); setChatLoading(false); },
    );
  }, [chatLoading, appendAssistantStream, finalizeAssistant]);

  const handleSend = useCallback(async () => {
    const text = input.trim();
    if (!text || chatLoading) return;
    setInput("");
    const userMsg: ChatMessage = { role: "user", content: text };
    const history = [...messages, userMsg];
    setMessages(history);
    setChatLoading(true);
    const apiMessages = history.map(m => ({ role: m.role, content: m.content }));
    await streamSSE(
      `${API}/danhgia/ai-chat`, { messages: apiMessages },
      appendAssistantStream, finalizeAssistant,
      (msg) => { setMessages(prev => [...prev, { role: "assistant", content: msg }]); setChatLoading(false); },
    );
  }, [input, chatLoading, messages, appendAssistantStream, finalizeAssistant]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const STAT_CARDS = [
    {
      label: "Điểm trung bình",
      value: avg !== null ? (
        <div className="flex items-end gap-2">
          <span className="text-3xl font-bold text-yellow-500">{avg}</span>
          <StarDisplay count={Math.round(avg)} size="md" />
        </div>
      ) : <span className="text-2xl font-bold text-gray-400">—</span>,
      sub: "/ 5 sao",
      color: "bg-yellow-50 dark:bg-yellow-900/10 border-yellow-200 dark:border-yellow-800/30",
    },
    {
      label: "Tổng đánh giá",
      value: <span className="text-3xl font-bold text-blue-600 dark:text-blue-400">{total}</span>,
      sub: "lượt đánh giá",
      color: "bg-blue-50 dark:bg-blue-900/10 border-blue-200 dark:border-blue-800/30",
    },
    {
      label: "Đánh giá tốt",
      value: <span className="text-3xl font-bold text-green-600 dark:text-green-400">{good}</span>,
      sub: "≥ 4 sao",
      color: "bg-green-50 dark:bg-green-900/10 border-green-200 dark:border-green-800/30",
    },
    {
      label: "Đánh giá xấu",
      value: <span className="text-3xl font-bold text-red-600 dark:text-red-400">{bad}</span>,
      sub: "≤ 2 sao",
      color: "bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-800/30",
    },
  ];

  return (
    <div className="space-y-6">
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {STAT_CARDS.map(c => (
            <div key={c.label} className={`rounded-xl border p-4 ${c.color}`}>
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-2">{c.label}</p>
              {c.value}
              <p className="text-xs text-gray-400 mt-1">{c.sub}</p>
            </div>
          ))}
        </div>
      )}

      {/* ── Chatbot phân tích AI ────────────────────────────────────────── */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 flex flex-col overflow-hidden" style={{ height: "480px" }}>
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-gray-700 bg-gradient-to-r from-primary/5 to-transparent flex-shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5 text-primary" />
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900 dark:text-white">Chatbot phân tích đánh giá</p>
              <p className="text-[10px] text-gray-400">Hỏi bất cứ điều gì về chất lượng dịch vụ</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {messages.length > 0 && (
              <button onClick={() => { setMessages([]); setInput(""); }}
                className="text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 flex items-center gap-1 px-2 py-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                <RotateCcw className="w-3 h-3" /> Xóa hội thoại
              </button>
            )}
            <button onClick={handleStartAnalysis} disabled={chatLoading || total === 0}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-primary text-white hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
              <Sparkles className="w-3 h-3" />
              {chatLoading && messages.length === 0 ? "Đang phân tích..." : "Phân tích ngay"}
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
          {messages.length === 0 && !chatLoading && (
            <div className="flex flex-col items-center justify-center h-full text-center gap-3 py-8">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-primary/60" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Chatbot phân tích đánh giá</p>
                <p className="text-xs text-gray-400 mt-1 max-w-xs">
                  {total === 0
                    ? "Chưa có đánh giá nào. Chatbot sẽ hoạt động sau khi có đánh giá từ khách hàng."
                    : `Nhấn "Phân tích ngay" để AI tóm tắt ${total} đánh giá, sau đó hỏi bất kỳ câu hỏi nào.`}
                </p>
              </div>
              {total > 0 && (
                <button onClick={handleStartAnalysis} disabled={chatLoading}
                  className="mt-1 flex items-center gap-2 px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50">
                  <Sparkles className="w-4 h-4" /> Bắt đầu phân tích
                </button>
              )}
            </div>
          )}

          {messages.map((msg, i) => (
            <div key={i} className={`flex gap-2 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
              {msg.role === "assistant" && (
                <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Sparkles className="w-3 h-3 text-primary" />
                </div>
              )}
              <div className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                msg.role === "user"
                  ? "bg-primary text-white rounded-tr-sm"
                  : "bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-tl-sm"
              }`}>
                {msg.content}
                {msg.streaming && (
                  <span className="inline-block w-1.5 h-3.5 bg-current opacity-70 animate-pulse ml-0.5 align-middle rounded-sm" />
                )}
              </div>
              {msg.role === "user" && (
                <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-[9px] text-white font-bold">You</span>
                </div>
              )}
            </div>
          ))}

          {chatLoading && messages.length === 0 && (
            <div className="flex gap-2 justify-start">
              <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Sparkles className="w-3 h-3 text-primary" />
              </div>
              <div className="bg-gray-100 dark:bg-gray-700 rounded-2xl rounded-tl-sm px-3.5 py-2.5">
                <div className="flex gap-1 items-center h-4">
                  <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                  <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                  <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                </div>
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Input */}
        {messages.length > 0 && (
          <div className="px-3 pb-3 pt-2 border-t border-gray-100 dark:border-gray-700 flex-shrink-0">
            <div className="flex gap-2 items-end">
              <textarea
                ref={inputRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={chatLoading}
                rows={1}
                placeholder="Hỏi về đánh giá của khách hàng... (Enter để gửi)"
                className="flex-1 resize-none rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 px-3 py-2 text-sm text-gray-800 dark:text-gray-200 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/40 disabled:opacity-50 max-h-24 overflow-y-auto"
                style={{ minHeight: "38px" }}
              />
              <button onClick={handleSend} disabled={!input.trim() || chatLoading}
                className="flex-shrink-0 w-9 h-9 rounded-xl bg-primary text-white flex items-center justify-center hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
                {chatLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-[10px] text-gray-400 mt-1.5 ml-1">Enter để gửi · Shift+Enter xuống dòng</p>
          </div>
        )}
      </div>
    </div>
  );
}

export function DanhGiaPanel() {
  const [tab, setTab] = useState<"list" | "stats">("list");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [, setLocation] = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const reviewId = params.get("review");
    if (reviewId) {
      const id = parseInt(reviewId, 10);
      if (!isNaN(id)) setSelectedId(id);
      // Clean the query param from the URL without triggering a re-render
      setLocation("/admin/danh-gia", { replace: true });
    }
  }, []);

  const handleSelect = (id: number) => setSelectedId(id);
  const handleClose = () => setSelectedId(null);
  const handleDeleted = () => { setSelectedId(null); setRefreshKey(k => k + 1); };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-base font-semibold text-gray-900 dark:text-white">Quản lý Đánh Giá</h2>
      </div>

      {selectedId !== null ? (
        <DanhGiaDetail id={selectedId} onClose={handleClose} onDeleted={handleDeleted} />
      ) : (
        <>
          <div className="flex gap-1 mb-4 border-b border-gray-200 dark:border-gray-700">
            {[{ key: "list", label: "Đánh giá" }, { key: "stats", label: "Thống kê" }].map(t => (
              <button key={t.key} onClick={() => setTab(t.key as any)}
                className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${tab === t.key ? "border-primary text-primary" : "border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"}`}>
                {t.label}
              </button>
            ))}
          </div>
          {tab === "list" ? <DanhGiaListTab key={refreshKey} onSelect={handleSelect} /> : <DanhGiaStatsTab />}
        </>
      )}
    </div>
  );
}

