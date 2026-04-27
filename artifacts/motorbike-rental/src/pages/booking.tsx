import { MainLayout } from "@/components/layout/MainLayout";
import { DateTimePicker24h } from "@/components/shared/DateTimePicker24h";
import { toVNInput, fromVNInput } from "@/lib/vn-time";
import { useParams, useLocation, useSearch, Link } from "wouter";
import { useGetXe } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth-context";
import { useState, useEffect, useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Loader2, ArrowRight, MapPin, Clock, Package, ShieldCheck, ArrowLeft,
  CheckCircle2, Tag, X, User, Upload, Timer, AlertTriangle,
} from "lucide-react";
import { differenceInHours, differenceInMinutes } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { useLang } from "@/lib/lang-context";

const PROMO_CODES: Record<string, { label: string; type: "percent" | "fixed"; value: number }> = {
  "MOTO10": { label: "Giảm 10%", type: "percent", value: 10 },
  "MOTO50K": { label: "Giảm 50,000đ", type: "fixed", value: 50_000 },
  "WELCOME": { label: "Khách mới giảm 15%", type: "percent", value: 15 },
};

const API = import.meta.env.BASE_URL.replace(/\/$/, "") + "/api";
function tinhTienCoc(tongTienThue: number) {
  return (Math.floor(tongTienThue / 500_000) + 1) * 1_000_000;
}

function calcSoNgay(start: Date, end: Date): number {
  const hours = differenceInHours(end, start);
  if (hours <= 0) return 0;
  if (hours < 8) return 0.5;
  return Math.max(1, Math.ceil(hours / 24));
}

function FileUploadField({
  label, file, onChange, required, accept = "image/*",
}: {
  label: string; file: File | null; onChange: (f: File | null) => void;
  required?: boolean; accept?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const preview = file ? URL.createObjectURL(file) : null;
  return (
    <div className="space-y-1">
      <Label className="text-xs font-medium text-foreground/70">
        {label} {required && <span className="text-destructive">*</span>}
      </Label>
      <div
        onClick={() => ref.current?.click()}
        className={cn(
          "relative border-2 border-dashed rounded-xl h-24 flex flex-col items-center justify-center cursor-pointer transition-all",
          file ? "border-primary/50 bg-primary/5" : "border-border hover:border-primary/50 hover:bg-secondary/50"
        )}
      >
        <input ref={ref} type="file" accept={accept} className="hidden"
          onChange={e => onChange(e.target.files?.[0] || null)} />
        {preview ? (
          <>
            <img src={preview} alt="" className="h-full w-full object-contain rounded-xl" />
            <button type="button" onClick={e => { e.stopPropagation(); onChange(null); if (ref.current) ref.current.value = ""; }}
              className="absolute top-1 right-1 bg-destructive text-destructive-foreground rounded-full p-0.5">
              <X className="w-3 h-3" />
            </button>
          </>
        ) : (
          <div className="text-center px-2">
            <Upload className="w-5 h-5 text-muted-foreground mx-auto mb-1" />
            <p className="text-xs text-muted-foreground">Tải ảnh lên</p>
          </div>
        )}
      </div>
      {file && <p className="text-xs text-muted-foreground truncate">{file.name}</p>}
    </div>
  );
}

export default function Booking() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const search = useSearch();
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const { t } = useLang();

  const searchParams = new URLSearchParams(search);
  const source = searchParams.get("source") || "direct";
  const cartItemId = searchParams.get("cart_item") || "";

  const { data: bike, isLoading: bikeLoading } = useGetXe(Number(id));

  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const getInitialDates = () => {
    const params = new URLSearchParams(search);
    const start = params.get("ngay_bat_dau");
    const end = params.get("ngay_ket_thuc");
    const startDate = start ? new Date(start) : now;
    const endDate = end ? new Date(end) : tomorrow;
    return {
      start: isNaN(startDate.getTime()) ? now : startDate,
      end: isNaN(endDate.getTime()) ? tomorrow : endDate,
    };
  };

  const initDates = getInitialDates();
  const [startDT, setStartDT] = useState<Date>(initDates.start);
  const [endDT, setEndDT] = useState<Date>(initDates.end);
  const [noiNhan, setNoiNhan] = useState("");
  const [noiTra, setNoiTra] = useState("");
  const [accessories, setAccessories] = useState<any[]>([]);
  const [selectedAcc, setSelectedAcc] = useState<Set<number>>(new Set());
  const [accLoading, setAccLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [promoCode, setPromoCode] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<null | { code: string; label: string; type: "percent" | "fixed"; value: number }>(null);
  const [promoError, setPromoError] = useState("");

  // Driver state
  const [driverTen, setDriverTen] = useState("");
  const [driverSdt, setDriverSdt] = useState("");
  const [driverCccdTruoc, setDriverCccdTruoc] = useState<File | null>(null);
  const [driverCccdSau, setDriverCccdSau] = useState<File | null>(null);
  const [driverHoChieu, setDriverHoChieu] = useState<File | null>(null);
  const [driverBangLai, setDriverBangLai] = useState<File | null>(null);
  const [driverError, setDriverError] = useState("");

  // ─── Soft Reservation (Hold) ───────────────────────────────────────────
  const holdSessionToken = useRef<string>(crypto.randomUUID());
  const holdIdRef = useRef<number | null>(null);
  const [holdExpiresAt, setHoldExpiresAt] = useState<Date | null>(null);
  const [holdCountdown, setHoldCountdown] = useState(0);
  const [holdExpired, setHoldExpired] = useState(false);

  // Create / re-create hold when bike or dates change (debounced 600ms)
  useEffect(() => {
    if (!bike) return;
    if (startDT >= endDT) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      const prevId = holdIdRef.current;
      if (prevId !== null) {
        holdIdRef.current = null;
        fetch(`${API}/xe/hold/${prevId}`, {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ session_token: holdSessionToken.current }),
        }).catch(() => {});
      }
      try {
        const tok = localStorage.getItem("token") || sessionStorage.getItem("token") || "";
        const res = await fetch(`${API}/xe/hold`, {
          method: "POST",
          headers: { "Content-Type": "application/json", ...(tok ? { Authorization: `Bearer ${tok}` } : {}) },
          body: JSON.stringify({
            id_xe: bike.id_xe,
            ngay_thue: startDT.toISOString(),
            ngay_tra: endDT.toISOString(),
            session_token: holdSessionToken.current,
          }),
        });
        if (!res.ok || cancelled) return;
        const data = await res.json();
        holdIdRef.current = data.id_hold;
        setHoldExpiresAt(new Date(data.expires_at));
        setHoldExpired(false);
      } catch { }
    }, 600);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [bike?.id_xe, startDT, endDT]);

  // Release hold on unmount
  useEffect(() => {
    return () => {
      const hId = holdIdRef.current;
      if (hId !== null) {
        fetch(`${API}/xe/hold/${hId}`, {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ session_token: holdSessionToken.current }),
        }).catch(() => {});
      }
    };
  }, []);

  // Countdown timer
  useEffect(() => {
    if (!holdExpiresAt) return;
    const update = () => {
      const secs = Math.max(0, Math.round((holdExpiresAt.getTime() - Date.now()) / 1000));
      setHoldCountdown(secs);
      if (secs === 0) setHoldExpired(true);
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [holdExpiresAt]);
  // ──────────────────────────────────────────────────────────────────────

  useEffect(() => {
    if (!isAuthenticated) {
      toast({ title: "Yêu cầu đăng nhập", description: "Vui lòng đăng nhập để đặt xe." });
      setLocation("/dang-nhap");
    }
  }, [isAuthenticated, setLocation, toast]);

  const fetchAcc = useCallback(async () => {
    if (!id) return;
    setAccLoading(true);
    try {
      const res = await fetch(`${API}/phukien/public/${id}`);
      const data = await res.json();
      setAccessories(data.data || []);
    } catch {
    } finally { setAccLoading(false); }
  }, [id]);

  useEffect(() => { fetchAcc(); }, [fetchAcc]);

  if (bikeLoading || !bike) {
    return (
      <MainLayout>
        <div className="flex justify-center py-24">
          <Loader2 className="w-10 h-10 animate-spin text-primary" />
        </div>
      </MainLayout>
    );
  }

  const soNgay = calcSoNgay(startDT, endDT);
  const giaThueNgay = Number(bike.gia_thue ?? 0);
  const tienThue = giaThueNgay * soNgay;
  const durationHours = Math.max(0, differenceInHours(endDT, startDT));
  const durationMinutes = Math.max(0, differenceInMinutes(endDT, startDT));

  const discount = appliedPromo
    ? appliedPromo.type === "percent"
      ? Math.round(tienThue * appliedPromo.value / 100)
      : Math.min(appliedPromo.value, tienThue)
    : 0;
  const totalCost = Math.max(0, tienThue - discount);

  const handleApplyPromo = () => {
    const code = promoCode.trim().toUpperCase();
    if (!code) { setPromoError(t("booking", "enterPromo")); return; }
    const promo = PROMO_CODES[code];
    if (!promo) { setPromoError(t("booking", "invalidPromo")); return; }
    setAppliedPromo({ code, ...promo });
    setPromoError("");
    toast({ title: `${t("booking", "applySuccess")} ${promo.label}` });
  };

  const handleRemovePromo = () => { setAppliedPromo(null); setPromoCode(""); setPromoError(""); };

  const toggleAcc = (id_pk: number) => {
    setSelectedAcc(prev => {
      const next = new Set(prev);
      if (next.has(id_pk)) next.delete(id_pk); else next.add(id_pk);
      return next;
    });
  };

  const getToken = () => localStorage.getItem("token") || sessionStorage.getItem("token") || "";

  const uploadFile = async (file: File, loai: string, id_nguoilai: number) => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("loai_giay_to", loai);
    fd.append("id_nguoilai", String(id_nguoilai));
    const tok = getToken();
    await fetch(`${API}/upload/giayto`, {
      method: "POST",
      headers: tok ? { Authorization: `Bearer ${tok}` } : {},
      body: fd,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setDriverError("");

    if (soNgay <= 0) {
      toast({ variant: "destructive", title: t("booking", "invalidDates"), description: t("booking", "invalidDatesDesc") });
      return;
    }

    if (startDT <= new Date()) {
      toast({ variant: "destructive", title: "Giờ nhận xe đã qua", description: "Vui lòng chọn thời gian nhận xe sau thời điểm hiện tại (giờ Việt Nam)." });
      return;
    }

    if (!driverTen.trim() || !driverSdt.trim()) {
      setDriverError(t("booking", "enterDriverInfo"));
      return;
    }
    if (!driverCccdTruoc || !driverCccdSau) {
      setDriverError(t("booking", "uploadCccd"));
      return;
    }

    setSubmitting(true);
    try {
      const holdId = holdIdRef.current;
      const availUrl = `${API}/xe/${id}/availability?ngay_thue=${encodeURIComponent(startDT.toISOString())}&ngay_tra=${encodeURIComponent(endDT.toISOString())}${holdId ? `&exclude_hold_id=${holdId}` : ""}`;
      const availRes = await fetch(availUrl);
      const availData = await availRes.json();
      if (!availData.available) {
        toast({ variant: "destructive", title: t("booking", "bikeBooked"), description: t("booking", "bikeBookedDesc") });
        setSubmitting(false);
        return;
      }
    } catch {
      toast({ variant: "destructive", title: t("booking", "checkAvailError"), description: t("booking", "checkAvailErrorDesc") });
      setSubmitting(false);
      return;
    }
    try {
      const tok = getToken();
      const authHeader = tok ? { Authorization: `Bearer ${tok}` } : {};
      const holdId = holdIdRef.current;
      const res = await fetch(`${API}/donthue`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeader } as HeadersInit,
        body: JSON.stringify({
          ngay_thue: startDT.toISOString(),
          ngay_tra_du_kien: endDT.toISOString(),
          hold_id: holdId,
          session_token: holdSessionToken.current,
          chi_tiet: [{
            id_xe: bike.id_xe,
            gia_thue: totalCost,
            ngay_thue: startDT.toISOString(),
            ngay_tra: endDT.toISOString(),
            noi_nhan_xe: noiNhan || null,
            noi_tra_xe: noiTra || null,
            phu_kien: Array.from(selectedAcc),
          }],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Đặt xe thất bại");

      // Create driver
      const nlRes = await fetch(`${API}/nguoilai`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeader } as HeadersInit,
        body: JSON.stringify({ ten: driverTen, sdt: driverSdt, id_don: data.id_don }),
      });
      const nl = await nlRes.json();
      if (nl.id_nguoilai) {
        await uploadFile(driverCccdTruoc, "cccd_truoc", nl.id_nguoilai);
        await uploadFile(driverCccdSau, "cccd_sau", nl.id_nguoilai);
        if (driverHoChieu) await uploadFile(driverHoChieu, "ho_chieu", nl.id_nguoilai);
        if (driverBangLai) await uploadFile(driverBangLai, "bang_lai", nl.id_nguoilai);
      }

      if (source === "cart" && cartItemId) {
        const tok2 = getToken();
        await fetch(`${API}/giohang/xoa/${cartItemId}`, {
          method: "DELETE",
          headers: tok2 ? { Authorization: `Bearer ${tok2}` } : {},
        }).catch(() => {});
      }

      toast({ title: t("booking", "bookSuccess"), description: t("booking", "bookSuccessDesc") });
      setLocation(`/don-thue/${data.id_don}`);
    } catch (err: any) {
      toast({ variant: "destructive", title: "Lỗi", description: err.message || t("booking", "bookError") });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MainLayout>
      <div className="bg-secondary/20 min-h-screen py-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link href={source === "cart" ? "/gio-hang" : `/xe/${bike.id_xe}`} className="inline-flex items-center text-muted-foreground hover:text-primary transition-colors font-medium mb-6">
            <ArrowLeft className="w-4 h-4 mr-2" /> {source === "cart" ? "Quay lại giỏ hàng" : t("booking", "backToDetail")}
          </Link>

          <h1 className="text-3xl font-bold mb-8">Thanh toán</h1>

          {/* Hold Countdown Banner */}
          {holdExpiresAt && !holdExpired && holdCountdown > 0 && (
            <div className={cn(
              "mb-6 flex items-center gap-3 px-4 py-3 rounded-xl border text-sm font-medium transition-colors",
              holdCountdown <= 120
                ? "bg-destructive/10 border-destructive/30 text-destructive"
                : "bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300"
            )}>
              <Timer className="w-5 h-5 flex-shrink-0 animate-pulse" />
              <span>
                Xe đang được giữ chỗ cho bạn trong{" "}
                <span className="font-bold tabular-nums">
                  {String(Math.floor(holdCountdown / 60)).padStart(2, "0")}:{String(holdCountdown % 60).padStart(2, "0")}
                </span>
                {holdCountdown <= 120 && " — Vui lòng hoàn tất đặt xe trước khi hết thời gian!"}
              </span>
            </div>
          )}

          {/* Hold Expired Modal */}
          {holdExpired && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
              <div className="bg-card border border-border rounded-2xl shadow-2xl max-w-md w-full mx-4 p-8 text-center">
                <div className="flex justify-center mb-4">
                  <div className="p-4 bg-destructive/10 rounded-full">
                    <AlertTriangle className="w-10 h-10 text-destructive" />
                  </div>
                </div>
                <h2 className="text-xl font-bold mb-2">Hết thời gian giữ chỗ</h2>
                <p className="text-muted-foreground mb-6">
                  Thời gian giữ chỗ 30 phút đã hết. Xe có thể đã được người khác đặt. Vui lòng kiểm tra lại và đặt xe ngay.
                </p>
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  <Button variant="outline" onClick={() => window.history.back()} className="rounded-xl">
                    Quay lại chọn xe
                  </Button>
                  <Button onClick={() => {
                    setHoldExpired(false);
                    setHoldExpiresAt(null);
                    holdIdRef.current = null;
                    if (bike) {
                      const tok = localStorage.getItem("token") || sessionStorage.getItem("token") || "";
                      fetch(`${API}/xe/hold`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json", ...(tok ? { Authorization: `Bearer ${tok}` } : {}) },
                        body: JSON.stringify({
                          id_xe: bike.id_xe,
                          ngay_thue: startDT.toISOString(),
                          ngay_tra: endDT.toISOString(),
                          session_token: holdSessionToken.current,
                        }),
                      }).then(r => r.ok ? r.json() : null).then(data => {
                        if (data?.id_hold) {
                          holdIdRef.current = data.id_hold;
                          setHoldExpiresAt(new Date(data.expires_at));
                        }
                      }).catch(() => {});
                    }
                  }} className="rounded-xl bg-primary text-primary-foreground">
                    Gia hạn giữ chỗ
                  </Button>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-5">
              <form onSubmit={handleSubmit} className="space-y-5">

                {/* Thời gian */}
                <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
                  <div className="flex items-center gap-2 mb-5">
                    <div className="p-2 bg-primary/10 rounded-lg"><Clock className="w-5 h-5 text-primary" /></div>
                    <h3 className="text-lg font-semibold">{t("booking", "rentalTime")}</h3>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>{t("booking", "pickupDateTime")}</Label>
                      <DateTimePicker24h value={toVNInput(startDT)} min={toVNInput(now)}
                        onChange={v => {
                          const d = fromVNInput(v); setStartDT(d);
                          if (d >= endDT) { const next = new Date(d); next.setDate(next.getDate() + 1); setEndDT(next); }
                        }}
                        className="h-11 rounded-xl" />
                    </div>
                    <div className="space-y-2">
                      <Label>{t("booking", "returnDateTime")}</Label>
                      <DateTimePicker24h value={toVNInput(endDT)} min={toVNInput(startDT)}
                        onChange={v => setEndDT(fromVNInput(v))} className="h-11 rounded-xl" />
                    </div>
                  </div>
                  {durationMinutes > 0 && (
                    <div className="mt-4 p-3 bg-secondary/60 rounded-xl text-sm">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Clock className="w-4 h-4 text-primary" />
                        <span>
                          {t("booking", "rentalDurationLabel")} <span className="font-semibold text-foreground">{durationHours}h{durationMinutes % 60 > 0 ? ` ${durationMinutes % 60}m` : ""}</span>
                          {" "}→ {t("booking", "calcLabel")}{" "}
                          <span className="font-semibold text-primary">
                            {soNgay === 0.5 ? t("booking", "halfDay") : `${soNgay} ${t("booking", "rentalDayCount")}`}
                          </span>
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Địa điểm */}
                <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
                  <div className="flex items-center gap-2 mb-5">
                    <div className="p-2 bg-primary/10 rounded-lg"><MapPin className="w-5 h-5 text-primary" /></div>
                    <h3 className="text-lg font-semibold">{t("booking", "location")}</h3>
                  </div>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label>{t("booking", "pickupLocationLabel")}</Label>
                      <Input value={noiNhan} onChange={e => setNoiNhan(e.target.value)}
                        placeholder={t("booking", "pickupPlaceholder")} className="h-11 rounded-xl" />
                    </div>
                    <div className="space-y-2">
                      <Label>{t("booking", "returnLocationLabel")}</Label>
                      <Input value={noiTra} onChange={e => setNoiTra(e.target.value)}
                        placeholder={t("booking", "returnPlaceholder")} className="h-11 rounded-xl" />
                      <button type="button" className="text-xs text-primary hover:underline" onClick={() => setNoiTra(noiNhan)}>
                        {t("booking", "sameAsPickup")}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Người lái xe */}
                <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
                  <div className="flex items-center gap-2 mb-5">
                    <div className="p-2 bg-primary/10 rounded-lg"><User className="w-5 h-5 text-primary" /></div>
                    <h3 className="text-lg font-semibold uppercase tracking-wide">{t("booking", "driverSection")} #1</h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
                    <div className="space-y-2">
                      <Label>{t("booking", "fullName")} <span className="text-destructive">*</span></Label>
                      <Input value={driverTen} onChange={e => { setDriverTen(e.target.value); setDriverError(""); }}
                        placeholder={t("booking", "namePlaceholder")} className="h-11 rounded-xl" />
                    </div>
                    <div className="space-y-2">
                      <Label>{t("booking", "phone")} <span className="text-destructive">*</span></Label>
                      <Input value={driverSdt} onChange={e => { setDriverSdt(e.target.value); setDriverError(""); }}
                        placeholder={t("booking", "phonePlaceholder")} type="tel" className="h-11 rounded-xl" />
                    </div>
                  </div>

                  <div>
                    <p className="text-sm font-semibold mb-3">{t("booking", "documents")}</p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <FileUploadField label={t("booking", "cccdFront")} file={driverCccdTruoc} onChange={f => { setDriverCccdTruoc(f); setDriverError(""); }} required />
                      <FileUploadField label={t("booking", "cccdBack")} file={driverCccdSau} onChange={f => { setDriverCccdSau(f); setDriverError(""); }} required />
                      <FileUploadField label={t("booking", "passport")} file={driverHoChieu} onChange={setDriverHoChieu} />
                      <FileUploadField label={t("booking", "driverLicense")} file={driverBangLai} onChange={setDriverBangLai} />
                    </div>
                  </div>

                  {driverError && (
                    <div className="mt-3 p-3 bg-destructive/10 border border-destructive/20 text-destructive rounded-xl text-sm">
                      {driverError}
                    </div>
                  )}
                </div>

                {/* Phụ kiện */}
                {(accLoading || accessories.length > 0) && (
                  <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
                    <div className="flex items-center gap-2 mb-5">
                      <div className="p-2 bg-primary/10 rounded-lg"><Package className="w-5 h-5 text-primary" /></div>
                      <h3 className="text-lg font-semibold">{t("booking", "accessoriesSection")}</h3>
                    </div>
                    {accLoading ? (
                      <div className="flex justify-center py-4"><Loader2 className="w-5 h-5 animate-spin text-muted-foreground" /></div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {accessories.map(pk => (
                          <button key={pk.id_phukien} type="button" onClick={() => toggleAcc(pk.id_phukien)}
                            className={cn("flex items-center gap-3 p-3 rounded-xl border text-left transition-all",
                              selectedAcc.has(pk.id_phukien) ? "border-primary bg-primary/5 text-primary" : "border-border hover:border-primary/40 hover:bg-secondary/50")}>
                            <div className={cn("w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all",
                              selectedAcc.has(pk.id_phukien) ? "border-primary bg-primary" : "border-muted-foreground")}>
                              {selectedAcc.has(pk.id_phukien) && <CheckCircle2 className="w-3 h-3 text-primary-foreground" />}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="font-medium text-sm">{pk.ten_phu_kien}</div>
                            </div>
                            <div className="text-xs text-muted-foreground flex-shrink-0">{t("booking", "free")}</div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Mã khuyến mãi */}
                <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="p-2 bg-primary/10 rounded-lg"><Tag className="w-5 h-5 text-primary" /></div>
                    <h3 className="text-lg font-semibold">{t("booking", "promoCode")}</h3>
                  </div>
                  {appliedPromo ? (
                    <div className="flex items-center justify-between p-3.5 bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 rounded-xl">
                      <div className="flex items-center gap-2.5">
                        <CheckCircle2 className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0" />
                        <div>
                          <div className="font-bold text-green-700 dark:text-green-300">{appliedPromo.code}</div>
                          <div className="text-sm text-green-600 dark:text-green-400">{appliedPromo.label}</div>
                        </div>
                      </div>
                      <button type="button" onClick={handleRemovePromo} className="p-1 rounded-lg hover:bg-green-100 dark:hover:bg-green-900 text-green-600 dark:text-green-400 transition-colors">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex gap-2">
                        <Input value={promoCode} onChange={e => { setPromoCode(e.target.value.toUpperCase()); setPromoError(""); }}
                          placeholder={t("booking", "promoPlaceholder")}
                          className="h-11 rounded-xl tracking-wider"
                          onKeyDown={e => e.key === "Enter" && (e.preventDefault(), handleApplyPromo())} />
                        <Button type="button" variant="outline" onClick={handleApplyPromo} className="h-11 px-5 rounded-xl flex-shrink-0">{t("booking", "apply")}</Button>
                      </div>
                      {promoError && <p className="text-sm text-destructive">{promoError}</p>}
                      <p className="text-xs text-muted-foreground">{t("booking", "tryPromos")}</p>
                    </div>
                  )}
                </div>

                <Button type="submit" size="lg" className="w-full h-14 text-lg rounded-xl shadow-lg shadow-primary/20"
                  disabled={submitting || soNgay <= 0}>
                  {submitting ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : null}
                  {t("booking", "confirmBookingBtn")} <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
              </form>
            </div>

            {/* ORDER SUMMARY */}
            <div className="lg:col-span-1">
              <div className="bg-card border border-border rounded-2xl p-6 sticky top-28 shadow-sm space-y-5">
                <h3 className="font-bold text-lg">{t("booking", "orderSummary")}</h3>
                <div className="flex gap-3">
                  <div className="w-20 h-20 rounded-xl overflow-hidden bg-muted flex-shrink-0">
                    <img src={bike.hinh_anh?.[0] || "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=200&q=80"} alt={bike.ten_xe} className="w-full h-full object-cover" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold leading-tight">{bike.ten_xe}</div>
                    <div className="text-sm text-muted-foreground">{bike.bien_so}</div>
                    {bike.hang_xe && <div className="text-xs text-muted-foreground">{bike.hang_xe}</div>}
                  </div>
                </div>
                <div className="space-y-2.5 text-sm border-t border-border/50 pt-4">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">{t("booking", "unitPrice")}</span>
                    <span className="font-medium">{giaThueNgay.toLocaleString("vi-VN")}đ{t("booking", "perDay")}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">{t("booking", "numDays")}</span>
                    <span className="font-medium">{soNgay > 0 ? `${soNgay} ${t("booking", "days")}` : "—"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">{t("booking", "rentalFee")}</span>
                    <span className="font-medium">{tienThue.toLocaleString("vi-VN")}đ</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-green-600 dark:text-green-400">
                      <span className="flex items-center gap-1.5"><Tag className="w-3.5 h-3.5" />{appliedPromo?.code}</span>
                      <span className="font-medium">−{discount.toLocaleString("vi-VN")}đ</span>
                    </div>
                  )}
                </div>
                <div className="flex items-start gap-3 p-3.5 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl">
                  <ShieldCheck className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <div className="text-sm font-semibold text-amber-800 dark:text-amber-300">{t("booking", "deposit")}</div>
                    <div className="text-lg font-bold text-amber-700 dark:text-amber-400">{tinhTienCoc(totalCost).toLocaleString("vi-VN")}đ</div>
                    <div className="text-xs text-amber-600/80 dark:text-amber-500 mt-0.5">{t("booking", "depositRefund")}</div>
                  </div>
                </div>
                {selectedAcc.size > 0 && (
                  <div className="text-sm">
                    <div className="font-medium mb-2">{t("booking", "selectedAccessories")}</div>
                    <div className="space-y-1">
                      {accessories.filter(a => selectedAcc.has(a.id_phukien)).map(a => (
                        <div key={a.id_phukien} className="flex items-center gap-1.5 text-muted-foreground">
                          <CheckCircle2 className="w-3.5 h-3.5 text-green-500 flex-shrink-0" />
                          <span>{a.ten_phu_kien}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <div className="border-t border-border/50 pt-4 flex justify-between items-center">
                  <span className="font-bold text-lg">{t("booking", "totalRental")}</span>
                  <span className="font-bold text-2xl text-primary">{totalCost.toLocaleString("vi-VN")}đ</span>
                </div>
                <p className="text-xs text-muted-foreground -mt-3">{t("booking", "excDeposit")}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
