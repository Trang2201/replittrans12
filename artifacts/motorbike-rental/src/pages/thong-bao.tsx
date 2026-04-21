import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { useLocation } from "wouter";
import { useLang } from "@/lib/lang-context";
import { Bell, BellOff, CheckCheck, FileText, MessageSquare, Ticket, CreditCard, Package, ChevronRight, ArrowLeft, ShieldCheck, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { MainLayout } from "@/components/layout/MainLayout";

const API = import.meta.env.BASE_URL.replace(/\/$/, "") + "/api";

type ThongBaoLoai = "don_thue" | "tin_nhan" | "ticket" | "dat_coc" | "hop_dong" | "thanh_toan" | "giay_to" | "danh_gia";

interface ThongBao {
  id_thongbao: number;
  id_khach: number;
  tieu_de: string;
  noi_dung: string;
  loai: ThongBaoLoai;
  id_lien_ket: number | null;
  da_doc: boolean;
  thoi_gian: string;
}

const LOAI_INFO: Record<ThongBaoLoai, { label: string; icon: React.ElementType; color: string }> = {
  don_thue: { label: "Đơn thuê", icon: Package, color: "text-blue-500" },
  tin_nhan: { label: "Tin nhắn", icon: MessageSquare, color: "text-green-500" },
  ticket: { label: "Hỗ trợ", icon: Ticket, color: "text-orange-500" },
  dat_coc: { label: "Đặt cọc", icon: CreditCard, color: "text-purple-500" },
  hop_dong: { label: "Hợp đồng", icon: FileText, color: "text-indigo-500" },
  thanh_toan: { label: "Thanh toán", icon: CreditCard, color: "text-emerald-500" },
  giay_to: { label: "Giấy tờ", icon: ShieldCheck, color: "text-yellow-500" },
  danh_gia: { label: "Đánh giá", icon: Star, color: "text-amber-500" },
};

const LINK_MAP: Record<ThongBaoLoai, (id: number | null) => string | null> = {
  don_thue: (id) => id ? `/don-thue/${id}` : "/don-thue",
  tin_nhan: () => "/ho-tro",
  ticket: (id) => id ? `/ho-tro?ticket=${id}` : "/ho-tro",
  dat_coc: (id) => id ? `/don-thue/${id}` : "/don-thue",
  hop_dong: (id) => id ? `/don-thue/${id}` : "/don-thue",
  thanh_toan: (id) => id ? `/don-thue/${id}` : "/don-thue",
  giay_to: (id) => id ? `/don-thue/${id}` : "/don-thue",
  danh_gia: (id) => id ? `/don-thue/${id}` : "/don-thue",
};

function timeAgo(dt: string) {
  const diff = Date.now() - new Date(dt).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return "Vừa xong";
  if (min < 60) return `${min} phút trước`;
  const hrs = Math.floor(min / 60);
  if (hrs < 24) return `${hrs} giờ trước`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days} ngày trước`;
  return new Date(dt).toLocaleDateString("vi-VN");
}

export default function ThongBaoPage() {
  const { isAuthenticated, isStaff, isAdmin } = useAuth();
  const [, navigate] = useLocation();
  const { t } = useLang();
  const { toast } = useToast();
  const [list, setList] = useState<ThongBao[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);

  const isCustomer = isAuthenticated && !isStaff && !isAdmin;

  useEffect(() => {
    if (!isCustomer) { navigate("/"); return; }
    load();
  }, [isCustomer]);

  async function load() {
    setLoading(true);
    try {
      const r = await fetch(`${API}/thongbao/mine?limit=50`);
      if (r.ok) {
        const data = await r.json();
        setList(data.data || []);
        setUnread(data.unread || 0);
      }
    } finally {
      setLoading(false);
    }
  }

  async function markOne(id: number) {
    await fetch(`${API}/thongbao/${id}/doc`, { method: "PUT" });
    setList(prev => prev.map(n => n.id_thongbao === id ? { ...n, da_doc: true } : n));
    setUnread(prev => Math.max(0, prev - 1));
  }

  async function markAll() {
    await fetch(`${API}/thongbao/doc-tat-ca`, { method: "PUT" });
    setList(prev => prev.map(n => ({ ...n, da_doc: true })));
    setUnread(0);
    toast({ title: t("notifications", "markAll") });
  }

  async function handleClick(n: ThongBao) {
    if (!n.da_doc) await markOne(n.id_thongbao);
    const href = LINK_MAP[n.loai]?.(n.id_lien_ket);
    if (href) navigate(href);
  }

  if (!isCustomer) return null;

  return (
    <MainLayout>
      <div className="bg-background pb-16">
      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Back button */}
        <button
          onClick={() => navigate("/")}
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6 group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
          {t("notifications", "back")}
        </button>

        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Bell className="w-6 h-6 text-primary" />
            <h1 className="text-2xl font-bold">{t("notifications", "title")}</h1>
            {unread > 0 && (
              <Badge className="bg-primary text-primary-foreground">{unread} {t("notifications", "unread")}</Badge>
            )}
          </div>
          {unread > 0 && (
            <Button variant="outline" size="sm" onClick={markAll} className="gap-2">
              <CheckCheck className="w-4 h-4" /> {t("notifications", "markAll")}
            </Button>
          )}
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-20 rounded-xl bg-muted animate-pulse" />
            ))}
          </div>
        ) : list.length === 0 ? (
          <div className="text-center py-20 text-muted-foreground">
            <BellOff className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <p className="text-lg font-medium">{t("notifications", "empty")}</p>
            <p className="text-sm mt-1">{t("notifications", "emptyDesc")}</p>
          </div>
        ) : (
          <div className="space-y-2">
            {list.map(n => {
              const info = LOAI_INFO[n.loai];
              const Icon = info.icon;
              return (
                <button
                  key={n.id_thongbao}
                  onClick={() => handleClick(n)}
                  className={`w-full text-left rounded-xl border p-4 flex items-start gap-3 transition-all hover:shadow-md hover:border-primary/40 ${!n.da_doc ? "bg-primary/5 border-primary/20" : "bg-card border-border"}`}
                >
                  <div className={`mt-0.5 flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center ${!n.da_doc ? "bg-primary/10" : "bg-muted"}`}>
                    <Icon className={`w-4 h-4 ${info.color}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`font-semibold text-sm ${!n.da_doc ? "text-foreground" : "text-foreground/80"}`}>{n.tieu_de}</span>
                      {!n.da_doc && <span className="w-2 h-2 rounded-full bg-primary flex-shrink-0" />}
                    </div>
                    <p className="text-sm text-muted-foreground mt-0.5 leading-snug">{n.noi_dung}</p>
                    <div className="flex items-center gap-2 mt-1.5">
                      <span className="text-xs text-muted-foreground/70">{timeAgo(n.thoi_gian)}</span>
                      <span className="text-xs text-muted-foreground/40">·</span>
                      <span className={`text-xs font-medium ${info.color}`}>{info.label}</span>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground/40 flex-shrink-0 mt-2" />
                </button>
              );
            })}
          </div>
        )}
      </div>
      </div>
    </MainLayout>
  );
}
