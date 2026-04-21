import { useState, useEffect, useRef, useCallback, Fragment } from "react";
import {
  BarChart, Bar, AreaChart, Area, PieChart, Pie, Cell,
  LineChart, Line, ComposedChart, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import {
  LayoutDashboard, Users, Bike, FileText, ClipboardList, MessageSquare,
  BarChart2, Bell, Wrench, UserCheck, Shield, ChevronLeft, ChevronRight,
  Plus, Trash2, Star, X, Send, Calendar, CheckCircle, AlertTriangle,
  Clock, CreditCard, Tag, Image, LogOut, Sun, Moon, Package, Database,
  Activity, TrendingUp, Check, Ban, RefreshCw, RotateCcw, Eye, Save, Settings,
  Search, Download, History, MapPin, Phone, Mail, Globe, Play, ChevronDown, Sparkles,
  UserPlus, DollarSign, Pencil, Calculator, ArrowRight, Paperclip, Lock,
  CheckCircle2, Zap, AlertCircle, ImagePlus, Loader2, ExternalLink,
} from "lucide-react";
import {
  BASE, API, fmt, fmtCurrency, fmtDate, fmtTime,
  STATUS_LABELS, STATUS_COLORS, TINH_TRANG_LABELS,
  Badge, StatCard, SectionHeader, Btn, Table, Modal,
  FieldInput, FieldSelect, FieldTextarea,
  authFetch, useFetch, FilterPills, FilterCards, Spinner, Pagination,
} from "./shared";

function useImageUpload(token: string | null) {
  const [uploadedUrls, setUploadedUrls] = useState<string[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setPreviews(files.map(f => URL.createObjectURL(f)));
    setUploadedUrls([]); setUploadError(""); setUploading(true);
    try {
      const form = new FormData();
      files.forEach(f => form.append("images", f));
      const r = await fetch(`${API}/upload/images`, { method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : {}, body: form });
      const d = await r.json();
      if (d.urls?.length) setUploadedUrls(d.urls);
      else setUploadError("Upload thất bại, thử lại.");
    } catch { setUploadError("Lỗi kết nối khi upload."); }
    finally { setUploading(false); }
  };

  const reset = () => { setUploadedUrls([]); setPreviews([]); setUploadError(""); setUploading(false); };
  return { uploadedUrls, previews, uploading, uploadError, handleFileChange, reset };
}

function ImageUploadModal({ open, onClose, onConfirm, uploading, previews, uploadedUrls, uploadError, handleFileChange, title }: {
  open: boolean; onClose: () => void; onConfirm: () => void; uploading: boolean;
  previews: string[]; uploadedUrls: string[]; uploadError: string;
  handleFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void; title: string;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <div className="mb-4">
        <label className="flex flex-col items-center justify-center w-full h-28 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl cursor-pointer hover:border-primary transition-colors bg-gray-50 dark:bg-gray-700/50">
          <input type="file" accept="image/*" multiple className="hidden" onChange={handleFileChange} disabled={uploading} />
          {uploading ? (
            <div className="flex flex-col items-center gap-2 text-gray-400">
              <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
              <span className="text-xs">Đang tải lên {previews.length} ảnh...</span>
            </div>
          ) : previews.length > 0 ? (
            <span className="text-xs text-primary font-medium">Nhấn để chọn lại</span>
          ) : (
            <div className="flex flex-col items-center gap-1.5 text-gray-400">
              <Image className="w-8 h-8 opacity-40" />
              <span className="text-xs font-medium">Nhấn để chọn nhiều ảnh</span>
              <span className="text-[10px] opacity-60">JPG, PNG, WEBP · Tối đa 10 ảnh</span>
            </div>
          )}
        </label>
        {uploadError && <p className="text-xs text-red-500 mt-1.5">{uploadError}</p>}
      </div>
      {previews.length > 0 && (
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs text-gray-500">{previews.length} ảnh đã chọn</p>
            {uploadedUrls.length > 0 && <p className="text-[10px] text-green-600 dark:text-green-400 font-medium">✓ Tải lên thành công</p>}
          </div>
          <div className="grid grid-cols-4 gap-1.5 max-h-48 overflow-y-auto">
            {previews.map((src, i) => (
              <div key={i} className="aspect-square rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-700">
                <img src={src} alt="" className="w-full h-full object-cover" />
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="flex gap-2 justify-end">
        <Btn variant="secondary" onClick={onClose}>Hủy</Btn>
        <Btn onClick={onConfirm} disabled={!uploadedUrls.length || uploading}>
          <Plus className="w-4 h-4" />
          {uploadedUrls.length > 1 ? `Thêm ${uploadedUrls.length} ảnh` : "Thêm ảnh"}
        </Btn>
      </div>
    </Modal>
  );
}

function XeImagesTab({ xeList, xeLoading, token }: { xeList: any[]; xeLoading: boolean; token: string | null }) {
  const [selectedXe, setSelectedXe] = useState<any>(null);
  const [images, setImages] = useState<any[]>([]);
  const [loadingImgs, setLoadingImgs] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const upload = useImageUpload(token);

  const loadImages = useCallback(async (xe: any) => {
    setSelectedXe(xe); setLoadingImgs(true);
    try {
      const r = await fetch(`${API}/xe/${xe.id_xe}/hinhanh`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
      const d = await r.json();
      setImages(d.data || []);
    } finally { setLoadingImgs(false); }
  }, [token]);

  const addImages = async () => {
    if (!upload.uploadedUrls.length || !selectedXe) return;
    const authHeader = token ? { Authorization: `Bearer ${token}` } : {};
    await Promise.all(upload.uploadedUrls.map(url =>
      fetch(`${API}/xe/${selectedXe.id_xe}/hinhanh`, { method: "POST", headers: { "Content-Type": "application/json", ...authHeader } as HeadersInit, body: JSON.stringify({ url, la_anh_chinh: false }) })
    ));
    upload.reset(); setShowAdd(false);
    await loadImages(selectedXe);
  };
  const deleteImage = async (id_anh: number) => {
    await fetch(`${API}/xe/${selectedXe.id_xe}/hinhanh/${id_anh}`, { method: "DELETE", headers: token ? { Authorization: `Bearer ${token}` } : {} });
    setImages(p => p.filter(i => i.id_anh !== id_anh));
  };
  const setMainImage = async (id_anh: number) => {
    await fetch(`${API}/xe/${selectedXe.id_xe}/hinhanh/${id_anh}/anh-chinh`, { method: "PUT", headers: token ? { Authorization: `Bearer ${token}` } : {} });
    await loadImages(selectedXe);
  };

  return (
    <div className="flex gap-4 min-h-0">
      <div className="w-56 flex-shrink-0 bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-xl overflow-hidden flex flex-col">
        <div className="px-3 py-3 border-b dark:border-gray-700">
          <h3 className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">Chọn xe</h3>
        </div>
        <div className="flex-1 overflow-y-auto py-2">
          {xeLoading ? <Spinner /> : xeList.map((x: any) => (
            <button key={x.id_xe} onClick={() => loadImages(x)}
              className={`w-full text-left px-3 py-2 text-sm transition-colors ${selectedXe?.id_xe === x.id_xe ? "bg-primary/10 text-primary font-medium" : "hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300"}`}>
              <div className="font-medium text-xs">{x.ten_xe}</div>
              <div className="text-xs text-gray-400">{x.bien_so}</div>
            </button>
          ))}
        </div>
      </div>
      <div className="flex-1 min-w-0 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div>
            {selectedXe
              ? <><h3 className="font-semibold text-gray-900 dark:text-white">{selectedXe.ten_xe}</h3><p className="text-xs text-gray-400">{selectedXe.bien_so} · {images.length} ảnh</p></>
              : <p className="text-sm text-gray-400">Chọn xe để xem hình ảnh</p>
            }
          </div>
          <Btn onClick={() => setShowAdd(true)} disabled={!selectedXe}><Plus className="w-4 h-4" />Thêm ảnh</Btn>
        </div>
        {!selectedXe ? (
          <div className="flex items-center justify-center h-52 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl text-gray-400">
            <div className="text-center"><Image className="w-10 h-10 mx-auto mb-2 opacity-30" /><p className="text-sm">Chọn xe bên trái để xem hình ảnh</p></div>
          </div>
        ) : loadingImgs ? <Spinner /> : images.length === 0 ? (
          <div className="flex items-center justify-center h-40 border-2 border-dashed border-gray-200 dark:border-gray-600 rounded-xl text-gray-400 text-sm">Chưa có hình ảnh nào</div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {images.map(img => (
              <div key={img.id_anh} className="relative group rounded-xl overflow-hidden border dark:border-gray-700 aspect-square bg-gray-100 dark:bg-gray-700">
                <img src={img.url} alt="" className="w-full h-full object-cover" onError={e => { (e.target as HTMLImageElement).src = "https://placehold.co/200x200?text=No+Image"; }} />
                {img.la_anh_chinh && (
                  <div className="absolute top-1.5 left-1.5 bg-yellow-400 text-yellow-900 text-xs px-1.5 py-0.5 rounded-full flex items-center gap-0.5 font-medium">
                    <Star className="w-2.5 h-2.5 fill-current" />Chính
                  </div>
                )}
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  {!img.la_anh_chinh && (
                    <button onClick={() => setMainImage(img.id_anh)} className="bg-yellow-400 text-yellow-900 rounded-lg p-2" title="Đặt làm ảnh chính"><Star className="w-4 h-4" /></button>
                  )}
                  <button onClick={() => deleteImage(img.id_anh)} className="bg-red-500 text-white rounded-lg p-2" title="Xóa"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <ImageUploadModal open={showAdd} onClose={() => { upload.reset(); setShowAdd(false); }} onConfirm={addImages}
        uploading={upload.uploading} previews={upload.previews} uploadedUrls={upload.uploadedUrls}
        uploadError={upload.uploadError} handleFileChange={upload.handleFileChange} title="Thêm Hình Ảnh Xe" />
    </div>
  );
}

function PhuKienImagesTab({ xeList, xeLoading, token }: { xeList: any[]; xeLoading: boolean; token: string | null }) {
  const [selectedXe, setSelectedXe] = useState<any>(null);
  const [phuKienList, setPhuKienList] = useState<any[]>([]);
  const [loadingPK, setLoadingPK] = useState(false);
  const [selectedPK, setSelectedPK] = useState<any>(null);
  const [images, setImages] = useState<any[]>([]);
  const [loadingImgs, setLoadingImgs] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const upload = useImageUpload(token);

  const loadPhuKien = useCallback(async (xe: any) => {
    setSelectedXe(xe); setSelectedPK(null); setImages([]); setLoadingPK(true);
    try {
      const r = await fetch(`${API}/phukien/by-xe/${xe.id_xe}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
      const d = await r.json();
      setPhuKienList(d.phu_kien || []);
    } finally { setLoadingPK(false); }
  }, [token]);

  const loadImages = useCallback(async (pk: any) => {
    setSelectedPK(pk); setLoadingImgs(true);
    try {
      const r = await fetch(`${API}/phukien/${pk.id_phukien}/hinhanh`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
      const d = await r.json();
      setImages(d.data || []);
    } finally { setLoadingImgs(false); }
  }, [token]);

  const addImages = async () => {
    if (!upload.uploadedUrls.length || !selectedPK || !selectedXe) return;
    const authHeader = token ? { Authorization: `Bearer ${token}` } : {};
    await Promise.all(upload.uploadedUrls.map(url =>
      fetch(`${API}/phukien/${selectedPK.id_phukien}/hinhanh`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeader } as HeadersInit,
        body: JSON.stringify({ url, la_anh_chinh: false, id_xe: selectedXe.id_xe }),
      })
    ));
    upload.reset(); setShowAdd(false);
    await loadImages(selectedPK);
  };
  const deleteImage = async (id_anh: number) => {
    await fetch(`${API}/phukien/${selectedPK.id_phukien}/hinhanh/${id_anh}`, { method: "DELETE", headers: token ? { Authorization: `Bearer ${token}` } : {} });
    setImages(p => p.filter(i => i.id_anh !== id_anh));
  };
  const setMainImage = async (id_anh: number) => {
    await fetch(`${API}/phukien/${selectedPK.id_phukien}/hinhanh/${id_anh}/anh-chinh`, { method: "PUT", headers: token ? { Authorization: `Bearer ${token}` } : {} });
    await loadImages(selectedPK);
  };

  return (
    <div className="flex gap-4 min-h-0">
      <div className="w-56 flex-shrink-0 bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-xl overflow-hidden flex flex-col">
        <div className="px-3 py-3 border-b dark:border-gray-700">
          <h3 className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">Chọn xe</h3>
        </div>
        <div className="flex-1 overflow-y-auto py-2">
          {xeLoading ? <Spinner /> : xeList.map((x: any) => (
            <button key={x.id_xe} onClick={() => loadPhuKien(x)}
              className={`w-full text-left px-3 py-2 text-sm transition-colors ${selectedXe?.id_xe === x.id_xe ? "bg-primary/10 text-primary font-medium" : "hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300"}`}>
              <div className="font-medium text-xs">{x.ten_xe}</div>
              <div className="text-xs text-gray-400">{x.bien_so}</div>
            </button>
          ))}
        </div>
      </div>

      {selectedXe && (
        <div className="w-52 flex-shrink-0 bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-xl overflow-hidden flex flex-col">
          <div className="px-3 py-3 border-b dark:border-gray-700">
            <h3 className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">Phụ kiện</h3>
          </div>
          <div className="flex-1 overflow-y-auto py-2">
            {loadingPK ? <Spinner /> : phuKienList.length === 0 ? (
              <p className="text-xs text-gray-400 px-3 py-4 text-center">Chưa có phụ kiện</p>
            ) : phuKienList.map((pk: any) => (
              <button key={pk.id_phukien} onClick={() => loadImages(pk)}
                className={`w-full text-left px-3 py-2 text-sm transition-colors ${selectedPK?.id_phukien === pk.id_phukien ? "bg-primary/10 text-primary font-medium" : "hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300"}`}>
                <div className="font-medium text-xs truncate">{pk.ten_phu_kien}</div>
                {pk.trang_thai && <div className="text-xs text-gray-400">{pk.trang_thai}</div>}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div>
            {selectedPK
              ? <><h3 className="font-semibold text-gray-900 dark:text-white">{selectedPK.ten_phu_kien}</h3><p className="text-xs text-gray-400">{selectedXe?.ten_xe} · {images.length} ảnh</p></>
              : <p className="text-sm text-gray-400">{!selectedXe ? "Chọn xe để xem phụ kiện" : "Chọn phụ kiện để xem hình ảnh"}</p>
            }
          </div>
          <Btn onClick={() => setShowAdd(true)} disabled={!selectedPK}><Plus className="w-4 h-4" />Thêm ảnh</Btn>
        </div>
        {!selectedXe ? (
          <div className="flex items-center justify-center h-52 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl text-gray-400">
            <div className="text-center"><Package className="w-10 h-10 mx-auto mb-2 opacity-30" /><p className="text-sm">Chọn xe bên trái để xem phụ kiện</p></div>
          </div>
        ) : !selectedPK ? (
          <div className="flex items-center justify-center h-52 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl text-gray-400">
            <div className="text-center"><Image className="w-10 h-10 mx-auto mb-2 opacity-30" /><p className="text-sm">Chọn phụ kiện để xem hình ảnh</p></div>
          </div>
        ) : loadingImgs ? <Spinner /> : images.length === 0 ? (
          <div className="flex items-center justify-center h-40 border-2 border-dashed border-gray-200 dark:border-gray-600 rounded-xl text-gray-400 text-sm">Chưa có hình ảnh nào</div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {images.map(img => (
              <div key={img.id_anh} className="relative group rounded-xl overflow-hidden border dark:border-gray-700 aspect-square bg-gray-100 dark:bg-gray-700">
                <img src={img.url} alt="" className="w-full h-full object-cover" onError={e => { (e.target as HTMLImageElement).src = "https://placehold.co/200x200?text=No+Image"; }} />
                {img.la_anh_chinh && (
                  <div className="absolute top-1.5 left-1.5 bg-yellow-400 text-yellow-900 text-xs px-1.5 py-0.5 rounded-full flex items-center gap-0.5 font-medium">
                    <Star className="w-2.5 h-2.5 fill-current" />Chính
                  </div>
                )}
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  {!img.la_anh_chinh && (
                    <button onClick={() => setMainImage(img.id_anh)} className="bg-yellow-400 text-yellow-900 rounded-lg p-2" title="Đặt làm ảnh chính"><Star className="w-4 h-4" /></button>
                  )}
                  <button onClick={() => deleteImage(img.id_anh)} className="bg-red-500 text-white rounded-lg p-2" title="Xóa"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <ImageUploadModal open={showAdd} onClose={() => { upload.reset(); setShowAdd(false); }} onConfirm={addImages}
        uploading={upload.uploading} previews={upload.previews} uploadedUrls={upload.uploadedUrls}
        uploadError={upload.uploadError} handleFileChange={upload.handleFileChange} title="Thêm Hình Ảnh Phụ Kiện" />
    </div>
  );
}

export function HinhAnhXePanel() {
  const { data: xeData, loading: xeLoading } = useFetch<any>(`${API}/xe/all?limit=100`);
  const [activeTab, setActiveTab] = useState<"xe" | "phukien">("xe");
  const [searchHinh, setSearchHinh] = useState("");
  const token = localStorage.getItem("token");
  const allXe = xeData?.data || [];
  const xeList = searchHinh
    ? allXe.filter((x: any) => (x.ten_xe || "").toLowerCase().includes(searchHinh.toLowerCase()) || (x.bien_so || "").toLowerCase().includes(searchHinh.toLowerCase()))
    : allXe;

  return (
    <div className="flex flex-col gap-4 min-h-0">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl">
          <button onClick={() => setActiveTab("xe")}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${activeTab === "xe" ? "bg-white dark:bg-gray-700 text-primary shadow-sm" : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"}`}>
            Hình Ảnh Xe
          </button>
          <button onClick={() => setActiveTab("phukien")}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${activeTab === "phukien" ? "bg-white dark:bg-gray-700 text-primary shadow-sm" : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"}`}>
            Hình Ảnh Phụ Kiện
          </button>
        </div>
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          <input value={searchHinh} onChange={e => setSearchHinh(e.target.value)} placeholder="Tìm xe theo tên, biển số..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" />
        </div>
      </div>
      {activeTab === "xe"
        ? <XeImagesTab xeList={xeList} xeLoading={xeLoading} token={token} />
        : <PhuKienImagesTab xeList={xeList} xeLoading={xeLoading} token={token} />
      }
    </div>
  );
}

// ===== INLINE PICKER =====
type PickerItem = { value: string; label: string; sublabel?: string };
