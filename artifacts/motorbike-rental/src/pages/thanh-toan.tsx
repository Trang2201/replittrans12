import { useState, useEffect, useCallback, useRef } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { useAuth } from "@/lib/auth-context";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Loader2, ArrowLeft, ArrowRight, ShieldCheck, CheckCircle2,
  Upload, X, User, AlertCircle, MapPin, Tag, Package,
} from "lucide-react";
import { format, differenceInHours } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const API = import.meta.env.BASE_URL.replace(/\/$/, "") + "/api";

const PROMO_CODES: Record<string, { label: string; type: "percent" | "fixed"; value: number }> = {
  "MOTO10": { label: "Giảm 10%", type: "percent", value: 10 },
  "MOTO50K": { label: "Giảm 50,000đ", type: "fixed", value: 50_000 },
  "WELCOME": { label: "Khách mới giảm 15%", type: "percent", value: 15 },
};

function tinhTienCoc(tongTienThue: number) {
  return (Math.floor(tongTienThue / 500_000) + 1) * 1_000_000;
}

function calcSoNgay(ngay_thue: string | null, ngay_tra: string | null): number {
  if (!ngay_thue || !ngay_tra) return 0;
  const hours = differenceInHours(new Date(ngay_tra), new Date(ngay_thue));
  if (hours <= 0) return 0;
  if (hours < 8) return 0.5;
  return Math.max(1, Math.ceil(hours / 24));
}

function fmtDate(iso: string | null) {
  if (!iso) return "Chưa chọn";
  try { return format(new Date(iso), "dd/MM HH:mm"); } catch { return iso; }
}

type DriverForm = {
  ten: string;
  sdt: string;
  cccd_truoc: File | null;
  cccd_sau: File | null;
  ho_chieu: File | null;
  bang_lai: File | null;
};

const emptyDriver = (): DriverForm => ({
  ten: "", sdt: "", cccd_truoc: null, cccd_sau: null, ho_chieu: null, bang_lai: null,
});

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
          "relative border-2 border-dashed rounded-xl h-28 flex flex-col items-center justify-center cursor-pointer transition-all",
          file
            ? "border-primary/50 bg-primary/5"
            : "border-border hover:border-primary/50 hover:bg-secondary/50"
        )}
      >
        <input
          ref={ref}
          type="file"
          accept={accept}
          className="hidden"
          onChange={e => onChange(e.target.files?.[0] || null)}
        />
        {preview ? (
          <>
            <img src={preview} alt="" className="h-full w-full object-contain rounded-xl" />
            <button
              type="button"
              onClick={e => { e.stopPropagation(); onChange(null); if (ref.current) ref.current.value = ""; }}
              className="absolute top-1 right-1 bg-destructive text-destructive-foreground rounded-full p-0.5"
            >
              <X className="w-3 h-3" />
            </button>
          </>
        ) : (
          <div className="text-center px-3">
            <Upload className="w-6 h-6 text-muted-foreground mx-auto mb-1" />
            <p className="text-xs text-muted-foreground">Nhấn để tải ảnh lên</p>
          </div>
        )}
      </div>
      {file && <p className="text-xs text-muted-foreground truncate">{file.name}</p>}
    </div>
  );
}

function DriverCard({
  index, form, onChange,
}: {
  index: number; form: DriverForm; onChange: (d: DriverForm) => void;
}) {
  const set = (key: keyof DriverForm) => (val: any) => onChange({ ...form, [key]: val });

  return (
    <div className="bg-card border border-border rounded-2xl p-6 shadow-sm space-y-5">
      <div className="flex items-center gap-2 border-b border-border/50 pb-3">
        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
          <User className="w-4 h-4 text-primary" />
        </div>
        <h3 className="font-bold text-base uppercase tracking-wide text-foreground">
          Người lái xe #{index + 1}
        </h3>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Họ và tên <span className="text-destructive">*</span></Label>
          <Input
            value={form.ten}
            onChange={e => set("ten")(e.target.value)}
            placeholder="Nguyễn Văn A"
            className="h-11 rounded-xl"
          />
        </div>
        <div className="space-y-2">
          <Label>Số điện thoại <span className="text-destructive">*</span></Label>
          <Input
            value={form.sdt}
            onChange={e => set("sdt")(e.target.value)}
            placeholder="0901234567"
            type="tel"
            className="h-11 rounded-xl"
          />
        </div>
      </div>

      <div>
        <p className="text-sm font-semibold mb-3">Giấy tờ tùy thân</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <FileUploadField label="CCCD mặt trước" file={form.cccd_truoc} onChange={set("cccd_truoc")} required />
          <FileUploadField label="CCCD mặt sau" file={form.cccd_sau} onChange={set("cccd_sau")} required />
          <FileUploadField label="Hộ chiếu" file={form.ho_chieu} onChange={set("ho_chieu")} />
          <FileUploadField label="Bằng lái xe" file={form.bang_lai} onChange={set("bang_lai")} />
        </div>
      </div>
    </div>
  );
}

export default function ThanhToan() {
  const { isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const [cart, setCart] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [drivers, setDrivers] = useState<DriverForm[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [noiNhan, setNoiNhan] = useState("");
  const [noiTra, setNoiTra] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<null | { code: string; label: string; type: "percent" | "fixed"; value: number }>(null);
  const [promoError, setPromoError] = useState("");
  const [accessoriesByXe, setAccessoriesByXe] = useState<Record<number, any[]>>({});
  const [selectedPhuKien, setSelectedPhuKien] = useState<Record<number, Set<number>>>({});

  const params = new URLSearchParams(window.location.search);
  const itemParam = params.get("items") || "";
  const initIds = itemParam ? itemParam.split(",").map(Number).filter(Boolean) : [];

  const fetchCart = useCallback(async () => {
    try {
      const res = await fetch(`${API}/giohang`);
      if (!res.ok) throw new Error();
      setCart(await res.json());
    } catch {
      toast({ variant: "destructive", title: "Không tải được giỏ hàng" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    if (!isAuthenticated) { setLocation("/dang-nhap"); return; }
    fetchCart();
  }, [isAuthenticated, fetchCart, setLocation]);

  useEffect(() => {
    if (!cart) return;
    const items: any[] = cart.chi_tiet || [];
    const validIds = new Set(
      initIds.filter(id => items.some((i: any) => i.xe?.id_xe === id))
    );
    if (validIds.size === 0) {
      items.forEach((i: any) => { if (i.xe?.id_xe) validIds.add(i.xe.id_xe); });
    }
    setSelectedIds(validIds);
  }, [cart]);

  useEffect(() => {
    const count = selectedIds.size;
    setDrivers(prev => {
      if (prev.length === count) return prev;
      if (prev.length < count) return [...prev, ...Array(count - prev.length).fill(null).map(emptyDriver)];
      return prev.slice(0, count);
    });
  }, [selectedIds]);

  useEffect(() => {
    if (!cart) return;
    const items: any[] = cart.chi_tiet || [];
    const selectedItems = items.filter((i: any) => selectedIds.has(i.xe?.id_xe));
    const uniqueXeIds = [...new Set(selectedItems.map((i: any) => i.xe?.id_xe).filter(Boolean))];
    uniqueXeIds.forEach(async (id_xe: number) => {
      if (accessoriesByXe[id_xe] !== undefined) return;
      try {
        const res = await fetch(`${API}/phukien/public/${id_xe}`);
        if (res.ok) {
          const data = await res.json();
          setAccessoriesByXe(prev => ({ ...prev, [id_xe]: data.data || [] }));
        }
      } catch {}
    });
  }, [cart, selectedIds]);

  const toggleItem = (id: number) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) { if (next.size > 1) next.delete(id); }
      else next.add(id);
      return next;
    });
  };

  const updateDriver = (i: number, d: DriverForm) => {
    setDrivers(prev => prev.map((v, idx) => idx === i ? d : v));
  };

  const handleApplyPromo = () => {
    const code = promoCode.trim().toUpperCase();
    if (!code) { setPromoError("Vui lòng nhập mã khuyến mãi"); return; }
    const promo = PROMO_CODES[code];
    if (!promo) { setPromoError("Mã khuyến mãi không hợp lệ"); return; }
    setAppliedPromo({ code, ...promo });
    setPromoError("");
    toast({ title: `Áp dụng thành công: ${promo.label}` });
  };

  const handleRemovePromo = () => { setAppliedPromo(null); setPromoCode(""); setPromoError(""); };

  const uploadFile = async (file: File, loai: string, id_nguoilai: number) => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("loai_giay_to", loai);
    fd.append("id_nguoilai", String(id_nguoilai));
    await fetch(`${API}/upload/giayto`, { method: "POST", body: fd });
  };

  const handleSubmit = async () => {
    setError("");

    const allItems: any[] = cart?.chi_tiet || [];
    const selected = allItems.filter(i => selectedIds.has(i.xe?.id_xe));

    if (selected.some(i => !i.ngay_thue || !i.ngay_tra)) {
      setError("Một số xe chưa có ngày thuê. Vui lòng quay lại giỏ hàng và chọn ngày.");
      return;
    }

    for (let i = 0; i < drivers.length; i++) {
      const d = drivers[i];
      if (!d.ten.trim() || !d.sdt.trim()) {
        setError(`Người lái xe #${i + 1}: Vui lòng nhập họ tên và số điện thoại.`);
        return;
      }
      if (!d.cccd_truoc || !d.cccd_sau) {
        setError(`Người lái xe #${i + 1}: Vui lòng tải lên CCCD mặt trước và mặt sau.`);
        return;
      }
    }

    setSubmitting(true);
    try {
      const chi_tiet = selected.map(item => ({
        id_xe: item.xe?.id_xe,
        gia_thue: Number(item.xe?.gia_thue || 0) * calcSoNgay(item.ngay_thue, item.ngay_tra),
        ngay_thue: item.ngay_thue,
        ngay_tra: item.ngay_tra,
        noi_nhan_xe: noiNhan || null,
        noi_tra_xe: noiTra || null,
        phu_kien_ids: Array.from(selectedPhuKien[item.xe?.id_xe] || []),
      }));

      const dates = selected.map(i => ({ s: new Date(i.ngay_thue), e: new Date(i.ngay_tra) }));
      const earliest = new Date(Math.min(...dates.map(d => d.s.getTime())));
      const latest = new Date(Math.max(...dates.map(d => d.e.getTime())));

      const orderRes = await fetch(`${API}/donthue`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ngay_thue: earliest.toISOString(),
          ngay_tra_du_kien: latest.toISOString(),
          chi_tiet,
        }),
      });
      const order = await orderRes.json();
      if (!orderRes.ok) throw new Error(order.message || "Đặt xe thất bại");

      for (const driver of drivers) {
        const nlRes = await fetch(`${API}/nguoilai`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ten: driver.ten, sdt: driver.sdt, id_don: order.id_don }),
        });
        const nl = await nlRes.json();
        const id = nl.id_nguoilai;
        if (driver.cccd_truoc) await uploadFile(driver.cccd_truoc, "cccd_truoc", id);
        if (driver.cccd_sau) await uploadFile(driver.cccd_sau, "cccd_sau", id);
        if (driver.ho_chieu) await uploadFile(driver.ho_chieu, "ho_chieu", id);
        if (driver.bang_lai) await uploadFile(driver.bang_lai, "bang_lai", id);
      }

      for (const item of selected) {
        await fetch(`${API}/giohang/xoa/${item.id_ctgiohang}`, { method: "DELETE" }).catch(() => {});
      }

      toast({ title: "Đặt xe thành công!", description: "Đơn thuê đã được gửi." });
      setLocation(`/don-thue/${order.id_don}`);
    } catch (err: any) {
      setError(err.message || "Đặt xe thất bại, vui lòng thử lại");
      toast({ variant: "destructive", title: "Lỗi", description: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <MainLayout>
        <div className="min-h-[60vh] flex items-center justify-center">
          <Loader2 className="w-10 h-10 animate-spin text-primary" />
        </div>
      </MainLayout>
    );
  }

  const allItems: any[] = cart?.chi_tiet || [];
  const selected = allItems.filter(i => selectedIds.has(i.id_ctgiohang));
  const total = selected.reduce((sum, item) => {
    return sum + Number(item.xe?.gia_thue || 0) * calcSoNgay(item.ngay_thue, item.ngay_tra);
  }, 0);
  const discount = appliedPromo
    ? appliedPromo.type === "percent"
      ? Math.round(total * appliedPromo.value / 100)
      : Math.min(appliedPromo.value, total)
    : 0;
  const totalCost = Math.max(0, total - discount);
  const hasMissingDates = selected.some(i => !i.ngay_thue || !i.ngay_tra);

  return (
    <MainLayout>
      <div className="bg-secondary/20 min-h-screen py-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <Breadcrumb
            items={[
              { label: "Giỏ hàng", href: "/gio-hang" },
              { label: "Thanh toán" },
            ]}
            className="mb-6"
          />

          <h1 className="text-3xl font-bold mb-2">Thanh toán</h1>
          <p className="text-muted-foreground mb-8">Điền thông tin người lái cho từng xe</p>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              {/* Vehicle selection */}
              <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
                <h3 className="font-semibold text-base mb-4">Xe đã chọn ({selectedIds.size})</h3>
                <div className="space-y-3">
                  {allItems.map(item => {
                    const xe = item.xe;
                    const days = calcSoNgay(item.ngay_thue, item.ngay_tra);
                    const isChecked = selectedIds.has(item.xe?.id_xe);
                    const missingDates = !item.ngay_thue || !item.ngay_tra;
                    return (
                      <div
                        key={item.id_ctgiohang}
                        onClick={() => toggleItem(item.xe?.id_xe)}
                        className={cn(
                          "flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all",
                          isChecked
                            ? "border-primary bg-primary/5"
                            : "border-border hover:border-primary/30 opacity-60"
                        )}
                      >
                        <div className={cn(
                          "w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 transition-all",
                          isChecked ? "border-primary bg-primary" : "border-muted-foreground"
                        )}>
                          {isChecked && <CheckCircle2 className="w-3 h-3 text-white" />}
                        </div>
                        <div className="w-12 h-10 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                          <img
                            src={xe?.anh_chinh || xe?.hinh_anh?.[0] || "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=200&q=80"}
                            alt={xe?.ten_xe}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm truncate">{xe?.ten_xe || "Xe không xác định"}</div>
                          <div className="text-xs text-muted-foreground">{xe?.bien_so}</div>
                        </div>
                        <div className="text-right text-xs flex-shrink-0">
                          {missingDates ? (
                            <span className="text-amber-500 flex items-center gap-1">
                              <AlertCircle className="w-3 h-3" /> Chưa chọn ngày
                            </span>
                          ) : (
                            <div>
                              <div className="text-muted-foreground">{fmtDate(item.ngay_thue)} → {fmtDate(item.ngay_tra)}</div>
                              <div className="font-semibold text-primary">
                                {(Number(xe?.gia_thue || 0) * days).toLocaleString("vi-VN")}đ
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
                {hasMissingDates && (
                  <div className="mt-3 flex items-center gap-2 text-xs text-amber-600 dark:text-amber-400 p-2 bg-amber-50 dark:bg-amber-950/30 rounded-xl">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    Các xe chưa có ngày thuê sẽ không thể đặt. Quay lại giỏ hàng để chọn ngày.
                  </div>
                )}
              </div>

              {/* Địa điểm */}
              <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
                <div className="flex items-center gap-2 mb-5">
                  <div className="p-2 bg-primary/10 rounded-lg"><MapPin className="w-5 h-5 text-primary" /></div>
                  <h3 className="text-lg font-semibold">Địa điểm</h3>
                </div>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Địa điểm nhận xe</Label>
                    <Input value={noiNhan} onChange={e => setNoiNhan(e.target.value)}
                      placeholder="Nhập địa chỉ nhận xe..." className="h-11 rounded-xl" />
                  </div>
                  <div className="space-y-2">
                    <Label>Địa điểm trả xe</Label>
                    <Input value={noiTra} onChange={e => setNoiTra(e.target.value)}
                      placeholder="Nhập địa chỉ trả xe..." className="h-11 rounded-xl" />
                    <button type="button" className="text-xs text-primary hover:underline" onClick={() => setNoiTra(noiNhan)}>
                      Giống địa điểm nhận xe
                    </button>
                  </div>
                </div>
              </div>

              {/* Phụ kiện */}
              {(() => {
                const itemsWithAcc = selected.filter(i => i.ngay_thue && i.ngay_tra && (accessoriesByXe[i.xe?.id_xe] || []).length > 0);
                if (itemsWithAcc.length === 0) return null;
                return (
                  <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
                    <div className="flex items-center gap-2 mb-5">
                      <div className="p-2 bg-primary/10 rounded-lg"><Package className="w-5 h-5 text-primary" /></div>
                      <h3 className="text-lg font-semibold">Phụ kiện</h3>
                    </div>
                    <div className="space-y-5">
                      {itemsWithAcc.map(item => {
                        const accessories = accessoriesByXe[item.xe?.id_xe] || [];
                        const picked = selectedPhuKien[item.xe?.id_xe] || new Set<number>();
                        return (
                          <div key={item.id_ctgiohang}>
                            {itemsWithAcc.length > 1 && (
                              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                                {item.xe?.ten_xe || "Xe"} · {item.xe?.bien_so}
                              </p>
                            )}
                            <div className="space-y-2">
                              {accessories.map((pk: any) => {
                                const checked = picked.has(pk.id_phukien);
                                return (
                                  <label key={pk.id_phukien}
                                    className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                                      checked ? "border-primary/50 bg-primary/5" : "border-border hover:bg-secondary/30"
                                    }`}
                                  >
                                    <input type="checkbox" checked={checked} className="w-4 h-4 rounded accent-primary"
                                      onChange={() => {
                                        setSelectedPhuKien(prev => {
                                          const xeId = item.xe?.id_xe;
                                          const next = new Set(prev[xeId] || []);
                                          if (next.has(pk.id_phukien)) next.delete(pk.id_phukien);
                                          else next.add(pk.id_phukien);
                                          return { ...prev, [xeId]: next };
                                        });
                                      }} />
                                    <div className="flex-1 min-w-0">
                                      <p className="text-sm font-medium text-foreground">{pk.ten_phu_kien}</p>
                                      {pk.mo_ta && <p className="text-xs text-muted-foreground">{pk.mo_ta}</p>}
                                    </div>
                                    {pk.gia_thue_them > 0 && (
                                      <span className="text-xs font-semibold text-primary flex-shrink-0">
                                        +{Number(pk.gia_thue_them).toLocaleString("vi-VN")}đ
                                      </span>
                                    )}
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* Driver forms */}
              {selected.filter(i => i.ngay_thue && i.ngay_tra).map((item, i) => (
                <DriverCard
                  key={item.id_ctgiohang}
                  index={i}
                  form={drivers[i] || emptyDriver()}
                  onChange={d => updateDriver(i, d)}
                />
              ))}

              {/* Mã khuyến mãi */}
              <div className="bg-card border border-border rounded-2xl p-6 shadow-sm">
                <div className="flex items-center gap-2 mb-4">
                  <div className="p-2 bg-primary/10 rounded-lg"><Tag className="w-5 h-5 text-primary" /></div>
                  <h3 className="text-lg font-semibold">Mã khuyến mãi</h3>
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
                    <button type="button" onClick={handleRemovePromo}
                      className="p-1 rounded-lg hover:bg-green-100 dark:hover:bg-green-900 text-green-600 dark:text-green-400 transition-colors">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <Input value={promoCode} onChange={e => { setPromoCode(e.target.value.toUpperCase()); setPromoError(""); }}
                        placeholder="Nhập mã khuyến mãi..."
                        className="h-11 rounded-xl tracking-wider"
                        onKeyDown={e => e.key === "Enter" && (e.preventDefault(), handleApplyPromo())} />
                      <Button type="button" variant="outline" onClick={handleApplyPromo} className="h-11 px-5 rounded-xl flex-shrink-0">Áp dụng</Button>
                    </div>
                    {promoError && <p className="text-sm text-destructive">{promoError}</p>}
                    <p className="text-xs text-muted-foreground">Thử: MOTO10 · MOTO50K · WELCOME</p>
                  </div>
                )}
              </div>

              {error && (
                <div className="flex items-start gap-2 p-4 bg-destructive/10 border border-destructive/20 text-destructive rounded-xl text-sm">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  {error}
                </div>
              )}

              <Button
                size="lg"
                className="w-full h-14 text-lg rounded-xl shadow-lg shadow-primary/20"
                disabled={submitting || selectedIds.size === 0 || hasMissingDates}
                onClick={handleSubmit}
              >
                {submitting ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : null}
                Xác nhận đặt {selectedIds.size} xe
                <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </div>

            {/* Summary sidebar */}
            <div className="lg:col-span-1">
              <div className="bg-card border border-border rounded-2xl p-6 sticky top-28 shadow-sm space-y-5">
                <h3 className="font-bold text-lg">Tóm tắt đơn hàng</h3>

                <div className="space-y-2.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Số xe</span>
                    <span className="font-medium">{selectedIds.size} xe</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Số người lái</span>
                    <span className="font-medium">{drivers.length} người</span>
                  </div>
                  <div className="flex justify-between border-t border-border/50 pt-2">
                    <span className="text-muted-foreground">Tạm tính</span>
                    <span className="font-semibold">{total.toLocaleString("vi-VN")}đ</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-green-600 dark:text-green-400">
                      <span className="flex items-center gap-1"><Tag className="w-3.5 h-3.5" />{appliedPromo?.code}</span>
                      <span className="font-medium">−{discount.toLocaleString("vi-VN")}đ</span>
                    </div>
                  )}
                </div>

                <div className="flex items-start gap-3 p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl">
                  <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-semibold text-amber-800 dark:text-amber-300">Tiền đặt cọc / xe</div>
                    <div className="text-sm font-bold text-amber-700 dark:text-amber-400">{tinhTienCoc(totalCost).toLocaleString("vi-VN")}đ</div>
                  </div>
                </div>

                <div className="border-t border-border/50 pt-4">
                  <div className="flex justify-between font-bold text-xl mb-1">
                    <span>Tổng tạm tính</span>
                    <span className="text-primary">{totalCost.toLocaleString("vi-VN")}đ</span>
                  </div>
                  <p className="text-xs text-muted-foreground">Chưa bao gồm tiền đặt cọc</p>
                </div>

                <div className="text-xs text-muted-foreground bg-secondary/50 rounded-xl p-3 space-y-1">
                  <p className="font-medium text-foreground/70">Lưu ý:</p>
                  <p>• Mỗi xe cần 1 người lái với đầy đủ giấy tờ</p>
                  <p>• CCCD mặt trước & sau là bắt buộc</p>
                  <p>• Đơn thuê sẽ chờ xác nhận từ cửa hàng</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
