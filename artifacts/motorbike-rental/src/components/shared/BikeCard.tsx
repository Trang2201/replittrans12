import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "./StatusBadge";
import { Star, ShoppingCart, CheckCircle2, Loader2, Zap } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/hooks/use-toast";

const API = import.meta.env.BASE_URL.replace(/\/$/, "") + "/api";

interface Bike {
  id_xe: number;
  ten_xe: string;
  hang_xe: string;
  bien_so: string;
  trang_thai: string;
  hinh_anh?: string[];
  phan_khuc_ten?: string | null;
  danh_gia_avg?: number | null;
  nam_san_xuat?: number | null;
  gia_thue?: number;
  gia_sau_giam?: number;
  flash_sale?: {
    ten_ma: string;
    loai_giam: string;
    gia_tri: number;
    ngay_ket_thuc: string;
  } | null;
  [key: string]: any;
}

export function BikeCard({ bike }: { bike: Bike }) {
  const { isAuthenticated, isStaff, isAdmin } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  const imageUrl =
    bike.hinh_anh && bike.hinh_anh.length > 0
      ? bike.hinh_anh[0]
      : "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=600&q=75&fm=webp&auto=format";

  const isAvailable = bike.trang_thai === "san_sang";
  const giaGoc = Number(bike.gia_thue ?? 0);
  const giaSauGiam = bike.gia_sau_giam != null ? Number(bike.gia_sau_giam) : null;
  const hasFlashSale = bike.flash_sale != null && giaSauGiam != null;
  const discountLabel = hasFlashSale
    ? bike.flash_sale!.loai_giam === "phan_tram"
      ? `-${bike.flash_sale!.gia_tri}%`
      : `-${Number(bike.flash_sale!.gia_tri).toLocaleString("vi-VN")}đ`
    : null;

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated) {
      toast({ title: "Yêu cầu đăng nhập", description: "Vui lòng đăng nhập để thêm vào giỏ hàng" });
      setLocation("/dang-nhap");
      return;
    }
    if (isStaff || isAdmin) {
      toast({ title: "Không thể thêm", description: "Chức năng này chỉ dành cho khách hàng" });
      return;
    }

    setAdding(true);
    try {
      const res = await fetch(`${API}/giohang/them`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id_xe: bike.id_xe }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Lỗi thêm vào giỏ");
      }
      setAdded(true);
      toast({ title: "Đã thêm vào giỏ hàng!", description: `${bike.ten_xe} đã được lưu vào giỏ hàng` });
      setTimeout(() => setAdded(false), 3000);
    } catch (err: any) {
      toast({ variant: "destructive", title: "Lỗi", description: err.message || "Không thể thêm vào giỏ hàng" });
    } finally {
      setAdding(false);
    }
  };

  return (
    <Card className="overflow-hidden border border-border/50 bg-card hover:border-primary/30 hover:shadow-xl hover:shadow-primary/5 transition-all duration-300 rounded-2xl flex flex-col h-full group">
      {/* Image */}
      <Link href={`/xe/${bike.id_xe}`} className="block relative aspect-[4/3] overflow-hidden bg-muted">
        <img
          src={imageUrl}
          alt={bike.ten_xe}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
          decoding="async"
          width={400}
          height={300}
        />
        <div className="absolute top-3 left-3">
          <StatusBadge status={bike.trang_thai} className="backdrop-blur-md bg-background/90" />
        </div>

        {/* Flash Sale badge */}
        {hasFlashSale && (
          <div className="absolute top-3 right-3 flex items-center gap-1 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-lg shadow-lg">
            <Zap className="w-3 h-3 fill-white" />
            {discountLabel}
          </div>
        )}

        {!hasFlashSale && bike.phan_khuc_ten && (
          <div className="absolute top-3 right-3 bg-foreground/80 backdrop-blur-md text-white text-xs font-semibold px-2 py-1 rounded-md">
            {bike.phan_khuc_ten}
          </div>
        )}
      </Link>

      {/* Info */}
      <Link href={`/xe/${bike.id_xe}`} className="block px-5 pt-4 pb-2 flex-1">
        <div className="flex justify-between items-start mb-1">
          <div className="min-w-0 flex-1">
            <h3 className="font-bold text-lg text-foreground group-hover:text-primary transition-colors line-clamp-1">
              {bike.ten_xe}
            </h3>
            <p className="text-sm text-muted-foreground">{bike.hang_xe} • {bike.nam_san_xuat || "N/A"}</p>
          </div>
          {bike.danh_gia_avg !== undefined && bike.danh_gia_avg !== null && (
            <div className="flex items-center gap-1 bg-amber-500/10 text-amber-600 px-2 py-1 rounded-md text-sm font-medium flex-shrink-0 ml-2">
              <Star className="w-3.5 h-3.5 fill-current" />
              <span>{bike.danh_gia_avg.toFixed(1)}</span>
            </div>
          )}
        </div>

        <div className="mt-3 pt-3 border-t border-border/50 flex items-end justify-between">
          <div>
            <p className="text-xs text-muted-foreground mb-0.5">Giá thuê từ</p>
            {hasFlashSale ? (
              <div>
                <div className="flex items-baseline gap-2">
                  <span className="font-bold text-xl text-red-500">{giaSauGiam!.toLocaleString("vi-VN")}đ</span>
                  <span className="text-sm text-muted-foreground">/ngày</span>
                </div>
                <span className="text-xs text-muted-foreground line-through">{giaGoc.toLocaleString("vi-VN")}đ</span>
              </div>
            ) : (
              <div className="flex items-baseline gap-1">
                <span className="font-bold text-xl text-primary">{giaGoc.toLocaleString("vi-VN")}đ</span>
                <span className="text-sm text-muted-foreground">/ngày</span>
              </div>
            )}
          </div>
          <span className="text-sm text-primary font-semibold group-hover:translate-x-1 transition-transform">
            Chi tiết →
          </span>
        </div>
      </Link>

      {/* Actions */}
      <div className="px-5 pb-4 pt-2 flex gap-2">
        <Link href={isAvailable ? `/thanh-toan/${bike.id_xe}?source=direct` : `/xe/${bike.id_xe}`} className="flex-1">
          <Button size="sm" className="w-full rounded-xl text-xs font-semibold" disabled={!isAvailable}>
            {isAvailable ? "Đặt xe ngay" : "Đang bận"}
          </Button>
        </Link>

        {(!isStaff && !isAdmin) && (
          <Button size="sm" variant="outline" className="rounded-xl px-3 flex-shrink-0"
            onClick={handleAddToCart} disabled={adding || !isAvailable} title="Thêm vào giỏ hàng">
            {adding ? <Loader2 className="w-4 h-4 animate-spin" /> : added ? <CheckCircle2 className="w-4 h-4 text-green-500" /> : <ShoppingCart className="w-4 h-4" />}
          </Button>
        )}
      </div>
    </Card>
  );
}
