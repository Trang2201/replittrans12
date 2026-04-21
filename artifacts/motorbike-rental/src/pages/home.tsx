import { Helmet } from "react-helmet-async";
import { MainLayout } from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { ArrowRight, ShieldCheck, Clock, Calendar, Star, ExternalLink, ChevronLeft, ChevronRight, MapPin, Phone, Mail, Navigation } from "lucide-react";
import { useListXe } from "@workspace/api-client-react";
import { BikeCard } from "@/components/shared/BikeCard";
import { Skeleton } from "@/components/ui/skeleton";
import { useLang } from "@/lib/lang-context";
import { useState, lazy, Suspense } from "react";

const StoreMap = lazy(() => import("@/components/shared/StoreMap").then(m => ({ default: m.StoreMap })));

const GOOGLE_REVIEWS = [
  { name: "Nguyễn Minh Tuấn", avatar: "NT", rating: 5, date: "2 tuần trước", text: "Thuê xe ở đây rất tuyệt! Xe sạch sẽ, máy chạy êm, nhân viên nhiệt tình hỗ trợ từ đầu đến cuối. Giá hợp lý so với chất lượng. Chắc chắn sẽ quay lại lần sau." },
  { name: "Sophie Leclerc", avatar: "SL", rating: 5, date: "1 tháng trước", text: "Amazing experience! The bike was in perfect condition and the staff was super helpful. The online booking system made everything so easy. Highly recommend for tourists!" },
  { name: "Trần Thị Hoa", avatar: "TH", rating: 4, date: "3 tuần trước", text: "Xe tốt, giao xe đúng giờ. Thủ tục nhanh gọn, không mất nhiều thời gian chờ đợi. Nhân viên giải thích rõ ràng về hợp đồng và chính sách bảo hiểm." },
  { name: "David Nguyen", avatar: "DN", rating: 5, date: "5 ngày trước", text: "Best motorbike rental in Da Nang! Very transparent pricing, no hidden fees. The app made tracking my rental super convenient. Will definitely use again on my next trip." },
];

const TRIPADVISOR_REVIEWS = [
  { name: "James T.", avatar: "JT", rating: 5, date: "Tháng 3/2026", text: "Rented for a week to explore Da Nang and Hoi An. Bikes were well-maintained, helmets provided. The staff even gave us great tips on routes. Excellent service overall!" },
  { name: "Lê Văn Khánh", avatar: "LK", rating: 5, date: "Tháng 2/2026", text: "Dịch vụ xuất sắc! Đặt xe online rất dễ dàng, nhận xe nhanh. Xe Honda Air Blade chạy cực kỳ ổn. Sẽ giới thiệu cho bạn bè khi đến Đà Nẵng." },
  { name: "Maria Garcia", avatar: "MG", rating: 4, date: "Tháng 4/2026", text: "Very professional service. Booking was straightforward and the bike was ready when we arrived. Great value for money compared to other rental shops in the area." },
  { name: "Phạm Quốc Bảo", avatar: "PB", rating: 5, date: "Tháng 1/2026", text: "Đây là lần thứ 3 tôi thuê xe ở đây rồi. Luôn hài lòng với chất lượng phục vụ. Xe mới, an toàn, giá tốt. Đội ngũ nhân viên thân thiện và chuyên nghiệp." },
];

function StarRow({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5">
      {[1,2,3,4,5].map(i => (
        <Star key={i} className={`w-3.5 h-3.5 ${i <= rating ? "fill-yellow-400 text-yellow-400" : "fill-muted text-muted"}`} />
      ))}
    </div>
  );
}

function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" className="w-5 h-5" xmlns="http://www.w3.org/2000/svg">
      <path fill="#4285F4" d="M45.12 24.5c0-1.56-.14-3.06-.4-4.5H24v8.51h11.84c-.51 2.75-2.06 5.08-4.39 6.64v5.52h7.11c4.16-3.83 6.56-9.47 6.56-16.17z"/>
      <path fill="#34A853" d="M24 46c5.94 0 10.92-1.97 14.56-5.33l-7.11-5.52c-1.97 1.32-4.49 2.1-7.45 2.1-5.73 0-10.58-3.87-12.31-9.07H4.34v5.7C7.96 41.07 15.4 46 24 46z"/>
      <path fill="#FBBC05" d="M11.69 28.18C11.25 26.86 11 25.45 11 24s.25-2.86.69-4.18v-5.7H4.34C2.85 17.09 2 20.45 2 24c0 3.55.85 6.91 2.34 9.88l7.35-5.7z"/>
      <path fill="#EA4335" d="M24 10.75c3.23 0 6.13 1.11 8.41 3.29l6.31-6.31C34.91 4.18 29.93 2 24 2 15.4 2 7.96 6.93 4.34 14.12l7.35 5.7c1.73-5.2 6.58-9.07 12.31-9.07z"/>
    </svg>
  );
}

function TripAdvisorLogo() {
  return (
    <svg viewBox="0 0 100 40" className="h-5 w-auto" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="20" cy="20" rx="18" ry="18" fill="#00AF87"/>
      <ellipse cx="20" cy="20" rx="9" ry="9" fill="white"/>
      <ellipse cx="20" cy="20" rx="4.5" ry="4.5" fill="#00AF87"/>
      <ellipse cx="80" cy="20" rx="18" ry="18" fill="#FF0000"/>
      <ellipse cx="80" cy="20" rx="9" ry="9" fill="white"/>
      <ellipse cx="80" cy="20" rx="4.5" ry="4.5" fill="#FF0000"/>
      <text x="50" y="26" textAnchor="middle" fontSize="14" fontWeight="bold" fill="#00AF87" fontFamily="Arial">trip</text>
    </svg>
  );
}

function ReviewCard({ review, platform }: { review: any; platform: "google" | "tripadvisor" }) {
  const colors: Record<string, string> = { A:"bg-blue-500", B:"bg-green-500", C:"bg-purple-500", D:"bg-orange-500", E:"bg-red-500", F:"bg-pink-500", G:"bg-indigo-500", H:"bg-teal-500", J:"bg-cyan-500", K:"bg-amber-500", L:"bg-lime-500", M:"bg-emerald-500", N:"bg-sky-500", P:"bg-violet-500", Q:"bg-fuchsia-500", R:"bg-rose-500", S:"bg-slate-500", T:"bg-yellow-500" };
  const letter = review.avatar[0];
  const bg = colors[letter] || "bg-primary";
  return (
    <div className="bg-card border border-border rounded-2xl p-5 flex flex-col gap-3 hover:shadow-md hover:border-primary/20 transition-all">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-full ${bg} text-white flex items-center justify-center text-sm font-bold flex-shrink-0`}>
            {review.avatar}
          </div>
          <div>
            <p className="text-sm font-semibold leading-tight">{review.name}</p>
            <p className="text-xs text-muted-foreground">{review.date}</p>
          </div>
        </div>
        <div className="flex-shrink-0 opacity-80">
          {platform === "google" ? <GoogleLogo /> : <TripAdvisorLogo />}
        </div>
      </div>
      <StarRow rating={review.rating} />
      <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3">{review.text}</p>
    </div>
  );
}

const ALL_REVIEWS = [
  { ...GOOGLE_REVIEWS[0], platform: "google" as const },
  { ...TRIPADVISOR_REVIEWS[0], platform: "tripadvisor" as const },
  { ...GOOGLE_REVIEWS[1], platform: "google" as const },
  { ...TRIPADVISOR_REVIEWS[1], platform: "tripadvisor" as const },
  { ...GOOGLE_REVIEWS[2], platform: "google" as const },
  { ...TRIPADVISOR_REVIEWS[2], platform: "tripadvisor" as const },
  { ...GOOGLE_REVIEWS[3], platform: "google" as const },
  { ...TRIPADVISOR_REVIEWS[3], platform: "tripadvisor" as const },
];

const PER_SLIDE = 3;
const SLIDES = Array.from({ length: Math.ceil(ALL_REVIEWS.length / PER_SLIDE) }, (_, i) =>
  ALL_REVIEWS.slice(i * PER_SLIDE, i * PER_SLIDE + PER_SLIDE)
);

export default function Home() {
  const { data: bikesRes, isLoading } = useListXe({ limit: 4, trang_thai: 'san_sang' }, { query: { refetchInterval: 30000 } });
  const { t } = useLang();
  const [slide, setSlide] = useState(0);
  const prev = () => setSlide(s => (s - 1 + SLIDES.length) % SLIDES.length);
  const next = () => setSlide(s => (s + 1) % SLIDES.length);

  return (
    <MainLayout>
      <Helmet>
        <title>Hưng Thịnh MotoRent — Thuê Xe Máy Đà Nẵng Uy Tín</title>
        <meta name="description" content="Dịch vụ thuê xe máy uy tín tại Đà Nẵng. Đặt xe online nhanh chóng, xe mới sạch sẽ, giá hợp lý. Đa dạng dòng xe từ xe số, xe tay ga đến xe phân khối lớn." />
        <meta name="keywords" content="thuê xe máy Đà Nẵng, cho thuê xe máy, đặt xe online, xe tay ga, xe số, Honda, Yamaha, VinFast, giá rẻ" />
        <meta property="og:title" content="Hưng Thịnh MotoRent — Thuê Xe Máy Đà Nẵng Uy Tín" />
        <meta property="og:description" content="Dịch vụ thuê xe máy uy tín tại Đà Nẵng. Đặt xe online nhanh chóng, xe mới sạch sẽ, giá hợp lý." />
        <meta property="og:url" content="https://hungthinhmotor.replit.app/" />
        <meta property="og:image" content="https://hungthinhmotor.replit.app/opengraph.jpg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:locale" content="vi_VN" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Hưng Thịnh MotoRent — Thuê Xe Máy Đà Nẵng Uy Tín" />
        <meta name="twitter:description" content="Dịch vụ thuê xe máy uy tín tại Đà Nẵng. Đặt xe online nhanh chóng, xe mới sạch sẽ, giá hợp lý." />
        <meta name="twitter:image" content="https://hungthinhmotor.replit.app/opengraph.jpg" />
        <link rel="canonical" href="https://hungthinhmotor.replit.app/" />
      </Helmet>
      {/* Hero Section */}
      <section className="relative min-h-[85vh] flex items-center pt-10 overflow-hidden">
        <div className="absolute inset-0 z-0">
          <picture>
            <source srcSet={`${import.meta.env.BASE_URL}images/hero-bg.webp`} type="image/webp" />
            <img
              src={`${import.meta.env.BASE_URL}images/hero-bg.png`}
              alt="Hero"
              className="w-full h-full object-cover object-[70%_center]"
              fetchPriority="high"
              decoding="sync"
              width={1408}
              height={768}
            />
          </picture>
          <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/50 to-black/10" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <div className="max-w-2xl">
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-display font-extrabold leading-[1.1] text-white mb-6">
              {t("home", "heroTitle1")} <br/>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-orange-400">{t("home", "heroTitle2")}</span>
            </h1>
            <p className="text-lg md:text-xl text-white/80 mb-10 leading-relaxed max-w-xl text-balance">
              {t("home", "heroDesc")}
            </p>

            <div className="flex flex-col sm:flex-row gap-4">
              <Link href="/xe">
                <Button size="lg" className="w-full sm:w-auto text-lg h-14 px-8 rounded-2xl shadow-xl shadow-primary/25 hover:shadow-primary/40 transition-all hover:-translate-y-1">
                  {t("home", "explore")} <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-24 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-display font-bold mb-4">{t("home", "whyTitle")}</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">{t("home", "whyDesc")}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { icon: ShieldCheck, title: t("home", "feature1Title"), desc: t("home", "feature1Desc") },
              { icon: Calendar,    title: t("home", "feature2Title"), desc: t("home", "feature2Desc") },
              { icon: Clock,       title: t("home", "feature3Title"), desc: t("home", "feature3Desc") },
            ].map((f, i) => (
              <div key={i} className="bg-card p-8 rounded-3xl border border-border shadow-lg shadow-black/5 hover:shadow-xl hover:border-primary/30 transition-all group">
                <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-6 group-hover:scale-110 group-hover:bg-primary group-hover:text-white transition-all">
                  <f.icon className="w-7 h-7" />
                </div>
                <h3 className="text-xl font-bold mb-3">{f.title}</h3>
                <p className="text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Reviews Section */}
      <section className="py-24 bg-background border-t border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-4">
            <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary mb-3 px-3 py-1 rounded-full bg-primary/10 border border-primary/20">
              Đánh giá từ khách hàng
            </span>
            <h2 className="text-3xl md:text-4xl font-display font-bold mb-3">Họ nói gì về chúng tôi?</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">Hơn 500 đánh giá thực tế từ khách thuê xe trên Google & TripAdvisor</p>
          </div>

          {/* Platform Badges */}
          <div className="flex items-center justify-center gap-6 mb-12 flex-wrap">
            <a href="#" className="flex items-center gap-2.5 bg-card border border-border rounded-2xl px-5 py-3 hover:border-primary/30 hover:shadow-md transition-all group">
              <GoogleLogo />
              <div className="text-left">
                <div className="flex items-center gap-1">
                  <span className="text-lg font-extrabold leading-none">4.8</span>
                  <div className="flex gap-0.5 ml-0.5">{[1,2,3,4,5].map(i => <Star key={i} className="w-3 h-3 fill-yellow-400 text-yellow-400" />)}</div>
                </div>
                <p className="text-xs text-muted-foreground">Google Reviews · 312 đánh giá</p>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-muted-foreground/50 ml-1 group-hover:text-primary transition-colors" />
            </a>
            <a href="#" className="flex items-center gap-2.5 bg-card border border-border rounded-2xl px-5 py-3 hover:border-primary/30 hover:shadow-md transition-all group">
              <TripAdvisorLogo />
              <div className="text-left ml-1">
                <div className="flex items-center gap-1">
                  <span className="text-lg font-extrabold leading-none">4.7</span>
                  <div className="flex gap-0.5 ml-0.5">{[1,2,3,4,5].map(i => <Star key={i} className="w-3 h-3 fill-yellow-400 text-yellow-400" />)}</div>
                </div>
                <p className="text-xs text-muted-foreground">TripAdvisor · 194 đánh giá</p>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-muted-foreground/50 ml-1 group-hover:text-primary transition-colors" />
            </a>
          </div>

          {/* Review Carousel */}
          <div className="relative mx-6">
            {/* Cards */}
            <div className="overflow-hidden rounded-2xl">
              <div
                className="flex transition-transform duration-500 ease-in-out"
                style={{ transform: `translateX(-${slide * (100 / SLIDES.length)}%)`, width: `${SLIDES.length * 100}%` }}
              >
                {SLIDES.map((group, gi) => (
                  <div key={gi} style={{ width: `${100 / SLIDES.length}%` }} className="flex-shrink-0 grid grid-cols-1 sm:grid-cols-3 gap-4 px-1">
                    {group.map((r, i) => (
                      <ReviewCard key={i} review={r} platform={r.platform} />
                    ))}
                  </div>
                ))}
              </div>
            </div>

            {/* Prev / Next buttons */}
            <button
              onClick={prev}
              className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-6 w-12 h-12 rounded-full bg-card border border-border shadow-md flex items-center justify-center hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all"
              aria-label="Trước"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={next}
              className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-6 w-12 h-12 rounded-full bg-card border border-border shadow-md flex items-center justify-center hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all"
              aria-label="Tiếp"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* Dots */}
          <div className="flex items-center justify-center gap-2 mt-8">
            {SLIDES.map((_, i) => (
              <button
                key={i}
                onClick={() => setSlide(i)}
                className={`rounded-full transition-all duration-300 ${i === slide ? "w-6 h-2.5 bg-primary" : "w-2.5 h-2.5 bg-border hover:bg-primary/40"}`}
                aria-label={`Slide ${i + 1}`}
              />
            ))}
          </div>

          <p className="text-center text-xs text-muted-foreground/50 mt-6">* Dữ liệu đánh giá mang tính minh họa. Tích hợp thực tế sẽ kết nối API Google/TripAdvisor.</p>
        </div>
      </section>

      {/* Store Location Map */}
      <section className="py-24 bg-background border-t border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary mb-3 px-3 py-1 rounded-full bg-primary/10 border border-primary/20">
              Tìm chúng tôi
            </span>
            <h2 className="text-3xl md:text-4xl font-display font-bold mb-3">Vị trí cửa hàng</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">Ghé thăm chúng tôi tại Đà Nẵng — đội ngũ luôn sẵn sàng phục vụ bạn</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {/* Info card */}
            <div className="flex flex-col gap-4">
              <div className="bg-card border border-border rounded-2xl p-6 flex-1">
                <h3 className="text-lg font-bold mb-5">Thông tin liên hệ</h3>
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center flex-shrink-0 mt-0.5">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground mb-0.5">Địa chỉ</p>
                      <p className="text-sm font-medium">105/11 Trần Xuân Lê</p>
                      <p className="text-sm text-muted-foreground">Thanh Khê, Đà Nẵng</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Phone className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground mb-0.5">Điện thoại</p>
                      <a href="tel:0968991537" className="text-sm font-medium hover:text-primary transition-colors">0968 991 537</a>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground mb-0.5">Email</p>
                      <a href="mailto:hungthinhhotro@gmail.com" className="text-sm font-medium hover:text-primary transition-colors break-all">hungthinhhotro@gmail.com</a>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground mb-0.5">Giờ mở cửa</p>
                      <p className="text-sm font-medium">07:00 – 21:00</p>
                      <p className="text-xs text-muted-foreground">Tất cả các ngày trong tuần</p>
                    </div>
                  </div>
                </div>

                <a
                  href="https://www.google.com/maps/search/105+Trần+Xuân+Lê+Thanh+Khê+Đà+Nẵng"
                  target="_blank"
                  rel="noreferrer"
                  className="mt-6 w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity"
                >
                  <Navigation className="w-4 h-4" />
                  Chỉ đường ngay
                </a>
              </div>
            </div>

            {/* Map */}
            <div className="lg:col-span-2 h-[420px] rounded-2xl overflow-hidden border border-border shadow-lg">
              <Suspense fallback={
                <div className="w-full h-full bg-secondary/50 flex items-center justify-center text-muted-foreground text-sm">
                  <MapPin className="w-5 h-5 mr-2 animate-pulse" />
                  Đang tải bản đồ...
                </div>
              }>
                <StoreMap />
              </Suspense>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Bikes */}
      <section className="py-24 bg-secondary/30 border-t border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-end mb-12 gap-4">
            <div>
              <h2 className="text-3xl md:text-4xl font-display font-bold mb-4">{t("home", "featuredTitle")}</h2>
              <p className="text-muted-foreground">{t("home", "featuredDesc")}</p>
            </div>
            <Link href="/xe">
              <Button variant="outline" className="rounded-xl">{t("home", "viewAll")} <ArrowRight className="ml-2 w-4 h-4" /></Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {isLoading ? (
              Array(4).fill(0).map((_, i) => (
                <div key={i} className="space-y-4">
                  <Skeleton className="h-48 w-full rounded-2xl" />
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              ))
            ) : bikesRes?.data?.map((bike: any) => (
              <BikeCard key={bike.id_xe} bike={bike} />
            ))}
          </div>
        </div>
      </section>
    </MainLayout>
  );
}
