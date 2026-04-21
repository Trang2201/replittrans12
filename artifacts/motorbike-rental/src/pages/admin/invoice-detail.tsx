import { useState, useEffect } from "react";
import { useRoute, useLocation } from "wouter";
import { useAuth } from "@/lib/auth-context";
import AdminShell from "@/components/admin-shell";
import {
  ArrowLeft, RefreshCw, Receipt,
  User, Calendar, DollarSign, CheckCircle, FileText,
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
function fmtDate(d: string | Date | null | undefined) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

const STATUS_MAP: Record<string, { label: string; cls: string }> = {
  nhap:          { label: "Nháp",           cls: "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300" },
  cho_thanh_toan:{ label: "Chờ thanh toán", cls: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400" },
  da_thanh_toan: { label: "Đã thanh toán",  cls: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
};

const LOAI_LABEL: Record<string, string> = {
  thanh_toan_don_thue: "Thanh toán đơn thuê",
  thanh_toan_them: "Thanh toán thêm",
  hoan_tien: "Hoàn tiền",
};

const LOAI_THANH_TOAN_LABEL: Record<string, string> = {
  online: "Online",
  tien_mat: "Tiền mặt",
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

export default function InvoiceDetailPage() {
  const [, params] = useRoute("/admin/invoices/:id");
  const [, setLocation] = useLocation();
  const { isAuthenticated, isStaff, isAdmin } = useAuth();
  const [invoice, setInvoice] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusLoading, setStatusLoading] = useState(false);
  const [relatedInvoices, setRelatedInvoices] = useState<any[]>([]);

  const id = params?.id;

  const loadInvoice = async () => {
    if (!id) return;
    setLoading(true);
    setError("");
    try {
      const res = await authFetch(`${API}/hoadon/${id}`);
      if (!res.ok) { setError("Không tìm thấy hóa đơn"); return; }
      const data = await res.json();
      setInvoice(data);
      if (data.id_hopdong) {
        const rel = await authFetch(`${API}/hoadon?id_hopdong=${data.id_hopdong}&limit=20`);
        if (rel.ok) {
          const relData = await rel.json();
          setRelatedInvoices((relData.data || []).filter((h: any) => h.id_hoadon !== data.id_hoadon));
        }
      }
    } catch {
      setError("Không thể tải dữ liệu hóa đơn");
    } finally { setLoading(false); }
  };

  useEffect(() => {
    if (!isAuthenticated) { setLocation("/dang-nhap"); return; }
    if (!isStaff && !isAdmin) { setLocation("/dashboard"); return; }
    loadInvoice();
  }, [id, isAuthenticated]);

  const handleStatusChange = async (trang_thai: string) => {
    if (!invoice) return;
    setStatusLoading(true);
    try {
      await authFetch(`${API}/hoadon/${id}/trang-thai`, "PUT", { trang_thai });
      await loadInvoice();
    } finally { setStatusLoading(false); }
  };

  const handleMarkPaid = async () => {
    if (!invoice) return;
    setStatusLoading(true);
    try {
      await authFetch(`${API}/hoadon/${id}/thanh-toan`, "POST", { loai_thanh_toan: "offline" });
      await loadInvoice();
    } finally { setStatusLoading(false); }
  };

  const headerContent = (
    <div className="flex items-center gap-3 min-w-0 flex-1">
      <button
        onClick={() => setLocation("/admin/hoa-don")}
        className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors flex-shrink-0">
        <ArrowLeft className="w-4 h-4" />
        <span className="hidden sm:block">Quay lại danh sách</span>
      </button>
      <div className="w-px h-5 bg-gray-200 dark:bg-gray-700 flex-shrink-0" />
      <span className="text-xs text-gray-400 flex-shrink-0">Hóa đơn</span>
      <span className="text-gray-300 dark:text-gray-600 flex-shrink-0">/</span>
      <span className="text-sm font-semibold truncate">{invoice?.ma_hoadon || `#${id}`}</span>
      <div className="flex-1" />
      <button onClick={loadInvoice} className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 flex-shrink-0">
        <RefreshCw className="w-4 h-4" />
      </button>
    </div>
  );

  const LOAI_BADGE_CLS: Record<string, string> = {
    thanh_toan_don_thue: "bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-300",
    thanh_toan_them: "bg-violet-50 text-violet-700 dark:bg-violet-900/20 dark:text-violet-300",
    hoan_tien: "bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400",
  };

  return (
    <AdminShell activeSlug="hoa-don" headerContent={headerContent}>
      <div className="p-6 max-w-4xl mx-auto">
        {loading ? (
          <Spinner />
        ) : error ? (
          <div className="text-center py-20">
            <p className="text-gray-400 mb-4">{error}</p>
            <Btn variant="secondary" onClick={() => setLocation("/admin/hoa-don")}>
              <ArrowLeft className="w-4 h-4" />Quay lại danh sách
            </Btn>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Title row */}
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div>
                <div className="flex items-center gap-3 flex-wrap">
                  <h1 className="text-xl font-bold">{invoice.ma_hoadon}</h1>
                  <Badge status={invoice.trang_thai} />
                </div>
              </div>
              <div className="flex items-center gap-2">
                {invoice.trang_thai === "cho_thanh_toan" && (
                  <Btn onClick={handleMarkPaid} disabled={statusLoading}>
                    <CheckCircle className="w-4 h-4" />
                    {statusLoading ? "Đang xử lý…" : "Xác nhận đã thanh toán"}
                  </Btn>
                )}
                <Btn variant="secondary" onClick={() => setLocation("/admin/hoa-don")}>
                  <ArrowLeft className="w-4 h-4" />Quay lại
                </Btn>
              </div>
            </div>

            {/* Hero financial card */}
            <div className="bg-white dark:bg-gray-900 rounded-2xl border dark:border-gray-800 p-6 flex flex-col sm:flex-row items-center gap-6">
              <div className="flex-1 text-center sm:text-left">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Số tiền</p>
                <p className="text-4xl font-bold text-primary">{fmtCurrency(invoice.tong_tien)}</p>
                <div className="flex items-center gap-2 mt-3 justify-center sm:justify-start flex-wrap">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold ${LOAI_BADGE_CLS[invoice.loai] || "bg-gray-100 text-gray-600"}`}>
                    {LOAI_LABEL[invoice.loai] || invoice.loai || "—"}
                  </span>
                  {invoice.loai_thanh_toan && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                      {LOAI_THANH_TOAN_LABEL[invoice.loai_thanh_toan] || invoice.loai_thanh_toan}
                    </span>
                  )}
                </div>
              </div>
              <div className="w-px h-16 bg-gray-100 dark:bg-gray-800 hidden sm:block" />
              <div className="text-center sm:text-right space-y-2">
                <p className="text-xs text-gray-400">Trạng thái thanh toán</p>
                <select
                  value={invoice.trang_thai}
                  disabled={statusLoading}
                  onChange={e => handleStatusChange(e.target.value)}
                  className={`text-sm rounded-xl px-4 py-2 border font-semibold focus:outline-none focus:ring-2 focus:ring-primary/40 disabled:opacity-50 cursor-pointer ${
                    invoice.trang_thai === "da_thanh_toan"
                      ? "bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800"
                      : "bg-orange-50 text-orange-600 border-orange-200 dark:bg-orange-900/20 dark:text-orange-400 dark:border-orange-800"
                  }`}>
                  <option value="cho_thanh_toan">Chờ thanh toán</option>
                  <option value="da_thanh_toan">Đã thanh toán</option>
                </select>
                <p className="text-xs text-gray-400">{fmtDate(invoice.thoi_gian)}</p>
              </div>
            </div>

            {/* 3-column info cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white dark:bg-gray-900 rounded-2xl border dark:border-gray-800 p-5">
                <div className="flex items-center gap-2 mb-4">
                  <Receipt className="w-4 h-4 text-primary" />
                  <span className="text-sm font-semibold">Chi tiết hóa đơn</span>
                </div>
                <dl className="space-y-3 text-sm">
                  <div className="flex justify-between gap-2">
                    <dt className="text-gray-500 flex-shrink-0">Mã</dt>
                    <dd className="font-bold text-gray-900 dark:text-white">{invoice.ma_hoadon}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-gray-500 flex-shrink-0">Loại</dt>
                    <dd className="text-right text-xs font-medium text-gray-700 dark:text-gray-300">{LOAI_LABEL[invoice.loai] || "—"}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-gray-500 flex-shrink-0">Phương thức</dt>
                    <dd className="text-right text-xs font-medium text-gray-700 dark:text-gray-300">
                      {invoice.loai_thanh_toan ? LOAI_THANH_TOAN_LABEL[invoice.loai_thanh_toan] || invoice.loai_thanh_toan : "—"}
                    </dd>
                  </div>
                  {invoice.ghi_chu && (
                    <div className="flex justify-between gap-2">
                      <dt className="text-gray-500 flex-shrink-0">Ghi chú</dt>
                      <dd className="text-right text-xs text-gray-700 dark:text-gray-300">{invoice.ghi_chu}</dd>
                    </div>
                  )}
                </dl>
              </div>

              <div className="bg-white dark:bg-gray-900 rounded-2xl border dark:border-gray-800 p-5">
                <div className="flex items-center gap-2 mb-4">
                  <User className="w-4 h-4 text-primary" />
                  <span className="text-sm font-semibold">Khách hàng</span>
                </div>
                <dl className="space-y-3 text-sm">
                  <div className="flex justify-between gap-2">
                    <dt className="text-gray-500 flex-shrink-0">Họ tên</dt>
                    <dd className="font-medium text-right text-gray-900 dark:text-white">{invoice.ten_khach || "—"}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-gray-500 flex-shrink-0">SĐT</dt>
                    <dd className="font-medium text-right">{invoice.sdt_khach || "—"}</dd>
                  </div>
                </dl>
              </div>

              <div className="bg-white dark:bg-gray-900 rounded-2xl border dark:border-gray-800 p-5">
                <div className="flex items-center gap-2 mb-4">
                  <FileText className="w-4 h-4 text-primary" />
                  <span className="text-sm font-semibold">Liên kết</span>
                </div>
                <dl className="space-y-3 text-sm">
                  <div className="flex justify-between gap-2">
                    <dt className="text-gray-500 flex-shrink-0">Hợp đồng</dt>
                    <dd>
                      <button onClick={() => setLocation(`/admin/contracts/${invoice.id_hopdong}`)}
                        className="text-xs text-primary underline hover:text-primary/70 transition-colors font-semibold">
                        {invoice.ma_hopdong}
                      </button>
                    </dd>
                  </div>
                  {invoice.id_don && (
                    <div className="flex justify-between gap-2">
                      <dt className="text-gray-500 flex-shrink-0">Đơn thuê</dt>
                      <dd>
                        <button onClick={() => setLocation(`/admin/orders/${invoice.id_don}`)}
                          className="text-xs text-primary underline hover:text-primary/70 transition-colors font-semibold">
                          DH{String(invoice.id_don).padStart(5, "0")}
                        </button>
                      </dd>
                    </div>
                  )}
                  <div className="flex justify-between gap-2">
                    <dt className="text-gray-500 flex-shrink-0">Ngày tạo</dt>
                    <dd className="text-xs text-gray-700 dark:text-gray-300 text-right">{fmtDate(invoice.thoi_gian)}</dd>
                  </div>
                </dl>
              </div>
            </div>

            {/* Related invoices */}
            {relatedInvoices.length > 0 && (
              <div className="bg-white dark:bg-gray-900 rounded-2xl border dark:border-gray-800 overflow-hidden">
                <div className="px-5 py-4 border-b dark:border-gray-800">
                  <div className="flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-primary" />
                    <span className="text-sm font-semibold">Hóa đơn khác cùng hợp đồng</span>
                    <span className="text-xs bg-gray-100 dark:bg-gray-800 text-gray-500 rounded-full px-2 py-0.5 ml-1">{relatedInvoices.length}</span>
                  </div>
                </div>
                <div className="divide-y divide-gray-50 dark:divide-gray-800">
                  {relatedInvoices.map((h: any) => (
                    <div key={h.id_hoadon}
                      className="px-5 py-3.5 flex items-center gap-4 hover:bg-gray-50/70 dark:hover:bg-gray-800/40 cursor-pointer transition-colors"
                      onClick={() => setLocation(`/admin/invoices/${h.id_hoadon}`)}>
                      <span className="text-xs font-bold text-primary w-20 flex-shrink-0">
                        {h.ma_hoadon || `P${String(h.id_hoadon).padStart(5, "0")}`}
                      </span>
                      <span className="text-xs text-gray-500 flex-1 truncate">
                        {LOAI_LABEL[h.loai] || h.loai || "—"}
                        {h.loai_thanh_toan ? ` · ${LOAI_THANH_TOAN_LABEL[h.loai_thanh_toan] || h.loai_thanh_toan}` : ""}
                      </span>
                      <span className="text-sm font-bold text-gray-800 dark:text-gray-200 flex-shrink-0">
                        {fmtCurrency(Number(h.tong_tien || 0))}
                      </span>
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full flex-shrink-0 ${
                        h.trang_thai === "da_thanh_toan"
                          ? "bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400"
                          : "bg-orange-100 text-orange-600 dark:bg-orange-900/20 dark:text-orange-400"
                      }`}>
                        {h.trang_thai === "da_thanh_toan" ? "Đã thanh toán" : "Chờ thanh toán"}
                      </span>
                      <span className="text-xs text-gray-400 w-16 text-right flex-shrink-0">{fmtDate(h.thoi_gian)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
