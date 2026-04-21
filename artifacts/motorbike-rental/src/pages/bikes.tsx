import { Helmet } from "react-helmet-async";
import { MainLayout } from "@/components/layout/MainLayout";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { BikeCard } from "@/components/shared/BikeCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, SlidersHorizontal, Loader2, X, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";
import { useState, useEffect, useCallback, useRef } from "react";
import { useSearch } from "wouter";
import { useDebounce } from "@/lib/utils";
import { useLang } from "@/lib/lang-context";
import FilterPopup, { FilterState, emptyFilter } from "@/components/shared/FilterPopup";
import { format } from "date-fns";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

const TRONG_LUONG_LABEL: Record<string, string> = {
  nhe: "Xe nhẹ < 110 kg",
  trung_binh: "Xe trung bình 110–140 kg",
  nang: "Xe nặng > 150 kg",
};

const TRONG_LUONG_RANGE: Record<string, { min?: string; max?: string }> = {
  nhe:        { max: "110" },
  trung_binh: { min: "110", max: "140" },
  nang:       { min: "150" },
};

const MUC_DICH_LABEL: Record<string, string> = {
  di_pho: "Đi phố",
  di_phuot: "Đi phượt",
  di_xa: "Đi xa",
};

const LOAI_XE_LABEL: Record<string, string> = {
  "xe ga": "Xe ga", "xe so": "Xe số", "xe con tay": "Xe côn tay", "xe dien": "Xe điện",
};

function buildQueryUrl(search: string, filter: FilterState) {
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  if (filter.loai_xe) params.set("loai_xe", filter.loai_xe);
  if (filter.hang_xe) params.set("hang_xe", filter.hang_xe);
  if (filter.gia_min) params.set("gia_thue_min", filter.gia_min);
  if (filter.gia_max) params.set("gia_thue_max", filter.gia_max);
  if (filter.danh_gia != null) params.set("danh_gia_min", String(filter.danh_gia));
  if (filter.muc_dich) params.set("muc_dich", filter.muc_dich);
  if (filter.trong_luong_loai) {
    const range = TRONG_LUONG_RANGE[filter.trong_luong_loai];
    if (range?.min) params.set("trong_luong_min", range.min);
    if (range?.max) params.set("trong_luong_max", range.max);
  }
  if (filter.cc_min) params.set("cc_min", filter.cc_min);
  if (filter.cc_max) params.set("cc_max", filter.cc_max);
  if (filter.ngay_bat_dau) {
    const d = format(filter.ngay_bat_dau, "yyyy-MM-dd");
    params.set("ngay_bat_dau", `${d}T${filter.gio_bat_dau}:${filter.phut_bat_dau}:00`);
  }
  if (filter.ngay_ket_thuc) {
    const d = format(filter.ngay_ket_thuc, "yyyy-MM-dd");
    params.set("ngay_ket_thuc", `${d}T${filter.gio_ket_thuc}:${filter.phut_ket_thuc}:00`);
  }
  params.set("limit", "24");
  return `${BASE}/api/xe?${params.toString()}`;
}

function parseUrlParams(searchStr: string): { search: string; filter: FilterState } {
  const params = new URLSearchParams(searchStr);
  const ngayBatDauStr = params.get("ngay_bat_dau");
  const ngayKetThucStr = params.get("ngay_ket_thuc");
  const filter: FilterState = {
    loai_xe: params.get("loai_xe") || "",
    hang_xe: params.get("hang_xe") || "",
    gia_min: params.get("gia_min") || "",
    gia_max: params.get("gia_max") || "",
    danh_gia: params.get("danh_gia") != null && params.get("danh_gia") !== "" ? Number(params.get("danh_gia")) : null,
    ngay_bat_dau: ngayBatDauStr ? new Date(ngayBatDauStr) : null,
    gio_bat_dau: params.get("gio_bat_dau") || "08",
    phut_bat_dau: params.get("phut_bat_dau") || "00",
    ngay_ket_thuc: ngayKetThucStr ? new Date(ngayKetThucStr) : null,
    gio_ket_thuc: params.get("gio_ket_thuc") || "08",
    phut_ket_thuc: params.get("phut_ket_thuc") || "00",
    trong_luong_loai: params.get("trong_luong_loai") || "",
    muc_dich: params.get("muc_dich") || "",
    cc_min: params.get("cc_min") || "",
    cc_max: params.get("cc_max") || "",
  };
  return { search: params.get("search") || "", filter };
}

function buildUrlParams(search: string, filter: FilterState): string {
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  if (filter.loai_xe) params.set("loai_xe", filter.loai_xe);
  if (filter.hang_xe) params.set("hang_xe", filter.hang_xe);
  if (filter.gia_min) params.set("gia_min", filter.gia_min);
  if (filter.gia_max) params.set("gia_max", filter.gia_max);
  if (filter.danh_gia != null) params.set("danh_gia", String(filter.danh_gia));
  if (filter.muc_dich) params.set("muc_dich", filter.muc_dich);
  if (filter.trong_luong_loai) params.set("trong_luong_loai", filter.trong_luong_loai);
  if (filter.cc_min) params.set("cc_min", filter.cc_min);
  if (filter.cc_max) params.set("cc_max", filter.cc_max);
  if (filter.ngay_bat_dau) {
    params.set("ngay_bat_dau", format(filter.ngay_bat_dau, "yyyy-MM-dd"));
    params.set("gio_bat_dau", filter.gio_bat_dau);
    params.set("phut_bat_dau", filter.phut_bat_dau);
  }
  if (filter.ngay_ket_thuc) {
    params.set("ngay_ket_thuc", format(filter.ngay_ket_thuc, "yyyy-MM-dd"));
    params.set("gio_ket_thuc", filter.gio_ket_thuc);
    params.set("phut_ket_thuc", filter.phut_ket_thuc);
  }
  return params.toString();
}

function fmtPrice(v: string) {
  return parseInt(v).toLocaleString("vi-VN") + "đ";
}

function hasActiveFilter(f: FilterState) {
  return !!(
    f.loai_xe || f.hang_xe || f.gia_min || f.gia_max ||
    f.danh_gia != null || f.ngay_bat_dau || f.ngay_ket_thuc ||
    f.trong_luong_loai || f.muc_dich || f.cc_min || f.cc_max
  );
}

export default function BikesPage() {
  const searchStr = useSearch();

  const initial = parseUrlParams(searchStr);
  const [search, setSearch] = useState(initial.search);
  const debouncedSearch = useDebounce(search, 400);
  const { t } = useLang();

  const [filter, setFilter] = useState<FilterState>(initial.filter);
  const [appliedFilter, setAppliedFilter] = useState<FilterState>(initial.filter);
  const [showFilter, setShowFilter] = useState(false);

  const [bikes, setBikes] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [sortPrice, setSortPrice] = useState<"" | "asc" | "desc">("");

  const sortedBikes = sortPrice === ""
    ? bikes
    : [...bikes].sort((a, b) => {
        const pa = Number(a.gia_sau_giam ?? a.gia_thue ?? 0);
        const pb = Number(b.gia_sau_giam ?? b.gia_thue ?? 0);
        return sortPrice === "asc" ? pa - pb : pb - pa;
      });

  const fetchBikes = useCallback(async (s: string, f: FilterState, silent = false) => {
    if (!silent) setIsLoading(true);
    try {
      const url = buildQueryUrl(s, f);
      const res = await fetch(url);
      const data = await res.json();
      setBikes(data.data || []);
      setTotal(data.total || 0);
    } catch {
      if (!silent) setBikes([]);
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, []);

  const searchRef = useRef(debouncedSearch);
  const filterRef = useRef(appliedFilter);
  useEffect(() => { searchRef.current = debouncedSearch; }, [debouncedSearch]);
  useEffect(() => { filterRef.current = appliedFilter; }, [appliedFilter]);

  useEffect(() => {
    fetchBikes(debouncedSearch, appliedFilter);
  }, [debouncedSearch, appliedFilter, fetchBikes]);

  useEffect(() => {
    const id = setInterval(() => fetchBikes(searchRef.current, filterRef.current, true), 30000);
    return () => clearInterval(id);
  }, [fetchBikes]);

  useEffect(() => {
    const paramStr = buildUrlParams(debouncedSearch, appliedFilter);
    const newUrl = paramStr
      ? `${window.location.pathname}?${paramStr}`
      : window.location.pathname;
    window.history.replaceState(null, "", newUrl);
  }, [debouncedSearch, appliedFilter]);

  const handleApply = (f: FilterState) => {
    setAppliedFilter(f);
    setFilter(f);
  };

  const clearFilter = () => {
    const empty = emptyFilter();
    setAppliedFilter(empty);
    setFilter(empty);
  };

  const activeFilterCount = [
    appliedFilter.loai_xe, appliedFilter.hang_xe,
    (appliedFilter.gia_min || appliedFilter.gia_max) ? "1" : "",
    appliedFilter.danh_gia != null ? "1" : "",
    appliedFilter.trong_luong_loai,
    appliedFilter.muc_dich,
    (appliedFilter.cc_min || appliedFilter.cc_max) ? "1" : "",
    (appliedFilter.ngay_bat_dau || appliedFilter.ngay_ket_thuc) ? "1" : "",
  ].filter(Boolean).length;

  const chip = (label: string, onRemove: () => void) => (
    <span className="inline-flex items-center gap-1.5 bg-primary/10 text-primary text-xs font-medium px-3 py-1.5 rounded-full">
      {label}
      <button onClick={onRemove}><X className="w-3 h-3" /></button>
    </span>
  );

  return (
    <MainLayout>
      <Helmet>
        <title>Danh Sách Xe Máy Cho Thuê Tại Đà Nẵng | Hưng Thịnh MotoRent</title>
        <meta name="description" content="Xem toàn bộ xe máy cho thuê tại Đà Nẵng: Honda, Yamaha, VinFast và nhiều dòng xe khác. Lọc theo loại xe, giá thuê, tình trạng. Đặt xe online ngay!" />
        <meta name="keywords" content="danh sách xe máy cho thuê, thuê xe máy Đà Nẵng, xe tay ga, xe số, xe côn tay, xe điện, Honda, Yamaha, VinFast" />
        <meta property="og:title" content="Danh Sách Xe Máy Cho Thuê Tại Đà Nẵng" />
        <meta property="og:description" content="Xem toàn bộ xe máy cho thuê tại Đà Nẵng: Honda, Yamaha, VinFast và nhiều dòng xe khác. Đặt xe online ngay!" />
        <meta property="og:url" content="https://hungthinhmotor.replit.app/xe" />
        <meta property="og:image" content="https://hungthinhmotor.replit.app/opengraph.jpg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:locale" content="vi_VN" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Danh Sách Xe Máy Cho Thuê Tại Đà Nẵng" />
        <meta name="twitter:description" content="Xem toàn bộ xe máy cho thuê tại Đà Nẵng: Honda, Yamaha, VinFast và nhiều dòng xe khác. Đặt xe online ngay!" />
        <meta name="twitter:image" content="https://hungthinhmotor.replit.app/opengraph.jpg" />
        <link rel="canonical" href="https://hungthinhmotor.replit.app/xe" />
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Trang chủ", "item": "https://hungthinhmotor.replit.app/" },
            { "@type": "ListItem", "position": 2, "name": "Danh sách xe", "item": "https://hungthinhmotor.replit.app/xe" }
          ]
        })}</script>
      </Helmet>
      <div className="bg-black py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl md:text-5xl font-display font-bold text-white mb-4">{t("bikes", "title")}</h1>
          <p className="text-white/50 max-w-2xl mx-auto text-lg">{t("bikes", "subtitle")}</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <Breadcrumb items={[{ label: "Danh sách xe" }]} className="mb-6" />
        {/* Filters bar */}
        <div className="flex flex-col md:flex-row gap-4 mb-6 items-center justify-between bg-card p-4 rounded-2xl border border-border shadow-sm">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              placeholder={t("bikes", "searchPlaceholder")}
              className="pl-10 h-12 bg-background border-muted rounded-xl text-base"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          <div className="flex gap-2 w-full md:w-auto">
            <Button
              variant={sortPrice !== "" ? "default" : "outline"}
              className="rounded-xl h-12 px-4 gap-2"
              onClick={() => setSortPrice(s => s === "" ? "asc" : s === "asc" ? "desc" : "")}
              title="Sắp xếp theo giá"
            >
              {sortPrice === "asc"
                ? <><ArrowUp className="w-4 h-4" /> Giá tăng dần</>
                : sortPrice === "desc"
                ? <><ArrowDown className="w-4 h-4" /> Giá giảm dần</>
                : <><ArrowUpDown className="w-4 h-4" /> Sắp xếp giá</>}
            </Button>
            <Button
              variant={activeFilterCount > 0 ? "default" : "outline"}
              className="rounded-xl h-12 px-5 gap-2 relative"
              onClick={() => setShowFilter(true)}
            >
              <SlidersHorizontal className="w-4 h-4" />
              Bộ lọc
              {activeFilterCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-primary text-primary-foreground text-xs rounded-full flex items-center justify-center font-bold border-2 border-background">
                  {activeFilterCount}
                </span>
              )}
            </Button>
            {hasActiveFilter(appliedFilter) && (
              <Button variant="ghost" size="icon" className="h-12 w-12 rounded-xl text-muted-foreground hover:text-destructive" onClick={clearFilter} title="Xóa bộ lọc">
                <X className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>

        {/* Active filter chips */}
        {hasActiveFilter(appliedFilter) && (
          <div className="flex flex-wrap gap-2 mb-5">
            {appliedFilter.loai_xe && chip(
              LOAI_XE_LABEL[appliedFilter.loai_xe] || appliedFilter.loai_xe,
              () => { const f = { ...appliedFilter, loai_xe: "" }; setAppliedFilter(f); setFilter(f); }
            )}
            {appliedFilter.hang_xe && chip(
              appliedFilter.hang_xe,
              () => { const f = { ...appliedFilter, hang_xe: "" }; setAppliedFilter(f); setFilter(f); }
            )}
            {(appliedFilter.gia_min || appliedFilter.gia_max) && chip(
              `${appliedFilter.gia_min ? fmtPrice(appliedFilter.gia_min) : "0"} – ${appliedFilter.gia_max ? fmtPrice(appliedFilter.gia_max) : "∞"}`,
              () => { const f = { ...appliedFilter, gia_min: "", gia_max: "" }; setAppliedFilter(f); setFilter(f); }
            )}
            {appliedFilter.danh_gia != null && chip(
              `★ ${appliedFilter.danh_gia}+ sao`,
              () => { const f = { ...appliedFilter, danh_gia: null }; setAppliedFilter(f); setFilter(f); }
            )}
            {appliedFilter.trong_luong_loai && chip(
              TRONG_LUONG_LABEL[appliedFilter.trong_luong_loai] || appliedFilter.trong_luong_loai,
              () => { const f = { ...appliedFilter, trong_luong_loai: "" }; setAppliedFilter(f); setFilter(f); }
            )}
            {appliedFilter.muc_dich && chip(
              MUC_DICH_LABEL[appliedFilter.muc_dich] || appliedFilter.muc_dich,
              () => { const f = { ...appliedFilter, muc_dich: "" }; setAppliedFilter(f); setFilter(f); }
            )}
            {(appliedFilter.cc_min || appliedFilter.cc_max) && chip(
              `${appliedFilter.cc_min || "0"} – ${appliedFilter.cc_max || "∞"} cc`,
              () => { const f = { ...appliedFilter, cc_min: "", cc_max: "" }; setAppliedFilter(f); setFilter(f); }
            )}
            {appliedFilter.ngay_bat_dau && chip(
              `Từ ${format(appliedFilter.ngay_bat_dau, "dd/MM")} ${appliedFilter.gio_bat_dau}:${appliedFilter.phut_bat_dau}${appliedFilter.ngay_ket_thuc ? ` → ${format(appliedFilter.ngay_ket_thuc, "dd/MM")} ${appliedFilter.gio_ket_thuc}:${appliedFilter.phut_ket_thuc}` : ""}`,
              () => { const f = { ...appliedFilter, ngay_bat_dau: null, ngay_ket_thuc: null }; setAppliedFilter(f); setFilter(f); }
            )}
          </div>
        )}

        {/* Results count */}
        {!isLoading && (
          <p className="text-sm text-muted-foreground mb-5">
            Tìm thấy <strong className="text-foreground">{total}</strong> xe phù hợp
          </p>
        )}

        {/* Results */}
        {isLoading ? (
          <div className="flex justify-center items-center py-24">
            <Loader2 className="w-10 h-10 animate-spin text-primary" />
          </div>
        ) : sortedBikes.length === 0 ? (
          <div className="text-center py-24 bg-card rounded-3xl border border-border">
            <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mx-auto mb-4 text-muted-foreground">
              <Search className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold mb-2">{t("bikes", "noResults")}</h3>
            <p className="text-muted-foreground mb-4">{t("bikes", "noResultsDesc")}</p>
            {hasActiveFilter(appliedFilter) && (
              <Button variant="outline" onClick={clearFilter}>Xóa bộ lọc</Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {sortedBikes.map(bike => <BikeCard key={bike.id_xe} bike={bike} />)}
          </div>
        )}
      </div>

      <FilterPopup
        open={showFilter}
        onClose={() => setShowFilter(false)}
        onApply={handleApply}
        initial={filter}
      />
    </MainLayout>
  );
}
