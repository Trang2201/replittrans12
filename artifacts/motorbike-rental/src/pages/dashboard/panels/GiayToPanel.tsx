import { useLocation } from "wouter";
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
  exportXLSX, SharedDateRangePicker,
} from "./shared";

export function GiayToPanel() {
  const [filterGT, setFilterGT] = useState("");
  const [pageGT, setPageGT] = useState(1);
  const [searchGT, setSearchGT] = useState("");
  const [selectedGT, setSelectedGT] = useState<any>(null);
  const [rejectModal, setRejectModal] = useState<{ id: number | null; ghi_chu: string }>({ id: null, ghi_chu: "" });
  const [filterIdDon, setFilterIdDon] = useState<number | null>(() => {
    const params = new URLSearchParams(window.location.search);
    const idDon = params.get("id_don");
    if (idDon) { const n = parseInt(idDon, 10); return isNaN(n) ? null : n; }
    return null;
  });
  const [, setLocation] = useLocation();
  const [tuNgay, setTuNgay] = useState("");
  const [denNgay, setDenNgay] = useState("");
  const [quickLabel, setQuickLabel] = useState("Lọc theo ngày");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("id_don")) setLocation("/admin/giay-to", { replace: true });
  }, []);

  const gtUrl = `${API}/giayto?limit=200&page=1${filterGT ? `&trang_thai=${filterGT}` : ""}${filterIdDon ? `&id_don=${filterIdDon}` : ""}${tuNgay ? `&from=${tuNgay}` : ""}${denNgay ? `&to=${denNgay}` : ""}`;
  const { data, loading, refresh } = useFetch<any>(gtUrl, [filterGT, filterIdDon, tuNgay, denNgay]);

  const handleAction = async (id: number, trang_thai: string, ghi_chu?: string) => {
    await authFetch(`${API}/giayto/${id}/trang-thai`, "PUT", { trang_thai, ghi_chu });
    refresh();
    if (selectedGT?.id_giayto === id) setSelectedGT((p: any) => ({ ...p, trang_thai, ghi_chu }));
  };

  const openReject = (id: number) => setRejectModal({ id, ghi_chu: "" });
  const confirmReject = async () => {
    if (!rejectModal.id) return;
    await handleAction(rejectModal.id, "khong_hop_le", rejectModal.ghi_chu || undefined);
    setRejectModal({ id: null, ghi_chu: "" });
  };

  const GT_FILTERS = [
    { value: "", label: "Tất cả" },
    { value: "cho_duyet", label: "Chờ duyệt" },
    { value: "hop_le", label: "Hợp lệ" },
    { value: "khong_hop_le", label: "Không hợp lệ" },
  ];

  const LOAI_LABEL: Record<string, string> = {
    cccd: "CCCD", cccd_truoc: "CCCD mặt trước", cccd_sau: "CCCD mặt sau",
    ho_chieu: "Hộ chiếu", bang_lai: "Bằng lái xe", bang_lai_xe: "Bằng lái xe", khac: "Giấy tờ khác",
  };
  const STATUS_GT: Record<string, { label: string; cls: string }> = {
    hop_le: { label: "Hợp lệ", cls: "bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400" },
    khong_hop_le: { label: "Không hợp lệ", cls: "bg-red-100 text-red-600 dark:bg-red-900/20 dark:text-red-400" },
    cho_duyet: { label: "Chờ duyệt", cls: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-400" },
  };

  const allItems: any[] = data?.data || [];
  const filtered = searchGT
    ? allItems.filter(g => {
        const q = searchGT.toLowerCase();
        return (g.ten_nguoilai || "").toLowerCase().includes(q) || (g.loai_giay_to || "").toLowerCase().includes(q);
      })
    : allItems;

  const handleExport = () => {
    const rows = filtered.map((g: any, i: number) => ({
      STT: i + 1,
      "Mã GT": g.id_giayto,
      "Người lái": g.ten_nguoilai || "—",
      "Loại giấy tờ": LOAI_LABEL[g.loai_giay_to] || g.loai_giay_to || "—",
      "Trạng thái": g.trang_thai === "hop_le" ? "Hợp lệ" : g.trang_thai === "khong_hop_le" ? "Không hợp lệ" : "Chờ duyệt",
      "Ngày cập nhật": g.thoi_gian_cap_nhat ? new Date(g.thoi_gian_cap_nhat).toLocaleDateString("vi-VN") : "—",
    }));
    exportXLSX(`giay-to-${new Date().toISOString().slice(0, 10)}.xlsx`, rows, "Giấy tờ");
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <h2 className="text-base font-semibold text-gray-900 dark:text-white">Duyệt Giấy Tờ</h2>
        <div className="flex gap-2 flex-wrap">
          <Btn variant="ghost" onClick={refresh}><RefreshCw className="w-3 h-3" /></Btn>
          <Btn variant="ghost" onClick={handleExport}><Download className="w-3 h-3" />Xuất Excel</Btn>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 mb-3">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
          <input value={searchGT} onChange={e => setSearchGT(e.target.value)}
            placeholder="Tìm tên người lái, loại giấy tờ..."
            className="w-full pl-8 pr-3 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/40" />
        </div>
        {searchGT && <Btn variant="ghost" size="sm" onClick={() => setSearchGT("")}><X className="w-3 h-3" />Xóa</Btn>}
      </div>
      <div className="flex items-center justify-between mb-2">
        <FilterPills value={filterGT} onChange={v => { setFilterGT(v); setPageGT(1); }} options={GT_FILTERS} />
        <SharedDateRangePicker
          tuNgay={tuNgay} denNgay={denNgay} quickLabel={quickLabel}
          onQuickChange={(label, tu, den) => { setQuickLabel(label); setTuNgay(tu); setDenNgay(den); }}
          onCustomChange={(tu, den) => { setQuickLabel("Tùy chỉnh"); setTuNgay(tu); setDenNgay(den); }}
        />
      </div>

      {/* Chip filter đơn thuê */}
      {filterIdDon && (
        <div className="flex items-center gap-2 mb-3 px-3 py-2 rounded-lg bg-primary/5 border border-primary/20 text-sm">
          <FileText className="w-3.5 h-3.5 text-primary flex-shrink-0" />
          <span className="text-primary font-medium">Đang lọc: Đơn thuê <span className="font-bold">DH{String(filterIdDon).padStart(5, "0")}</span></span>
          <button onClick={() => setFilterIdDon(null)} className="ml-auto p-0.5 rounded hover:bg-primary/10 text-primary">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {loading ? <Spinner /> : (
        <div className="overflow-x-auto mt-2 px-2 -mx-2">
          {filtered.length === 0 ? (
            <div className="px-4 py-14 text-center text-gray-400 text-sm">
              <FileText className="w-8 h-8 mx-auto mb-2 opacity-20" />
              Không có giấy tờ nào
            </div>
          ) : (() => {
            const groupMap = new Map<string, any[]>();
            for (const g of filtered) {
              const key = String(g.id_don || "0");
              if (!groupMap.has(key)) groupMap.set(key, []);
              groupMap.get(key)!.push(g);
            }
            return (
              <div className="min-w-[900px] space-y-3">
                <div className="grid grid-cols-[2fr_1fr_100px_130px_120px_1fr_90px] gap-x-4 items-center px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-900">
                  {["Tên người lái", "Xe", "Biển số", "Loại giấy tờ", "Trạng thái", "Ghi chú", "File"].map((h, i) => (
                    <span key={i} className="text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wide whitespace-nowrap">{h}</span>
                  ))}
                </div>
                {Array.from(groupMap.entries()).map(([key, items]) => {
                  const rep = items[0];
                  const maDon = rep.id_don ? `DH${String(rep.id_don).padStart(5, "0")}` : "Chưa có đơn thuê";
                  const pendingCount = items.filter((g: any) => g.trang_thai === "cho_duyet").length;
                  return (
                    <div key={key} className="space-y-1.5">
                      <div className="flex items-center gap-3 px-4 py-2 rounded-lg bg-gray-50 dark:bg-gray-800/70 border border-gray-200 dark:border-gray-700">
                        {rep.id_don ? (
                          <button
                            className="text-xs font-bold text-primary hover:text-primary/70 transition-colors whitespace-nowrap"
                            onClick={() => setLocation(`/admin/orders/${rep.id_don}`)}>
                            {maDon}
                          </button>
                        ) : (
                          <span className="text-xs font-semibold text-gray-400">{maDon}</span>
                        )}
                        {rep.ten_xe && <span className="text-sm text-gray-600 dark:text-gray-400 truncate">{rep.ten_xe}{rep.bien_so ? ` · ${rep.bien_so}` : ""}</span>}
                        <span className="ml-auto flex items-center gap-2 shrink-0">
                          {pendingCount > 0 && (
                            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-yellow-100 text-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-400">
                              {pendingCount} chờ duyệt
                            </span>
                          )}
                          <span className="text-xs text-gray-400">{items.length} giấy tờ</span>
                        </span>
                      </div>
                      {items.map((g: any) => {
                        const st = STATUS_GT[g.trang_thai] || { label: g.trang_thai, cls: "bg-gray-100 text-gray-600" };
                        const hasFile = !!(g.file_anh || g.duong_dan);
                        return (
                          <div key={g.id_giayto}
                            onClick={() => setSelectedGT(g)}
                            className="grid grid-cols-[2fr_1fr_100px_130px_120px_1fr_90px] gap-x-4 items-center px-4 py-3 ml-3 rounded-xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 cursor-pointer transition-all duration-200 hover:border-[#E4EC04] hover:shadow-[0_0_14px_5px_rgba(228,236,4,0.2)] dark:hover:shadow-[0_0_14px_5px_rgba(228,236,4,0.13)]">
                            <span className="font-medium text-gray-900 dark:text-white text-sm truncate">{g.ten_nguoilai || "—"}</span>
                            <span className="text-gray-600 dark:text-gray-400 text-sm truncate">{g.ten_xe || "—"}</span>
                            <span className="text-gray-600 dark:text-gray-400 text-xs font-mono whitespace-nowrap">{g.bien_so || "—"}</span>
                            <span className="text-gray-700 dark:text-gray-300 text-sm truncate">{LOAI_LABEL[g.loai_giay_to] || g.loai_giay_to || "—"}</span>
                            <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full w-fit ${st.cls}`}>{st.label}</span>
                            <span className="text-gray-500 dark:text-gray-400 text-xs truncate">{g.ghi_chu || "—"}</span>
                            <div onClick={e => e.stopPropagation()}>
                              {hasFile ? (
                                <a href={g.file_anh || g.duong_dan} target="_blank" rel="noreferrer"
                                  className="flex items-center gap-1 text-xs font-medium text-primary hover:text-primary/70 whitespace-nowrap transition-colors">
                                  <Eye className="w-3 h-3" />Xem file
                                </a>
                              ) : (
                                <span className="text-xs text-gray-300 dark:text-gray-600">Chưa có</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            );
          })()}
          <p className="text-xs text-gray-400 mt-3">Tổng: {filtered.length} giấy tờ</p>
        </div>
      )}

      {/* Detail modal */}
      {selectedGT && (
        <Modal open={!!selectedGT} onClose={() => setSelectedGT(null)} title="Chi tiết Giấy Tờ">
          <div className="space-y-3 text-sm">
            <div className="grid grid-cols-2 gap-3">
              <div><p className="text-xs text-gray-400">Mã giấy tờ</p><p className="font-medium">#{selectedGT.id_giayto}</p></div>
              <div><p className="text-xs text-gray-400">Người lái</p><p className="font-medium">{selectedGT.ten_nguoilai || "—"}</p></div>
              <div><p className="text-xs text-gray-400">Loại giấy tờ</p><p>{LOAI_LABEL[selectedGT.loai_giay_to] || selectedGT.loai_giay_to || "—"}</p></div>
              <div><p className="text-xs text-gray-400">Trạng thái</p><Badge status={selectedGT.trang_thai} /></div>
              <div className="col-span-2"><p className="text-xs text-gray-400">Ghi chú</p><p>{selectedGT.ghi_chu || "Không có"}</p></div>
            </div>
            {(selectedGT.file_anh || selectedGT.duong_dan) && (
              <div>
                <p className="text-xs text-gray-400 mb-1">File đính kèm</p>
                <a href={selectedGT.file_anh || selectedGT.duong_dan} target="_blank" rel="noreferrer"
                  className="text-primary underline text-xs">Xem file</a>
                {/\.(jpg|jpeg|png|gif|webp)$/i.test(selectedGT.file_anh || "") && (
                  <img src={selectedGT.file_anh} alt="Giấy tờ" className="mt-2 max-w-full rounded-lg border max-h-40 object-contain" />
                )}
              </div>
            )}
            <div className="flex gap-2 pt-2">
              {selectedGT.trang_thai === "cho_duyet" && <>
                <Btn onClick={() => handleAction(selectedGT.id_giayto, "hop_le")}><Check className="w-3 h-3" />Duyệt</Btn>
                <Btn variant="danger" onClick={() => { setSelectedGT(null); openReject(selectedGT.id_giayto); }}><X className="w-3 h-3" />Từ chối</Btn>
              </>}
              <Btn variant="secondary" onClick={() => setSelectedGT(null)}>Đóng</Btn>
            </div>
          </div>
        </Modal>
      )}

      {/* Popup nhập lý do từ chối */}
      {rejectModal.id !== null && (
        <Modal open={true} onClose={() => setRejectModal({ id: null, ghi_chu: "" })} title="Từ chối giấy tờ">
          <div className="space-y-4">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Nhập lý do từ chối để thông báo tới khách hàng. Lý do này sẽ được gửi kèm trong thông báo.
            </p>
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                Lý do từ chối <span className="text-gray-400">(không bắt buộc)</span>
              </label>
              <textarea
                autoFocus
                rows={3}
                value={rejectModal.ghi_chu}
                onChange={e => setRejectModal(p => ({ ...p, ghi_chu: e.target.value }))}
                placeholder="VD: Ảnh quá mờ, không rõ thông tin. Vui lòng chụp lại..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/40 resize-none"
              />
            </div>
            <div className="flex gap-2 justify-end">
              <Btn variant="secondary" onClick={() => setRejectModal({ id: null, ghi_chu: "" })}>Hủy</Btn>
              <Btn variant="danger" onClick={confirmReject}><X className="w-3 h-3" />Xác nhận từ chối</Btn>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ===== SHARED DOC CONFIG COMPONENTS =====

interface DocToggleSet {
  cua_hang: boolean; ngay_giao: boolean; so_dien_thoai: boolean; ghi_chu_don_hang: boolean;
  ten_khach_hang: boolean; dia_chi: boolean; ngay_thue: boolean;
}
interface GlobalDocConfig {
  ten: string; toggles: DocToggleSet;
  chinh_sach: string; huong_dan: string; loi_cam_on: string;
}
const DEFAULT_HOADON_CFG: GlobalDocConfig = {
  ten: "Hóa Đơn Thuê Xe",
  toggles: { cua_hang: true, ngay_giao: true, so_dien_thoai: true, ghi_chu_don_hang: false, ten_khach_hang: true, dia_chi: true, ngay_thue: true },
  chinh_sach: "<p>1. Khách hàng cần xuất trình CCCD/CMND hợp lệ khi nhận xe.</p><p>2. Phí phát sinh nếu trả xe trễ hẹn: 50.000đ/giờ.</p><p>3. Khách hàng chịu trách nhiệm toàn bộ thiệt hại trong thời gian thuê.</p>",
  huong_dan: "<p>1. Đặt xe ít nhất 2 giờ trước thời gian nhận.</p><p>2. Mang theo CCCD/CMND khi đến nhận xe.</p><p>3. Kiểm tra xe trước khi nhận để tránh tranh chấp.</p>",
  loi_cam_on: "<p>Cảm ơn quý khách đã tin tưởng sử dụng dịch vụ Hưng Thịnh. Hẹn gặp lại!</p>",
};
const DEFAULT_HOPDONG_CFG: GlobalDocConfig = {
  ten: "Hợp Đồng Thuê Xe",
  toggles: { cua_hang: true, ngay_giao: true, so_dien_thoai: true, ghi_chu_don_hang: false, ten_khach_hang: true, dia_chi: true, ngay_thue: true },
  chinh_sach: "<p>Điều 1: Bên A đồng ý cho bên B thuê xe theo thông tin trên hợp đồng.</p><p>Điều 2: Bên B cam kết hoàn trả xe đúng hạn và trong tình trạng tốt.</p><p>Điều 3: Mọi tranh chấp được giải quyết theo quy định pháp luật Việt Nam.</p>",
  huong_dan: "<p>1. Hợp đồng có hiệu lực từ ngày ký.</p><p>2. Mọi thay đổi phải được hai bên đồng ý bằng văn bản.</p>",
  loi_cam_on: "<p>Hợp đồng này được lập thành 02 bản, mỗi bên giữ 01 bản có giá trị pháp lý như nhau.</p>",
};
const GLOBAL_HOADON_KEY = "global-hoadon-config";
const GLOBAL_HOPDONG_KEY = "global-hopdong-config";
const LEFT_DOC_TOGGLES: { key: keyof DocToggleSet; label: string }[] = [
  { key: "cua_hang", label: "Cửa hàng" }, { key: "ngay_giao", label: "Ngày giao" },
  { key: "so_dien_thoai", label: "Số điện thoại" }, { key: "ghi_chu_don_hang", label: "Ghi chú đơn hàng" },
];
const RIGHT_DOC_TOGGLES: { key: keyof DocToggleSet; label: string }[] = [
  { key: "ten_khach_hang", label: "Tên khách hàng" },
  { key: "dia_chi", label: "Địa chỉ" }, { key: "ngay_thue", label: "Ngày thuê" },
];

