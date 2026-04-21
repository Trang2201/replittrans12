import { MainLayout } from "@/components/layout/MainLayout";
import { useAuth } from "@/lib/auth-context";
import { useListDonThue } from "@workspace/api-client-react";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { format } from "date-fns";
import { Link } from "wouter";
import { useState, useEffect } from "react";
import { Loader2, FileText, ChevronRight, Plus } from "lucide-react";
import { useLang } from "@/lib/lang-context";
import translations from "@/lib/translations";

const formatDate = (val: string | null | undefined) => {
  if (!val) return "N/A";
  const d = new Date(val);
  return isNaN(d.getTime()) ? "N/A" : format(d, "dd/MM/yyyy");
};

export default function CustomerDashboard() {
  const { user } = useAuth();
  const { t, lang } = useLang();
  const [filterStatus, setFilterStatus] = useState("");
  const { data: ordersData, isLoading } = useListDonThue(filterStatus ? { trang_thai: filterStatus } : undefined);

  const orders: any[] = ordersData?.data || [];
  const statusTrans = translations[lang].dashboard.status as Record<string, string>;

  const STATUS_FILTERS = [
    { value: "", label: t("dashboard", "all") },
    { value: "cho_xac_nhan", label: statusTrans.cho_xac_nhan },
    { value: "cho_ky_hop_dong", label: statusTrans.cho_ky_hop_dong },
    { value: "cho_nhan_xe", label: statusTrans.cho_nhan_xe },
    { value: "dang_thue", label: statusTrans.dang_thue },
    { value: "hoan_tat", label: statusTrans.hoan_tat },
    { value: "huy", label: statusTrans.huy },
  ];

  useEffect(() => {
    if (ordersData) {
      console.log("Bookings from API:", ordersData.data, "total:", ordersData.total, "page:", 1);
    }
  }, [ordersData]);

  return (
    <MainLayout>
      <div className="bg-black text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-display font-bold text-white">{t("dashboard", "greeting")}, {(user as any)?.ten || (user as any)?.ten_tai_khoan}!</h1>
          <p className="text-white/60 mt-2">{t("dashboard", "subtitle")}</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <h2 className="text-2xl font-bold">{t("dashboard", "rentalOrders")}</h2>
          <Link href="/xe">
            <button className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors shadow-sm">
              <Plus className="w-4 h-4" /> {t("dashboard", "newRental")}
            </button>
          </Link>
        </div>

        {/* Status filter pills */}
        <div className="flex flex-wrap gap-2 mb-6">
          {STATUS_FILTERS.map(f => (
            <button
              key={f.value}
              onClick={() => setFilterStatus(f.value)}
              className={`px-3.5 py-1.5 rounded-full text-sm font-medium transition-all ${
                filterStatus === f.value
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-card border border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
        ) : orders.length === 0 ? (
          <div className="text-center py-16 bg-card rounded-3xl border border-border">
            <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-bold mb-2">
              {filterStatus ? t("dashboard", "noOrders") : t("dashboard", "noOrders")}
            </h3>
            <p className="text-muted-foreground text-sm mb-4">{t("dashboard", "noOrdersDesc")}</p>
            {!filterStatus && (
              <Link href="/xe" className="text-primary hover:underline font-medium">{t("dashboard", "browseNow")}</Link>
            )}
            {filterStatus && (
              <button onClick={() => setFilterStatus("")} className="text-primary hover:underline font-medium">{t("dashboard", "all")}</button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order: any) => (
              <Link key={order.id_don} href={`/don-thue/${order.id_don}`}>
                <div className="bg-card p-5 rounded-2xl border border-border shadow-sm transition-all duration-200 hover:border-[#E4EC04] hover:shadow-[0_0_14px_5px_rgba(228,236,4,0.2)] dark:hover:shadow-[0_0_14px_5px_rgba(228,236,4,0.13)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 cursor-pointer group">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-1.5">
                      <span className="font-bold text-foreground">#{order.id_don}</span>
                      <StatusBadge status={order.trang_thai} />
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {t("dashboard", "from")}: <span className="font-medium text-foreground">{order.ngay_thue ? formatDate(order.ngay_thue) : formatDate(order.ngay_dat)}</span>
                      {(order.ngay_tra || order.han_ky_hop_dong) && (
                        <> &mdash; {t("dashboard", "to")}: <span className="font-medium text-foreground">{formatDate(order.ngay_tra || order.han_ky_hop_dong)}</span></>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end border-t sm:border-0 border-border/50 pt-3 sm:pt-0">
                    <div className="text-right">
                      <div className="text-xs text-muted-foreground">{t("dashboard", "total")}</div>
                      <div className="font-bold text-lg text-primary">{Number(order.tong_gia_thue || 0).toLocaleString("vi-VN")}đ</div>
                    </div>
                    <div className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-colors flex-shrink-0">
                      <ChevronRight className="w-4 h-4" />
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </MainLayout>
  );
}
