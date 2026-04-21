import { useState, useEffect } from "react";
import { useRoute, useLocation } from "wouter";
import { useAuth } from "@/lib/auth-context";
import AdminShell from "@/components/admin-shell";
import {
  ArrowLeft, RefreshCw, CreditCard, Calculator, X,
  FileText, ClipboardList, User, Bike, Calendar, DollarSign,
  History, ArrowLeftRight, Clock, Camera,
} from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");
const API = `${BASE}/api`;

function authFetch(path: string, method = "GET", body?: any) {
  const token = localStorage.getItem("token");
  return fetch(path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

function fmtCurrency(n: number) {
  return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(n);
}
function fmtDate(d: string | Date | null | undefined, withTime = false) {
  if (!d) return "—";
  const dt = new Date(d);
  const datePart = dt.toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
  if (!withTime) return datePart;
  const timePart = dt.toLocaleTimeString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", hour12: false });
  return `${datePart} ${timePart}`;
}

const STATUS_MAP: Record<string, { label: string; cls: string }> = {
  chua_ky:        { label: "Chờ ký",          cls: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400" },
  da_ky:          { label: "Đã ký",            cls: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" },
  da_hoan_thanh:  { label: "Đã hoàn thành",    cls: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
  nhap:           { label: "Nháp",             cls: "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300" },
  cho_thanh_toan: { label: "Chờ thanh toán",   cls: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400" },
  da_thanh_toan:  { label: "Đã thanh toán",    cls: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
};

function Badge({ status }: { status: string }) {
  const s = STATUS_MAP[status] || { label: status, cls: "bg-gray-100 text-gray-600" };
  return <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${s.cls}`}>{s.label}</span>;
}

function Spinner() {
  return (
    <div className="flex items-center justify-center h-40">
      <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
    </div>
  );
}

function Btn({ children, onClick, disabled, variant = "primary", size = "md", className = "" }: any) {
  const base = "inline-flex items-center gap-1.5 font-medium rounded-lg transition-all focus:outline-none disabled:opacity-50 cursor-pointer";
  const sizes: Record<string, string> = { sm: "px-2.5 py-1.5 text-xs", md: "px-4 py-2 text-sm" };
  const variants: Record<string, string> = {
    primary:   "bg-primary text-black hover:bg-primary/90",
    secondary: "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600",
    danger:    "bg-red-500 text-white hover:bg-red-600",
    ghost:     "bg-transparent text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800",
  };
  return (
    <button onClick={onClick} disabled={disabled} className={`${base} ${sizes[size]} ${variants[variant]} ${className}`}>
      {children}
    </button>
  );
}

const LOAI_LABEL: Record<string, string> = {
  thanh_toan_don_thue: "Thanh toán đơn thuê",
  thanh_toan_them: "Thanh toán thêm",
  hoan_tien: "Hoàn tiền",
};

function InvoicePayModal({ invoice, onClose, onDone }: { invoice: any; onClose: () => void; onDone: () => void }) {
  const [method, setMethod] = useState("offline");
  const [loading, setLoading] = useState(false);

  const handlePay = async () => {
    setLoading(true);
    try {
      await authFetch(`${API}/hoadon/${invoice.id_hoadon}/thanh-toan`, "POST", { loai_thanh_toan: method });
      onDone();
      onClose();
    } finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b dark:border-gray-700">
          <h3 className="font-semibold text-gray-900 dark:text-white">Xác nhận thanh toán</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"><X className="w-5 h-5" /></button>
        </div>
        <div className="px-6 py-4 space-y-4">
          <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-gray-500">Mã hóa đơn:</span><strong className="text-primary">{invoice.ma_hoadon}</strong></div>
            <div className="flex justify-between"><span className="text-gray-500">Loại:</span><strong>{LOAI_LABEL[invoice.loai] || invoice.loai || "—"}</strong></div>
            <div className="flex justify-between items-center"><span className="text-gray-500">Số tiền:</span><strong className="text-xl text-primary">{fmtCurrency(invoice.tong_tien)}</strong></div>
            {invoice.ghi_chu && <p className="text-xs text-gray-400 border-t dark:border-gray-600 pt-2">{invoice.ghi_chu}</p>}
          </div>
          <div>
            <label className="text-xs text-gray-500 block mb-1">Phương thức thanh toán</label>
            <select className="w-full border dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30"
              value={method} onChange={e => setMethod(e.target.value)}>
              <option value="offline">Tiền mặt</option>
              <option value="online">Chuyển khoản</option>
              <option value="the">Thẻ ngân hàng</option>
            </select>
          </div>
          <div className="flex gap-2 justify-end">
            <Btn variant="secondary" onClick={onClose}>Hủy</Btn>
            <Btn onClick={handlePay} disabled={loading}>
              <CreditCard className="w-4 h-4" />{loading ? "Đang xử lý…" : "Xác nhận"}
            </Btn>
          </div>
        </div>
      </div>
    </div>
  );
}

function InvoicesTab({ contract }: { contract: any; onRefresh: () => void }) {
  const [, setLocation] = useLocation();
  const hoadon: any[] = contract.hoa_don || [];

  return (
    <div>
      {hoadon.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <FileText className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">Chưa có hóa đơn nào</p>
        </div>
      ) : (
        <div className="space-y-2">
          {hoadon.map((h: any) => (
            <div key={h.id_hoadon}
              className="flex items-center justify-between bg-white dark:bg-gray-800/50 border dark:border-gray-700 rounded-xl p-4 hover:border-primary/40 transition-colors cursor-pointer"
              onClick={() => setLocation(`/admin/invoices/${h.id_hoadon}`)}>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-primary">{h.ma_hoadon}</span>
                  <span className="text-xs text-gray-400">{LOAI_LABEL[h.loai] || h.loai || "—"}</span>
                </div>
                {h.ghi_chu && <p className="text-xs text-gray-400 mt-0.5 max-w-sm truncate">{h.ghi_chu}</p>}
                <p className="text-xs text-gray-400 mt-0.5">{fmtDate(h.thoi_gian)}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-semibold">{fmtCurrency(Number(h.tong_tien))}</span>
                <Badge status={h.trang_thai} />
                <Btn size="sm" onClick={(e: any) => { e?.stopPropagation(); setLocation(`/admin/invoices/${h.id_hoadon}`); }}>
                  Xem chi tiết
                </Btn>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function AccessorySection({
  title, badge, phuKien, missing, setMissing, damaged, setDamaged, missingCost, setMissingCost, damagedCost, setDamagedCost, badgeCls,
}: {
  title: string; badge?: string; badgeCls?: string; phuKien: any[];
  missing: Record<number, boolean>; setMissing: (fn: (p: Record<number,boolean>) => Record<number,boolean>) => void;
  damaged: Record<number, boolean>; setDamaged: (fn: (p: Record<number,boolean>) => Record<number,boolean>) => void;
  missingCost: Record<number, string>; setMissingCost: (fn: (p: Record<number,string>) => Record<number,string>) => void;
  damagedCost: Record<number, string>; setDamagedCost: (fn: (p: Record<number,string>) => Record<number,string>) => void;
}) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-2">
        <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300">{title}</h4>
        {badge && <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${badgeCls || "bg-gray-100 dark:bg-gray-700 text-gray-500"}`}>{badge}</span>}
      </div>
      {phuKien.length > 0 ? (
        <div className="border dark:border-gray-700 rounded-xl divide-y dark:divide-gray-700 overflow-hidden">
          {phuKien.map((pk: any) => (
            <div key={pk.id_phukien} className="px-4 py-3 bg-white dark:bg-gray-800 flex items-center gap-4 flex-wrap">
              <span className="text-sm flex-1 min-w-[140px] text-gray-800 dark:text-gray-200">{pk.ten_phu_kien}</span>
              <label className="flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400 cursor-pointer select-none">
                <input type="checkbox" className="rounded accent-amber-500"
                  checked={!!missing[pk.id_phukien]}
                  onChange={e => {
                    const checked = e.target.checked;
                    setMissing(p => ({ ...p, [pk.id_phukien]: checked }));
                    if (checked && pk.gia > 0) setMissingCost(p => ({ ...p, [pk.id_phukien]: String(pk.gia) }));
                  }} />
                Thiếu
              </label>
              {missing[pk.id_phukien] && (
                <input type="number" min="0" placeholder="Phí (đ)"
                  className="w-28 text-xs border dark:border-gray-600 rounded-lg px-2.5 py-1.5 bg-white dark:bg-gray-700 dark:text-white focus:outline-none"
                  value={missingCost[pk.id_phukien] || ""}
                  onChange={e => setMissingCost(p => ({ ...p, [pk.id_phukien]: e.target.value }))} />
              )}
              <label className="flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400 cursor-pointer select-none">
                <input type="checkbox" className="rounded accent-red-500"
                  checked={!!damaged[pk.id_phukien]}
                  onChange={e => setDamaged(p => ({ ...p, [pk.id_phukien]: e.target.checked }))} />
                Hư hỏng
              </label>
              {damaged[pk.id_phukien] && (
                <input type="number" min="0" placeholder="Phí (đ)"
                  className="w-28 text-xs border dark:border-gray-600 rounded-lg px-2.5 py-1.5 bg-white dark:bg-gray-700 dark:text-white focus:outline-none"
                  value={damagedCost[pk.id_phukien] || ""}
                  onChange={e => setDamagedCost(p => ({ ...p, [pk.id_phukien]: e.target.value }))} />
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-3 text-sm text-gray-400 text-center">
          Không có phụ kiện ghi nhận
        </div>
      )}
    </div>
  );
}

function ChecklistTab({ contract, onRefresh }: { contract: any; onRefresh: () => void }) {
  const phuKienCu: any[] = contract.phu_kien || [];
  const phuKienMoi: any[] = contract.phu_kien_xe_moi || [];
  const coDoiXe: boolean = !!contract.co_doi_xe;

  const [missingCu, setMissingCu] = useState<Record<number, boolean>>({});
  const [damagedCu, setDamagedCu] = useState<Record<number, boolean>>({});
  const [missingCostCu, setMissingCostCu] = useState<Record<number, string>>({});
  const [damagedCostCu, setDamagedCostCu] = useState<Record<number, string>>({});

  const [missingMoi, setMissingMoi] = useState<Record<number, boolean>>({});
  const [damagedMoi, setDamagedMoi] = useState<Record<number, boolean>>({});
  const [missingCostMoi, setMissingCostMoi] = useState<Record<number, string>>({});
  const [damagedCostMoi, setDamagedCostMoi] = useState<Record<number, string>>({});

  const [xeCostCu, setXeCostCu] = useState("");
  const [xeCostMoi, setXeCostMoi] = useState("");
  const [xeCost, setXeCost] = useState("");
  const [treHan, setTreHan] = useState("");
  const [ghiChuThietHaiCu, setGhiChuThietHaiCu] = useState("");
  const [ghiChuThietHaiMoi, setGhiChuThietHaiMoi] = useState("");
  const [ghiChuThietHai, setGhiChuThietHai] = useState("");
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const fmtV = (n: number) => n.toLocaleString("vi-VN") + "đ";

  useEffect(() => {
    const ngayTra = contract.ngay_tra_hien_tai ? new Date(contract.ngay_tra_hien_tai) : null;
    const giaThue = Number(contract.gia_thue_hien_tai || 0);
    if (ngayTra && giaThue > 0) {
      const now = new Date();
      const diffMs = now.getTime() - ngayTra.getTime();
      if (diffMs > 0) {
        const diffHours = diffMs / (1000 * 60 * 60);
        const fee = diffHours < 8 ? Math.round(giaThue / 2) : Math.round(Math.ceil(diffHours / 24) * giaThue);
        setTreHan(String(fee));
      }
    }
  }, [contract.ngay_tra_hien_tai, contract.gia_thue_hien_tai]);

  const handleCalculate = async () => {
    setLoading(true);
    try {
      const allMissingPK = [
        ...phuKienCu.filter(p => missingCu[p.id_phukien]).map(p => ({ id_phukien: p.id_phukien, ten: p.ten_phu_kien, chi_phi: Number(missingCostCu[p.id_phukien] || 0) })),
        ...phuKienMoi.filter(p => missingMoi[p.id_phukien]).map(p => ({ id_phukien: p.id_phukien, ten: p.ten_phu_kien, chi_phi: Number(missingCostMoi[p.id_phukien] || 0) })),
      ];
      const allDamagedPK = [
        ...phuKienCu.filter(p => damagedCu[p.id_phukien]).map(p => ({ id_phukien: p.id_phukien, ten: p.ten_phu_kien, chi_phi: Number(damagedCostCu[p.id_phukien] || 0) })),
        ...phuKienMoi.filter(p => damagedMoi[p.id_phukien]).map(p => ({ id_phukien: p.id_phukien, ten: p.ten_phu_kien, chi_phi: Number(damagedCostMoi[p.id_phukien] || 0) })),
      ];
      const totalXeCost = coDoiXe
        ? (Number(xeCostCu || 0) + Number(xeCostMoi || 0))
        : Number(xeCost || 0);

      const ghiChuThietHaiCombined = coDoiXe
        ? [ghiChuThietHaiCu && `Xe cũ: ${ghiChuThietHaiCu}`, ghiChuThietHaiMoi && `Xe mới: ${ghiChuThietHaiMoi}`].filter(Boolean).join("; ")
        : ghiChuThietHai;

      const res = await authFetch(`${API}/hopdong/${contract.id_hopdong}/tinh-tien`, "POST", {
        phu_kien_thieu: allMissingPK,
        phu_kien_hu: allDamagedPK,
        thiet_hai_xe: totalXeCost,
        phi_tre_han: Number(treHan || 0),
        ghi_chu_thiet_hai: ghiChuThietHaiCombined || undefined,
      });
      const data = await res.json();
      setResult(data);
      onRefresh();
    } finally { setLoading(false); }
  };

  const anhBanGiao: string[] = Array.isArray(contract.anh_ban_giao) ? contract.anh_ban_giao : [];

  return (
    <div className="space-y-6">
      {anhBanGiao.length > 0 && (
        <div className="rounded-xl border dark:border-gray-700 overflow-hidden">
          <div className="bg-gray-50 dark:bg-gray-800/60 px-4 py-2.5 border-b dark:border-gray-700 flex items-center gap-2">
            <Camera className="w-3.5 h-3.5 text-blue-500" />
            <span className="text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wide">Ảnh xe lúc bàn giao</span>
            <span className="ml-auto text-xs text-gray-400">{anhBanGiao.length} ảnh</span>
          </div>
          <div className="p-4 grid grid-cols-3 sm:grid-cols-4 gap-2">
            {anhBanGiao.map((url, i) => (
              <a key={i} href={url} target="_blank" rel="noopener noreferrer" className="aspect-square rounded-lg overflow-hidden block hover:opacity-80 transition-opacity">
                <img src={url} alt={`Ảnh bàn giao ${i + 1}`} className="w-full h-full object-cover" />
              </a>
            ))}
          </div>
        </div>
      )}

      {coDoiXe ? (
        <>
          <div className="rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
            <div className="bg-gray-50 dark:bg-gray-800/60 px-4 py-2.5 border-b dark:border-gray-700 flex items-center gap-2">
              <ArrowLeftRight className="w-3.5 h-3.5 text-purple-500" />
              <span className="text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wide">Kiểm tra phụ kiện</span>
            </div>
            <div className="p-4 space-y-5">
              <AccessorySection
                title={`Xe cũ: ${contract.ten_xe_cu || "—"}`}
                badge="Xe cũ" badgeCls="bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400"
                phuKien={phuKienCu}
                missing={missingCu} setMissing={setMissingCu}
                damaged={damagedCu} setDamaged={setDamagedCu}
                missingCost={missingCostCu} setMissingCost={setMissingCostCu}
                damagedCost={damagedCostCu} setDamagedCost={setDamagedCostCu}
              />
              <div className="border-t dark:border-gray-700" />
              <AccessorySection
                title={`Xe mới: ${contract.ten_xe || "—"} (${contract.bien_so || ""})`}
                badge="Xe hiện tại" badgeCls="bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400"
                phuKien={phuKienMoi}
                missing={missingMoi} setMissing={setMissingMoi}
                damaged={damagedMoi} setDamaged={setDamagedMoi}
                missingCost={missingCostMoi} setMissingCost={setMissingCostMoi}
                damagedCost={damagedCostMoi} setDamagedCost={setDamagedCostMoi}
              />
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Chi phí phát sinh</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs text-gray-500">Thiệt hại xe cũ ({contract.ten_xe_cu || "—"}) (đ)</label>
                <input type="number" min="0" placeholder="0"
                  className="w-full border dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30"
                  value={xeCostCu} onChange={e => setXeCostCu(e.target.value)} />
                <textarea placeholder="Ghi chú thiệt hại (vd: trầy sườn bên phải...)" rows={2}
                  className="w-full border dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
                  value={ghiChuThietHaiCu} onChange={e => setGhiChuThietHaiCu(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs text-gray-500">Thiệt hại xe mới ({contract.ten_xe || "—"}) (đ)</label>
                <input type="number" min="0" placeholder="0"
                  className="w-full border dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30"
                  value={xeCostMoi} onChange={e => setXeCostMoi(e.target.value)} />
                <textarea placeholder="Ghi chú thiệt hại (vd: vỡ gương trái...)" rows={2}
                  className="w-full border dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
                  value={ghiChuThietHaiMoi} onChange={e => setGhiChuThietHaiMoi(e.target.value)} />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Phí trễ hạn (đ)</label>
                <input type="number" min="0" placeholder="0"
                  className="w-full border dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30"
                  value={treHan} onChange={e => setTreHan(e.target.value)} />
              </div>
            </div>
          </div>
        </>
      ) : (
        <>
          {(contract.phu_kien || []).length > 0 ? (
            <div>
              <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Kiểm tra phụ kiện</h3>
              <AccessorySection
                title="" phuKien={phuKienCu}
                missing={missingCu} setMissing={setMissingCu}
                damaged={damagedCu} setDamaged={setDamagedCu}
                missingCost={missingCostCu} setMissingCost={setMissingCostCu}
                damagedCost={damagedCostCu} setDamagedCost={setDamagedCostCu}
              />
            </div>
          ) : (
            <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4 text-sm text-gray-400 text-center">
              Xe này không có phụ kiện ghi nhận
            </div>
          )}

          <div>
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Chi phí phát sinh</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs text-gray-500">Thiệt hại xe (đ)</label>
                <input type="number" min="0" placeholder="0"
                  className="w-full border dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30"
                  value={xeCost} onChange={e => setXeCost(e.target.value)} />
                <textarea placeholder="Ghi chú thiệt hại (vd: trầy sườn bên phải, vỡ gương...)" rows={2}
                  className="w-full border dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
                  value={ghiChuThietHai} onChange={e => setGhiChuThietHai(e.target.value)} />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Phí trễ hạn (đ)</label>
                <input type="number" min="0" placeholder="0"
                  className="w-full border dark:border-gray-600 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30"
                  value={treHan} onChange={e => setTreHan(e.target.value)} />
              </div>
            </div>
          </div>
        </>
      )}

      {result?.breakdown && (
        <div className="rounded-xl border dark:border-gray-700 overflow-hidden">
          <div className="bg-gray-50 dark:bg-gray-800/60 px-4 py-3 border-b dark:border-gray-700">
            <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">Chi tiết thanh toán</p>
          </div>
          <div className="bg-white dark:bg-gray-900 divide-y dark:divide-gray-800">
            {[
              { label: "Phí gia hạn / đổi xe (phụ lục)", value: result.breakdown.phu_luc_phat_sinh ?? 0, always: false },
              { label: "Phí trả trễ", value: result.breakdown.late_fee, always: false },
              { label: "Phí hư hại phụ kiện", value: result.breakdown.damage_cost, always: false },
              { label: "Phí mất phụ kiện", value: result.breakdown.missing_cost, always: false },
              { label: "Thiệt hại xe", value: result.breakdown.vehicle_damage_cost, always: false },
            ]
              .filter(r => r.always || r.value > 0)
              .map(r => (
                <div key={r.label} className="flex justify-between items-center px-4 py-2.5 text-sm">
                  <span className="text-gray-500 dark:text-gray-400">{r.label}</span>
                  <span className="font-medium text-red-600 dark:text-red-400">− {fmtV(r.value)}</span>
                </div>
              ))
            }
            <div className="flex justify-between items-center px-4 py-3 bg-gray-50 dark:bg-gray-800/40 text-sm font-semibold">
              <span>Tổng phí khấu trừ cọc</span>
              <span className="text-base text-red-600 dark:text-red-400">− {fmtV(result.breakdown.tong_phi_tru_coc ?? result.breakdown.tong_phi_phat_sinh)}</span>
            </div>
            <div className="flex justify-between items-center px-4 py-2.5 text-sm">
              <span className="text-gray-500 dark:text-gray-400">Tiền cọc đã trả</span>
              <span className="font-medium text-blue-600 dark:text-blue-400">{fmtV(result.breakdown.tien_coc)}</span>
            </div>
            <div className={`flex justify-between items-center px-4 py-3 text-sm font-bold ${
              result.breakdown.remaining > 0
                ? "bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400"
                : result.breakdown.remaining < 0
                  ? "bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400"
                  : "bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400"
            }`}>
              <span>
                {result.breakdown.remaining > 0
                  ? "Hoàn lại cho khách"
                  : result.breakdown.remaining < 0
                    ? "Khách cần thanh toán thêm"
                    : "Đã thanh toán đủ"}
              </span>
              <span className="text-lg">
                {result.breakdown.remaining !== 0
                  ? fmtV(Math.abs(result.breakdown.remaining))
                  : "—"}
              </span>
            </div>
          </div>
          {result.hoa_don && (
            <div className="px-4 py-2.5 bg-gray-50 dark:bg-gray-800/60 border-t dark:border-gray-700 text-xs text-gray-400">
              Hóa đơn <strong className="text-primary">{result.hoa_don.ma_hoadon}</strong> đã được tạo — xem trong tab Hóa đơn
            </div>
          )}
          {!result.hoa_don && result.breakdown.remaining === 0 && (
            <div className="px-4 py-2.5 bg-blue-50 dark:bg-blue-900/20 border-t dark:border-gray-700 text-xs text-blue-600 dark:text-blue-400">
              Khách đã thanh toán đủ qua tiền cọc — không cần tạo hóa đơn thêm
            </div>
          )}
        </div>
      )}

      <div className="flex justify-end">
        <Btn onClick={handleCalculate} disabled={loading}>
          {loading
            ? <><div className="w-4 h-4 border-2 border-black/20 border-t-black rounded-full animate-spin" />Đang tính…</>
            : <><Calculator className="w-4 h-4" />Tính tiền &amp; Tạo hóa đơn</>
          }
        </Btn>
      </div>
    </div>
  );
}

function LichSuTab({ contract }: { contract: any }) {
  const entries: any[] = contract.lich_su_thaydoi || [];
  const fmtDT = (d: string) => {
    if (!d) return "—";
    const dt = new Date(d);
    return `${dt.toLocaleDateString("vi-VN")} ${dt.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit", hour12: false })}`;
  };

  const ICON_MAP: Record<string, any> = {
    doi_xe: ArrowLeftRight,
    cap_nhat_thoi_gian: Calendar,
    cap_nhat_gia: DollarSign,
    gia_han: Clock,
  };
  const COLOR_MAP: Record<string, string> = {
    doi_xe:              "bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400",
    cap_nhat_thoi_gian:  "bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400",
    cap_nhat_gia:        "bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400",
    gia_han:             "bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400",
  };
  const LABEL_MAP: Record<string, string> = {
    doi_xe:             "Đổi xe",
    cap_nhat_thoi_gian: "Cập nhật thời gian",
    cap_nhat_gia:       "Cập nhật giá",
    gia_han:            "Gia hạn",
  };

  if (entries.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <History className="w-10 h-10 mx-auto mb-3 opacity-30" />
        <p className="text-sm text-gray-400">Chưa có thay đổi thông tin nào được ghi nhận</p>
      </div>
    );
  }

  return (
    <div className="space-y-0">
      <p className="text-xs text-gray-400 mb-4">Ghi nhận các thay đổi về xe, thời gian và giá thuê (mới nhất trên đầu)</p>
      {entries.map((item, idx) => {
        const Icon = ICON_MAP[item.hanh_dong] || History;
        const colorCls = COLOR_MAP[item.hanh_dong] || "bg-gray-100 dark:bg-gray-700 text-gray-500";
        const isLast = idx === entries.length - 1;
        return (
          <div key={item.id_lichsu} className="flex gap-3">
            <div className="flex flex-col items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${colorCls}`}>
                <Icon className="w-3.5 h-3.5" />
              </div>
              {!isLast && <div className="w-px bg-border flex-1 my-1" style={{ minHeight: "24px" }} />}
            </div>
            <div className="pb-5 flex-1">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-0.5">
                {LABEL_MAP[item.hanh_dong] || item.hanh_dong}
              </p>
              <p className="text-sm text-gray-800 dark:text-gray-200 leading-relaxed">{item.noi_dung || "—"}</p>
              <div className="flex items-center gap-2 mt-1">
                {item.nguoi_thuc_hien && <span className="text-xs text-gray-400">{item.nguoi_thuc_hien}</span>}
                <span className="text-xs text-gray-400">·</span>
                <span className="text-xs text-gray-400">{fmtDT(item.thoi_gian)}</span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function PhuLucTab({ idHopdong }: { idHopdong: number }) {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    authFetch(`${API}/phuluc?id_hopdong=${idHopdong}`)
      .then(r => r.json())
      .then(data => { setItems(Array.isArray(data) ? data : []); })
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [idHopdong]);

  const fmtDT = (d: string | null | undefined) => {
    if (!d) return "—";
    const dt = new Date(d);
    return `${dt.toLocaleDateString("vi-VN")} ${dt.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit", hour12: false })}`;
  };
  const fmtMoney = (n: number) => new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(n);
  const fmtPL = (id: number) => "PL" + String(id).padStart(5, "0");

  const LOAI_LABEL: Record<string, string> = { gia_han: "Gia hạn", doi_xe: "Đổi xe" };
  const LOAI_COLOR: Record<string, string> = {
    gia_han: "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300",
    doi_xe:  "bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300",
  };
  const TRANG_THAI_LABEL: Record<string, string> = { chua_ky: "Chờ ký", da_ky: "Đã ký", da_hoan_thanh: "Hoàn thành" };
  const TRANG_THAI_COLOR: Record<string, string> = {
    chua_ky:      "bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300",
    da_ky:        "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300",
    da_hoan_thanh:"bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300",
  };

  if (loading) return <div className="py-8 text-center text-sm text-gray-400">Đang tải...</div>;

  if (items.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <History className="w-10 h-10 mx-auto mb-3 opacity-30" />
        <p className="text-sm text-gray-400">Chưa có phụ lục nào</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {items.map(pl => (
        <div key={pl.id_phuluc} className="border dark:border-gray-700 rounded-xl p-4 space-y-2.5">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-sm font-semibold text-primary">{fmtPL(pl.id_phuluc)}</span>
            <div className="flex items-center gap-2">
              {pl.loai_phu_luc && (
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${LOAI_COLOR[pl.loai_phu_luc] || "bg-gray-100 text-gray-600"}`}>
                  {LOAI_LABEL[pl.loai_phu_luc] || pl.loai_phu_luc}
                </span>
              )}
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${TRANG_THAI_COLOR[pl.trang_thai] || "bg-gray-100 text-gray-600"}`}>
                {TRANG_THAI_LABEL[pl.trang_thai] || pl.trang_thai}
              </span>
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
            {pl.loai_phu_luc === "gia_han" && pl.thoi_gian_thue_moi && (
              <>
                <dt className="text-gray-500">Thời gian thuê mới:</dt>
                <dd className="font-medium text-right">{fmtDT(pl.thoi_gian_thue_moi)}</dd>
              </>
            )}
            {pl.loai_phu_luc === "doi_xe" && (
              <>
                {pl.ten_xe && (
                  <>
                    <dt className="text-gray-500">Tên xe mới:</dt>
                    <dd className="font-medium text-right">{pl.ten_xe}</dd>
                  </>
                )}
                {pl.bien_so && (
                  <>
                    <dt className="text-gray-500">Biển số:</dt>
                    <dd className="font-medium text-right">{pl.bien_so}</dd>
                  </>
                )}
              </>
            )}
            <dt className="text-gray-500">Tiền phát sinh:</dt>
            <dd className="font-medium text-right">{fmtMoney(Number(pl.tien_phat_sinh))}</dd>
            <dt className="text-gray-500">Ngày tạo:</dt>
            <dd className="font-medium text-right">{fmtDT(pl.thoi_gian_tao)}</dd>
          </dl>
        </div>
      ))}
    </div>
  );
}

const TABS = [
  { id: "hoadon" as const, label: "Hóa đơn", icon: FileText },
  { id: "checklist" as const, label: "Checklist trả xe", icon: ClipboardList },
  { id: "phuluc" as const, label: "Phụ lục", icon: History },
];

export default function ContractDetailPage() {
  const [, params] = useRoute("/admin/contracts/:id");
  const [, setLocation] = useLocation();
  const { isAuthenticated, isStaff, isAdmin } = useAuth();
  const [contract, setContract] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<"hoadon" | "checklist" | "phuluc">("hoadon");

  const id = params?.id;

  const loadContract = async () => {
    if (!id) return;
    setLoading(true);
    setError("");
    try {
      const res = await authFetch(`${API}/hopdong/${id}`);
      if (!res.ok) {
        setError("Không tìm thấy hợp đồng");
        return;
      }
      setContract(await res.json());
    } catch {
      setError("Không thể tải dữ liệu hợp đồng");
    } finally { setLoading(false); }
  };

  useEffect(() => {
    if (!isAuthenticated) { setLocation("/dang-nhap"); return; }
    if (!isStaff && !isAdmin) { setLocation("/dashboard"); return; }
    loadContract();
  }, [id, isAuthenticated]);

  const headerContent = (
    <div className="flex items-center gap-3 min-w-0 flex-1">
      <button
        onClick={() => setLocation("/admin/hop-dong")}
        className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors flex-shrink-0">
        <ArrowLeft className="w-4 h-4" />
        <span className="hidden sm:block">Quay lại danh sách</span>
      </button>
      <div className="w-px h-5 bg-gray-200 dark:bg-gray-700 flex-shrink-0" />
      <span className="text-xs text-gray-400 flex-shrink-0">Hợp đồng</span>
      <span className="text-gray-300 dark:text-gray-600 flex-shrink-0">/</span>
      <span className="text-sm font-semibold truncate">{contract?.ma_hopdong || `#${id}`}</span>
      <div className="flex-1" />
      <button onClick={loadContract} className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 flex-shrink-0">
        <RefreshCw className="w-4 h-4" />
      </button>
    </div>
  );

  return (
    <AdminShell activeSlug="hop-dong" headerContent={headerContent}>
      <div className="p-6 max-w-4xl mx-auto">
        {loading ? (
          <Spinner />
        ) : error ? (
          <div className="text-center py-20">
            <p className="text-gray-400 mb-4">{error}</p>
            <Btn variant="secondary" onClick={() => setLocation("/admin/hop-dong")}>
              <ArrowLeft className="w-4 h-4" />Quay lại danh sách
            </Btn>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-3 flex-wrap">
                  <h1 className="text-xl font-bold">{contract.ma_hopdong}</h1>
                  <Badge status={contract.trang_thai} />
                </div>
                <button
                  onClick={() => setLocation(`/admin/orders/${contract.id_don}`)}
                  className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary text-sm font-semibold transition-colors">
                  <ClipboardList className="w-3.5 h-3.5" />
                  DH{String(contract.id_don).padStart(5, "0")}
                </button>
              </div>
              <button
                onClick={() => setLocation("/admin/hop-dong")}
                className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-primary transition-colors flex-shrink-0 border dark:border-gray-700 rounded-lg px-3 py-1.5 hover:bg-gray-50 dark:hover:bg-gray-800">
                <ArrowLeft className="w-4 h-4" />
                Quay lại danh sách
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-white dark:bg-gray-900 rounded-2xl border dark:border-gray-800 p-5">
                <div className="flex items-center gap-2 mb-4">
                  <User className="w-4 h-4 text-primary" />
                  <span className="text-sm font-semibold">Khách hàng</span>
                </div>
                <dl className="space-y-2.5 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-gray-500 flex-shrink-0">Tên</dt>
                    <dd className="font-medium text-right">{contract.ten_khach || "—"}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-gray-500 flex-shrink-0">SĐT</dt>
                    <dd className="font-medium text-right">{contract.sdt_khach || "—"}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-gray-500 flex-shrink-0">CCCD</dt>
                    <dd className="font-medium text-right">{contract.cccd_khach || "—"}</dd>
                  </div>
                  {contract.email_khach && (
                    <div className="flex justify-between gap-4">
                      <dt className="text-gray-500 flex-shrink-0">Email</dt>
                      <dd className="font-medium truncate max-w-[160px] text-right">{contract.email_khach}</dd>
                    </div>
                  )}
                </dl>
              </div>

              <div className="bg-white dark:bg-gray-900 rounded-2xl border dark:border-gray-800 p-5">
                <div className="flex items-center gap-2 mb-4">
                  <Bike className="w-4 h-4 text-primary" />
                  <span className="text-sm font-semibold">Xe thuê</span>
                </div>
                <dl className="space-y-2.5 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-gray-500 flex-shrink-0">Tên xe</dt>
                    <dd className="font-medium text-right">{contract.ten_xe || "—"}</dd>
                  </div>
                  {contract.bien_so && (
                    <div className="flex justify-between gap-4">
                      <dt className="text-gray-500 flex-shrink-0">Biển số</dt>
                      <dd className="font-medium text-right">{contract.bien_so}</dd>
                    </div>
                  )}
                  {contract.hang_xe && (
                    <div className="flex justify-between gap-4">
                      <dt className="text-gray-500 flex-shrink-0">Hãng xe</dt>
                      <dd className="font-medium text-right">{contract.hang_xe}</dd>
                    </div>
                  )}
                  {contract.gia_thue_hien_tai > 0 && (
                    <div className="flex justify-between gap-4">
                      <dt className="text-gray-500 flex-shrink-0">Giá thuê/ngày</dt>
                      <dd className="font-semibold text-primary text-right">{fmtCurrency(contract.gia_thue_hien_tai)}</dd>
                    </div>
                  )}
                </dl>
              </div>

              <div className="bg-white dark:bg-gray-900 rounded-2xl border dark:border-gray-800 p-5">
                <div className="flex items-center gap-2 mb-4">
                  <Calendar className="w-4 h-4 text-primary" />
                  <span className="text-sm font-semibold">Thời gian</span>
                </div>
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between"><dt className="text-gray-500">Ngày tạo HĐ:</dt><dd className="font-medium">{fmtDate(contract.ngay_tao)}</dd></div>
                  <div className="flex justify-between">
                    <dt className="text-gray-500">Ngày thuê:</dt>
                    <dd className="font-medium">{fmtDate(contract.ngay_thue, true)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-gray-500">Ngày trả:</dt>
                    <dd className="font-medium">{fmtDate(contract.ngay_tra, true)}</dd>
                  </div>
                </dl>
              </div>

              <div className="bg-white dark:bg-gray-900 rounded-2xl border dark:border-gray-800 p-5">
                <div className="flex items-center gap-2 mb-4">
                  <DollarSign className="w-4 h-4 text-primary" />
                  <span className="text-sm font-semibold">Tài chính</span>
                </div>
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between"><dt className="text-gray-500">Tổng dự kiến:</dt><dd className="font-medium">{fmtCurrency(Number(contract.tong_tien) || 0)}</dd></div>
                  <div className="flex justify-between"><dt className="text-gray-500">Tiền cọc:</dt><dd className="font-medium text-primary">{fmtCurrency(Number(contract.tien_coc) || 0)}</dd></div>
                  <div className="flex justify-between"><dt className="text-gray-500">Số hóa đơn:</dt><dd className="font-medium">{(contract.hoa_don || []).length}</dd></div>
                </dl>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-900 rounded-2xl border dark:border-gray-800 overflow-hidden">
              <div className="flex border-b dark:border-gray-800">
                {TABS.map(t => (
                  <button key={t.id} onClick={() => setActiveTab(t.id)}
                    className={`flex items-center gap-2 px-6 py-3.5 text-sm font-medium border-b-2 transition-colors ${
                      activeTab === t.id
                        ? "border-primary text-primary"
                        : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                    }`}>
                    <t.icon className="w-4 h-4" />{t.label}
                  </button>
                ))}
              </div>
              <div className="p-6">
                {activeTab === "hoadon"    && <InvoicesTab contract={contract} onRefresh={loadContract} />}
                {activeTab === "checklist" && <ChecklistTab contract={contract} onRefresh={loadContract} />}
                {activeTab === "phuluc"    && <PhuLucTab idHopdong={contract.id_hopdong} />}
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
