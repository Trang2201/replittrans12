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

interface DocToggleSet {
  cua_hang: boolean; ngay_giao: boolean; so_dien_thoai: boolean; ghi_chu_don_hang: boolean;
  ten_khach_hang: boolean; dia_chi: boolean; ngay_thue: boolean;
}
interface GlobalDocConfig {
  ten: string; toggles: DocToggleSet;
  chinh_sach: string; huong_dan: string; loi_cam_on: string;
}
const DEFAULT_HOPDONG_CFG: GlobalDocConfig = {
  ten: "Hợp Đồng Thuê Xe",
  toggles: { cua_hang: true, ngay_giao: true, so_dien_thoai: true, ghi_chu_don_hang: false, ten_khach_hang: true, dia_chi: true, ngay_thue: true },
  chinh_sach: "<p>Điều 1: Bên A đồng ý cho bên B thuê xe theo thông tin trên hợp đồng.</p><p>Điều 2: Bên B cam kết hoàn trả xe đúng hạn và trong tình trạng tốt.</p><p>Điều 3: Mọi tranh chấp được giải quyết theo quy định pháp luật Việt Nam.</p>",
  huong_dan: "<p>1. Hợp đồng có hiệu lực từ ngày ký.</p><p>2. Mọi thay đổi phải được hai bên đồng ý bằng văn bản.</p>",
  loi_cam_on: "<p>Hợp đồng này được lập thành 02 bản, mỗi bên giữ 01 bản có giá trị pháp lý như nhau.</p>",
};
const GLOBAL_HOPDONG_KEY = "global-hopdong-config";
const LEFT_DOC_TOGGLES: { key: keyof DocToggleSet; label: string }[] = [
  { key: "cua_hang", label: "Cửa hàng" }, { key: "ngay_giao", label: "Ngày giao" },
  { key: "so_dien_thoai", label: "Số điện thoại" }, { key: "ghi_chu_don_hang", label: "Ghi chú đơn hàng" },
];
const RIGHT_DOC_TOGGLES: { key: keyof DocToggleSet; label: string }[] = [
  { key: "ten_khach_hang", label: "Tên khách hàng" },
  { key: "dia_chi", label: "Địa chỉ" }, { key: "ngay_thue", label: "Ngày thuê" },
];

function AdminToggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex items-center gap-2.5 cursor-pointer select-none">
      <div onClick={() => onChange(!checked)} className={`w-9 h-5 rounded-full transition-colors relative flex-shrink-0 cursor-pointer ${checked ? "bg-primary" : "bg-gray-300 dark:bg-gray-600"}`}>
        <div className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${checked ? "translate-x-4" : "translate-x-0"}`} />
      </div>
      <span className="text-sm text-gray-700 dark:text-gray-300">{label}</span>
    </label>
  );
}

function AdminRichEditor({ value, onChange, editorKey }: { value: string; onChange: (v: string) => void; editorKey?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const initialized = useRef(false);
  useEffect(() => {
    if (ref.current && !initialized.current) { ref.current.innerHTML = value; initialized.current = true; }
  }, []);
  const exec = (cmd: string) => {
    document.execCommand(cmd, false, undefined);
    if (ref.current) onChange(ref.current.innerHTML);
    ref.current?.focus();
  };
  const ToolBtn = ({ cmd, children }: { cmd: string; children: React.ReactNode }) => (
    <button type="button" onMouseDown={e => { e.preventDefault(); exec(cmd); }}
      className="px-2 py-1 rounded text-xs font-medium hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-600 dark:text-gray-400 transition-colors">
      {children}
    </button>
  );
  return (
    <div className="border border-gray-200 dark:border-gray-600 rounded-lg overflow-hidden">
      <div className="flex items-center gap-0.5 px-2 py-1.5 bg-gray-50 dark:bg-gray-700/60 border-b border-gray-200 dark:border-gray-600">
        <ToolBtn cmd="bold"><strong>B</strong></ToolBtn>
        <ToolBtn cmd="italic"><em>I</em></ToolBtn>
        <ToolBtn cmd="underline"><u>U</u></ToolBtn>
        <div className="w-px h-3.5 bg-gray-300 dark:bg-gray-500 mx-1" />
        <ToolBtn cmd="insertUnorderedList">• List</ToolBtn>
        <ToolBtn cmd="insertOrderedList">1. List</ToolBtn>
        <ToolBtn cmd="removeFormat">Xóa định dạng</ToolBtn>
      </div>
      <div ref={ref} contentEditable suppressContentEditableWarning
        onInput={() => ref.current && onChange(ref.current.innerHTML)}
        onBlur={() => ref.current && onChange(ref.current.innerHTML)}
        className="min-h-[90px] p-3 text-sm outline-none bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 leading-relaxed [&_p]:mb-1 [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4"
      />
    </div>
  );
}

function GlobalDocConfigTab({ storageKey, defaultConfig, docLabel }: { storageKey: string; defaultConfig: GlobalDocConfig; docLabel: string }) {
  const [config, setConfig] = useState<GlobalDocConfig>(() => {
    try { const s = localStorage.getItem(storageKey); return s ? JSON.parse(s) : defaultConfig; } catch { return defaultConfig; }
  });
  const [showPreview, setShowPreview] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);

  const setToggle = (key: keyof DocToggleSet, val: boolean) =>
    setConfig(c => ({ ...c, toggles: { ...c.toggles, [key]: val } }));

  const handleSave = () => {
    localStorage.setItem(storageKey, JSON.stringify(config));
    setSavedMsg(true); setTimeout(() => setSavedMsg(false), 2000);
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Tên {docLabel}</label>
        <input type="text" value={config.ten} onChange={e => setConfig(c => ({ ...c, ten: e.target.value }))}
          className="w-full px-3 py-2.5 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50 font-medium"
          placeholder={`Nhập tên ${docLabel.toLowerCase()}...`} />
      </div>

      <div>
        <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">Hiển thị thông tin</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-3 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-xl border border-gray-100 dark:border-gray-700">
          <div className="space-y-3">
            {LEFT_DOC_TOGGLES.map(t => <AdminToggle key={t.key} checked={config.toggles[t.key]} onChange={v => setToggle(t.key, v)} label={t.label} />)}
          </div>
          <div className="space-y-3">
            {RIGHT_DOC_TOGGLES.map(t => <AdminToggle key={t.key} checked={config.toggles[t.key]} onChange={v => setToggle(t.key, v)} label={t.label} />)}
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Chính sách</label>
          <AdminRichEditor editorKey={`${storageKey}-cs`} value={config.chinh_sach} onChange={v => setConfig(c => ({ ...c, chinh_sach: v }))} />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Hướng dẫn</label>
          <AdminRichEditor editorKey={`${storageKey}-hd`} value={config.huong_dan} onChange={v => setConfig(c => ({ ...c, huong_dan: v }))} />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Lời cảm ơn</label>
          <AdminRichEditor editorKey={`${storageKey}-lco`} value={config.loi_cam_on} onChange={v => setConfig(c => ({ ...c, loi_cam_on: v }))} />
        </div>
      </div>

      <div className="flex items-center gap-3 pt-4 border-t border-gray-100 dark:border-gray-700">
        <Btn variant="secondary" onClick={() => setConfig(defaultConfig)}><RotateCcw className="w-3 h-3" />Đặt lại mặc định</Btn>
        <Btn variant="ghost" onClick={() => setShowPreview(true)}><Eye className="w-3 h-3" />Xem trước</Btn>
        <Btn className="ml-auto" onClick={handleSave}>
          {savedMsg ? <><Check className="w-3 h-3" />Đã lưu!</> : <><Save className="w-3 h-3" />Lưu cài đặt</>}
        </Btn>
      </div>

      <Modal open={showPreview} onClose={() => setShowPreview(false)} title={`${config.ten} — Xem trước`} wide>
        <div className="text-sm text-gray-800 leading-relaxed">
          <div className="text-center mb-6">
            <div className="text-lg font-bold uppercase tracking-wide">{config.ten}</div>
            <div className="text-xs text-gray-400 mt-1">Ngày: {new Date().toLocaleDateString("vi-VN")}</div>
          </div>
          <div className="grid grid-cols-2 gap-6 mb-5 text-xs bg-gray-50 p-4 rounded-lg">
            <div className="space-y-1.5">
              {config.toggles.cua_hang && <div><span className="font-semibold">Cửa hàng:</span> Hưng Thịnh</div>}
              {config.toggles.ngay_giao && <div><span className="font-semibold">Ngày giao:</span> {new Date().toLocaleDateString("vi-VN")}</div>}
              {config.toggles.so_dien_thoai && <div><span className="font-semibold">SĐT:</span> 0900 000 000</div>}
              {config.toggles.ghi_chu_don_hang && <div><span className="font-semibold">Ghi chú:</span> —</div>}
            </div>
            <div className="space-y-1.5">
              {config.toggles.ten_khach_hang && <div><span className="font-semibold">Khách hàng:</span> Nguyễn Văn A</div>}
              {config.toggles.dia_chi && <div><span className="font-semibold">Địa chỉ:</span> 123 Nguyễn Huệ, TP.HCM</div>}
              {config.toggles.ngay_thue && <div><span className="font-semibold">Ngày thuê:</span> 27/03/2026 → 30/03/2026</div>}
            </div>
          </div>
          {config.chinh_sach && <div className="mb-4"><div className="text-xs font-semibold uppercase text-gray-400 mb-2">Chính sách</div><div dangerouslySetInnerHTML={{ __html: config.chinh_sach }} className="[&_p]:mb-1.5 [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4" /></div>}
          {config.huong_dan && <div className="mb-4"><div className="text-xs font-semibold uppercase text-gray-400 mb-2">Hướng dẫn</div><div dangerouslySetInnerHTML={{ __html: config.huong_dan }} className="[&_p]:mb-1.5 [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4" /></div>}
          {config.loi_cam_on && <div className="pt-4 border-t border-gray-100 text-center text-gray-500 text-sm"><div dangerouslySetInnerHTML={{ __html: config.loi_cam_on }} /></div>}
        </div>
      </Modal>
    </div>
  );
}

// ===== HOP DONG =====
function HopDongDetailModal({ hd, onClose, onRefresh }: { hd: any; onClose: () => void; onRefresh: () => void }) {
  const [detailTab, setDetailTab] = useState<"hoadon" | "checklist">("hoadon");
  const [detail, setDetail] = useState<any>(null);
  const [loadingDetail, setLoadingDetail] = useState(true);
  const [selectedHD, setSelectedHD] = useState<any>(null);
  const [payMethod, setPayMethod] = useState("tien_mat");
  const [paying, setPaying] = useState(false);

  const [missing, setMissing] = useState<Record<number, boolean>>({});
  const [damaged, setDamaged] = useState<Record<number, boolean>>({});
  const [missingCost, setMissingCost] = useState<Record<number, string>>({});
  const [damagedCost, setDamagedCost] = useState<Record<number, string>>({});
  const [xeCost, setXeCost] = useState("");
  const [treHan, setTreHan] = useState("");
  const [calcResult, setCalcResult] = useState<any>(null);
  const [calcLoading, setCalcLoading] = useState(false);

  const loadDetail = async () => {
    setLoadingDetail(true);
    try {
      const d = await authFetch(`${API}/hopdong/${hd.id_hopdong}`).then(r => r.json());
      setDetail(d);
    } finally { setLoadingDetail(false); }
  };

  useEffect(() => { loadDetail(); }, [hd.id_hopdong]);

  const handlePay = async () => {
    if (!selectedHD) return;
    setPaying(true);
    try {
      await authFetch(`${API}/hoadon/${selectedHD.id_hoadon}/thanh-toan`, "POST", { loai_thanh_toan: payMethod });
      await loadDetail();
      setSelectedHD(null);
      onRefresh();
    } finally { setPaying(false); }
  };

  const handleTinhTien = async () => {
    setCalcLoading(true);
    try {
      const pku = detail?.phu_kien || [];
      const phu_kien_thieu = pku
        .filter((p: any) => missing[p.id_phukien])
        .map((p: any) => ({ id_phukien: p.id_phukien, ten: p.ten_phu_kien, chi_phi: Number(missingCost[p.id_phukien] || 0) }));
      const phu_kien_hu = pku
        .filter((p: any) => damaged[p.id_phukien])
        .map((p: any) => ({ id_phukien: p.id_phukien, ten: p.ten_phu_kien, chi_phi: Number(damagedCost[p.id_phukien] || 0) }));
      const res = await authFetch(`${API}/hopdong/${hd.id_hopdong}/tinh-tien`, "POST", {
        phu_kien_thieu, phu_kien_hu,
        thiet_hai_xe: Number(xeCost || 0),
        phi_tre_han: Number(treHan || 0),
        loai_thanh_toan: "tien_mat",
      });
      setCalcResult(res);
      await loadDetail();
      onRefresh();
    } finally { setCalcLoading(false); }
  };

  const DETAIL_TABS = [
    { id: "hoadon" as const, label: "Hóa đơn" },
    { id: "checklist" as const, label: "Checklist trả xe" },
  ];

  const fmtV = (n: number) => n.toLocaleString("vi-VN") + "đ";
  const loaiLabel: Record<string, string> = {
    thanh_toan_don_thue: "Thanh toán đơn thuê",
    thanh_toan_them: "Thanh toán thêm",
    hoan_tien: "Hoàn tiền",
  };
  const loaiThanhToanLabel: Record<string, string> = { online: "Online", tien_mat: "Tiền mặt" };

  return (
    <Modal open onClose={onClose} title={`Hợp đồng ${hd.ma_hopdong || `#${hd.id_hopdong}`}`}>
      {loadingDetail ? <Spinner /> : (
        <div className="space-y-4 min-w-[600px] max-w-[700px]">
          <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 grid grid-cols-2 gap-3 text-sm">
            <div><span className="text-gray-500">Khách hàng:</span> <strong>{detail?.ten_khach || "—"}</strong></div>
            <div><span className="text-gray-500">SĐT:</span> <strong>{detail?.sdt_khach || "—"}</strong></div>
            <div><span className="text-gray-500">Đơn thuê:</span> <strong>#{detail?.id_don}</strong></div>
            <div><span className="text-gray-500">Trạng thái:</span> <Badge status={detail?.trang_thai} /></div>
            {detail?.ten_xe && (
              <div><span className="text-gray-500">Xe:</span> <strong>{detail.ten_xe}{detail.bien_so ? ` (${detail.bien_so})` : ""}</strong></div>
            )}
            <div><span className="text-gray-500">Ngày thuê:</span> <strong>{detail?.ngay_thue_hien_tai || detail?.ngay_thue ? fmtDate(detail.ngay_thue_hien_tai || detail.ngay_thue) : "—"}</strong></div>
            <div><span className="text-gray-500">Ngày trả:</span> <strong>{detail?.ngay_tra_hien_tai || detail?.ngay_tra ? fmtDate(detail.ngay_tra_hien_tai || detail.ngay_tra) : "—"}</strong></div>
            <div><span className="text-gray-500">Tổng dự kiến:</span> <strong>{fmtCurrency(detail?.tong_tien || 0)}</strong></div>
            <div><span className="text-gray-500">Tiền cọc:</span> <strong>{fmtCurrency(detail?.tien_coc || 0)}</strong></div>
          </div>

          <div className="flex border-b border-gray-200 dark:border-gray-700">
            {DETAIL_TABS.map(t => (
              <button key={t.id} onClick={() => setDetailTab(t.id)}
                className={`px-5 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                  detailTab === t.id ? "border-primary text-primary" : "border-transparent text-gray-500 hover:text-gray-700"
                }`}>
                {t.label}
              </button>
            ))}
          </div>

          {detailTab === "hoadon" && (
            <div>
              {(!detail?.hoa_don || detail.hoa_don.length === 0) ? (
                <p className="text-sm text-gray-400 py-4 text-center">Chưa có hóa đơn nào</p>
              ) : (
                <div className="space-y-2">
                  {detail.hoa_don.map((h: any) => (
                    <div key={h.id_hoadon}
                      className="flex items-center justify-between bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-lg p-3 hover:border-primary/40 transition-colors cursor-pointer"
                      onClick={() => setSelectedHD(h)}>
                      <div>
                        <span className="text-xs text-primary font-bold">{h.ma_hoadon || `#${h.id_hoadon}`}</span>
                        <span className="ml-2 text-xs text-gray-500">{[loaiLabel[h.loai], loaiThanhToanLabel[h.loai_thanh_toan]].filter(Boolean).join(" · ") || "—"}</span>
                        {h.ghi_chu && <p className="text-xs text-gray-400 mt-0.5 truncate max-w-xs">{h.ghi_chu}</p>}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-semibold text-sm">{fmtV(h.tong_tien)}</span>
                        <Badge status={h.trang_thai} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {detailTab === "checklist" && (
            <div className="space-y-4">
              {detail?.phu_kien?.length > 0 ? (
                <div>
                  <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Phụ kiện xe</h4>
                  <div className="border dark:border-gray-700 rounded-lg divide-y dark:divide-gray-700">
                    {detail.phu_kien.map((pk: any) => (
                      <div key={pk.id_phukien} className="p-3 flex items-center gap-3 flex-wrap">
                        <span className="text-sm flex-1 text-gray-700 dark:text-gray-300 min-w-[120px]">{pk.ten_phu_kien}</span>
                        <label className="flex items-center gap-1 text-xs text-amber-600 cursor-pointer">
                          <input type="checkbox" className="rounded" checked={!!missing[pk.id_phukien]}
                            onChange={e => setMissing(p => ({ ...p, [pk.id_phukien]: e.target.checked }))} />
                          Thiếu
                        </label>
                        {missing[pk.id_phukien] && (
                          <input type="number" placeholder="Phí (đ)" className="w-24 text-xs border dark:border-gray-600 rounded px-2 py-1 bg-white dark:bg-gray-700"
                            value={missingCost[pk.id_phukien] || ""} onChange={e => setMissingCost(p => ({ ...p, [pk.id_phukien]: e.target.value }))} />
                        )}
                        <label className="flex items-center gap-1 text-xs text-red-600 cursor-pointer">
                          <input type="checkbox" className="rounded" checked={!!damaged[pk.id_phukien]}
                            onChange={e => setDamaged(p => ({ ...p, [pk.id_phukien]: e.target.checked }))} />
                          Hư hỏng
                        </label>
                        {damaged[pk.id_phukien] && (
                          <input type="number" placeholder="Phí (đ)" className="w-24 text-xs border dark:border-gray-600 rounded px-2 py-1 bg-white dark:bg-gray-700"
                            value={damagedCost[pk.id_phukien] || ""} onChange={e => setDamagedCost(p => ({ ...p, [pk.id_phukien]: e.target.value }))} />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-sm text-gray-400">Xe này không có phụ kiện ghi nhận</p>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-gray-500 block mb-1">Thiệt hại xe (đ)</label>
                  <input type="number" className="w-full border dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700"
                    value={xeCost} onChange={e => setXeCost(e.target.value)} placeholder="0" />
                </div>
                <div>
                  <label className="text-xs text-gray-500 block mb-1">Phí trễ hạn (đ)</label>
                  <input type="number" className="w-full border dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700"
                    value={treHan} onChange={e => setTreHan(e.target.value)} placeholder="0" />
                </div>
              </div>

              {calcResult && (
                <div className={`p-3 rounded-lg text-sm ${calcResult.hoa_don?.loai === "hoan_tien" ? "bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-700" : "bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700"}`}>
                  <p className="font-medium">{calcResult.hoa_don?.loai === "hoan_tien" ? "Hoàn tiền cho khách" : "Khách cần thanh toán thêm"}</p>
                  <p className="text-lg font-bold mt-1">{fmtV(calcResult.hoa_don?.tong_tien || 0)}</p>
                  {calcResult.hoa_don && <p className="text-xs text-gray-500 mt-1">Mã hóa đơn: <strong>{calcResult.hoa_don.ma_hoadon}</strong> — đã tạo trong tab Hóa đơn</p>}
                </div>
              )}

              <div className="flex justify-end">
                <Btn onClick={handleTinhTien} disabled={calcLoading}>
                  {calcLoading ? <Spinner /> : <><Calculator className="w-4 h-4" />Tính tiền &amp; Tạo hóa đơn</>}
                </Btn>
              </div>
            </div>
          )}
        </div>
      )}

      {selectedHD && (
        <Modal open onClose={() => setSelectedHD(null)} title={`Hóa đơn ${selectedHD.ma_hoadon || `#${selectedHD.id_hoadon}`}`}>
          <div className="space-y-4 min-w-[360px]">
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">Loại:</span><strong>{loaiLabel[selectedHD.loai] || "—"}</strong></div>
              {selectedHD.loai_thanh_toan && (
                <div className="flex justify-between"><span className="text-gray-500">Phương thức:</span><strong>{loaiThanhToanLabel[selectedHD.loai_thanh_toan] || selectedHD.loai_thanh_toan}</strong></div>
              )}
              <div className="flex justify-between"><span className="text-gray-500">Số tiền:</span><strong className="text-lg text-primary">{fmtV(selectedHD.tong_tien)}</strong></div>
              <div className="flex justify-between"><span className="text-gray-500">Trạng thái:</span><Badge status={selectedHD.trang_thai} /></div>
              {selectedHD.ghi_chu && <p className="text-xs text-gray-400 pt-2 border-t dark:border-gray-600">{selectedHD.ghi_chu}</p>}
            </div>
            {selectedHD.trang_thai === "cho_thanh_toan" && (
              <>
                {selectedHD.loai !== "hoan_tien" && (
                  <div>
                    <label className="text-xs text-gray-500 block mb-1">Phương thức thanh toán</label>
                    <select className="w-full border dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700"
                      value={payMethod} onChange={e => setPayMethod(e.target.value)}>
                      <option value="tien_mat">Tiền mặt</option>
                      <option value="online">Chuyển khoản</option>
                    </select>
                  </div>
                )}
                {selectedHD.loai === "hoan_tien" && (
                  <p className="text-sm text-green-700 dark:text-green-400 bg-green-50 dark:bg-green-900/20 rounded-lg px-3 py-2">
                    Xác nhận đã hoàn tiền cho khách (không cần chọn phương thức thanh toán)
                  </p>
                )}
                <div className="flex gap-2 justify-end">
                  <Btn variant="secondary" onClick={() => setSelectedHD(null)}>Hủy</Btn>
                  <Btn onClick={handlePay} disabled={paying}><CreditCard className="w-4 h-4" />{paying ? "Đang xử lý…" : "Xác nhận thanh toán"}</Btn>
                </div>
              </>
            )}
            {selectedHD.trang_thai !== "cho_thanh_toan" && (
              <div className="flex justify-end"><Btn variant="secondary" onClick={() => setSelectedHD(null)}>Đóng</Btn></div>
            )}
          </div>
        </Modal>
      )}
    </Modal>
  );
}

export function HopDongPanel() {
  const [tab, setTab] = useState<"danh_sach" | "cau_hinh">("danh_sach");
  const [filterStatus, setFilterStatus] = useState("");
  const [page, setPage] = useState(1);
  const [searchHD, setSearchHD] = useState("");
  const [, setLocation] = useLocation();
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [tuNgay, setTuNgay] = useState("");
  const [denNgay, setDenNgay] = useState("");
  const [quickLabel, setQuickLabel] = useState("Lọc theo ngày");
  const url = `${API}/hopdong?page=${page}&limit=15${filterStatus ? `&trang_thai=${filterStatus}` : ""}${tuNgay ? `&from=${tuNgay}` : ""}${denNgay ? `&to=${denNgay}` : ""}`;
  const { data, loading, refresh } = useFetch<any>(url, [page, filterStatus, tuNgay, denNgay]);

  const handleStatusChange = async (id: number, trang_thai: string) => {
    setUpdatingId(id);
    try {
      await authFetch(`${API}/hopdong/${id}/trang-thai`, "PUT", { trang_thai });
      refresh();
    } finally { setUpdatingId(null); }
  };

  const HOPDONG_FILTERS = [
    { value: "", label: "Tất cả" },
    { value: "chua_ky", label: "Chưa ký" },
    { value: "da_ky", label: "Đã ký" },
    { value: "da_hoan_thanh", label: "Đã hoàn thành" },
  ];

  const TABS = [
    { id: "danh_sach" as const, label: "Danh sách" },
    { id: "cau_hinh" as const, label: "Cấu hình", icon: Settings },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Quản lý Hợp Đồng</h2>
        {tab === "danh_sach" && (
          <div className="flex gap-2">
            <Btn variant="ghost" onClick={refresh}><RefreshCw className="w-3 h-3" /></Btn>
            <Btn variant="ghost" onClick={() => {
              const rows = (data?.data || []).map((h: any, i: number) => ({
                STT: i + 1,
                "Mã HĐ": h.ma_hopdong || `HD${String(h.id_hopdong).padStart(5, "0")}`,
                "Khách hàng": h.ten_khach || "—", "SĐT": h.sdt_khach || "—",
                "Xe": h.ten_xe || "—",
                "Ngày thuê": h.ngay_thue ? new Date(h.ngay_thue).toLocaleDateString("vi-VN") : "—",
                "Tổng tiền (đ)": Number(h.tong_tien || 0),
                "Tiền cọc (đ)": Number(h.tien_coc || 0),
                "Trạng thái": h.trang_thai === "chua_ky" ? "Chưa ký" : h.trang_thai === "da_ky" ? "Đã ký" : "Đã hoàn thành",
              }));
              exportXLSX(`hop-dong-${new Date().toISOString().slice(0, 10)}.xlsx`, rows, "Hợp đồng");
            }}><Download className="w-3 h-3" />Xuất Excel</Btn>
          </div>
        )}
      </div>

      <div className="flex border-b border-gray-200 dark:border-gray-700 mb-4">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              tab === t.id ? "border-primary text-primary" : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:border-gray-300"
            }`}>
            {t.icon && <t.icon className="w-3.5 h-3.5" />}{t.label}
          </button>
        ))}
      </div>

      {tab === "danh_sach" ? (
        <>
          <div className="flex flex-wrap gap-2 mb-3">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
              <input value={searchHD} onChange={e => { setSearchHD(e.target.value); setPage(1); }}
                placeholder="Tìm mã HĐ, khách hàng, xe..."
                className="w-full pl-8 pr-3 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/40" />
            </div>
            {searchHD && <Btn variant="ghost" size="sm" onClick={() => setSearchHD("")}><X className="w-3 h-3" />Xóa</Btn>}
          </div>
          <div className="flex items-center justify-between mb-2">
            <FilterPills value={filterStatus} onChange={v => { setFilterStatus(v); setPage(1); }} options={HOPDONG_FILTERS} />
            <SharedDateRangePicker
              tuNgay={tuNgay} denNgay={denNgay} quickLabel={quickLabel}
              onQuickChange={(label, tu, den) => { setQuickLabel(label); setTuNgay(tu); setDenNgay(den); setPage(1); }}
              onCustomChange={(tu, den) => { setQuickLabel("Tùy chỉnh"); setTuNgay(tu); setDenNgay(den); setPage(1); }}
            />
          </div>
          {loading ? <Spinner /> : (
            <>
              {(() => {
                const hdList = searchHD
                  ? (data?.data || []).filter((h: any) => {
                      const q = searchHD.toLowerCase();
                      return (h.ma_hopdong || "").toLowerCase().includes(q) || (h.ten_khach || "").toLowerCase().includes(q) || (h.ten_xe || "").toLowerCase().includes(q) || (h.sdt_khach || "").includes(q);
                    })
                  : (data?.data || []);
                return (
                  <div className="overflow-x-auto mt-2 px-2 -mx-2">
                    <div className="min-w-[820px] space-y-1.5">
                      {/* Header */}
                      <div className="grid grid-cols-[110px_2fr_1fr_100px_115px_100px_140px] gap-x-4 items-center px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-900">
                        {["Mã HĐ", "Khách hàng", "Xe", "Ngày thuê", "Tổng tiền", "Tiền cọc", "Trạng thái"].map((h, i) => (
                          <span key={i} className="text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wide whitespace-nowrap">{h}</span>
                        ))}
                      </div>
                      {/* Rows */}
                      {hdList.length === 0 ? (
                        <div className="px-4 py-14 text-center text-gray-400 text-sm">
                          <FileText className="w-8 h-8 mx-auto mb-2 opacity-20" />
                          {searchHD ? "Không tìm thấy hợp đồng" : "Chưa có hợp đồng nào"}
                        </div>
                      ) : hdList.map((h: any) => (
                        <div key={h.id_hopdong}
                          onClick={() => setLocation(`/admin/contracts/${h.id_hopdong}`)}
                          className="grid grid-cols-[110px_2fr_1fr_100px_115px_100px_140px] gap-x-4 items-center px-4 py-3 rounded-xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 cursor-pointer transition-all duration-200 hover:border-[#E4EC04] hover:shadow-[0_0_14px_5px_rgba(228,236,4,0.2)] dark:hover:shadow-[0_0_14px_5px_rgba(228,236,4,0.13)]">
                          <button
                            className="text-xs font-bold text-primary hover:text-primary/70 transition-colors text-left whitespace-nowrap"
                            onClick={e => { e.stopPropagation(); setLocation(`/admin/contracts/${h.id_hopdong}`); }}>
                            {h.ma_hopdong || `HD${String(h.id_hopdong).padStart(5, "0")}`}
                          </button>
                          <div className="min-w-0">
                            <p className="font-medium text-gray-900 dark:text-white text-sm truncate">{h.ten_khach || "—"}</p>
                            {h.sdt_khach && <p className="text-xs text-gray-400 truncate">{h.sdt_khach}</p>}
                          </div>
                          <span className="text-gray-600 dark:text-gray-400 text-sm truncate">{h.ten_xe || "—"}</span>
                          <span className="text-gray-500 dark:text-gray-400 text-xs whitespace-nowrap">{fmtDate(h.ngay_thue || h.ngay_tao)}</span>
                          <span className="font-medium text-gray-800 dark:text-gray-200 text-sm whitespace-nowrap">{fmtCurrency(h.tong_tien || 0)}</span>
                          <span className="font-medium text-gray-800 dark:text-gray-200 text-sm whitespace-nowrap">{fmtCurrency(h.tien_coc || 0)}</span>
                          <div onClick={e => e.stopPropagation()}>
                            <select
                              value={h.trang_thai}
                              disabled={updatingId === h.id_hopdong}
                              onChange={e => handleStatusChange(h.id_hopdong, e.target.value)}
                              className={`text-xs rounded-lg px-2 py-1 border font-medium focus:outline-none focus:ring-1 focus:ring-primary/40 disabled:opacity-50 ${STATUS_COLORS[h.trang_thai] || "border-gray-200 bg-white dark:bg-gray-800 dark:border-gray-600 dark:text-white"}`}>
                              <option value="chua_ky">Chờ ký</option>
                              <option value="da_ky">Đã ký</option>
                              <option value="da_hoan_thanh">Đã hoàn thành</option>
                            </select>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ); })()}
              <Pagination page={page} totalPages={data?.total_pages || 1} onPage={setPage} />
              <p className="text-xs text-gray-400 mt-2">Tổng: {data?.total || 0} hợp đồng</p>
            </>
          )}
        </>
      ) : (
        <GlobalDocConfigTab storageKey={GLOBAL_HOPDONG_KEY} defaultConfig={DEFAULT_HOPDONG_CFG} docLabel="Hợp đồng" />
      )}

    </div>
  );
}

// ===== HOA DON =====
