import { useState, useEffect, useRef } from "react";
import { MessageSquare, X, Send, Minimize2, ChevronDown } from "lucide-react";
import { useAuth } from "@/lib/auth-context";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");
const API = `${BASE}/api`;
const LAST_SEEN_KEY = "chat_float_last_seen";

function fmtTime(d: string | Date) {
  if (!d) return "";
  return new Date(d).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
}

export function FloatingChat() {
  const { isAuthenticated, user } = useAuth();
  const isCustomer = isAuthenticated && (user as any)?.vai_tro === "khach";

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<any[]>([]);
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [unread, setUnread] = useState(0);
  const msgEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const loadMessages = async (silent = false) => {
    if (!isCustomer) return;
    if (!silent) setLoading(true);
    try {
      const r = await fetch(`${API}/tinnhan/mine`);
      const d = await r.json();
      const msgs = d.data || [];
      setMessages(msgs);
      if (!open) {
        const lastSeen = localStorage.getItem(LAST_SEEN_KEY);
        const newAdmin = msgs.filter((m: any) =>
          m.nguoi_gui === "admin" &&
          (!lastSeen || new Date(m.thoi_gian_gui) > new Date(lastSeen))
        );
        setUnread(newAdmin.length);
      }
    } catch { }
    finally { if (!silent) setLoading(false); }
  };

  useEffect(() => {
    if (!isCustomer) return;
    loadMessages();
    const interval = setInterval(() => loadMessages(true), 10000);
    return () => clearInterval(interval);
  }, [isCustomer]);

  useEffect(() => {
    if (open) {
      setUnread(0);
      localStorage.setItem(LAST_SEEN_KEY, new Date().toISOString());
      loadMessages(true);
      setTimeout(() => inputRef.current?.focus(), 200);
    }
  }, [open]);

  useEffect(() => {
    if (open) msgEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  const send = async () => {
    if (!msg.trim() || !isCustomer) return;
    const txt = msg; setMsg("");
    setSending(true);
    setMessages(p => [...p, { id_chat: Date.now(), noi_dung: txt, nguoi_gui: "khach", thoi_gian_gui: new Date().toISOString() }]);
    try {
      await fetch(`${API}/tinnhan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ noi_dung: txt }),
      });
      await loadMessages(true);
    } catch { }
    finally { setSending(false); }
  };

  if (!isCustomer) return null;

  return (
    <div className="fixed bottom-6 right-6 z-[999] flex flex-col items-end gap-3">
      {open && (
        <div className="w-80 bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 flex flex-col overflow-hidden"
          style={{ height: 420 }}>
          {/* Header */}
          <div className="px-4 py-3 bg-gray-900 dark:bg-gray-800 flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
              <MessageSquare className="w-4 h-4 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-sm font-semibold">Hưng Thịnh Motor</p>
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-green-400" />
                <span className="text-green-400 text-[11px]">Hỗ trợ trực tuyến</span>
              </div>
            </div>
            <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-white transition-colors p-1 rounded-lg hover:bg-white/10">
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50 dark:bg-gray-950/50">
            {messages.length === 0 && !loading && (
              <div className="flex flex-col items-center justify-center h-full text-gray-400 text-center">
                <MessageSquare className="w-8 h-8 mb-2 opacity-20" />
                <p className="text-xs font-medium">Bắt đầu cuộc trò chuyện</p>
                <p className="text-xs mt-0.5 opacity-70">Chúng tôi sẽ phản hồi sớm nhất!</p>
              </div>
            )}
            {messages.map((m, i) => {
              const isMe = m.nguoi_gui === "khach";
              return (
                <div key={m.id_chat || i} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                  {!isMe && (
                    <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-white text-[10px] font-bold mr-1.5 flex-shrink-0 mt-1">
                      HT
                    </div>
                  )}
                  <div className={`max-w-[200px] px-3 py-2 rounded-2xl text-xs shadow-sm ${isMe ? "bg-primary text-black rounded-br-sm" : "bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 border dark:border-gray-700 rounded-bl-sm"}`}>
                    <p className="whitespace-pre-wrap leading-relaxed">{m.noi_dung}</p>
                    <p className={`text-[10px] mt-1 ${isMe ? "text-black/50" : "text-gray-400"}`}>{fmtTime(m.thoi_gian_gui)}</p>
                  </div>
                </div>
              );
            })}
            <div ref={msgEndRef} />
          </div>

          {/* Input */}
          <div className="px-3 py-2.5 border-t dark:border-gray-700 bg-white dark:bg-gray-900 flex gap-2">
            <input
              ref={inputRef}
              value={msg}
              onChange={e => setMsg(e.target.value)}
              onKeyDown={e => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), send())}
              placeholder="Nhập tin nhắn..."
              className="flex-1 px-3 py-2 text-xs rounded-xl border dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
            <button
              onClick={send}
              disabled={!msg.trim() || sending}
              className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center text-white disabled:opacity-40 hover:opacity-90 transition-opacity flex-shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Floating button */}
      <button
        onClick={() => setOpen(p => !p)}
        className="w-14 h-14 rounded-full bg-gray-900 dark:bg-primary text-white dark:text-black flex items-center justify-center shadow-2xl hover:scale-105 transition-all active:scale-95 relative"
        aria-label="Chat với chúng tôi"
      >
        {open ? <X className="w-6 h-6" /> : <MessageSquare className="w-6 h-6" />}
        {!open && unread > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 bg-red-500 text-white text-[11px] font-bold rounded-full flex items-center justify-center leading-none border-2 border-white dark:border-gray-950">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
    </div>
  );
}
