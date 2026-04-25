import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import {
  MessageSquare, Send, Search, X, RefreshCw, User, Phone, Mail, MapPin,
  ClipboardList, Zap, ExternalLink,
} from "lucide-react";
import {
  API, fmtTime,
  Btn, Spinner, authFetch, useFetch,
} from "./shared";

const QUICK_REPLIES = [
  "Cảm ơn bạn đã liên hệ! Chúng tôi sẽ hỗ trợ ngay. 🏍️",
  "Xe đã sẵn sàng, bạn có thể đến nhận.",
  "Hiện tại không còn xe trống, bạn vui lòng chọn ngày khác.",
  "Chúng tôi sẽ phản hồi trong vòng 5 phút.",
  "Bạn vui lòng mang theo CMND/CCCD và cọc theo quy định.",
  "Cảm ơn bạn đã tin tưởng Hưng Thịnh! Chúc bạn có chuyến đi vui vẻ. 🎉",
];

function KhachInfoPanel({
  id_khach, ten, onViewOrders, onViewKhach,
}: { id_khach: number; ten: string; onViewOrders: () => void; onViewKhach: () => void }) {
  const [info, setInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setInfo(null); setLoading(true);
    authFetch(`${API}/tinnhan/khach-summary/${id_khach}`)
      .then(r => r.json())
      .then(d => setInfo(d))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id_khach]);

  return (
    <div className="w-60 flex-shrink-0 border-l dark:border-gray-700 bg-white dark:bg-gray-800 flex flex-col overflow-y-auto">
      <div className="px-4 py-3 border-b dark:border-gray-700">
        <div className="flex items-center gap-2">
          <User className="w-4 h-4 text-gray-400" />
          <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">Thông tin khách</span>
        </div>
      </div>

      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="flex gap-2 items-center text-xs text-gray-400">
            <RefreshCw className="w-3 h-3 animate-spin" /> Đang tải...
          </div>
        </div>
      ) : !info || info.error ? (
        <div className="flex-1 flex items-center justify-center">
          <p className="text-xs text-gray-400">Không tìm thấy thông tin</p>
        </div>
      ) : (
        <div className="p-4 space-y-4">
          {/* Avatar + tên */}
          <div className="flex flex-col items-center text-center gap-2 pb-4 border-b dark:border-gray-700">
            <div className="w-14 h-14 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-xl">
              {ten[0]?.toUpperCase()}
            </div>
            <div>
              <p className="font-semibold text-gray-900 dark:text-white text-sm">{ten}</p>
              <p className="text-xs text-gray-400">Khách hàng</p>
            </div>
          </div>

          {/* Thống kê */}
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-2.5 text-center">
              <p className="text-lg font-bold text-gray-900 dark:text-white">{info.so_don ?? 0}</p>
              <p className="text-[10px] text-gray-400 mt-0.5">Tổng đơn</p>
            </div>
            <div className={`rounded-lg p-2.5 text-center ${info.don_active > 0 ? "bg-green-50 dark:bg-green-900/20" : "bg-gray-50 dark:bg-gray-700/50"}`}>
              <p className={`text-lg font-bold ${info.don_active > 0 ? "text-green-600 dark:text-green-400" : "text-gray-900 dark:text-white"}`}>{info.don_active ?? 0}</p>
              <p className="text-[10px] text-gray-400 mt-0.5">Đang thuê</p>
            </div>
          </div>

          {/* Nút điều hướng */}
          <div className="space-y-2">
            <button
              onClick={onViewKhach}
              className="w-full flex items-center justify-center gap-2 text-xs font-medium px-3 py-2 rounded-lg border border-blue-300 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
            >
              <User className="w-3.5 h-3.5" />
              Xem khách hàng
              <ExternalLink className="w-3 h-3 opacity-60" />
            </button>
            <button
              onClick={onViewOrders}
              className="w-full flex items-center justify-center gap-2 text-xs font-medium px-3 py-2 rounded-lg border border-primary/30 text-primary hover:bg-primary/5 transition-colors"
            >
              <ClipboardList className="w-3.5 h-3.5" />
              Xem đơn thuê
              <ExternalLink className="w-3 h-3 opacity-60" />
            </button>
          </div>

          {/* Liên hệ */}
          <div className="space-y-2.5">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Liên hệ</p>
            {info.sdt ? (
              <a href={`tel:${info.sdt}`}
                className="flex items-center gap-2.5 text-xs text-gray-600 dark:text-gray-300 hover:text-primary transition-colors group">
                <div className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center flex-shrink-0 group-hover:bg-primary/10">
                  <Phone className="w-3.5 h-3.5 text-blue-500 group-hover:text-primary" />
                </div>
                <span>{info.sdt}</span>
              </a>
            ) : (
              <p className="text-xs text-gray-400 italic">Chưa có SĐT</p>
            )}
            {info.email && (
              <div className="flex items-center gap-2.5 text-xs text-gray-600 dark:text-gray-300">
                <div className="w-7 h-7 rounded-lg bg-purple-50 dark:bg-purple-900/20 flex items-center justify-center flex-shrink-0">
                  <Mail className="w-3.5 h-3.5 text-purple-500" />
                </div>
                <span className="break-all">{info.email}</span>
              </div>
            )}
            {info.dia_chi && (
              <div className="flex items-start gap-2.5 text-xs text-gray-600 dark:text-gray-300">
                <div className="w-7 h-7 rounded-lg bg-orange-50 dark:bg-orange-900/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <MapPin className="w-3.5 h-3.5 text-orange-500" />
                </div>
                <span className="leading-relaxed">{info.dia_chi}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

type Tab = "all" | "unread";

export function TinNhanPanel() {
  const [, setLocation] = useLocation();
  const { data: convsData, loading: convsLoading, refresh: refreshConvs } = useFetch<any>(`${API}/tinnhan/conversations`);
  const [selectedKhach, setSelectedKhach] = useState<{ id: number; ten: string } | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [reply, setReply] = useState("");
  const [searchConv, setSearchConv] = useState("");
  const [showQuickReplies, setShowQuickReplies] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>("all");

  // ── Feature 1: Mark as read ──────────────────────────────────────────
  // readTimes[id_khach] = ISO timestamp khi admin lần cuối mở hội thoại đó
  const [readTimes, setReadTimes] = useState<Record<number, string>>({});

  const isConvUnread = (c: any): boolean => {
    if (c.nguoi_gui_cuoi !== "khach") return false;
    const rt = readTimes[c.id_khach];
    if (!rt) return true;
    return new Date(c.thoi_gian_cuoi) > new Date(rt);
  };
  // ─────────────────────────────────────────────────────────────────────

  const msgEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const selectedKhachRef = useRef(selectedKhach);
  selectedKhachRef.current = selectedKhach;

  const loadMessages = async (id_khach: number, silent = false) => {
    if (!silent) setLoadingMsgs(true);
    try {
      const r = await authFetch(`${API}/tinnhan?id_khach=${id_khach}&limit=100`);
      const d = await r.json();
      setMessages((d.data || []).slice().reverse());
    } finally { if (!silent) setLoadingMsgs(false); }
  };

  const selectConv = (id_khach: number, ten: string) => {
    setSelectedKhach({ id: id_khach, ten });
    loadMessages(id_khach);
    setShowQuickReplies(false);
    // Đánh dấu đã đọc: lưu thời điểm mở hội thoại
    setReadTimes(p => ({ ...p, [id_khach]: new Date().toISOString() }));
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const sendMessage = async (text?: string) => {
    const txt = text || reply;
    if (!txt.trim() || !selectedKhach) return;
    setReply("");
    setShowQuickReplies(false);
    setMessages(p => [...p, { id_chat: Date.now(), noi_dung: txt, nguoi_gui: "admin", thoi_gian_gui: new Date().toISOString() }]);
    await authFetch(`${API}/tinnhan`, "POST", { id_khach: selectedKhach.id, noi_dung: txt });
    await loadMessages(selectedKhach.id, true);
    refreshConvs();
  };

  useEffect(() => { msgEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  useEffect(() => {
    const interval = setInterval(() => {
      refreshConvs();
      if (selectedKhachRef.current) {
        loadMessages(selectedKhachRef.current.id, true);
      }
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const allConvs = convsData?.data || [];

  // Tổng số chưa đọc (dùng cho badge & tab counter)
  const unreadCount = allConvs.filter((c: any) => isConvUnread(c)).length;

  // ── Feature 4: Lọc theo tab ──────────────────────────────────────────
  const tabConvs = activeTab === "unread"
    ? allConvs.filter((c: any) => isConvUnread(c))
    : allConvs;

  const convs = searchConv
    ? tabConvs.filter((c: any) => (c.ten_khach || "").toLowerCase().includes(searchConv.toLowerCase()))
    : tabConvs;
  // ─────────────────────────────────────────────────────────────────────

  return (
    <div className="flex h-[calc(100vh-160px)] border dark:border-gray-700 rounded-xl overflow-hidden bg-white dark:bg-gray-800">

      {/* ── Cột trái: Danh sách hội thoại ── */}
      <div className="w-72 flex-shrink-0 border-r dark:border-gray-700 flex flex-col">
        <div className="px-3 py-3 border-b dark:border-gray-700 space-y-2">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-gray-900 dark:text-white text-sm">Hội thoại</h3>
              {unreadCount > 0 && (
                <span className="min-w-[20px] h-5 px-1.5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center leading-none">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </div>
            <span className="text-xs text-gray-400">{allConvs.length} KH</span>
          </div>

          {/* ── Feature 4: Tabs Tất cả / Chưa đọc ── */}
          <div className="flex rounded-lg bg-gray-100 dark:bg-gray-700/60 p-0.5 gap-0.5">
            {([["all", "Tất cả", allConvs.length], ["unread", "Chưa đọc", unreadCount]] as [Tab, string, number][]).map(([tab, label, count]) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex-1 flex items-center justify-center gap-1.5 text-xs py-1.5 rounded-md font-medium transition-all ${
                  activeTab === tab
                    ? "bg-white dark:bg-gray-600 text-gray-900 dark:text-white shadow-sm"
                    : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                }`}
              >
                {label}
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                  activeTab === tab
                    ? tab === "unread" && count > 0
                      ? "bg-red-500 text-white"
                      : "bg-gray-100 dark:bg-gray-500 text-gray-600 dark:text-gray-200"
                    : "bg-gray-200 dark:bg-gray-600 text-gray-500 dark:text-gray-400"
                }`}>
                  {count}
                </span>
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
            <input value={searchConv} onChange={e => setSearchConv(e.target.value)}
              placeholder="Tìm khách hàng..."
              className="w-full pl-8 pr-7 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-primary/40" />
            {searchConv && <button onClick={() => setSearchConv("")} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"><X className="w-3 h-3" /></button>}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {convsLoading ? <Spinner /> : convs.length === 0 ? (
            <div className="px-4 py-10 text-center text-xs text-gray-400">
              <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-30" />
              {searchConv ? "Không tìm thấy" : activeTab === "unread" ? "Không có hội thoại chưa đọc" : "Chưa có tin nhắn"}
            </div>
          ) : convs.map((c: any) => {
            const unread = isConvUnread(c);
            return (
              <button key={c.id_khach} onClick={() => selectConv(c.id_khach, c.ten_khach || `KH#${c.id_khach}`)}
                className={`w-full text-left px-4 py-3.5 border-b dark:border-gray-700/50 transition-colors ${selectedKhach?.id === c.id_khach ? "bg-primary/5 border-l-4 border-l-[#E4EC04]" : "border-l-4 border-l-transparent hover:bg-yellow-50/30 dark:hover:bg-yellow-900/5 hover:border-l-[#E4EC04]"}`}>
                <div className="flex items-center gap-3">
                  <div className="relative flex-shrink-0">
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm ${unread ? "bg-primary/30 text-primary" : "bg-primary/20 text-primary"}`}>
                      {(c.ten_khach || "?")[0].toUpperCase()}
                    </div>
                    {unread && (
                      <span className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-red-500 rounded-full border-2 border-white dark:border-gray-800" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <p className={`text-sm truncate ${unread ? "font-bold text-gray-900 dark:text-white" : "font-medium text-gray-800 dark:text-gray-200"}`}>
                        {c.ten_khach || `KH#${c.id_khach}`}
                      </p>
                      {c.thoi_gian_cuoi && <span className="text-[10px] text-gray-400 whitespace-nowrap">{fmtTime(c.thoi_gian_cuoi)}</span>}
                    </div>
                    <div className={`text-xs truncate ${unread ? "text-gray-700 dark:text-gray-300 font-medium" : "text-gray-400"}`}>
                      {c.nguoi_gui_cuoi === "admin" && <span className="text-primary/60 mr-1">Bạn:</span>}
                      {c.tin_nhan_cuoi || "—"}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Cột giữa: Khung chat ── */}
      <div className="flex-1 flex flex-col bg-gray-50/50 dark:bg-gray-900/50 min-w-0">
        {!selectedKhach ? (
          <div className="flex-1 flex items-center justify-center text-gray-400">
            <div className="text-center">
              <MessageSquare className="w-16 h-16 mx-auto mb-3 opacity-10" />
              <p className="font-medium text-gray-500 dark:text-gray-400">Chọn hội thoại để bắt đầu</p>
              <p className="text-sm text-gray-400 mt-1">
                {unreadCount > 0 ? `${unreadCount} hội thoại cần phản hồi` : "Tất cả hội thoại đã được trả lời"}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col h-full">
            {/* Chat header */}
            <div className="px-5 py-3 bg-white dark:bg-gray-800 border-b dark:border-gray-700 flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold flex-shrink-0">
                {selectedKhach.ten[0].toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-sm text-gray-900 dark:text-white">{selectedKhach.ten}</div>
                <div className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                  <span className="text-xs text-green-500">Đang hoạt động</span>
                </div>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
              {loadingMsgs ? <Spinner /> : messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-gray-400">
                  <MessageSquare className="w-10 h-10 mb-2 opacity-20" />
                  <p className="text-sm">Chưa có tin nhắn nào</p>
                </div>
              ) : messages.map((m, i) => {
                const isStaff = m.nguoi_gui === "admin";
                return (
                  <div key={m.id_chat || i} className={`flex ${isStaff ? "justify-end" : "justify-start"}`}>
                    {!isStaff && (
                      <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center text-primary text-xs font-bold mr-2 flex-shrink-0 mt-1">
                        {selectedKhach.ten[0].toUpperCase()}
                      </div>
                    )}
                    <div className={`max-w-xs px-4 py-2.5 rounded-2xl text-sm shadow-sm ${isStaff ? "bg-primary text-black rounded-br-sm" : "bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 rounded-bl-sm border dark:border-gray-700"}`}>
                      <p className="whitespace-pre-wrap">{m.noi_dung}</p>
                      <p className={`text-xs mt-1 ${isStaff ? "text-black/50" : "text-gray-400"}`}>{fmtTime(m.thoi_gian_gui)}</p>
                    </div>
                  </div>
                );
              })}
              <div ref={msgEndRef} />
            </div>

            {/* Quick replies */}
            {showQuickReplies && (
              <div className="bg-white dark:bg-gray-800 border-t dark:border-gray-700">
                <div className="px-4 pt-2.5 pb-1 flex items-center justify-between">
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Trả lời nhanh</p>
                  <button onClick={() => setShowQuickReplies(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="max-h-48 overflow-y-auto px-2 pb-2 space-y-1">
                  {QUICK_REPLIES.map((qr, i) => (
                    <button key={i} onClick={() => sendMessage(qr)}
                      className="w-full text-left text-xs px-3 py-2 rounded-lg border border-gray-100 dark:border-gray-600 bg-gray-50 dark:bg-gray-700/50 text-gray-700 dark:text-gray-300 hover:border-primary hover:text-primary hover:bg-primary/5 transition-colors leading-relaxed">
                      {qr}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Input */}
            <div className="px-4 py-3 bg-white dark:bg-gray-800 border-t dark:border-gray-700 flex gap-2 items-center">
              <button
                onClick={() => setShowQuickReplies(p => !p)}
                title="Trả lời nhanh"
                className={`flex-shrink-0 w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${showQuickReplies ? "bg-primary/10 text-primary" : "text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-600"}`}
              >
                <Zap className="w-4 h-4" />
              </button>
              <input
                ref={inputRef}
                value={reply}
                onChange={e => setReply(e.target.value)}
                onKeyDown={e => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), sendMessage())}
                placeholder="Nhập tin nhắn... (Enter để gửi)"
                className="flex-1 px-4 py-2 text-sm rounded-xl border dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
              <Btn onClick={() => sendMessage()} disabled={!reply.trim()} size="md">
                <Send className="w-4 h-4" />
              </Btn>
            </div>
          </div>
        )}
      </div>

      {/* ── Cột phải: Thông tin khách ── */}
      {selectedKhach && (
        <KhachInfoPanel
          id_khach={selectedKhach.id}
          ten={selectedKhach.ten}
          onViewKhach={() => setLocation(`/admin/khach-hang?q=${encodeURIComponent(selectedKhach.ten)}`)}
          onViewOrders={() => setLocation(`/admin/don-thue?q=${encodeURIComponent(selectedKhach.ten)}`)}
        />
      )}
    </div>
  );
}

// ===== TICKET =====
