import { useState, useEffect, useCallback } from "react";
import { DateTimePicker24h } from "@/components/shared/DateTimePicker24h";
import { toVNInput, fromVNInput } from "@/lib/vn-time";
import { MainLayout } from "@/components/layout/MainLayout";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { useAuth } from "@/lib/auth-context";
import { useLocation, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Loader2, Trash2, ShoppingCart, ArrowRight, Calendar,
  AlertCircle, Pencil, Check, X, ShieldCheck, Clock, Zap,
} from "lucide-react";
import { format, differenceInHours } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { useLang } from "@/lib/lang-context";

const API = import.meta.env.BASE_URL.replace(/\/$/, "") + "/api";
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
  try { return format(new Date(iso), "dd/MM/yyyy HH:mm"); } catch { return iso; }
}


interface CartItem {
  id_ctgiohang: number;
  id_xe: number;
  ngay_thue: string | null;
  ngay_tra: string | null;
  xe: {
    id_xe: number;
    ten_xe: string;
    hang_xe: string;
    bien_so: string;
    gia_thue: number;
    hinh_anh: string[];
    anh_chinh: string | null;
    [key: string]: any;
  } | null;
}

interface Cart {
  id_giohang: number;
  chi_tiet: CartItem[];
}

function CartItemRow({
  item,
  onRemove,
  onUpdate,
  removing,
  isSelected,
  onToggle,
  useGlobalTime,
}: {
  item: CartItem;
  onRemove: (id: number) => void;
  onUpdate: (id: number, ngay_thue: string, ngay_tra: string) => Promise<void>;
  removing: number | null;
  isSelected: boolean;
  onToggle: (id: number) => void;
  useGlobalTime: boolean;
}) {
  const xe = item.xe;
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [startDT, setStartDT] = useState(toVNInput(item.ngay_thue));
  const [endDT, setEndDT] = useState(toVNInput(item.ngay_tra));
  const { toast } = useToast();
  const { t } = useLang();

  useEffect(() => {
    if (!editing) {
      setStartDT(toVNInput(item.ngay_thue));
      setEndDT(toVNInput(item.ngay_tra));
    }
  }, [item.ngay_thue, item.ngay_tra, editing]);

  const days = calcSoNgay(item.ngay_thue, item.ngay_tra);
  const giaThue = Number(xe?.gia_thue || 0);
  const subtotal = giaThue * days;
  const missingDates = !item.ngay_thue || !item.ngay_tra;

  const imageUrl =
    xe?.anh_chinh ||
    xe?.hinh_anh?.[0] ||
    "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=400&q=80";

  const handleSave = async () => {
    if (!startDT || !endDT) {
      toast({ variant: "destructive", title: "Vui lòng chọn đầy đủ ngày thuê và ngày trả" });
      return;
    }
    const s = fromVNInput(startDT);
    const e = fromVNInput(endDT);
    if (isNaN(s.getTime()) || isNaN(e.getTime())) {
      toast({ variant: "destructive", title: "Ngày không hợp lệ", description: "Vui lòng chọn lại thời gian" });
      return;
    }
    if (e <= s) {
      toast({ variant: "destructive", title: "Ngày trả phải sau ngày thuê" });
      return;
    }
    setSaving(true);
    await onUpdate(item.id_ctgiohang, s.toISOString(), e.toISOString());
    setSaving(false);
    setEditing(false);
  };

  const handleCancel = () => {
    setStartDT(toVNInput(item.ngay_thue));
    setEndDT(toVNInput(item.ngay_tra));
    setEditing(false);
  };

  return (
    <div className={cn(
      "bg-card border rounded-2xl overflow-hidden hover:shadow-md transition-all",
      isSelected ? "border-primary shadow-sm" : "border-border"
    )}>
      <div className="flex gap-4 p-5">
        {/* Checkbox */}
        <div className="flex-shrink-0 flex items-start pt-1">
          <button
            onClick={() => onToggle(item.id_ctgiohang)}
            className={cn(
              "w-5 h-5 rounded border-2 flex items-center justify-center transition-all",
              isSelected ? "border-primary bg-primary" : "border-muted-foreground hover:border-primary"
            )}
            title={isSelected ? "Bỏ chọn" : "Chọn xe này để đặt"}
          >
            {isSelected && <Check className="w-3 h-3 text-white" />}
          </button>
        </div>

        {/* Thumbnail */}
        <Link href={`/xe/${xe?.id_xe}`} className="flex-shrink-0">
          <div className="w-28 h-24 rounded-xl overflow-hidden bg-muted">
            <img src={imageUrl} alt={xe?.ten_xe}
              className="w-full h-full object-cover hover:scale-105 transition-transform duration-300" />
          </div>
        </Link>

        <div className="flex-1 min-w-0">
          {/* Header */}
          <div className="flex items-start justify-between gap-2 mb-2">
            <div className="min-w-0">
              <Link href={`/xe/${xe?.id_xe}`}>
                <h3 className="font-bold text-base leading-tight hover:text-primary transition-colors line-clamp-1">
                  {xe?.ten_xe || "Xe không xác định"}
                </h3>
              </Link>
              <p className="text-xs text-muted-foreground mt-0.5">{xe?.hang_xe} • {xe?.bien_so}</p>
            </div>
            <button
              onClick={() => onRemove(item.id_ctgiohang)}
              disabled={removing === item.id_ctgiohang}
              className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-all flex-shrink-0"
              title="Xóa khỏi giỏ"
            >
              {removing === item.id_ctgiohang ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
            </button>
          </div>

          {/* Dates section */}
          {editing ? (
            <div className="mt-2 space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-xs">{t("cart", "pickupDate")}</Label>
                  <DateTimePicker24h value={startDT}
                    onChange={v => {
                      setStartDT(v);
                      if (endDT && fromVNInput(v) >= fromVNInput(endDT)) {
                        const next = fromVNInput(v); next.setDate(next.getDate() + 1);
                        setEndDT(toVNInput(next));
                      }
                    }}
                    className="h-8 text-xs rounded-lg" />
                </div>
                <div>
                  <Label className="text-xs">{t("cart", "returnDate")}</Label>
                  <DateTimePicker24h value={endDT} min={startDT}
                    onChange={v => setEndDT(v)} className="h-8 text-xs rounded-lg" />
                </div>
              </div>
              <div className="flex gap-2">
                <Button size="sm" className="h-7 text-xs rounded-lg" onClick={handleSave} disabled={saving}>
                  {saving ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Check className="w-3 h-3 mr-1" />}
                  {t("cart", "save")}
                </Button>
                <Button size="sm" variant="outline" className="h-7 text-xs rounded-lg" onClick={handleCancel}>
                  <X className="w-3 h-3 mr-1" /> {t("cart", "cancel")}
                </Button>
              </div>
            </div>
          ) : (
            <div className="mt-2">
              {/* Global time badge for selected items */}
              {useGlobalTime && !missingDates ? (
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5 text-xs px-2 py-1 rounded-lg bg-primary/10 text-primary border border-primary/20">
                    <Zap className="w-3 h-3" />
                    <span>{t("cart", "usingGlobalTime")}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs px-2 py-1 rounded-lg bg-secondary">
                    <Calendar className="w-3 h-3" />
                    <span>{fmtDate(item.ngay_thue)} → {fmtDate(item.ngay_tra)}</span>
                  </div>
                  <button onClick={() => setEditing(true)} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors">
                    <Pencil className="w-3 h-3" />
                    {t("cart", "customize")}
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <div className={cn(
                    "flex items-center gap-1.5 text-xs px-2 py-1 rounded-lg",
                    missingDates ? "bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400" : "bg-secondary"
                  )}>
                    <Calendar className="w-3 h-3" />
                    <span>{missingDates ? t("cart", "noDate") : `${fmtDate(item.ngay_thue)} → ${fmtDate(item.ngay_tra)}`}</span>
                  </div>
                  {(!isSelected || !useGlobalTime) && (
                    <button onClick={() => setEditing(true)} className="flex items-center gap-1 text-xs text-primary hover:underline">
                      <Pencil className="w-3 h-3" />
                      {missingDates ? t("cart", "chooseDate") : t("cart", "editDate")}
                    </button>
                  )}
                </div>
              )}

              {missingDates && isSelected && !useGlobalTime && (
                <div className="mt-1 flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400">
                  <AlertCircle className="w-3 h-3 flex-shrink-0" />
                  {t("cart", "applyGlobalOrChoose")}
                </div>
              )}
              {missingDates && !isSelected && (
                <div className="mt-1 flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400">
                  <AlertCircle className="w-3 h-3 flex-shrink-0" />
                  {t("cart", "chooseDateForPrice")}
                </div>
              )}
            </div>
          )}

          {/* Price row */}
          <div className="mt-3 flex items-center justify-between">
            <span className="text-xs text-muted-foreground">
              {giaThue.toLocaleString("vi-VN")}đ/ngày{days > 0 && ` × ${days} ngày`}
            </span>
            <span className={cn("font-bold text-base", days > 0 ? "text-primary" : "text-muted-foreground")}>
              {days > 0 ? `${subtotal.toLocaleString("vi-VN")}đ` : "—"}
            </span>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="px-5 pb-4 pt-0 flex gap-2 border-t border-border/50">
        <Link
          href={`/thanh-toan/${xe?.id_xe}?source=cart&cart_item=${item.id_ctgiohang}${item.ngay_thue ? `&ngay_bat_dau=${encodeURIComponent(item.ngay_thue)}` : ""}${item.ngay_tra ? `&ngay_ket_thuc=${encodeURIComponent(item.ngay_tra)}` : ""}`}
          className="flex-1 mt-3"
        >
          <Button size="sm" className="w-full rounded-xl text-xs">
            {t("cart", "bookThis")} <ArrowRight className="w-3 h-3 ml-1.5" />
          </Button>
        </Link>
        <Link href={`/xe/${xe?.id_xe}`} className="flex-shrink-0 mt-3">
          <Button variant="outline" size="sm" className="rounded-xl text-xs">
            {t("cart", "viewDetail")}
          </Button>
        </Link>
      </div>
    </div>
  );
}

export default function GioHang() {
  const { isAuthenticated, isStaff, isAdmin } = useAuth();
  const { t } = useLang();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(true);

  const [bikeRef, setBikeRef] = useState<{ id_xe: number; ten_xe: string } | null>(null);
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("gio_hang_from_bike");
      if (raw) {
        const parsed = JSON.parse(raw);
        const age = Date.now() - (parsed.ts || 0);
        if (age < 30 * 60 * 1000) setBikeRef(parsed);
        else sessionStorage.removeItem("gio_hang_from_bike");
      }
    } catch { }
  }, []);
  const [removing, setRemoving] = useState<number | null>(null);
  const [selectedItems, setSelectedItems] = useState<Set<number>>(new Set());

  // Global time state
  const now = new Date();
  const tomorrow = new Date(now); tomorrow.setDate(tomorrow.getDate() + 1);

  const [globalStart, setGlobalStart] = useState(toVNInput(now));
  const [globalEnd, setGlobalEnd] = useState(toVNInput(tomorrow));
  const [applying, setApplying] = useState(false);
  const [globalApplied, setGlobalApplied] = useState(false);

  const fetchCart = useCallback(async () => {
    try {
      const res = await fetch(`${API}/giohang`);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Lỗi kết nối");
      }
      setCart(await res.json());
    } catch (err: any) {
      toast({ variant: "destructive", title: "Lỗi tải giỏ hàng", description: err.message });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    if (!isAuthenticated) { setLocation("/dang-nhap"); return; }
    if (isStaff || isAdmin) { setLocation("/"); return; }
    fetchCart();
  }, [isAuthenticated, isStaff, isAdmin, fetchCart, setLocation]);

  const handleRemove = async (id: number) => {
    setRemoving(id);
    try {
      const res = await fetch(`${API}/giohang/xoa/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setSelectedItems(prev => { const next = new Set(prev); next.delete(id); return next; });
      await fetchCart();
      toast({ title: "Đã xóa", description: "Đã xóa xe khỏi giỏ hàng" });
    } catch {
      toast({ variant: "destructive", title: "Lỗi", description: "Không xóa được mục này" });
    } finally {
      setRemoving(null);
    }
  };

  const handleUpdate = async (id: number, ngay_thue: string, ngay_tra: string) => {
    const payload = { ngay_thue, ngay_tra };
    console.log("Updating booking time:", payload);
    try {
      const res = await fetch(`${API}/giohang/sua/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Cập nhật thất bại");
      await fetchCart();
    } catch (err: any) {
      toast({ variant: "destructive", title: "Không cập nhật được", description: err.message });
      throw err;
    }
  };

  const handleApplyGlobal = async () => {
    if (!globalStart || !globalEnd) {
      toast({ variant: "destructive", title: "Vui lòng chọn thời gian thuê" });
      return;
    }
    const s = fromVNInput(globalStart);
    const e = fromVNInput(globalEnd);
    if (isNaN(s.getTime()) || isNaN(e.getTime())) {
      toast({ variant: "destructive", title: "Ngày không hợp lệ" });
      return;
    }
    if (e <= s) {
      toast({ variant: "destructive", title: "Ngày trả phải sau ngày thuê" });
      return;
    }

    setApplying(true);
    const items: CartItem[] = cart?.chi_tiet || [];
    const selectedList = items.filter(i => selectedItems.has(i.id_ctgiohang));
    let failed = 0;
    for (const item of selectedList) {
      try {
        await handleUpdate(item.id_ctgiohang, s.toISOString(), e.toISOString());
      } catch {
        failed++;
      }
    }
    setApplying(false);
    if (failed === 0) {
      setGlobalApplied(true);
      toast({ title: `Đã áp dụng thời gian cho ${selectedList.length} xe` });
    } else {
      toast({ variant: "destructive", title: `${failed} xe không cập nhật được` });
    }
  };

  const toggleItem = (id: number) => {
    setSelectedItems(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const handleSelectAll = () => {
    const items: CartItem[] = cart?.chi_tiet || [];
    if (selectedItems.size === items.length) {
      setSelectedItems(new Set());
    } else {
      setSelectedItems(new Set(items.map(i => i.id_ctgiohang)));
    }
  };

  const handleCheckout = () => {
    if (selectedItems.size === 0) {
      toast({ variant: "destructive", title: "Chưa chọn xe", description: "Vui lòng chọn ít nhất một xe để đặt" });
      return;
    }
    const items: CartItem[] = cart?.chi_tiet || [];
    const selectedList = items.filter(i => selectedItems.has(i.id_ctgiohang));
    const missingDates = selectedList.some(i => !i.ngay_thue || !i.ngay_tra);
    if (missingDates) {
      toast({
        variant: "destructive",
        title: "Vui lòng chọn thời gian thuê",
        description: "Áp dụng thời gian chung cho tất cả xe đã chọn trước khi đặt",
      });
      return;
    }
    const allItems: CartItem[] = cart?.chi_tiet || [];
    const xeIds = Array.from(selectedItems)
      .map(id => allItems.find(i => i.id_ctgiohang === id)?.xe?.id_xe)
      .filter(Boolean);
    setLocation(`/thanh-toan?source=cart&items=${xeIds.join(",")}`);
  };

  const items: CartItem[] = cart?.chi_tiet || [];
  const selectedList = items.filter(i => selectedItems.has(i.id_ctgiohang));
  const total = items.reduce((sum, item) => {
    const days = calcSoNgay(item.ngay_thue, item.ngay_tra);
    return sum + Number(item.xe?.gia_thue || 0) * days;
  }, 0);
  const selectedTotal = selectedList.reduce((sum, item) => {
    const days = calcSoNgay(item.ngay_thue, item.ngay_tra);
    return sum + Number(item.xe?.gia_thue || 0) * days;
  }, 0);
  const selectedWithDates = selectedList.filter(i => i.ngay_thue && i.ngay_tra);

  // Compute global duration for display
  const gSoNgay = globalStart && globalEnd
    ? calcSoNgay(fromVNInput(globalStart).toISOString(), fromVNInput(globalEnd).toISOString())
    : 0;

  if (loading) {
    return (
      <MainLayout>
        <div className="min-h-[60vh] flex items-center justify-center">
          <Loader2 className="w-10 h-10 animate-spin text-primary" />
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="bg-secondary/20 min-h-screen py-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">

          <Breadcrumb
            items={bikeRef
              ? [
                  { label: "Danh sách xe", href: "/xe" },
                  { label: bikeRef.ten_xe, href: `/xe/${bikeRef.id_xe}` },
                  { label: "Giỏ hàng" },
                ]
              : [
                  { label: "Danh sách xe", href: "/xe" },
                  { label: "Giỏ hàng" },
                ]
            }
            className="mb-6"
          />

          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
                <ShoppingCart className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h1 className="text-3xl font-bold">{t("cart", "title")}</h1>
                <p className="text-muted-foreground text-sm">{items.length} {t("cart", "savedCount")}</p>
              </div>
            </div>
            <Link href="/xe">
              <Button variant="outline" size="sm" className="rounded-xl hidden sm:flex">
                {t("cart", "addBike")}
              </Button>
            </Link>
          </div>

          {items.length === 0 ? (
            <div className="text-center py-24 bg-card rounded-3xl border border-border shadow-sm">
              <ShoppingCart className="w-16 h-16 text-muted-foreground/30 mx-auto mb-5" />
              <h2 className="text-xl font-semibold mb-2">{t("cart", "empty")}</h2>
              <p className="text-muted-foreground mb-8 max-w-xs mx-auto">
                {t("cart", "emptyDesc")}
              </p>
              <Link href="/xe">
                <Button size="lg" className="rounded-xl px-8">
                  {t("cart", "browseBikes")} <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

              {/* Left column: global time picker + items */}
              <div className="lg:col-span-2 space-y-4">

                {/* Global time picker — visible when items are selected */}
                {selectedItems.size > 0 && (
                  <div className="bg-card border-2 border-primary/30 rounded-2xl p-5 shadow-sm space-y-4">
                    <div className="flex items-center gap-2">
                      <div className="p-2 bg-primary/10 rounded-lg">
                        <Clock className="w-4 h-4 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-sm">{t("cart", "globalTimeTitle")}</h3>
                        <p className="text-xs text-muted-foreground">{t("cart", "globalTimeDesc")} {selectedItems.size} {t("cart", "bikes")}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-medium">{t("cart", "pickupDateTime")}</Label>
                        <DateTimePicker24h
                          value={globalStart}
                          min={toVNInput(now)}
                          onChange={v => {
                            setGlobalStart(v);
                            setGlobalApplied(false);
                            if (globalEnd && fromVNInput(v) >= fromVNInput(globalEnd)) {
                              const next = fromVNInput(v);
                              next.setDate(next.getDate() + 1);
                              setGlobalEnd(toVNInput(next));
                            }
                          }}
                          className="h-10 rounded-xl text-sm"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-medium">{t("cart", "returnDateTime")}</Label>
                        <DateTimePicker24h
                          value={globalEnd}
                          min={globalStart}
                          onChange={v => {
                            setGlobalEnd(v);
                            setGlobalApplied(false);
                          }}
                          className="h-10 rounded-xl text-sm"
                        />
                      </div>
                    </div>

                    {gSoNgay > 0 && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground bg-secondary/60 rounded-lg px-3 py-2">
                        <Clock className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                        <span>
                          {t("cart", "rentalDuration")}{" "}
                          <span className="font-semibold text-foreground">
                            {gSoNgay === 0.5 ? t("cart", "halfDay") : `${gSoNgay} ${t("cart", "days")}`}
                          </span>
                        </span>
                      </div>
                    )}

                    <div className="flex items-center gap-3">
                      <Button
                        onClick={handleApplyGlobal}
                        disabled={applying || !globalStart || !globalEnd}
                        className="flex-1 h-10 rounded-xl text-sm font-semibold"
                      >
                        {applying ? (
                          <Loader2 className="w-4 h-4 animate-spin mr-2" />
                        ) : (
                          <Zap className="w-4 h-4 mr-2" />
                        )}
                        {t("cart", "applyTo")} {selectedItems.size} {t("cart", "bikes")}
                      </Button>
                      {globalApplied && (
                        <div className="flex items-center gap-1.5 text-xs text-green-600 dark:text-green-400 flex-shrink-0">
                          <Check className="w-4 h-4" />
                          {t("cart", "applied")}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Select all row */}
                <div className="flex items-center justify-between px-1">
                  <button
                    onClick={handleSelectAll}
                    className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <div className={cn(
                      "w-4 h-4 rounded border-2 flex items-center justify-center transition-all",
                      selectedItems.size === items.length && items.length > 0
                        ? "border-primary bg-primary"
                        : "border-muted-foreground"
                    )}>
                      {selectedItems.size === items.length && items.length > 0 && <Check className="w-2.5 h-2.5 text-white" />}
                    </div>
                    {selectedItems.size === items.length && items.length > 0 ? t("cart", "deselectAll") : t("cart", "selectAll")}
                  </button>
                  {selectedItems.size > 0 && (
                    <span className="text-sm text-primary font-medium">
                      {t("cart", "selectedCount")} {selectedItems.size}/{items.length}
                    </span>
                  )}
                </div>

                {/* Cart items */}
                {items.map((item) => (
                  <CartItemRow
                    key={item.id_ctgiohang}
                    item={item}
                    onRemove={handleRemove}
                    onUpdate={async (id, start, end) => {
                      await handleUpdate(id, start, end);
                      toast({ title: "Đã cập nhật thời gian" });
                    }}
                    removing={removing}
                    isSelected={selectedItems.has(item.id_ctgiohang)}
                    onToggle={toggleItem}
                    useGlobalTime={selectedItems.has(item.id_ctgiohang) && globalApplied}
                  />
                ))}
              </div>

              {/* Summary sidebar */}
              <div className="lg:col-span-1">
                <div className="bg-card border border-border rounded-2xl p-6 sticky top-28 shadow-sm space-y-5">
                  <h3 className="font-bold text-lg">{t("cart", "orderSummary")}</h3>

                  <div className="space-y-2.5 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{t("cart", "totalBikes")}</span>
                      <span className="font-medium">{items.length}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{t("cart", "selectedForBooking")}</span>
                      <span className="font-medium text-primary">{selectedItems.size}</span>
                    </div>
                    {selectedItems.size > 0 && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">{t("cart", "withDates")}</span>
                        <span className={cn(
                          "font-medium",
                          selectedWithDates.length === selectedList.length ? "text-green-600 dark:text-green-400" : "text-amber-500"
                        )}>
                          {selectedWithDates.length}/{selectedList.length} xe
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-border/50 pt-2">
                      <span className="text-muted-foreground">{t("cart", "subtotal")}</span>
                      <span className="font-bold text-primary">
                        {(selectedItems.size > 0 ? selectedTotal : total).toLocaleString("vi-VN")}đ
                      </span>
                    </div>
                  </div>

                  {/* Deposit info */}
                  <div className="flex items-start gap-3 p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl">
                    <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <div className="text-xs font-semibold text-amber-800 dark:text-amber-300">{t("cart", "deposit")}</div>
                      <div className="text-sm font-bold text-amber-700 dark:text-amber-400">{tinhTienCoc(selectedItems.size > 0 ? selectedTotal : total).toLocaleString("vi-VN")}đ</div>
                      <div className="text-xs text-amber-600/80 dark:text-amber-500">{t("cart", "depositRefund")}</div>
                    </div>
                  </div>

                  {/* Global time summary */}
                  {globalApplied && selectedItems.size > 0 && (
                    <div className="p-3 bg-primary/5 border border-primary/20 rounded-xl text-xs space-y-1">
                      <div className="flex items-center gap-1.5 font-semibold text-primary">
                        <Zap className="w-3.5 h-3.5" /> {t("cart", "globalApplied")}
                      </div>
                      <div className="text-muted-foreground">
                        {fmtDate(new Date(globalStart).toISOString())} → {fmtDate(new Date(globalEnd).toISOString())}
                      </div>
                      <div className="text-muted-foreground">
                        {gSoNgay === 0.5 ? t("cart", "halfDay") : `${gSoNgay} ${t("cart", "days")}`} · {selectedItems.size}
                      </div>
                    </div>
                  )}

                  {/* Warning if selected items missing dates */}
                  {selectedItems.size > 0 && selectedWithDates.length < selectedList.length && (
                    <div className="flex items-start gap-2 p-3 bg-amber-50 dark:bg-amber-950/30 rounded-xl text-xs text-amber-700 dark:text-amber-400">
                      <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                      {selectedList.length - selectedWithDates.length} {t("cart", "missingDatesWarning")}
                    </div>
                  )}

                  {/* Checkout button */}
                  <Button
                    className="w-full rounded-xl h-12 text-sm font-semibold"
                    disabled={selectedItems.size === 0}
                    onClick={handleCheckout}
                  >
                    {t("cart", "checkout")}
                    {selectedItems.size > 0 && ` (${selectedItems.size})`}
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>

                  <Link href="/xe">
                    <Button variant="outline" className="w-full rounded-xl">
                      {t("cart", "addMoreBikes")}
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  );
}
