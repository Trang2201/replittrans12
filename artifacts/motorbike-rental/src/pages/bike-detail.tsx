import { useState, useEffect, useRef } from "react";
import { Helmet } from "react-helmet-async";
import { MainLayout } from "@/components/layout/MainLayout";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { useGetXe } from "@workspace/api-client-react";
import { useParams, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/StatusBadge";
import {
  Loader2, ArrowLeft, Star, Settings, ShieldCheck,
  ShoppingCart, CheckCircle2, User,
  CalendarDays, Info, Clock, Gauge, Scale, Navigation2, Building2, Zap,
  Lightbulb,
} from "lucide-react";
import {
  format, startOfDay, addHours, parseISO, isAfter, isBefore,
} from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { TimePicker24h } from "@/components/shared/DateTimePicker24h";
import { useLang } from "@/lib/lang-context";
import {
  BookingCalendar,
  datetimeConflicts,
  type BlockedRange,
} from "@/components/shared/BookingCalendar";

function useCountdown(endDate: string | undefined) {
  const [left, setLeft] = useState("");
  useEffect(() => {
    if (!endDate) return;
    const update = () => {
      const diff = new Date(endDate).getTime() - Date.now();
      if (diff <= 0) { setLeft("Đã kết thúc"); return; }
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      if (h > 24) setLeft(`${Math.floor(h / 24)} ngày ${h % 24}h ${m}m`);
      else setLeft(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`);
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [endDate]);
  return left;
}

function FlashSaleBanner({ sale, giaSauGiam, giaGoc }: { sale: any; giaSauGiam: number; giaGoc: number }) {
  const countdown = useCountdown(sale.ngay_ket_thuc);
  const discountLabel = sale.loai_giam === "phan_tram" ? `-${sale.gia_tri}%` : `-${Number(sale.gia_tri).toLocaleString("vi-VN")}đ`;
  return (
    <div className="mb-6 rounded-2xl overflow-hidden border border-red-500/30 bg-gradient-to-r from-red-500/10 to-orange-500/10">
      <div className="flex items-center gap-3 px-4 py-2 bg-red-500 text-white">
        <Zap className="w-4 h-4 fill-white flex-shrink-0" />
        <span className="font-bold text-sm tracking-wide">⚡ FLASH SALE — {sale.ten_ma}</span>
        <span className="ml-auto text-xs bg-white/20 px-2 py-0.5 rounded font-medium">{discountLabel}</span>
      </div>
      <div className="px-4 py-3 flex items-center justify-between">
        <div>
          <div className="text-xs text-muted-foreground mb-0.5">Kết thúc sau</div>
          <div className="font-bold text-lg text-red-500">{countdown}</div>
        </div>
        <div className="text-right">
          <div className="text-xs text-muted-foreground line-through">{giaGoc.toLocaleString("vi-VN")}đ/ngày</div>
          <div className="font-bold text-xl text-red-500">{giaSauGiam.toLocaleString("vi-VN")}đ/ngày</div>
        </div>
      </div>
    </div>
  );
}

const API = import.meta.env.BASE_URL.replace(/\/$/, "") + "/api";

function StarRow({ score, max = 5 }: { score: number; max?: number }) {
  return (
    <div className="flex gap-0.5">
      {Array.from({ length: max }).map((_, i) => (
        <Star
          key={i}
          className={cn("w-4 h-4", i < Math.round(score) ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30")}
        />
      ))}
    </div>
  );
}

function AvailabilityCalendar({ xeId, onRangeSelect, selectedStart, selectedEnd }: {
  xeId: number;
  onRangeSelect?: (start: Date, end: Date) => void;
  selectedStart?: Date | null;
  selectedEnd?: Date | null;
}) {
  const [blocked, setBlocked] = useState<BlockedRange[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`${API}/xe/${xeId}/blocked-dates`)
      .then(r => r.json())
      .then(d => setBlocked(d.blocked || []))
      .catch(() => setBlocked([]))
      .finally(() => setLoading(false));
  }, [xeId]);

  return (
    <BookingCalendar
      blocked={blocked}
      loading={loading}
      selectedStart={selectedStart ?? null}
      selectedEnd={selectedEnd ?? null}
      onRangeSelect={(s, e) => onRangeSelect?.(s, e)}
    />
  );
}

export default function BikeDetail() {
  const { id } = useParams();
  const { isAuthenticated, isStaff, isAdmin } = useAuth();
  const { toast } = useToast();
  const { t } = useLang();

  const { data: bike, isLoading } = useGetXe(Number(id), { query: { refetchInterval: 30000 } });

  useEffect(() => {
    if (bike?.id_xe) {
      sessionStorage.setItem(
        "gio_hang_from_bike",
        JSON.stringify({ id_xe: bike.id_xe, ten_xe: bike.ten_xe, ts: Date.now() })
      );
    }
  }, [bike?.id_xe]);

  const [reviews, setReviews] = useState<any[]>([]);
  const [reviewsAvg, setReviewsAvg] = useState<number | null>(null);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewSlide, setReviewSlide] = useState(0);
  const [similarBikes, setSimilarBikes] = useState<any[]>([]);
  const sliderRef = useRef<HTMLDivElement>(null);
  const [activeImage, setActiveImage] = useState(0);
  const [addingToCart, setAddingToCart] = useState(false);
  const [addedToCart, setAddedToCart] = useState(false);
  const [selectedStart, setSelectedStart] = useState<Date | null>(null);
  const [selectedEnd, setSelectedEnd] = useState<Date | null>(null);
  const [startTime, setStartTime] = useState("08:00");
  const [endTime, setEndTime] = useState("17:00");
  const [blockedRanges, setBlockedRanges] = useState<BlockedRange[]>([]);

  useEffect(() => {
    if (!id) return;
    fetch(`${API}/xe/${id}/blocked-dates`)
      .then(r => r.json())
      .then(d => setBlockedRanges(d.blocked || []))
      .catch(() => {});
  }, [id]);

  useEffect(() => {
    if (!id) return;
    fetch(`${API}/danhgia?id_xe=${id}`)
      .then(r => r.json())
      .then(d => { setReviews(d.data || []); setReviewsAvg(d.avg_so_sao); })
      .catch(() => {})
      .finally(() => setReviewsLoading(false));
  }, [id]);

  useEffect(() => {
    if (!bike) return;
    const params = new URLSearchParams({ limit: "8" });
    if (bike.hang_xe) params.set("hang_xe", bike.hang_xe);
    fetch(`${API}/xe?${params.toString()}`)
      .then(r => r.json())
      .then(d => setSimilarBikes((d.data || []).filter((x: any) => x.id_xe !== bike.id_xe)))
      .catch(() => {});
  }, [bike]);

  const timeConflict = (() => {
    if (!selectedStart || !selectedEnd) return null;
    const startDT = new Date(`${format(selectedStart, "yyyy-MM-dd")}T${startTime}:00+07:00`);
    const endDT = new Date(`${format(selectedEnd, "yyyy-MM-dd")}T${endTime}:00+07:00`);
    if (isNaN(startDT.getTime()) || isNaN(endDT.getTime())) return null;
    if (!isAfter(endDT, startDT)) return null;
    // Kiểm tra conflict với 2h đệm sau mỗi đơn thuê
    for (const range of blockedRanges) {
      const s = parseISO(range.start);
      const e = addHours(parseISO(range.end), 2);
      if (isBefore(startDT, e) && isAfter(endDT, s)) return range;
    }
    return null;
  })();

  const isPastStart = (() => {
    if (!selectedStart) return false;
    const dt = new Date(`${format(selectedStart, "yyyy-MM-dd")}T${startTime}:00+07:00`);
    return dt <= new Date();
  })();

  const images: string[] = bike?.hinh_anh && bike.hinh_anh.length > 0
    ? bike.hinh_anh
    : ["https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=1200&q=80"];

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      toast({ title: t("bikeDetail", "loginRequired"), description: t("bikeDetail", "loginDesc") });
      return;
    }
    if (isStaff || isAdmin) {
      toast({ title: t("bikeDetail", "staffCannotAdd"), description: t("bikeDetail", "staffCannotAddDesc") });
      return;
    }
    setAddingToCart(true);
    try {
      const body: Record<string, string | number> = { id_xe: bike!.id_xe };
      if (selectedStart && selectedEnd) {
        body.ngay_thue = new Date(`${format(selectedStart, "yyyy-MM-dd")}T${startTime}:00+07:00`).toISOString();
        body.ngay_tra = new Date(`${format(selectedEnd, "yyyy-MM-dd")}T${endTime}:00+07:00`).toISOString();
      }
      const res = await fetch(`${API}/giohang/them`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error();
      setAddedToCart(true);
      toast({ title: t("bikeDetail", "addedSuccess"), description: bike!.ten_xe });
    } catch {
      toast({ variant: "destructive", title: "Lỗi", description: t("bikeDetail", "addError") });
    } finally {
      setAddingToCart(false);
    }
  };

  const buildBookingUrl = () => {
    const base = `/thanh-toan/${bike!.id_xe}?source=direct`;
    if (selectedStart && selectedEnd) {
      const params = new URLSearchParams({
        ngay_bat_dau: new Date(`${format(selectedStart, "yyyy-MM-dd")}T${startTime}:00+07:00`).toISOString(),
        ngay_ket_thuc: new Date(`${format(selectedEnd, "yyyy-MM-dd")}T${endTime}:00+07:00`).toISOString(),
      });
      return `${base}&${params.toString()}`;
    }
    return base;
  };

  if (isLoading) {
    return (
      <MainLayout>
        <div className="min-h-[60vh] flex items-center justify-center">
          <Loader2 className="w-10 h-10 animate-spin text-primary" />
        </div>
      </MainLayout>
    );
  }

  if (!bike) {
    return (
      <MainLayout>
        <div className="text-center py-24">
          <h2 className="text-2xl font-semibold">{t("bikeDetail", "notFound")}</h2>
          <Link href="/xe"><Button className="mt-4">{t("bikeDetail", "backToListBtn")}</Button></Link>
        </div>
      </MainLayout>
    );
  }

  const isBikeActive = bike.trang_thai !== "ngung_hoat_dong";
  const isAvailable = isBikeActive && !timeConflict && !isPastStart;

  const giaThue = Number(bike.gia_thue ?? 0).toLocaleString("vi-VN");
  const metaTitle = `${bike.ten_xe} — Cho Thuê ${giaThue}đ/ngày | Hưng Thịnh MotoRent`;
  const metaDesc = `Thuê xe ${bike.ten_xe} tại Đà Nẵng chỉ từ ${giaThue}đ/ngày. Xe biển số ${bike.bien_so}, tình trạng tốt. Đặt xe online nhanh chóng, giao xe tận nơi.`;
  const canonicalUrl = `https://hungthinhmotor.replit.app/xe/${bike.id_xe}`;

  return (
    <MainLayout>
      <Helmet>
        <title>{metaTitle}</title>
        <meta name="description" content={metaDesc} />
        <meta name="keywords" content={`thuê xe ${bike.ten_xe}, ${bike.hang_xe} cho thuê, thuê xe máy Đà Nẵng, ${bike.loai_xe ?? ""}`} />
        <meta property="og:title" content={metaTitle} />
        <meta property="og:description" content={metaDesc} />
        <meta property="og:url" content={canonicalUrl} />
        <meta property="og:type" content="product" />
        <meta property="og:locale" content="vi_VN" />
        {bike.hinh_anh?.[0]
          ? <meta property="og:image" content={bike.hinh_anh[0]} />
          : <meta property="og:image" content="https://hungthinhmotor.replit.app/opengraph.jpg" />}
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={metaTitle} />
        <meta name="twitter:description" content={metaDesc} />
        {bike.hinh_anh?.[0]
          ? <meta name="twitter:image" content={bike.hinh_anh[0]} />
          : <meta name="twitter:image" content="https://hungthinhmotor.replit.app/opengraph.jpg" />}
        <link rel="canonical" href={canonicalUrl} />
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Product",
          "name": bike.ten_xe,
          "description": metaDesc,
          "image": bike.hinh_anh?.[0] || "https://hungthinhmotor.replit.app/opengraph.jpg",
          "brand": { "@type": "Brand", "name": bike.hang_xe },
          ...(reviewsAvg !== null && reviews.length > 0 ? {
            "aggregateRating": {
              "@type": "AggregateRating",
              "ratingValue": reviewsAvg.toFixed(1),
              "reviewCount": reviews.length,
              "bestRating": "5",
              "worstRating": "1"
            }
          } : {}),
          "offers": {
            "@type": "Offer",
            "priceCurrency": "VND",
            "price": bike.gia_thue ?? 0,
            "availability": bike.trang_thai === "san_sang"
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
            "seller": { "@type": "Organization", "name": "Hưng Thịnh MotoRent" }
          }
        })}</script>
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Trang chủ", "item": "https://hungthinhmotor.replit.app/" },
            { "@type": "ListItem", "position": 2, "name": "Danh sách xe", "item": "https://hungthinhmotor.replit.app/xe" },
            { "@type": "ListItem", "position": 3, "name": bike.ten_xe, "item": canonicalUrl }
          ]
        })}</script>
      </Helmet>
      <div className="bg-secondary/20 border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Breadcrumb
            items={[
              { label: "Danh sách xe", href: "/xe" },
              { label: bike.ten_xe || "Chi tiết xe" },
            ]}
            className="mb-6"
          />

          <div className="flex flex-col lg:flex-row gap-12">
            {/* LEFT: Image Gallery */}
            <div className="w-full lg:w-3/5 space-y-3">
              <div className="relative aspect-[4/3] rounded-3xl overflow-hidden bg-card border border-border shadow-lg group">
                <img
                  src={images[activeImage]}
                  alt={bike.ten_xe}
                  className="w-full h-full object-cover transition-all duration-500"
                  loading="eager"
                  fetchPriority="high"
                  decoding="async"
                />
                {images.length > 1 && (
                  <>
                    <button
                      onClick={() => setActiveImage(i => (i - 1 + images.length) % images.length)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-background/80 backdrop-blur flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-background shadow"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setActiveImage(i => (i + 1) % images.length)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-background/80 backdrop-blur flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-background shadow"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <div className="absolute bottom-3 right-3 bg-black/50 text-white text-xs px-2 py-1 rounded-full">
                      {activeImage + 1} / {images.length}
                    </div>
                  </>
                )}
              </div>

              {images.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {images.map((img, i) => (
                    <button
                      key={i}
                      onClick={() => setActiveImage(i)}
                      className={cn(
                        "flex-shrink-0 w-20 h-16 rounded-xl overflow-hidden border-2 transition-all",
                        activeImage === i ? "border-primary shadow-md shadow-primary/20" : "border-border hover:border-primary/40"
                      )}
                    >
                      <img src={img} alt={`Ảnh ${i + 1}`} className="w-full h-full object-cover" loading="lazy" decoding="async" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* RIGHT: Details */}
            <div className="w-full lg:w-2/5 flex flex-col">
              <div className="mb-3 flex gap-2 flex-wrap">
                <StatusBadge status={bike.trang_thai} />
                {(bike as any).phan_khuc_ten && (
                  <div className="bg-foreground text-background px-2.5 py-0.5 rounded-full text-xs font-semibold flex items-center">
                    {(bike as any).phan_khuc_ten}
                  </div>
                )}
              </div>

              <h1 className="text-4xl font-bold text-foreground mb-2">{bike.ten_xe}</h1>

              {(reviewsAvg !== null || (bike.danh_gia_avg !== undefined && bike.danh_gia_avg !== null)) && (
                <div className="flex items-center gap-1 text-amber-500 font-medium mb-6">
                  <Star className="w-4 h-4 fill-current" />
                  <span>{(reviewsAvg ?? bike.danh_gia_avg)?.toFixed(1)} / 5.0</span>
                  <span className="text-muted-foreground text-sm ml-1">({reviews.length} {t("bikeDetail", "reviewsCount")})</span>
                </div>
              )}

              {/* Flash Sale Banner */}
              {(bike as any).flash_sale && (bike as any).gia_sau_giam != null && (
                <FlashSaleBanner
                  sale={(bike as any).flash_sale}
                  giaSauGiam={(bike as any).gia_sau_giam}
                  giaGoc={Number(bike.gia_thue ?? 0)}
                />
              )}

              {/* Price + Booking CTA */}
              <div className="bg-card border border-border rounded-2xl p-6 shadow-sm mb-6">
                {(bike as any).flash_sale && (bike as any).gia_sau_giam != null ? (
                  <div className="mb-5">
                    <div className="text-sm text-muted-foreground mb-1">Giá sau ưu đãi Flash Sale</div>
                    <div className="flex items-end gap-2 mb-1">
                      <span className="text-4xl font-bold text-red-500">{Number((bike as any).gia_sau_giam).toLocaleString("vi-VN")}đ</span>
                      <span className="text-foreground/60 mb-1">{t("bikeDetail", "perDay")}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground line-through">{Number(bike.gia_thue ?? 0).toLocaleString("vi-VN")}đ</span>
                      <span className="text-xs bg-red-500/15 text-red-400 border border-red-500/30 px-2 py-0.5 rounded-full font-medium">
                        {(bike as any).flash_sale.loai_giam === "phan_tram"
                          ? `-${(bike as any).flash_sale.gia_tri}%`
                          : `-${Number((bike as any).flash_sale.gia_tri).toLocaleString("vi-VN")}đ`}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="mb-5">
                    <div className="text-sm text-muted-foreground mb-1">{t("bikeDetail", "standardPrice")}</div>
                    <div className="flex items-end gap-2 text-primary">
                      <span className="text-4xl font-bold">{Number(bike.gia_thue ?? 0).toLocaleString("vi-VN")}đ</span>
                      <span className="text-foreground/60 mb-1">{t("bikeDetail", "perDay")}</span>
                    </div>
                  </div>
                )}

                {selectedStart && selectedEnd ? (
                  <div className="mb-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl px-4 py-3 space-y-3">
                    <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 font-medium text-sm">
                      <CalendarDays className="w-4 h-4" />
                      {t("bikeDetail", "selectedDateTime")}
                    </div>

                    {/* Nhận xe */}
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground font-medium">{t("bikeDetail", "pickupDate")}</p>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-foreground flex-1">
                          {format(selectedStart, "dd/MM/yyyy")}
                        </span>
                        <div className="flex items-center gap-1.5 bg-white dark:bg-background border border-amber-200 dark:border-amber-700 rounded-lg px-2 py-1">
                          <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 flex-shrink-0" />
                          <TimePicker24h value={startTime} onChange={setStartTime} />
                        </div>
                      </div>
                    </div>

                    {/* Trả xe */}
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground font-medium">{t("bikeDetail", "returnDate")}</p>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-foreground flex-1">
                          {format(selectedEnd, "dd/MM/yyyy")}
                        </span>
                        <div className="flex items-center gap-1.5 bg-white dark:bg-background border border-amber-200 dark:border-amber-700 rounded-lg px-2 py-1">
                          <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 flex-shrink-0" />
                          <TimePicker24h value={endTime} onChange={setEndTime} />
                        </div>
                      </div>
                    </div>

                    {isPastStart && (
                      <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2 text-xs text-red-700 dark:text-red-400 space-y-1">
                        <div className="flex items-center gap-1.5 font-semibold">
                          <Info className="w-3.5 h-3.5 flex-shrink-0" />
                          Giờ nhận xe đã qua!
                        </div>
                        <p>Vui lòng chọn thời gian nhận xe sau thời điểm hiện tại (giờ Việt Nam).</p>
                      </div>
                    )}

                    {!isPastStart && timeConflict && (() => {
                      const conflictEnd = parseISO(timeConflict.end);
                      const earliest = addHours(conflictEnd, 2);
                      return (
                        <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2 text-xs text-red-700 dark:text-red-400 space-y-1">
                          <div className="flex items-center gap-1.5 font-semibold">
                            <Info className="w-3.5 h-3.5 flex-shrink-0" />
                            Trùng lịch đặt xe!
                          </div>
                          <p>Xe đã được đặt từ <span className="font-medium">{format(parseISO(timeConflict.start), "dd/MM/yyyy HH:mm")}</span> đến <span className="font-medium">{format(conflictEnd, "dd/MM/yyyy HH:mm")}</span>.</p>
                          <p>Vui lòng đặt từ <span className="font-semibold text-red-800 dark:text-red-300">{format(earliest, "HH:mm dd/MM/yyyy")}</span> trở đi (sau 2h kiểm tra xe).</p>
                        </div>
                      );
                    })()}

                    <button
                      onClick={() => { setSelectedStart(null); setSelectedEnd(null); }}
                      className="text-xs text-amber-700 dark:text-amber-400 hover:underline mt-1"
                    >
                      {t("bikeDetail", "resetDate")}
                    </button>
                  </div>
                ) : selectedStart ? (
                  <div className="mb-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl px-4 py-3 text-sm">
                    <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 font-medium mb-1">
                      <CalendarDays className="w-4 h-4" />
                      {t("bikeDetail", "selectingReturn")}
                    </div>
                    <p className="text-xs text-muted-foreground">{t("bikeDetail", "selectReturnHint")}</p>
                  </div>
                ) : isBikeActive ? (
                  <div className={`mb-4 flex items-start gap-2 text-xs rounded-xl px-3 py-2.5 ${
                    bike.trang_thai === "dang_thue"
                      ? "text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800"
                      : "text-muted-foreground bg-secondary/60"
                  }`}>
                    <Info className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                    <span>
                      {bike.trang_thai === "dang_thue"
                        ? "Xe đang được thuê. Bạn vẫn có thể đặt lịch cho các ngày tiếp theo trên lịch bên dưới."
                        : t("bikeDetail", "selectDateHint")}
                    </span>
                  </div>
                ) : null}

                <div className="flex flex-col gap-2">
                  <Link href={isAvailable ? buildBookingUrl() : "#"}>
                    <Button
                      size="lg"
                      className="w-full h-12 rounded-xl shadow-lg hover:shadow-xl transition-all"
                      disabled={!isAvailable}
                    >
                      {!isBikeActive
                        ? t("bikeDetail", "unavailable")
                        : isPastStart
                          ? "Giờ nhận xe đã qua"
                          : timeConflict
                            ? `Bận đến ${format(addHours(parseISO(timeConflict.end), 2), "HH:mm dd/MM")}`
                            : (selectedStart && selectedEnd ? t("bikeDetail", "rentWithDates") : t("bikeDetail", "rentNow"))}
                    </Button>
                  </Link>

                  {!isStaff && !isAdmin && (
                    <Button
                      variant="outline"
                      size="lg"
                      className="w-full h-12 rounded-xl"
                      onClick={handleAddToCart}
                      disabled={addingToCart || addedToCart}
                    >
                      {addingToCart ? (
                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      ) : addedToCart ? (
                        <CheckCircle2 className="w-4 h-4 mr-2 text-green-500" />
                      ) : (
                        <ShoppingCart className="w-4 h-4 mr-2" />
                      )}
                      {addedToCart ? t("bikeDetail", "addedToCart") : t("bikeDetail", "addToCart")}
                    </Button>
                  )}
                </div>
              </div>

              {/* Specs */}
              <div className="space-y-4">
                <h3 className="font-semibold text-lg border-b border-border pb-2">{t("bikeDetail", "specs")}</h3>
                <div className="grid grid-cols-2 gap-4">
                  {bike.hang_xe && (
                    <div className="flex items-start gap-3">
                      <div className="p-2 bg-primary/10 text-primary rounded-lg"><Building2 className="w-4 h-4" /></div>
                      <div>
                        <div className="text-xs text-muted-foreground">Hãng xe</div>
                        <div className="font-medium text-sm">{bike.hang_xe}</div>
                      </div>
                    </div>
                  )}
                  {bike.nam_san_xuat && (
                    <div className="flex items-start gap-3">
                      <div className="p-2 bg-primary/10 text-primary rounded-lg"><Settings className="w-4 h-4" /></div>
                      <div>
                        <div className="text-xs text-muted-foreground">{t("bikeDetail", "year")}</div>
                        <div className="font-medium text-sm">{bike.nam_san_xuat}</div>
                      </div>
                    </div>
                  )}
                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-primary/10 text-primary rounded-lg"><Settings className="w-4 h-4" /></div>
                    <div>
                      <div className="text-xs text-muted-foreground">{t("bikeDetail", "plate")}</div>
                      <div className="font-medium text-sm">{bike.bien_so}</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-primary/10 text-primary rounded-lg"><ShieldCheck className="w-4 h-4" /></div>
                    <div>
                      <div className="text-xs text-muted-foreground">{t("bikeDetail", "color")}</div>
                      <div className="font-medium text-sm">{bike.mau_xe || t("bikeDetail", "updating")}</div>
                    </div>
                  </div>
                  {bike.loai_xe && (
                    <div className="flex items-start gap-3">
                      <div className="p-2 bg-primary/10 text-primary rounded-lg"><Settings className="w-4 h-4" /></div>
                      <div>
                        <div className="text-xs text-muted-foreground">{t("bikeDetail", "type")}</div>
                        <div className="font-medium text-sm capitalize">{bike.loai_xe.replace("_", " ")}</div>
                      </div>
                    </div>
                  )}
                  {(bike as any).trong_luong != null && (
                    <div className="flex items-start gap-3">
                      <div className="p-2 bg-primary/10 text-primary rounded-lg"><Scale className="w-4 h-4" /></div>
                      <div>
                        <div className="text-xs text-muted-foreground">Trọng lượng</div>
                        <div className="font-medium text-sm">{(bike as any).trong_luong} kg</div>
                      </div>
                    </div>
                  )}
                  {(bike as any).dung_tich_cc != null && (
                    <div className="flex items-start gap-3">
                      <div className="p-2 bg-primary/10 text-primary rounded-lg"><Gauge className="w-4 h-4" /></div>
                      <div>
                        <div className="text-xs text-muted-foreground">Dung tích xi-lanh</div>
                        <div className="font-medium text-sm">{(bike as any).dung_tich_cc} cc</div>
                      </div>
                    </div>
                  )}
                  {(bike as any).muc_dich && (
                    <div className="flex items-start gap-3">
                      <div className="p-2 bg-primary/10 text-primary rounded-lg"><Navigation2 className="w-4 h-4" /></div>
                      <div>
                        <div className="text-xs text-muted-foreground">Mục đích</div>
                        <div className="font-medium text-sm">
                          {{ di_pho: "Đi phố", di_phuot: "Đi phượt", di_xa: "Đi xa" }[(bike as any).muc_dich as string] || (bike as any).muc_dich}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {bike.mo_ta && (
                <div className="mt-6">
                  <h3 className="font-semibold text-lg border-b border-border pb-2 mb-3">{t("bikeDetail", "description")}</h3>
                  <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap text-sm">{bike.mo_ta}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Availability Calendar Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 border-b border-border">
        <div className="flex items-center gap-3 mb-6">
          <h2 className="text-2xl font-bold">{t("bikeDetail", "checkAvailability")}</h2>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6 items-start">
          <AvailabilityCalendar
            xeId={Number(id)}
            selectedStart={selectedStart}
            selectedEnd={selectedEnd}
            onRangeSelect={(s, e) => { setSelectedStart(s); setSelectedEnd(e); }}
          />

          {/* Guide box */}
          <div className="bg-card border border-border rounded-2xl p-5 space-y-5">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Lightbulb className="w-4 h-4 text-primary" />
              </div>
              <h3 className="font-semibold text-sm">Hướng dẫn chọn ngày</h3>
            </div>

            <ol className="space-y-3">
              {[
                t("bikeDetail", "guidanceStep1"),
                t("bikeDetail", "guidanceStep2"),
                t("bikeDetail", "guidanceStep3"),
                t("bikeDetail", "guidanceStep4"),
                t("bikeDetail", "guidanceStep5"),
              ].map((text, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span className="flex-shrink-0 w-5 h-5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center mt-0.5">
                    {i + 1}
                  </span>
                  <span className="text-xs text-muted-foreground leading-relaxed">{text}</span>
                </li>
              ))}
            </ol>

            <div className="border-t border-border pt-4 space-y-2">
              <p className="text-xs font-medium text-foreground mb-2">Chú thích màu sắc</p>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="w-3 h-3 rounded-sm bg-gray-300 dark:bg-gray-600 flex-shrink-0" />
                Ngày đã đặt / bảo trì
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="w-3 h-3 rounded-sm bg-amber-300 dark:bg-amber-600 flex-shrink-0" />
                Bận một phần (có thể đặt)
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="w-3 h-3 rounded-sm bg-primary flex-shrink-0" />
                Ngày đang chọn
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex items-center gap-4 mb-8">
          <h2 className="text-2xl font-bold">{t("bikeDetail", "customerReviews")}</h2>
          {!reviewsLoading && reviewsAvg !== null && (
            <div className="flex items-center gap-2 bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 px-3 py-1.5 rounded-xl border border-amber-200 dark:border-amber-800">
              <Star className="w-4 h-4 fill-current" />
              <span className="font-bold">{reviewsAvg?.toFixed(1)}</span>
              <span className="text-sm">/ 5.0 ({reviews.length} {t("bikeDetail", "reviewsCount")})</span>
            </div>
          )}
        </div>

        {reviewsLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : reviews.length === 0 ? (
          <div className="text-center py-16 bg-card rounded-2xl border border-border">
            <Star className="w-12 h-12 text-muted-foreground/20 mx-auto mb-3" />
            <p className="text-muted-foreground">{t("bikeDetail", "noReviewsDesc")}</p>
          </div>
        ) : (() => {
          const CHUNK = 3;
          const slides = Array.from({ length: Math.ceil(reviews.length / CHUNK) }, (_, i) =>
            reviews.slice(i * CHUNK, i * CHUNK + CHUNK)
          );
          const totalSlides = slides.length;
          return (
            <div className="relative mx-6">
              <div className="overflow-hidden rounded-2xl">
                <div
                  className="flex transition-transform duration-500 ease-in-out"
                  style={{ transform: `translateX(-${reviewSlide * (100 / totalSlides)}%)`, width: `${totalSlides * 100}%` }}
                >
                  {slides.map((group, gi) => (
                    <div key={gi} style={{ width: `${100 / totalSlides}%` }} className="flex-shrink-0 grid grid-cols-1 sm:grid-cols-3 gap-5 px-1">
                      {group.map((dg: any) => (
                        <div key={dg.id_danhgia} className="bg-card p-5 rounded-2xl border border-border hover:shadow-md transition-shadow">
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                                <User className="w-4 h-4 text-primary" />
                              </div>
                              <div>
                                <div className="font-medium text-sm">{dg.ten_khach || "Khách hàng"}</div>
                                <div className="text-xs text-muted-foreground">
                                  {dg.thoi_gian_tao ? format(new Date(dg.thoi_gian_tao), "dd/MM/yyyy") : ""}
                                </div>
                              </div>
                            </div>
                            <StarRow score={dg.so_sao} />
                          </div>
                          {dg.noi_dung && (
                            <p className="text-muted-foreground text-sm leading-relaxed">{dg.noi_dung}</p>
                          )}
                          {dg.phan_hoi && (
                            <div className="mt-3 pt-3 border-t border-border/50">
                              <p className="text-xs text-muted-foreground font-medium mb-1">{t("bikeDetail", "motoRentReply")}</p>
                              <p className="text-xs text-foreground leading-relaxed">{dg.phan_hoi}</p>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
              {totalSlides > 1 && (
                <>
                  <button
                    onClick={() => setReviewSlide(s => Math.max(0, s - 1))}
                    className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-6 w-9 h-9 rounded-full bg-card border border-border shadow-md flex items-center justify-center hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all"
                    aria-label="Trước"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setReviewSlide(s => Math.min(totalSlides - 1, s + 1))}
                    className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-6 w-9 h-9 rounded-full bg-card border border-border shadow-md flex items-center justify-center hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all"
                    aria-label="Tiếp"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <div className="flex items-center justify-center gap-2 mt-6">
                    {slides.map((_, i) => (
                      <button
                        key={i}
                        onClick={() => setReviewSlide(i)}
                        className={`rounded-full transition-all duration-300 ${i === reviewSlide ? "w-5 h-2 bg-primary" : "w-2 h-2 bg-border hover:bg-primary/40"}`}
                        aria-label={`Slide ${i + 1}`}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
          );
        })()}
      </div>

      {/* Xe tương tự */}
      {similarBikes.length > 0 && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-t border-border">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold">Xe tương tự</h2>
            <div className="flex gap-2">
              <button
                onClick={() => sliderRef.current?.scrollBy({ left: -320, behavior: "smooth" })}
                className="w-9 h-9 rounded-full border border-border bg-card hover:bg-muted transition-colors flex items-center justify-center shadow-sm"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => sliderRef.current?.scrollBy({ left: 320, behavior: "smooth" })}
                className="w-9 h-9 rounded-full border border-border bg-card hover:bg-muted transition-colors flex items-center justify-center shadow-sm"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div
            ref={sliderRef}
            className="flex gap-4 overflow-x-auto pb-3 scroll-smooth snap-x snap-mandatory"
            style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
          >
            {similarBikes.map(xe => (
              <Link key={xe.id_xe} href={`/xe/${xe.id_xe}`} className="snap-start flex-shrink-0 w-56 group">
                <div className="bg-card border border-border rounded-2xl overflow-hidden hover:shadow-lg hover:border-primary/30 transition-all duration-200 h-full flex flex-col">
                  <div className="aspect-[4/3] overflow-hidden bg-muted relative">
                    <img
                      src={xe.anh_chinh || "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=600&q=70"}
                      alt={xe.ten_xe}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                      decoding="async"
                    />
                    <StatusBadge status={xe.trang_thai} className="absolute top-2 left-2 text-[10px] px-2 py-0.5" />
                  </div>
                  <div className="p-3 flex flex-col gap-1 flex-1">
                    <div className="text-xs text-muted-foreground">{xe.hang_xe}</div>
                    <div className="font-semibold text-sm leading-tight line-clamp-2 group-hover:text-primary transition-colors">{xe.ten_xe}</div>
                    <div className="mt-auto pt-2 flex items-center justify-between">
                      <span className="text-primary font-bold text-sm">{Number(xe.gia_thue).toLocaleString("vi-VN")}đ</span>
                      <span className="text-xs text-muted-foreground">/ngày</span>
                    </div>
                    {xe.danh_gia_avg && (
                      <div className="flex items-center gap-1 text-amber-500 text-xs">
                        <Star className="w-3 h-3 fill-current" />
                        <span>{Number(xe.danh_gia_avg).toFixed(1)}</span>
                      </div>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </MainLayout>
  );
}
