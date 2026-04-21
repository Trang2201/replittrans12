import { useState, useRef, useEffect } from "react";
import { Helmet } from "react-helmet-async";
import { useAuth } from "@/lib/auth-context";
import { useLocation, useSearch } from "wouter";
import { Navbar } from "@/components/layout/Navbar";
import {
  MessageSquare, Ticket, Phone, Mail, Send, Plus, Clock,
  CheckCircle, AlertTriangle, ChevronRight, ChevronDown, X, Paperclip, RefreshCw,
} from "lucide-react";
import { useLang } from "@/lib/lang-context";
import translations from "@/lib/translations";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");
const API = `${BASE}/api`;

function fmtTime(d: string | Date) {
  if (!d) return "";
  return new Date(d).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
}
function fmtDate(d: string | Date) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("vi-VN");
}

function parseTicketContent(noi_dung: string) {
  const lines = (noi_dung || "").split("\n");
  const imgLines = lines.filter(l => {
    const t = l.trim();
    return /^(https?:\/\/.+\.(jpg|jpeg|png|gif|webp|bmp)(\?.*)?$|\/api\/uploads\/.+)$/i.test(t);
  });
  const textLines = lines.filter(l => !imgLines.includes(l));
  return { text: textLines.join("\n").trim(), images: imgLines.map(l => l.trim()) };
}

const TICKET_STATUS_COLORS: Record<string, { color: string; icon: any }> = {
  cho_tiep_nhan: { color: "text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20 dark:text-yellow-300", icon: Clock },
  dang_xu_ly: { color: "text-blue-600 bg-blue-50 dark:bg-blue-900/20 dark:text-blue-300", icon: AlertTriangle },
  da_dong: { color: "text-gray-500 bg-gray-50 dark:bg-gray-700/30 dark:text-gray-400", icon: CheckCircle },
};

type Tab = "chat" | "ticket" | "lien-he";

export default function HoTroPage() {
  const { isAuthenticated, user, token } = useAuth();
  const { t, lang } = useLang();
  const [, setLocation] = useLocation();
  const search = useSearch();
  const [activeTab, setActiveTab] = useState<Tab>("chat");
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const statusTrans = translations[lang].support.status as Record<string, string>;
  const priorityTrans = translations[lang].support.priority as Record<string, string>;
  const getTicketStatus = (key: string) => ({ ...(TICKET_STATUS_COLORS[key] || TICKET_STATUS_COLORS.cho_tiep_nhan), label: statusTrans[key] || key });

  // Chat state
  const [messages, setMessages] = useState<any[]>([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [chatMsg, setChatMsg] = useState("");
  const msgEndRef = useRef<HTMLDivElement>(null);

  // Ticket state
  const [tickets, setTickets] = useState<any[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [showNewTicket, setShowNewTicket] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<any>(null);
  const [ticketDetail, setTicketDetail] = useState<any>(null);
  const [ticketReply, setTicketReply] = useState("");
  const [form, setForm] = useState({ tieu_de: "", noi_dung: "", do_uu_tien: "binh_thuong" });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState("");

  // Image upload — form tạo ticket
  const [formImgUrls, setFormImgUrls] = useState<string[]>([]);
  const [formImgUploading, setFormImgUploading] = useState(false);
  const formFileRef = useRef<HTMLInputElement>(null);

  // Image upload — reply
  const [replyImgUrls, setReplyImgUrls] = useState<string[]>([]);
  const [replyImgUploading, setReplyImgUploading] = useState(false);
  const replyFileRef = useRef<HTMLInputElement>(null);

  const uploadImages = async (files: FileList): Promise<string[]> => {
    const form = new FormData();
    Array.from(files).forEach(f => form.append("images", f));
    const r = await fetch(`${API}/upload/images`, { method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : {}, body: form });
    const d = await r.json();
    return d.urls || [];
  };

  const handleFormImgChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files?.length) return;
    setFormImgUploading(true);
    try { const urls = await uploadImages(files); setFormImgUrls(prev => [...prev, ...urls]); }
    finally { setFormImgUploading(false); if (formFileRef.current) formFileRef.current.value = ""; }
  };

  const handleReplyImgChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files?.length) return;
    setReplyImgUploading(true);
    try { const urls = await uploadImages(files); setReplyImgUrls(prev => [...prev, ...urls]); }
    finally { setReplyImgUploading(false); if (replyFileRef.current) replyFileRef.current.value = ""; }
  };

  const loadMessages = async () => {
    if (!isAuthenticated) return;
    setLoadingMsgs(true);
    try {
      const r = await fetch(`${API}/tinnhan/mine`);
      const d = await r.json();
      setMessages(d.data || []);
    } catch { setMessages([]); } finally { setLoadingMsgs(false); }
  };

  const loadTickets = async () => {
    if (!isAuthenticated) return;
    setLoadingTickets(true);
    try {
      const r = await fetch(`${API}/ticket?limit=20`);
      const d = await r.json();
      setTickets(d.data || []);
    } catch { setTickets([]); } finally { setLoadingTickets(false); }
  };

  const openTicket = async (t: any) => {
    setSelectedTicket(t);
    setTicketReply(""); setReplyImgUrls([]);
    try {
      const r = await fetch(`${API}/ticket/${t.id_ticket}`);
      const d = await r.json();
      setTicketDetail(d);
    } catch { setTicketDetail(null); }
  };

  useEffect(() => { if (activeTab === "chat") loadMessages(); }, [activeTab, isAuthenticated]);
  useEffect(() => { if (activeTab === "ticket") loadTickets(); }, [activeTab, isAuthenticated]);
  useEffect(() => { msgEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  useEffect(() => {
    const params = new URLSearchParams(search);
    const ticketId = params.get("ticket");
    if (ticketId && isAuthenticated) {
      setActiveTab("ticket");
    }
  }, [search, isAuthenticated]);

  useEffect(() => {
    const params = new URLSearchParams(search);
    const ticketId = params.get("ticket");
    if (ticketId && activeTab === "ticket" && tickets.length > 0) {
      const found = tickets.find((t: any) => String(t.id_ticket) === ticketId);
      if (found && (!selectedTicket || selectedTicket.id_ticket !== found.id_ticket)) {
        openTicket(found);
      }
    }
  }, [search, activeTab, tickets]);

  const sendChat = async () => {
    if (!chatMsg.trim() || !isAuthenticated) return;
    const txt = chatMsg; setChatMsg("");
    const temp = { id_chat: Date.now(), noi_dung: txt, id_khach: user?.id_khach, thoi_gian_gui: new Date().toISOString() };
    setMessages(p => [...p, temp]);
    try {
      await fetch(`${API}/tinnhan`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ noi_dung: txt }) });
      await loadMessages();
    } catch { }
  };

  const createTicket = async () => {
    if (!form.tieu_de || !form.noi_dung || !isAuthenticated) return;
    setSubmitting(true);
    try {
      const noi_dung = [form.noi_dung, ...formImgUrls].filter(Boolean).join("\n");
      await fetch(`${API}/ticket`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, noi_dung }) });
      setSuccess("Ticket đã được tạo thành công! Nhân viên sẽ phản hồi sớm nhất có thể.");
      setForm({ tieu_de: "", noi_dung: "", do_uu_tien: "binh_thuong" });
      setFormImgUrls([]);
      setShowNewTicket(false);
      await loadTickets();
    } catch { setSuccess(""); } finally { setSubmitting(false); }
  };

  const sendTicketReply = async () => {
    if ((!ticketReply.trim() && !replyImgUrls.length) || !selectedTicket) return;
    const noi_dung = [ticketReply.trim(), ...replyImgUrls].filter(Boolean).join("\n");
    await fetch(`${API}/ticket/${selectedTicket.id_ticket}/reply`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ noi_dung }) });
    setTicketReply(""); setReplyImgUrls([]);
    await openTicket(selectedTicket);
  };

  const TABS: { id: Tab; label: string; icon: any }[] = [
    { id: "chat", label: t("support", "chatTab"), icon: MessageSquare },
    { id: "ticket", label: t("support", "ticketTab"), icon: Ticket },
    { id: "lien-he", label: t("support", "contactTab"), icon: Phone },
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <Helmet>
        <title>Hỗ Trợ Khách Hàng | Hưng Thịnh MotoRent</title>
        <meta name="description" content="Trung tâm hỗ trợ khách hàng Hưng Thịnh MotoRent. Gửi ticket hỗ trợ, theo dõi yêu cầu, liên hệ qua điện thoại hoặc email. Hỗ trợ 24/7." />
        <meta name="keywords" content="hỗ trợ khách hàng, liên hệ, ticket, thuê xe máy Đà Nẵng" />
        <meta property="og:title" content="Hỗ Trợ Khách Hàng | Hưng Thịnh MotoRent" />
        <meta property="og:description" content="Trung tâm hỗ trợ khách hàng Hưng Thịnh MotoRent. Gửi ticket, liên hệ 24/7 qua điện thoại hoặc email." />
        <meta property="og:url" content="https://hungthinhmotor.replit.app/ho-tro" />
        <meta property="og:image" content="https://hungthinhmotor.replit.app/opengraph.jpg" />
        <meta property="og:locale" content="vi_VN" />
        <meta name="twitter:card" content="summary" />
        <meta name="twitter:title" content="Hỗ Trợ Khách Hàng | Hưng Thịnh MotoRent" />
        <meta name="twitter:description" content="Trung tâm hỗ trợ khách hàng. Gửi ticket, liên hệ 24/7." />
        <link rel="canonical" href="https://hungthinhmotor.replit.app/ho-tro" />
      </Helmet>
      <Navbar />
      <div className="pt-20 max-w-5xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{t("support", "title")}</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">{t("support", "subtitle")}</p>
        </div>

        {!isAuthenticated && (
          <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-xl p-5 mb-6 flex items-center gap-4">
            <AlertTriangle className="w-6 h-6 text-yellow-600 dark:text-yellow-400 flex-shrink-0" />
            <div>
              <p className="font-medium text-yellow-800 dark:text-yellow-200">{t("support", "loginAlert")}</p>
              <p className="text-sm text-yellow-600 dark:text-yellow-400 mt-0.5">
                <button onClick={() => setLocation("/dang-nhap")} className="underline font-medium">{t("support", "loginNow")}</button>
              </p>
            </div>
          </div>
        )}

        {success && (
          <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-4 mb-6 flex items-center gap-3">
            <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0" />
            <p className="text-green-800 dark:text-green-200 text-sm">{success}</p>
            <button onClick={() => setSuccess("")} className="ml-auto text-green-600"><X className="w-4 h-4" /></button>
          </div>
        )}

        <div className="flex gap-1 mb-6 bg-white dark:bg-gray-800 rounded-xl p-1.5 border dark:border-gray-700 w-fit shadow-sm">
          {TABS.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${activeTab === tab.id ? "bg-primary text-white shadow-sm" : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700"}`}>
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === "chat" && (
          <div className="bg-white dark:bg-gray-800 rounded-2xl border dark:border-gray-700 shadow-sm overflow-hidden" style={{ height: "520px" }}>
            <div className="px-5 py-4 border-b dark:border-gray-700 flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-primary flex items-center justify-center">
                <MessageSquare className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white text-sm">{t("support", "chatWithStaff")}</h3>
                <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-green-500" /><span className="text-xs text-green-600 dark:text-green-400">{t("support", "online")}</span></div>
              </div>
            </div>
            <div className="flex flex-col h-[calc(100%-73px)]">
              <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3 bg-gray-50/50 dark:bg-gray-900/30">
                {!isAuthenticated ? (
                  <div className="flex items-center justify-center h-full text-gray-400 text-sm">{t("support", "loginToChat")}</div>
                ) : loadingMsgs ? (
                  <div className="flex items-center justify-center h-full"><div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" /></div>
                ) : messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-gray-400">
                    <MessageSquare className="w-10 h-10 mb-2 opacity-30" />
                    <p className="text-sm">{t("support", "startChat")}</p>
                    <p className="text-xs mt-1">{t("support", "staffWillReply")}</p>
                  </div>
                ) : (
                  messages.map((m, i) => {
                    const isMe = m.nguoi_gui === "khach";
                    return (
                      <div key={m.id_chat || i} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                        {!isMe && (
                          <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center text-white text-xs font-bold mr-2 flex-shrink-0 mt-1">NV</div>
                        )}
                        <div className={`max-w-xs px-4 py-2.5 rounded-2xl text-sm shadow-sm ${isMe ? "bg-primary text-white rounded-br-sm" : "bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 rounded-bl-sm border dark:border-gray-700"}`}>
                          {!isMe && <p className="text-xs font-semibold mb-1 opacity-70">{"Admin"}</p>}
                          <p>{m.noi_dung}</p>
                          <p className={`text-xs mt-1 ${isMe ? "text-white/70" : "text-gray-400"}`}>{fmtTime(m.thoi_gian_gui)}</p>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={msgEndRef} />
              </div>
              <div className="px-5 py-3 border-t dark:border-gray-700 flex gap-2 bg-white dark:bg-gray-800">
                <input value={chatMsg} onChange={e => setChatMsg(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), sendChat())}
                  disabled={!isAuthenticated}
                  placeholder={isAuthenticated ? t("support", "chatPlaceholder") : t("support", "chatPlaceholderDisabled")}
                  className="flex-1 px-4 py-2.5 text-sm rounded-xl border dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50" />
                <button onClick={sendChat} disabled={!chatMsg.trim() || !isAuthenticated}
                  className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center disabled:opacity-40 hover:bg-primary/90 transition-colors flex-shrink-0">
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === "ticket" && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white">{t("support", "ticketTitle")}</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">{t("support", "ticketSubtitle")}</p>
              </div>
              {isAuthenticated && (
                <button onClick={() => setShowNewTicket(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90 transition-colors">
                  <Plus className="w-4 h-4" />{t("support", "newTicket")}
                </button>
              )}
            </div>

            {showNewTicket && (
              <div className="bg-white dark:bg-gray-800 rounded-2xl border dark:border-gray-700 p-6 mb-5 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="font-semibold text-gray-900 dark:text-white">{t("support", "createTicketTitle")}</h4>
                  <button onClick={() => { setShowNewTicket(false); setFormImgUrls([]); }} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t("support", "formTitle")} <span className="text-red-500">*</span></label>
                  <input value={form.tieu_de} onChange={e => setForm(p => ({ ...p, tieu_de: e.target.value }))} placeholder={t("support", "formTitlePlaceholder")}
                    className="w-full px-4 py-2.5 rounded-xl border dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t("support", "formContent")} <span className="text-red-500">*</span></label>
                  <textarea value={form.noi_dung} onChange={e => setForm(p => ({ ...p, noi_dung: e.target.value }))} rows={4} placeholder={t("support", "formContentPlaceholder")}
                    className="w-full px-4 py-2.5 rounded-xl border dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none" />
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t("support", "formAttachment")}</label>
                  <input ref={formFileRef} type="file" accept="image/*" multiple className="hidden" onChange={handleFormImgChange} />
                  <button type="button" onClick={() => formFileRef.current?.click()} disabled={formImgUploading}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-600 text-sm text-gray-500 dark:text-gray-400 hover:border-primary hover:text-primary dark:hover:border-primary dark:hover:text-primary transition-colors w-full disabled:opacity-50">
                    {formImgUploading
                      ? <><RefreshCw className="w-4 h-4 animate-spin" />{t("support", "uploading")}</>
                      : <><Paperclip className="w-4 h-4" />{t("support", "chooseImage")}</>
                    }
                  </button>
                  {formImgUrls.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {formImgUrls.map((url, i) => (
                        <div key={i} className="relative group">
                          <img src={url} alt="" className="h-20 rounded-xl object-cover border dark:border-gray-600" />
                          <button onClick={() => setFormImgUrls(prev => prev.filter((_, j) => j !== i))}
                            className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-500 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="mb-5">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t("support", "formPriority")}</label>
                  <select value={form.do_uu_tien} onChange={e => setForm(p => ({ ...p, do_uu_tien: e.target.value }))}
                    className="w-full px-4 py-2.5 rounded-xl border dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/50">
                    <option value="thap">{priorityTrans.thap}</option>
                    <option value="binh_thuong">{priorityTrans.binh_thuong}</option>
                    <option value="cao">{priorityTrans.cao}</option>
                    <option value="khan_cap">{priorityTrans.khan_cap}</option>
                  </select>
                </div>
                <div className="flex gap-3 justify-end">
                  <button onClick={() => { setShowNewTicket(false); setFormImgUrls([]); }} className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200">{t("support", "cancel")}</button>
                  <button onClick={createTicket} disabled={!form.tieu_de || !form.noi_dung || submitting}
                    className="flex items-center gap-2 px-5 py-2 bg-primary text-white rounded-xl text-sm font-medium disabled:opacity-50 hover:bg-primary/90 transition-colors">
                    {submitting ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Send className="w-4 h-4" />}
                    {t("support", "submitTicket")}
                  </button>
                </div>
              </div>
            )}

            {!isAuthenticated ? (
              <div className="bg-white dark:bg-gray-800 rounded-2xl border dark:border-gray-700 p-10 text-center text-gray-400">
                <Ticket className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="text-sm">{t("support", "loginToTicket")}</p>
              </div>
            ) : loadingTickets ? (
              <div className="flex justify-center py-10"><div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" /></div>
            ) : (
              <div className="flex gap-4">
                <div className={`${selectedTicket ? "w-1/2" : "w-full"} space-y-3`}>
                  {tickets.length === 0 ? (
                    <div className="bg-white dark:bg-gray-800 rounded-2xl border dark:border-gray-700 p-10 text-center text-gray-400">
                      <Ticket className="w-10 h-10 mx-auto mb-3 opacity-30" />
                      <p className="text-sm">{t("support", "noTickets")}</p>
                      <button onClick={() => setShowNewTicket(true)} className="mt-3 text-primary text-sm underline">{t("support", "createFirst")}</button>
                    </div>
                  ) : tickets.map(tk => {
                    const statusInfo = getTicketStatus(tk.trang_thai);
                    const Icon = statusInfo.icon;
                    return (
                      <div key={tk.id_ticket} onClick={() => openTicket(tk)}
                        className={`bg-white dark:bg-gray-800 rounded-xl border transition-all cursor-pointer hover:shadow-md ${selectedTicket?.id_ticket === tk.id_ticket ? "border-primary/50 shadow-md" : "dark:border-gray-700"}`}>
                        <div className="px-5 py-4 flex items-start gap-4">
                          <div className={`p-2 rounded-lg ${statusInfo.color} flex-shrink-0`}>
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="font-medium text-sm text-gray-900 dark:text-white truncate">{tk.tieu_de}</h4>
                              <span className={`text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0 ${statusInfo.color}`}>{statusInfo.label}</span>
                            </div>
                            <p className="text-xs text-gray-400 mt-1">#{tk.id_ticket} · {fmtDate(tk.thoi_gian_tao)}</p>
                          </div>
                          <ChevronRight className="w-4 h-4 text-gray-400 flex-shrink-0" />
                        </div>
                      </div>
                    );
                  })}
                </div>
                {selectedTicket && (
                  <div className="flex-1 bg-white dark:bg-gray-800 rounded-2xl border dark:border-gray-700 overflow-hidden flex flex-col" style={{ maxHeight: "560px" }}>
                    <div className="px-5 py-4 border-b dark:border-gray-700 flex items-center justify-between">
                      <div>
                        <h4 className="font-semibold text-sm text-gray-900 dark:text-white">{selectedTicket.tieu_de}</h4>
                        <span className={`text-xs ${getTicketStatus(selectedTicket.trang_thai).color} px-2 py-0.5 rounded-full`}>
                          {getTicketStatus(selectedTicket.trang_thai).label}
                        </span>
                      </div>
                      <button onClick={() => { setSelectedTicket(null); setTicketDetail(null); setReplyImgUrls([]); }} className="text-gray-400 hover:text-gray-600"><X className="w-4 h-4" /></button>
                    </div>
                    <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3 bg-gray-50/50 dark:bg-gray-900/30">
                      <div className="bg-white dark:bg-gray-800 rounded-xl p-3 border dark:border-gray-700 text-sm">
                        <p className="text-xs text-gray-500 font-medium mb-1">{t("support", "originalRequest")}</p>
                        {(() => { const { text, images } = parseTicketContent(ticketDetail?.noi_dung || selectedTicket.noi_dung || ""); return (<>
                          {text && <p className="text-gray-700 dark:text-gray-300">{text}</p>}
                          {images.length > 0 && <div className="flex flex-wrap gap-2 mt-2">{images.map((url: string, i: number) => <a key={i} href={url} target="_blank" rel="noreferrer"><img src={url} alt="" className="h-20 rounded-lg object-cover border dark:border-gray-600 hover:opacity-90 transition-opacity" /></a>)}</div>}
                        </>); })()}
                      </div>
                      {(ticketDetail?.phan_hoi || []).map((p: any, i: number) => {
                        const { text, images } = parseTicketContent(p.noi_dung || "");
                        return (
                          <div key={i} className={`flex ${p.nguoi_gui === "khach" ? "justify-end" : "justify-start"}`}>
                            <div className={`max-w-xs px-4 py-2.5 rounded-2xl text-sm shadow-sm ${p.nguoi_gui === "khach" ? "bg-primary text-white rounded-br-sm" : "bg-white dark:bg-gray-800 border dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-bl-sm"}`}>
                              {p.nguoi_gui !== "khach" && <p className="text-xs font-semibold mb-1 text-gray-400">{t("support", "staffLabel")}</p>}
                              {text && <p>{text}</p>}
                              {images.length > 0 && <div className="flex flex-wrap gap-1.5 mt-1.5">{images.map((url: string, j: number) => <a key={j} href={url} target="_blank" rel="noreferrer"><img src={url} alt="" className="h-20 rounded-lg object-cover border border-white/20 hover:opacity-90 transition-opacity" /></a>)}</div>}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    {selectedTicket.trang_thai !== "da_dong" && (
                      <div className="px-5 py-3 border-t dark:border-gray-700 bg-white dark:bg-gray-800 space-y-2">
                        {replyImgUrls.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {replyImgUrls.map((url, i) => (
                              <div key={i} className="relative group">
                                <img src={url} alt="" className="h-14 rounded-lg object-cover border dark:border-gray-600" />
                                <button onClick={() => setReplyImgUrls(prev => prev.filter((_, j) => j !== i))}
                                  className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                  <X className="w-2.5 h-2.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                        <div className="flex gap-2">
                          <input ref={replyFileRef} type="file" accept="image/*" multiple className="hidden" onChange={handleReplyImgChange} />
                          <button onClick={() => replyFileRef.current?.click()} disabled={replyImgUploading}
                            className="w-9 h-9 rounded-lg border dark:border-gray-600 flex items-center justify-center text-gray-400 hover:text-primary hover:border-primary transition-colors flex-shrink-0 disabled:opacity-50">
                            {replyImgUploading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Paperclip className="w-4 h-4" />}
                          </button>
                          <input value={ticketReply} onChange={e => setTicketReply(e.target.value)}
                            onKeyDown={e => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), sendTicketReply())}
                            placeholder={t("support", "replyPlaceholder")} className="flex-1 px-3 py-2 text-sm rounded-lg border dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50" />
                          <button onClick={sendTicketReply} disabled={!ticketReply.trim() && !replyImgUrls.length}
                            className="w-9 h-9 rounded-lg bg-primary text-white flex items-center justify-center disabled:opacity-40 flex-shrink-0 hover:bg-primary/90 transition-colors">
                            <Send className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === "lien-he" && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-white dark:bg-gray-800 rounded-2xl border dark:border-gray-700 p-7 text-center hover:shadow-lg transition-shadow">
              <div className="w-14 h-14 rounded-2xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center mx-auto mb-4">
                <Phone className="w-7 h-7 text-green-600 dark:text-green-400" />
              </div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-1">{t("support", "phone")}</h3>
              <p className="text-gray-500 dark:text-gray-400 text-sm mb-3">{t("support", "phone247")}</p>
              <a href="tel:0901234567" className="text-xl font-bold text-primary hover:underline">0901 234 567</a>
              <p className="text-xs text-gray-400 mt-2">{t("support", "phoneHours")}</p>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-2xl border dark:border-gray-700 p-7 text-center hover:shadow-lg transition-shadow">
              <div className="w-14 h-14 rounded-2xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center mx-auto mb-4">
                <Mail className="w-7 h-7 text-blue-600 dark:text-blue-400" />
              </div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-1">{t("support", "email")}</h3>
              <p className="text-gray-500 dark:text-gray-400 text-sm mb-3">{t("support", "emailReply")}</p>
              <a href="mailto:hungthinhhotro@gmail.com" className="text-base font-bold text-primary hover:underline">hungthinhhotro@gmail.com</a>
              <p className="text-xs text-gray-400 mt-2">{t("support", "emailDays")}</p>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-2xl border dark:border-gray-700 p-7 text-center hover:shadow-lg transition-shadow">
              <div className="w-14 h-14 rounded-2xl bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center mx-auto mb-4">
                <MessageSquare className="w-7 h-7 text-purple-600 dark:text-purple-400" />
              </div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-1">{t("support", "liveChat")}</h3>
              <p className="text-gray-500 dark:text-gray-400 text-sm mb-3">{t("support", "liveChatDesc")}</p>
              <button onClick={() => setActiveTab("chat")} className="text-base font-bold text-primary hover:underline">{t("support", "startChat")}</button>
              <p className="text-xs text-gray-400 mt-2">{t("support", "chatHours")}</p>
            </div>
            <div className="md:col-span-3 bg-white dark:bg-gray-800 rounded-2xl border dark:border-gray-700 p-6">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-4">{t("support", "faqTitle")}</h3>
              <div className="divide-y dark:divide-gray-700">
                {(translations[lang].support.faq as unknown as {q:string;a:string}[]).map((faq, i) => (
                  <div key={i}>
                    <button
                      className="w-full flex items-center justify-between gap-3 py-4 text-left group"
                      onClick={() => setOpenFaq(openFaq === i ? null : i)}
                    >
                      <span className="font-medium text-gray-900 dark:text-white text-sm group-hover:text-primary transition-colors">{faq.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 flex-shrink-0 text-gray-400 transition-transform duration-200 ${openFaq === i ? "rotate-180 text-primary" : ""}`}
                      />
                    </button>
                    {openFaq === i && (
                      <div className="pb-4 pr-7">
                        <p className="text-gray-500 dark:text-gray-400 text-sm leading-relaxed">{faq.a}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
