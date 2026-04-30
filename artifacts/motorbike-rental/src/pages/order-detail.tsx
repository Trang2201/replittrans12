import { useRef, useState, useEffect, useCallback } from "react";
import { DateTimePicker24h } from "@/components/shared/DateTimePicker24h";
import { toVNInput, fromVNInput } from "@/lib/vn-time";
import { BookingCalendar, datetimeConflicts } from "@/components/shared/BookingCalendar";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { MainLayout } from "@/components/layout/MainLayout";
import { useParams, Link, useLocation } from "wouter";
import { useGetDonThue, useUpdateDonThueTrangThai } from "@workspace/api-client-react";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { format, isSameDay } from "date-fns";
import {
  Loader2, ArrowLeft, CheckCircle, Receipt, FileSignature, RotateCcw, Eye,
  Save, X, Calendar, MapPin, CreditCard, Banknote, QrCode, FileText, PenLine,
  User, History, ClipboardList, Clock, Check, Ban, Bike, Phone, Mail, IdCard,
  Home, ChevronRight, Package, Star, ImagePlus, MessageSquare, ArrowLeftRight,
  Upload, AlertCircle, FileCheck, FileX, Users,
  CalendarClock, PlusCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

const API = import.meta.env.BASE_URL.replace(/\/$/, "") + "/api";

const formatDate = (val: string | null | undefined) => {
  if (!val) return "N/A";
  const d = new Date(val);
  return isNaN(d.getTime()) ? "N/A" : format(d, "dd/MM/yyyy");
};

const formatDateTime = (val: string | null | undefined) => {
  if (!val) return "N/A";
  const d = new Date(val);
  return isNaN(d.getTime()) ? "N/A" : format(d, "dd/MM/yyyy HH:mm");
};

const fmtMoney = (v: number) => (v || 0).toLocaleString("vi-VN") + "đ";


const STATUS_LABELS: Record<string, string> = {
  cho_xac_nhan: "Chờ xác nhận",
  cho_ky_hop_dong: "Chờ ký hợp đồng", cho_nhan_xe: "Chờ nhận xe",
  dang_thue: "Đang thuê", hoan_tat: "Hoàn tất", hoan_thanh: "Hoàn thành",
  da_huy: "Đã hủy", huy: "Đã hủy",
};

// ===== STAFF: Doc config types & defaults =====
interface ToggleSet {
  cua_hang: boolean; ngay_giao: boolean; so_dien_thoai: boolean; ghi_chu_don_hang: boolean;
  ten_khach_hang: boolean; dia_chi: boolean; ngay_thue: boolean;
}
interface DocConfig {
  ten: string; toggles: ToggleSet; noi_dung: string; chinh_sach: string; loi_cam_on: string;
}
const DEFAULT_HOA_DON: DocConfig = {
  ten: "Hóa Đơn Thuê Xe",
  toggles: { cua_hang: true, ngay_giao: true, so_dien_thoai: true, ghi_chu_don_hang: false, ten_khach_hang: true, dia_chi: true, ngay_thue: true },
  noi_dung: "<p>Cảm ơn quý khách đã tin tưởng sử dụng dịch vụ thuê xe của chúng tôi.</p>",
  chinh_sach: "<p>1. Khách hàng cần xuất trình CCCD/CMND hợp lệ khi nhận xe.</p><p>2. Phí phát sinh nếu trả xe trễ hẹn: 50.000đ/giờ.</p>",
  loi_cam_on: "<p>Chân thành cảm ơn quý khách! Hẹn gặp lại lần sau.</p>",
};
const DEFAULT_HOP_DONG: DocConfig = {
  ten: "Hợp Đồng Thuê Xe",
  toggles: { cua_hang: true, ngay_giao: true, so_dien_thoai: true, ghi_chu_don_hang: false, ten_khach_hang: true, dia_chi: true, ngay_thue: true },
  noi_dung: "<p>Hai bên thống nhất ký kết hợp đồng thuê xe với các điều khoản sau đây.</p>",
  chinh_sach: "<p>Điều 1: Bên A đồng ý cho bên B thuê xe theo thông tin trên hợp đồng.</p><p>Điều 2: Bên B cam kết hoàn trả xe đúng hạn và trong tình trạng tốt.</p>",
  loi_cam_on: "<p>Hợp đồng này được lập thành 02 bản, mỗi bên giữ 01 bản có giá trị pháp lý như nhau.</p>",
};
const LEFT_TOGGLES: { key: keyof ToggleSet; label: string }[] = [
  { key: "cua_hang", label: "Cửa hàng" }, { key: "ngay_giao", label: "Ngày giao" },
  { key: "so_dien_thoai", label: "Số điện thoại" }, { key: "ghi_chu_don_hang", label: "Ghi chú đơn hàng" },
];
const RIGHT_TOGGLES: { key: keyof ToggleSet; label: string }[] = [
  { key: "ten_khach_hang", label: "Tên khách hàng" }, { key: "dia_chi", label: "Địa chỉ" }, { key: "ngay_thue", label: "Ngày thuê" },
];
const STORAGE_KEY = (id: number) => `order-doc-config-${id}`;

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex items-center gap-2.5 cursor-pointer select-none">
      <div onClick={() => onChange(!checked)} className={`w-9 h-5 rounded-full transition-colors relative flex-shrink-0 ${checked ? "bg-primary" : "bg-muted-foreground/30"}`}>
        <div className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-4" : "translate-x-0"}`} />
      </div>
      <span className="text-sm text-foreground">{label}</span>
    </label>
  );
}

function RichEditor({ value, onChange }: { value: string; onChange: (v: string) => void }) {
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
  const BtnTool = ({ cmd, children }: { cmd: string; children: React.ReactNode }) => (
    <button type="button" onMouseDown={e => { e.preventDefault(); exec(cmd); }}
      className="px-2 py-1 rounded text-xs font-medium hover:bg-muted text-muted-foreground hover:text-foreground transition-colors">
      {children}
    </button>
  );
  return (
    <div className="border border-border rounded-xl overflow-hidden">
      <div className="flex items-center gap-0.5 px-2 py-1.5 bg-muted/40 border-b border-border">
        <BtnTool cmd="bold"><strong>B</strong></BtnTool>
        <BtnTool cmd="italic"><em>I</em></BtnTool>
        <BtnTool cmd="underline"><u>U</u></BtnTool>
        <div className="w-px h-4 bg-border mx-1" />
        <BtnTool cmd="insertUnorderedList">• Danh sách</BtnTool>
        <BtnTool cmd="removeFormat">Xóa định dạng</BtnTool>
      </div>
      <div ref={ref} contentEditable suppressContentEditableWarning
        onInput={() => ref.current && onChange(ref.current.innerHTML)}
        onBlur={() => ref.current && onChange(ref.current.innerHTML)}
        className="min-h-[80px] p-3 text-sm outline-none bg-background text-foreground leading-relaxed [&_p]:mb-1 [&_ul]:list-disc [&_ul]:pl-4"
      />
    </div>
  );
}

function DocTab({ order, docType, config, onChange, onReset, onSave }: {
  order: any; docType: "hoa_don" | "hop_dong"; config: DocConfig;
  onChange: (c: DocConfig) => void; onReset: () => void; onSave: () => void;
}) {
  const [showPreview, setShowPreview] = useState(false);
  const o = order;
  const ct = o.chi_tiet?.[0];
  const k = o.khach_hang;

  const setToggle = (key: keyof ToggleSet, val: boolean) =>
    onChange({ ...config, toggles: { ...config.toggles, [key]: val } });

  const preview = (
    <div className="font-serif text-sm leading-relaxed space-y-4 p-6 bg-white text-black rounded-xl border border-border/50">
      <div className="text-center space-y-1 pb-3 border-b border-gray-200">
        {config.toggles.cua_hang && <p className="font-bold text-base uppercase tracking-wide">Hưng Thịnh</p>}
        {config.toggles.so_dien_thoai && <p className="text-xs text-gray-500">0905 123 456 | motoRent@email.com</p>}
        <p className="font-bold text-lg uppercase mt-2">{config.ten}</p>
        <p className="text-xs text-gray-500">Mã đơn: #{o.id_don?.toString().padStart(5, "0")}</p>
        {config.toggles.ngay_giao && <p className="text-xs text-gray-500">Ngày in: {format(new Date(), "dd/MM/yyyy")}</p>}
      </div>
      {(config.toggles.ten_khach_hang || config.toggles.dia_chi || config.toggles.ngay_thue) && (
        <div className="space-y-1.5">
          {config.toggles.ten_khach_hang && <div className="flex justify-between text-xs"><span className="text-gray-500">Khách hàng:</span><span className="font-medium">{k?.ten || "—"}</span></div>}
          {config.toggles.ten_khach_hang && <div className="flex justify-between text-xs"><span className="text-gray-500">SĐT:</span><span>{k?.sdt || "—"}</span></div>}
          {config.toggles.dia_chi && <div className="flex justify-between text-xs"><span className="text-gray-500">Địa chỉ:</span><span>{k?.dia_chi || "—"}</span></div>}
          {config.toggles.ngay_thue && <div className="flex justify-between text-xs"><span className="text-gray-500">Ngày thuê:</span><span>{formatDateTime(ct?.ngay_thue)}</span></div>}
          {config.toggles.ngay_thue && <div className="flex justify-between text-xs"><span className="text-gray-500">Ngày trả:</span><span>{formatDateTime(ct?.ngay_tra)}</span></div>}
        </div>
      )}
      {ct?.xe && (
        <div className="bg-gray-50 rounded-lg p-3 text-xs space-y-1">
          <p className="font-semibold">{ct.xe.ten_xe} ({ct.xe.bien_so})</p>
          <div className="flex justify-between"><span className="text-gray-500">Đơn giá:</span><span>{fmtMoney(Number(ct.gia_thue || ct.xe.gia_thue || 0))}</span></div>
          <div className="flex justify-between font-bold pt-1 border-t border-gray-200 mt-1"><span>Tổng tiền thuê:</span><span>{fmtMoney(Number(o.tong_gia_thue || 0))}</span></div>
          <div className="flex justify-between text-orange-600"><span>Tiền cọc:</span><span>{fmtMoney(Number(o.tien_coc || 0))}</span></div>
        </div>
      )}
      {config.noi_dung && <div className="text-xs text-gray-600 prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: config.noi_dung }} />}
      {config.chinh_sach && <div className="text-xs text-gray-600 border-t border-gray-100 pt-3 prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: config.chinh_sach }} />}
      {config.loi_cam_on && docType === "hop_dong" && (
        <div className="grid grid-cols-2 gap-6 pt-4 border-t border-gray-200 text-xs text-center">
          <div><p className="font-semibold mb-8">BÊN A (Cho thuê)</p><div className="border-t border-gray-400 pt-1 text-gray-500">Ký tên</div></div>
          <div><p className="font-semibold mb-8">BÊN B (Thuê xe)</p><div className="border-t border-gray-400 pt-1 text-gray-500">Ký tên</div></div>
        </div>
      )}
      {docType === "hoa_don" && config.loi_cam_on && (
        <div className="text-center text-xs text-gray-500 border-t border-gray-100 pt-3 prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: config.loi_cam_on }} />
      )}
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="flex justify-between items-center">
        <h3 className="font-semibold text-foreground text-sm">{config.ten}</h3>
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" className="gap-1.5 text-xs" onClick={() => setShowPreview(v => !v)}>
            <Eye className="w-3.5 h-3.5" />{showPreview ? "Ẩn xem trước" : "Xem trước"}
          </Button>
          <Button type="button" variant="outline" size="sm" className="gap-1.5 text-xs" onClick={onReset}>
            <RotateCcw className="w-3 h-3" />Đặt lại
          </Button>
          <Button type="button" size="sm" className="gap-1.5 text-xs" onClick={onSave}>
            <Save className="w-3.5 h-3.5" />Lưu
          </Button>
        </div>
      </div>

      {showPreview && preview}

      <div>
        <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wide">Tên tài liệu</p>
        <input value={config.ten} onChange={e => onChange({ ...config, ten: e.target.value })}
          className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Thông tin bên trái</p>
          {LEFT_TOGGLES.map(t => <Toggle key={t.key} label={t.label} checked={config.toggles[t.key]} onChange={v => setToggle(t.key, v)} />)}
        </div>
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Thông tin khách hàng</p>
          {RIGHT_TOGGLES.map(t => <Toggle key={t.key} label={t.label} checked={config.toggles[t.key]} onChange={v => setToggle(t.key, v)} />)}
        </div>
      </div>

      <div>
        <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wide">Nội dung</p>
        <RichEditor key="noi_dung" value={config.noi_dung} onChange={v => onChange({ ...config, noi_dung: v })} />
      </div>
      <div>
        <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wide">Chính sách / Điều khoản</p>
        <RichEditor key="chinh_sach" value={config.chinh_sach} onChange={v => onChange({ ...config, chinh_sach: v })} />
      </div>
      <div>
        <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wide">{docType === "hoa_don" ? "Lời cảm ơn" : "Chân trang"}</p>
        <RichEditor key="loi_cam_on" value={config.loi_cam_on} onChange={v => onChange({ ...config, loi_cam_on: v })} />
      </div>
    </div>
  );
}

// ── helpers ──────────────────────────────────────────────────────────────────
function authToken() { return localStorage.getItem("token") || sessionStorage.getItem("token") || ""; }
function apiFetch(path: string, method = "GET", body?: any) {
  return fetch(path, {
    method,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${authToken()}` },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

// ── Sign contract modal ───────────────────────────────────────────────────────
function KyHopDongModal({ o, hopDong, onClose, onDone }: { o: any; hopDong: any; onClose: () => void; onDone: () => void }) {
  const ct = o.chi_tiet?.[0];
  const xe = ct?.xe;
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  const CONTRACT_CONTENT = `<p>Hai bên thống nhất ký kết hợp đồng thuê xe với các điều khoản sau đây.</p>`;
  const CONTRACT_POLICY = `<p><strong>Điều 1:</strong> Bên A đồng ý cho Bên B thuê xe theo thông tin trên hợp đồng.</p><p><strong>Điều 2:</strong> Bên B cam kết hoàn trả xe đúng hạn và trong tình trạng tốt.</p><p><strong>Điều 3:</strong> Phí phát sinh nếu trả xe trễ hẹn: 50.000đ/giờ. Bên B chịu mọi chi phí hư hỏng trong thời gian thuê.</p>`;

  const handleSign = async () => {
    setLoading(true);
    try {
      const res = await apiFetch(`${API}/hopdong/${hopDong.id_hopdong}/ky-khach`, "POST");
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Ký thất bại");
      toast({ title: "Ký hợp đồng thành công" });
      onDone();
      onClose();
    } catch (err: any) {
      toast({ variant: "destructive", title: "Lỗi", description: err.message });
    } finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-card rounded-2xl border border-border shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-border flex-shrink-0">
          <div className="flex items-center gap-2">
            <PenLine className="w-5 h-5 text-primary" />
            <h3 className="font-semibold text-foreground">Hợp Đồng Thuê Xe</h3>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground p-1 rounded-lg hover:bg-muted"><X className="w-5 h-5" /></button>
        </div>

        <div className="overflow-y-auto flex-1 px-6 py-4 space-y-5">
          {/* Contract content */}
          <div className="prose prose-sm dark:prose-invert max-w-none text-sm text-foreground"
            dangerouslySetInnerHTML={{ __html: CONTRACT_CONTENT }} />

          {/* Info summary */}
          <div className="bg-secondary/20 rounded-xl p-4 space-y-2 text-sm">
            <p className="font-semibold text-foreground mb-1">Thông tin hợp đồng</p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
              <span className="text-muted-foreground">Khách hàng</span>
              <span className="font-medium">{o.khach_hang?.ten || "—"}</span>
              <span className="text-muted-foreground">Xe thuê</span>
              <span className="font-medium">{xe?.ten_xe || "—"}</span>
              {xe?.bien_so && (<><span className="text-muted-foreground">Biển số</span><span className="font-medium">{xe.bien_so}</span></>)}
              <span className="text-muted-foreground">Ngày thuê</span>
              <span className="font-medium">{formatDateTime(ct?.ngay_thue)}</span>
              <span className="text-muted-foreground">Ngày trả</span>
              <span className="font-medium">{formatDateTime(ct?.ngay_tra)}</span>
              <span className="text-muted-foreground">Tổng tiền</span>
              <span className="font-semibold text-primary">{fmtMoney(Number(o.tong_gia_thue || 0))}</span>
              <span className="text-muted-foreground">Tiền cọc</span>
              <span className="font-semibold text-orange-600">{fmtMoney(Number(o.tien_coc || 0))}</span>
            </div>
          </div>

          {/* Policy */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Điều khoản</p>
            <div className="prose prose-sm dark:prose-invert max-w-none text-sm text-foreground border border-border rounded-xl p-3"
              dangerouslySetInnerHTML={{ __html: CONTRACT_POLICY }} />
          </div>

          <p className="text-xs text-muted-foreground text-center">
            Bằng cách nhấn <strong>Xác nhận ký</strong>, bạn đồng ý với tất cả các điều khoản trong hợp đồng.
          </p>
        </div>

        <div className="flex gap-3 px-6 py-4 border-t border-border flex-shrink-0">
          <Button variant="outline" className="flex-1" onClick={onClose}>Hủy</Button>
          <Button className="flex-1 gap-1.5" onClick={handleSign} disabled={loading}>
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            {loading ? "Đang xử lý…" : "Xác nhận ký"}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ── Deposit modal ─────────────────────────────────────────────────────────────
function DatCocModal({ o, hopDong, onClose, onDone }: { o: any; hopDong: any; onClose: () => void; onDone: () => void }) {
  const { toast } = useToast();
  const [method, setMethod] = useState<"online" | "offline">("online");
  const [loading, setLoading] = useState(false);

  const tienCoc = Number(hopDong.tien_coc || o.tien_coc || 0);

  const handlePayOS = async () => {
    setLoading(true);
    try {
      const res = await apiFetch(`${API}/payment/create-link`, "POST", { id_hopdong: hopDong.id_hopdong });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Không thể tạo link thanh toán");
      const { checkoutUrl } = data;
      if (!checkoutUrl) throw new Error("Không nhận được link thanh toán từ PayOS");
      window.open(checkoutUrl, "_blank", "noopener,noreferrer");
      toast({ title: "Đã mở trang thanh toán PayOS", description: "Hoàn tất thanh toán trong tab vừa mở. Trang này sẽ tự cập nhật sau khi thanh toán thành công." });
      onClose();
    } catch (err: any) {
      toast({ variant: "destructive", title: "Lỗi thanh toán", description: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleOffline = async () => {
    setLoading(true);
    try {
      const res = await apiFetch(`${API}/hopdong/${hopDong.id_hopdong}/dat-coc`, "POST", { phuong_thuc: "offline" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Thanh toán thất bại");
      toast({ title: "Thanh toán thành công!", description: "Chúng tôi sẽ xác nhận đơn thuê của bạn." });
      onDone();
      onClose();
    } catch (err: any) {
      toast({ variant: "destructive", title: "Lỗi", description: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = () => {
    if (method === "online") {
      handlePayOS();
    } else {
      handleOffline();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-card rounded-2xl border border-border shadow-2xl w-full max-w-md" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-primary" />
            <h3 className="font-semibold text-foreground">Thanh toán đơn thuê</h3>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground p-1 rounded-lg hover:bg-muted"><X className="w-5 h-5" /></button>
        </div>

        <div className="px-6 py-5 space-y-4">
          <div className="bg-secondary/20 rounded-xl p-4 text-center">
            <p className="text-sm text-muted-foreground mb-1">Tổng tiền</p>
            <p className="text-2xl font-bold text-orange-600">{fmtMoney(Number(o.tong_tien_thue || 0))}</p>
          </div>

          <div>
            <p className="text-sm font-medium text-foreground mb-3">Chọn phương thức thanh toán</p>
            <div className="space-y-2">
              <label className={`flex items-center gap-3 p-3.5 rounded-xl border-2 cursor-pointer transition-all ${method === "online" ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"}`}>
                <input type="radio" name="paymethod" value="online" className="accent-primary" checked={method === "online"} onChange={() => setMethod("online")} />
                <QrCode className="w-5 h-5 text-primary flex-shrink-0" />
                <div>
                  <div className="font-medium text-sm text-foreground">Thanh toán Online</div>
                  <div className="text-xs text-muted-foreground">Thanh toán qua cổng PayOS</div>
                </div>
              </label>
              <label className={`flex items-center gap-3 p-3.5 rounded-xl border-2 cursor-pointer transition-all ${method === "offline" ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"}`}>
                <input type="radio" name="paymethod" value="offline" className="accent-primary" checked={method === "offline"} onChange={() => setMethod("offline")} />
                <Banknote className="w-5 h-5 text-green-600 flex-shrink-0" />
                <div>
                  <div className="font-medium text-sm text-foreground">Thanh toán trực tiếp</div>
                  <div className="text-xs text-muted-foreground">Trả tiền mặt khi đến nhận xe</div>
                </div>
              </label>
            </div>
          </div>

          {method === "online" && (
            <p className="text-xs text-muted-foreground bg-primary/5 border border-primary/20 rounded-xl p-3 text-center">
              Cửa sổ thanh toán PayOS sẽ mở ra. Sau khi thanh toán, đơn thuê sẽ tự động được xác nhận.
            </p>
          )}
          {method === "offline" && (
            <p className="text-xs text-muted-foreground bg-secondary/30 rounded-xl p-3 text-center">
              Bạn sẽ thanh toán tiền mặt khi đến nhận xe tại cửa hàng Hưng Thịnh.
            </p>
          )}

          <div className="flex gap-3 pt-1">
            <Button variant="outline" className="flex-1" onClick={onClose} disabled={loading}>Hủy</Button>
            <Button className="flex-1 gap-1.5 bg-amber-600 hover:bg-amber-700 text-white" onClick={handleConfirm} disabled={loading}>
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CreditCard className="w-4 h-4" />}
              {loading ? "Đang xử lý…" : method === "online" ? "Thanh toán PayOS" : "Xác nhận"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Additional payment modal ───────────────────────────────────────────────────
function ThanhToanThemModal({ hoadon, idDon, onClose, onDone }: { hoadon: any; idDon: number; onClose: () => void; onDone: () => void }) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  const handlePayOS = async () => {
    setLoading(true);
    try {
      const res = await apiFetch(`${API}/payment/create-link`, "POST", { id_hoadon: hoadon.id_hoadon });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Không thể tạo link thanh toán");
      const { checkoutUrl } = data;
      if (!checkoutUrl) throw new Error("Không nhận được link thanh toán từ PayOS");
      window.open(checkoutUrl, "_blank", "noopener,noreferrer");
      toast({ title: "Đã mở trang thanh toán PayOS", description: "Hoàn tất thanh toán trong tab vừa mở." });
      onClose();
    } catch (err: any) {
      toast({ variant: "destructive", title: "Lỗi thanh toán", description: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-card rounded-2xl border border-border shadow-2xl w-full max-w-md" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-amber-600" />
            <h3 className="font-semibold text-foreground">Thanh toán thêm</h3>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground p-1 rounded-lg hover:bg-muted"><X className="w-5 h-5" /></button>
        </div>

        <div className="px-6 py-5 space-y-4">
          <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4 text-center">
            <p className="text-xs text-amber-700 dark:text-amber-400 mb-1">Số tiền cần thanh toán</p>
            <p className="text-2xl font-bold text-amber-700 dark:text-amber-400">{fmtMoney(Number(hoadon.tong_tien || 0))}</p>
          </div>

          {hoadon.ghi_chu && (
            <div className="bg-secondary/20 rounded-xl p-3">
              <p className="text-xs font-medium text-muted-foreground mb-1.5 uppercase tracking-wide">Chi tiết</p>
              <p className="text-sm text-foreground leading-relaxed">{hoadon.ghi_chu}</p>
            </div>
          )}

          <div className="flex items-center gap-3 bg-primary/5 border border-primary/20 rounded-xl p-3">
            <QrCode className="w-5 h-5 text-primary flex-shrink-0" />
            <div>
              <div className="font-medium text-sm text-foreground">Thanh toán Online</div>
              <div className="text-xs text-muted-foreground">Thanh toán qua cổng PayOS</div>
            </div>
          </div>

          <p className="text-xs text-muted-foreground text-center">
            Cửa sổ thanh toán PayOS sẽ mở ra. Trang này sẽ tự cập nhật sau khi thanh toán thành công.
          </p>

          <div className="flex gap-3 pt-1">
            <Button variant="outline" className="flex-1" onClick={onClose} disabled={loading}>Hủy</Button>
            <Button className="flex-1 gap-1.5 bg-amber-600 hover:bg-amber-700 text-white" onClick={handlePayOS} disabled={loading}>
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <QrCode className="w-4 h-4" />}
              {loading ? "Đang xử lý…" : "Thanh toán PayOS"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Change vehicle modal ──────────────────────────────────────────────────────
function calcCharge(start: Date, end: Date): number {
  const hours = (end.getTime() - start.getTime()) / 3_600_000;
  if (hours <= 0) return 0;
  const fullDays = Math.floor(hours / 24);
  const remaining = hours % 24;
  if (remaining === 0) return fullDays;
  if (remaining < 8) return fullDays + 0.5;
  return fullDays + 1;
}

function DoiXeModal({ orderId, currentCt, order, onClose, onDone }: {
  orderId: number;
  currentCt: any;
  order: any;
  onClose: () => void;
  onDone: () => void;
}) {
  const { toast } = useToast();
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [selectedXeId, setSelectedXeId] = useState<number>(currentCt?.id_xe || 0);
  const [ngayThue, setNgayThue] = useState<string>(toVNInput(currentCt?.ngay_thue));
  const [ngayTra, setNgayTra] = useState<string>(toVNInput(currentCt?.ngay_tra));
  const [blockedRanges, setBlockedRanges] = useState<{ start: string; end: string }[]>([]);
  const [loadingVehicles, setLoadingVehicles] = useState(true);
  const [loadingBlocked, setLoadingBlocked] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [newVehicleAccessories, setNewVehicleAccessories] = useState<any[]>([]);
  const [selectedPhuKienIds, setSelectedPhuKienIds] = useState<number[]>([]);
  const isActiveLease = order?.trang_thai === "dang_thue";
  const isPastStart = !!ngayThue && fromVNInput(ngayThue) <= new Date();

  useEffect(() => {
    apiFetch(`${API}/xe/all?limit=200`)
      .then(r => r.json())
      .then(d => { setVehicles(d.data || []); setLoadingVehicles(false); })
      .catch(() => setLoadingVehicles(false));
  }, []);

  useEffect(() => {
    if (!selectedXeId) return;
    setLoadingBlocked(true);
    apiFetch(`${API}/donthue/xe/${selectedXeId}/lich-dat?exclude_don=${orderId}`)
      .then(r => r.json())
      .then(d => {
        const mapped = (d.blocked || []).map((r: any) => ({
          start: r.start_full || r.start,
          end: r.end_full || r.end,
        }));
        setBlockedRanges(mapped);
      })
      .catch(() => setBlockedRanges([]))
      .finally(() => setLoadingBlocked(false));
  }, [selectedXeId, orderId]);

  const vehicleChanged = selectedXeId !== currentCt?.id_xe;

  useEffect(() => {
    if (!vehicleChanged || !selectedXeId) {
      setNewVehicleAccessories([]);
      setSelectedPhuKienIds([]);
      return;
    }
    apiFetch(`${API}/phukien?id_xe=${selectedXeId}`)
      .then(r => r.json())
      .then(d => {
        const list = d.data || [];
        setNewVehicleAccessories(list);
        setSelectedPhuKienIds(list.map((pk: any) => pk.id_phukien));
      })
      .catch(() => { setNewVehicleAccessories([]); setSelectedPhuKienIds([]); });
  }, [selectedXeId, vehicleChanged]);

  const handleSubmit = async () => {
    if (!selectedXeId) { toast({ variant: "destructive", title: "Vui lòng chọn xe" }); return; }
    if (!ngayThue || !ngayTra) { toast({ variant: "destructive", title: "Vui lòng chọn ngày thuê và ngày trả" }); return; }
    if (isPastStart) { toast({ variant: "destructive", title: "Giờ nhận xe đã qua", description: "Vui lòng chọn thời gian nhận xe sau thời điểm hiện tại (giờ Việt Nam)." }); return; }
    if (fromVNInput(ngayThue) >= fromVNInput(ngayTra)) { toast({ variant: "destructive", title: "Ngày thuê phải trước ngày trả" }); return; }
    setSubmitting(true);
    try {
      const payload: Record<string, any> = {
        id_xe_moi: selectedXeId,
        ngay_thue: fromVNInput(ngayThue).toISOString(),
        ngay_tra: fromVNInput(ngayTra).toISOString(),
      };
      if (vehicleChanged) payload.phu_kien_ids = selectedPhuKienIds;
      const res = await apiFetch(`${API}/donthue/${orderId}/doi-xe`, "PUT", payload);
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Cập nhật thất bại");
      toast({ title: "Đã cập nhật thông tin đơn thuê" });
      onDone();
      onClose();
    } catch (err: any) {
      toast({ variant: "destructive", title: "Lỗi", description: err.message });
    } finally { setSubmitting(false); }
  };

  const STATUS_XE: Record<string, string> = { san_sang: "Sẵn sàng", da_dat: "Đã đặt", dang_thue: "Đang thuê", dang_bao_tri: "Đang bảo trì", ngung_hoat_dong: "Ngừng HĐ" };
  const selectedXe = vehicles.find(v => v.id_xe === selectedXeId);
  const oldXe = vehicles.find(v => v.id_xe === currentCt?.id_xe);
  const fmtM = (n: number) => n.toLocaleString("vi-VN") + "đ";

  const oldTotal = Number(order?.tong_gia_thue || 0);
  const origStart = currentCt?.ngay_thue ? new Date(currentCt.ngay_thue) : null;
  const origEnd = currentCt?.ngay_tra ? new Date(currentCt.ngay_tra) : null;
  const newStart = ngayThue ? fromVNInput(ngayThue) : origStart;
  const newEnd = ngayTra ? fromVNInput(ngayTra) : origEnd;
  const validTimes = newStart && newEnd && newStart < newEnd;

  type Breakdown =
    | { mode: "doi_xe"; daysOld: number; daysNew: number; oldRate: number; newRate: number; priceOld: number; priceNew: number; total: number }
    | { mode: "mo_rong"; oldTotal: number; extraDays: number; rate: number; extraPrice: number; total: number }
    | { mode: "sua_tong"; totalDays: number; rate: number; total: number }
    | null;

  const breakdown: Breakdown = (() => {
    if (!validTimes || !selectedXe) return null;
    const newRate = Number(selectedXe.gia_thue || 0);
    const oldRate = Number(oldXe?.gia_thue || newRate);
    const isExtension =
      !vehicleChanged &&
      origStart && newStart!.getTime() === origStart.getTime() &&
      origEnd && newEnd! > origEnd;

    if (vehicleChanged && ngayThue && origStart) {
      const daysOld = calcCharge(origStart, newStart!);
      const daysNew = calcCharge(newStart!, newEnd!);
      const priceOld = daysOld * oldRate;
      const priceNew = daysNew * newRate;
      return { mode: "doi_xe", daysOld, daysNew, oldRate, newRate, priceOld, priceNew, total: priceOld + priceNew };
    }
    if (isExtension && origEnd) {
      const extraDays = calcCharge(origEnd, newEnd!);
      const extraPrice = extraDays * newRate;
      return { mode: "mo_rong", oldTotal, extraDays, rate: newRate, extraPrice, total: oldTotal + extraPrice };
    }
    const totalDays = calcCharge(newStart!, newEnd!);
    return { mode: "sua_tong", totalDays, rate: newRate, total: totalDays * newRate };
  })();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-card rounded-2xl border border-border shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-border flex-shrink-0">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="w-5 h-5 text-primary" />
            <h3 className="font-semibold text-foreground">Đổi xe / Cập nhật thông tin</h3>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground p-1 rounded-lg hover:bg-muted"><X className="w-5 h-5" /></button>
        </div>

        <div className="overflow-y-auto flex-1 px-6 py-5 space-y-5">
          <div>
            <p className="text-xs font-medium text-muted-foreground mb-1.5 uppercase tracking-wide">Xe thuê</p>
            {loadingVehicles ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin" />Đang tải danh sách xe...</div>
            ) : (
              <select
                value={selectedXeId}
                onChange={e => setSelectedXeId(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
              >
                <option value="">— Chọn xe —</option>
                {vehicles.map(v => (
                  <option key={v.id_xe} value={v.id_xe}>
                    {v.ten_xe} ({v.bien_so}) — {STATUS_XE[v.trang_thai] || v.trang_thai}
                  </option>
                ))}
              </select>
            )}
          </div>

          <BookingCalendar
            key={selectedXeId}
            blocked={[
              ...blockedRanges,
              // Chỉ hiện lịch của đơn hiện tại khi KHÔNG đổi xe (bị exclude_don loại khỏi API)
              // Khi đổi sang xe khác, không block ngày của đơn cũ lên lịch xe mới
              ...(!vehicleChanged && currentCt?.ngay_thue && currentCt?.ngay_tra ? [{
                start: typeof currentCt.ngay_thue === "string" ? currentCt.ngay_thue : new Date(currentCt.ngay_thue).toISOString(),
                end: typeof currentCt.ngay_tra === "string" ? currentCt.ngay_tra : new Date(currentCt.ngay_tra).toISOString(),
              }] : []),
            ]}
            loading={loadingVehicles || loadingBlocked}
            selectedStart={ngayThue ? fromVNInput(ngayThue) : null}
            selectedEnd={ngayTra ? fromVNInput(ngayTra) : null}
            conflictStart={ngayThue ? fromVNInput(ngayThue) : null}
            conflictEnd={ngayTra ? fromVNInput(ngayTra) : null}
            compact
            onRangeSelect={(start, end) => {
              const existingStart = ngayThue ? fromVNInput(ngayThue) : null;
              const existingEnd = ngayTra ? fromVNInput(ngayTra) : null;
              const sameDayClick = isSameDay(start, end);
              const newStart = new Date(start);
              if (existingStart) newStart.setHours(existingStart.getHours(), existingStart.getMinutes(), 0, 0);
              const newEnd = new Date(end);
              if (existingEnd) newEnd.setHours(existingEnd.getHours(), existingEnd.getMinutes(), 0, 0);
              if (newStart >= newEnd) {
                if (sameDayClick) {
                  // Thuê cùng ngày: giữ nguyên ngày, đặt giờ trả = giờ thuê + 12h (mặc định)
                  newEnd.setTime(newStart.getTime());
                  newEnd.setHours(Math.min(newStart.getHours() + 12, 23), 0, 0, 0);
                } else {
                  // Khác ngày nhưng giờ bị lệch: cộng 1 ngày
                  newEnd.setDate(newEnd.getDate() + 1);
                }
              }
              setNgayThue(toVNInput(newStart));
              setNgayTra(toVNInput(newEnd));
            }}
          />

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-1.5 uppercase tracking-wide">Ngày thuê</p>
              <DateTimePicker24h value={ngayThue} onChange={setNgayThue} />
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-1.5 uppercase tracking-wide">Ngày trả</p>
              <DateTimePicker24h value={ngayTra} min={ngayThue} onChange={setNgayTra} />
            </div>
          </div>

          {isPastStart && (
            <div className="flex items-center gap-2 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-xl px-3 py-2.5 text-xs text-red-700 dark:text-red-400">
              <span className="font-semibold">⚠</span>
              <span>Giờ nhận xe đã qua. Vui lòng chọn thời gian sau thời điểm hiện tại (giờ Việt Nam).</span>
            </div>
          )}

          {ngayThue && ngayTra && fromVNInput(ngayThue) > new Date() && fromVNInput(ngayThue) >= fromVNInput(ngayTra) && (
            <div className="flex items-center gap-2 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-xl px-3 py-2.5 text-xs text-red-700 dark:text-red-400">
              <span className="font-semibold">⚠</span>
              <span>Ngày trả phải sau ngày thuê. Vui lòng chọn lại.</span>
            </div>
          )}

          {vehicleChanged && newVehicleAccessories.length > 0 && (
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-1.5 uppercase tracking-wide">
                Phụ kiện kèm theo xe mới
              </p>
              <div className="border border-border rounded-xl divide-y divide-border overflow-hidden">
                {newVehicleAccessories.map((pk: any) => {
                  const checked = selectedPhuKienIds.includes(pk.id_phukien);
                  return (
                    <label key={pk.id_phukien} className="flex items-center gap-3 px-4 py-2.5 bg-card hover:bg-muted/40 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        className="rounded accent-primary w-4 h-4 flex-shrink-0"
                        checked={checked}
                        onChange={() => {
                          setSelectedPhuKienIds(prev =>
                            checked ? prev.filter(id => id !== pk.id_phukien) : [...prev, pk.id_phukien]
                          );
                        }}
                      />
                      <span className="text-sm text-foreground flex-1">{pk.ten_phu_kien}</span>
                      {pk.gia > 0 && (
                        <span className="text-xs text-muted-foreground">{Number(pk.gia).toLocaleString("vi-VN")}đ</span>
                      )}
                    </label>
                  );
                })}
              </div>
              <p className="text-xs text-muted-foreground mt-1.5">
                Đã chọn {selectedPhuKienIds.length}/{newVehicleAccessories.length} phụ kiện
              </p>
            </div>
          )}

          {breakdown && (
            <div className="rounded-xl border border-border bg-secondary/20 p-4 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
                {breakdown.mode === "doi_xe" && "Tính giá đổi xe"}
                {breakdown.mode === "mo_rong" && "Tính giá gia hạn"}
                {breakdown.mode === "sua_tong" && "Tính giá mới"}
              </p>

              {breakdown.mode === "doi_xe" && (
                <>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Xe cũ ({breakdown.daysOld} ngày × {fmtM(breakdown.oldRate)}):</span>
                    <span className="font-medium">{fmtM(breakdown.priceOld)}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Xe mới ({breakdown.daysNew} ngày × {fmtM(breakdown.newRate)}):</span>
                    <span className="font-medium">{fmtM(breakdown.priceNew)}</span>
                  </div>
                </>
              )}

              {breakdown.mode === "mo_rong" && (
                <>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Giá hiện tại:</span>
                    <span className="font-medium">{fmtM(breakdown.oldTotal)}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Thêm ({breakdown.extraDays} ngày × {fmtM(breakdown.rate)}):</span>
                    <span className="font-medium text-green-600">+{fmtM(breakdown.extraPrice)}</span>
                  </div>
                </>
              )}

              {breakdown.mode === "sua_tong" && (
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">{breakdown.totalDays} ngày × {fmtM(breakdown.rate)}:</span>
                  <span className="font-medium">{fmtM(breakdown.total)}</span>
                </div>
              )}

              <div className="flex justify-between text-sm font-bold border-t border-border pt-2 mt-1">
                <span>Tổng tiền mới:</span>
                <span className="text-primary">{fmtM(breakdown.total)}</span>
              </div>
              {oldTotal > 0 && breakdown.total !== oldTotal && (
                <p className="text-xs text-muted-foreground text-right">
                  Cũ: {fmtM(oldTotal)} → {breakdown.total > oldTotal ? "+" : ""}{fmtM(breakdown.total - oldTotal)}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="flex gap-3 px-6 py-4 border-t border-border flex-shrink-0">
          <Button variant="outline" className="flex-1" onClick={onClose}>Hủy</Button>
          <Button className="flex-1 gap-1.5" onClick={handleSubmit} disabled={submitting || !selectedXeId || isPastStart || !!(ngayThue && ngayTra && fromVNInput(ngayThue) >= fromVNInput(ngayTra))}>
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            {submitting ? "Đang lưu…" : "Xác nhận thay đổi"}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ===== REVIEW SECTION =====
function StarRating({ value, onChange, readonly = false }: { value: number; onChange?: (v: number) => void; readonly?: boolean }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map(n => (
        <button
          key={n}
          type="button"
          disabled={readonly}
          onClick={() => onChange?.(n)}
          onMouseEnter={() => !readonly && setHover(n)}
          onMouseLeave={() => !readonly && setHover(0)}
          className={`transition-all ${readonly ? "cursor-default" : "cursor-pointer hover:scale-110"}`}
        >
          <Star
            className={`w-7 h-7 transition-colors ${
              n <= (hover || value)
                ? "fill-yellow-400 text-yellow-400"
                : "fill-transparent text-gray-300 dark:text-gray-600"
            }`}
          />
        </button>
      ))}
    </div>
  );
}

function ReviewSection({ orderId }: { orderId: number }) {
  const { toast } = useToast();
  const [review, setReview] = useState<any>(undefined); // undefined = loading, null = no review
  const [stars, setStars] = useState(5);
  const [content, setContent] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);

  const token = () => localStorage.getItem("token") || sessionStorage.getItem("token") || "";

  useEffect(() => {
    fetch(`${API}/danhgia/by-don/${orderId}`, {
      headers: { Authorization: `Bearer ${token()}` },
    })
      .then(r => r.json())
      .then(d => setReview(d))
      .catch(() => setReview(null));
  }, [orderId]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleSubmit = async () => {
    if (stars < 1) { toast({ variant: "destructive", title: "Vui lòng chọn số sao" }); return; }
    setSubmitting(true);
    try {
      let hinh_anh: string | null = null;
      if (imageFile) {
        const form = new FormData();
        form.append("file", imageFile);
        const upRes = await fetch(`${API}/upload/review-image`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token()}` },
          body: form,
        });
        if (upRes.ok) {
          const upData = await upRes.json();
          hinh_anh = upData.url;
        }
      }

      const res = await fetch(`${API}/danhgia`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
        body: JSON.stringify({ id_don: orderId, so_sao: stars, noi_dung: content || null, hinh_anh }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Gửi đánh giá thất bại");
      setReview(data);
      toast({ title: "Đã gửi đánh giá!", description: "Cảm ơn bạn đã đánh giá dịch vụ." });
    } catch (err: any) {
      toast({ variant: "destructive", title: "Lỗi", description: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  if (review === undefined) return null;

  const STAR_LABELS: Record<number, string> = { 1: "Rất tệ", 2: "Tệ", 3: "Bình thường", 4: "Tốt", 5: "Tuyệt vời" };

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3 bg-secondary/30 border-b border-border/60">
        <Star className="w-4 h-4 text-yellow-500" />
        <span className="text-sm font-semibold text-foreground">Đánh giá chuyến đi</span>
      </div>

      {review ? (
        /* ── Already reviewed ── */
        <div className="p-4 space-y-3">
          <div className="flex items-center gap-3">
            <StarRating value={review.so_sao} readonly />
            <span className="text-sm font-medium text-yellow-600">{STAR_LABELS[review.so_sao]}</span>
          </div>
          {review.noi_dung && (
            <p className="text-sm text-foreground bg-secondary/20 rounded-lg px-3 py-2.5 leading-relaxed">
              {review.noi_dung}
            </p>
          )}
          {review.hinh_anh && (
            <img
              src={review.hinh_anh}
              alt="Ảnh đánh giá"
              className="w-full max-h-52 object-cover rounded-lg border border-border"
            />
          )}
          {review.phan_hoi && (
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg px-3 py-2.5">
              <div className="flex items-center gap-1.5 mb-1">
                <MessageSquare className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span className="text-xs font-semibold text-blue-700 dark:text-blue-300">Phản hồi của cửa hàng</span>
              </div>
              <p className="text-sm text-blue-800 dark:text-blue-200">{review.phan_hoi}</p>
            </div>
          )}
          <p className="text-xs text-muted-foreground">
            {review.thoi_gian_tao ? `Đánh giá lúc ${new Date(review.thoi_gian_tao).toLocaleDateString("vi-VN")}` : ""}
          </p>
        </div>
      ) : (
        /* ── Review form ── */
        <div className="p-4 space-y-4">
          <div className="space-y-1.5">
            <p className="text-xs text-muted-foreground font-medium">Đánh giá của bạn</p>
            <div className="flex items-center gap-3">
              <StarRating value={stars} onChange={setStars} />
              {stars > 0 && <span className="text-sm text-muted-foreground">{STAR_LABELS[stars]}</span>}
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs text-muted-foreground font-medium">Nội dung (không bắt buộc)</p>
            <textarea
              value={content}
              onChange={e => setContent(e.target.value)}
              rows={3}
              placeholder="Chia sẻ trải nghiệm của bạn về chuyến đi..."
              className="w-full text-sm rounded-lg border border-input bg-background px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-primary/30 placeholder:text-muted-foreground"
            />
          </div>

          <div className="space-y-1.5">
            <p className="text-xs text-muted-foreground font-medium">Hình ảnh (không bắt buộc)</p>
            {imagePreview ? (
              <div className="relative">
                <img src={imagePreview} alt="preview" className="w-full max-h-40 object-cover rounded-lg border border-border" />
                <button
                  type="button"
                  onClick={() => { setImageFile(null); setImagePreview(""); }}
                  className="absolute top-2 right-2 bg-black/50 text-white rounded-full p-1 hover:bg-black/70 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <label className="flex items-center gap-2 cursor-pointer border border-dashed border-border rounded-lg px-4 py-3 hover:border-primary/50 hover:bg-primary/5 transition-colors">
                <ImagePlus className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Chọn ảnh từ thiết bị</span>
                <input type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
              </label>
            )}
          </div>

          <Button className="w-full gap-2" onClick={handleSubmit} disabled={submitting}>
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Star className="w-4 h-4" />}
            {submitting ? "Đang gửi…" : "Gửi đánh giá"}
          </Button>
        </div>
      )}
    </div>
  );
}

// ===== PHU LUC SIGN CARD =====
function PhuLucSignCard({ pl, orderId, onDone }: { pl: any; orderId: number; onDone: () => void }) {
  const [signing, setSigning] = useState(false);
  const { toast } = useToast();

  const handleSign = async () => {
    setSigning(true);
    try {
      const res = await apiFetch(`${API}/phuluc/${pl.id_phuluc}/ky`, "POST", {});
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Ký phụ lục thất bại");
      toast({ title: "Ký phụ lục thành công!", description: "Phụ lục đã được ghi nhận." });
      onDone();
    } catch (err: any) {
      toast({ variant: "destructive", title: "Lỗi", description: err.message });
    } finally {
      setSigning(false);
    }
  };

  const fmtPL = (id: number) => "PL" + String(id).padStart(5, "0");
  return (
    <div className="rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/20 p-4 space-y-3">
      <div className="flex items-center gap-2">
        <FileSignature className="w-4 h-4 text-blue-600 dark:text-blue-400" />
        <p className="text-sm font-medium text-blue-800 dark:text-blue-300">Phụ lục hợp đồng chờ ký — {fmtPL(pl.id_phuluc)}</p>
      </div>
      <div className="text-sm text-muted-foreground space-y-1">
        {pl.ten_xe && <p>Xe: <span className="font-medium text-foreground">{pl.ten_xe} ({pl.bien_so})</span></p>}
        {pl.thoi_gian_thue_moi && <p>Ngày trả mới: <span className="font-medium text-foreground">{formatDateTime(pl.thoi_gian_thue_moi)}</span></p>}
        {pl.tien_phat_sinh > 0 && <p>Phí phát sinh: <span className="font-semibold text-blue-700 dark:text-blue-300">{fmtMoney(pl.tien_phat_sinh)}</span></p>}
      </div>
      <Button size="sm" className="w-full gap-2 bg-blue-600 hover:bg-blue-700 text-white" onClick={handleSign} disabled={signing}>
        {signing ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileSignature className="w-4 h-4" />}
        Ký xác nhận phụ lục
      </Button>
    </div>
  );
}

// ===== CUSTOMER ORDER VIEW =====
function CustomerOrderView({ o, onCancel, onRefresh }: { o: any; onCancel: () => void; onRefresh: () => void }) {
  const [showSignModal, setShowSignModal] = useState(false);
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [showThanhToanThem, setShowThanhToanThem] = useState(false);
  const [showGiaHan, setShowGiaHan] = useState(false);
  const [activeCustomerTab, setActiveCustomerTab] = useState<"thong_tin" | "thong_tin_khach" | "lich_su" | "hop_dong">("thong_tin");

  const ct = o.chi_tiet?.[0];
  const hopDong = o.hop_dong;

  // Local state for immediate UI update — synced from server data
  const [contractStatus, setContractStatus] = useState<string>(hopDong?.trang_thai || "");

  // Flash message: only show once right after deposit, not on every reload
  const FLASH_KEY = `deposit_success_${o.id_don}`;
  const [showDepositFlash, setShowDepositFlash] = useState(false);

  // Keep local state in sync when server data changes
  useEffect(() => {
    if (hopDong?.trang_thai) setContractStatus(hopDong.trang_thai);
  }, [hopDong?.trang_thai]);

  // Check localStorage flash flag on mount (handles page refresh edge case)
  useEffect(() => {
    if (localStorage.getItem(FLASH_KEY)) {
      setShowDepositFlash(true);
      localStorage.removeItem(FLASH_KEY);
    }
  }, []);

  const handleSigned = () => {
    setContractStatus("da_ky");
    onRefresh();
  };

  const handleDeposited = () => {
    localStorage.setItem(FLASH_KEY, "true");
    setShowDepositFlash(true);
    localStorage.removeItem(FLASH_KEY);
    setContractStatus("da_ky");
    onRefresh();
  };

  // Derived UI flags
  // depositDone = order has progressed past deposit step (cho_nhan_xe or beyond)
  const depositDone =
    o.trang_thai === "cho_nhan_xe" ||
    o.trang_thai === "dang_thue"   ||
    o.trang_thai === "hoan_tat"    ||
    o.trang_thai === "hoan_thanh";
  const showSignBtn    = o.trang_thai === "cho_ky_hop_dong" && contractStatus === "chua_ky" && !depositDone;
  // Show deposit button when contract is signed but deposit not yet done
  const showDepositBtn = contractStatus === "da_ky" && !depositDone;
  // Additional payment invoice pending from settlement
  const pendingThanhToanHD = (o.hoa_don || []).find(
    (hd: any) => hd.loai === "thanh_toan" && hd.trang_thai === "cho_thanh_toan"
  ) ?? null;

  const hasDriverInfo = (o.chi_tiet || []).some((c: any) => c.nguoi_lai);

  const CUSTOMER_TABS = [
    { id: "thong_tin" as const, label: "Thông tin đơn", icon: ClipboardList },
    ...(hasDriverInfo ? [{ id: "thong_tin_khach" as const, label: "Thông tin khách", icon: Users }] : []),
    ...(hopDong ? [{ id: "hop_dong" as const, label: "Hợp đồng", icon: FileSignature }] : []),
    { id: "lich_su" as const, label: "Lịch sử thay đổi", icon: History },
  ];

  return (
    <div>
      {/* Customer tabs */}
      <div className="flex border-b border-border overflow-x-auto">
        {CUSTOMER_TABS.map(tab => (
          <button key={tab.id} onClick={() => setActiveCustomerTab(tab.id)}
            className={`flex items-center gap-1.5 px-5 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap flex-shrink-0 ${
              activeCustomerTab === tab.id
                ? "border-primary text-primary bg-primary/5"
                : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/30"
            }`}>
            <tab.icon className="w-3.5 h-3.5" />{tab.label}
          </button>
        ))}
      </div>

      {activeCustomerTab === "lich_su" && (
        <div className="p-6">
          <KhachHangLichSuTab orderId={o.id_don} />
        </div>
      )}

      {activeCustomerTab === "thong_tin_khach" && (
        <ThongTinKhachTab o={o} onRefresh={onRefresh} />
      )}

      {activeCustomerTab === "hop_dong" && hopDong && (
        <div className="p-6">
          <div className="max-w-2xl mx-auto bg-card border border-border rounded-2xl overflow-hidden shadow-sm relative">
            {hopDong.trang_thai === "da_ky" && (
              <div className="absolute top-10 right-[-36px] rotate-45 bg-emerald-500 text-white font-bold py-1 px-12 text-xs z-10 select-none">
                ĐÃ KÝ ĐIỆN TỬ
              </div>
            )}
            {/* Header */}
            <div className="bg-secondary/30 border-b border-border px-6 py-5 text-center">
              <h2 className="text-xl font-display font-bold mb-1">Hợp Đồng Thuê Xe Máy</h2>
              <p className="text-sm text-muted-foreground">
                Số: {"HDD" + String(hopDong.id_hopdong).padStart(5, "0")}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Ngày lập: {formatDate(hopDong.ngay_tao)}
              </p>
            </div>

            <div className="px-6 py-5 space-y-5 text-sm">
              {/* Vehicle & Dates */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-secondary/20 rounded-xl p-3 space-y-1">
                  <p className="text-xs text-muted-foreground font-medium flex items-center gap-1"><Bike className="w-3 h-3" /> Xe thuê</p>
                  <p className="font-semibold">{hopDong.ten_xe || ct?.xe?.ten_xe || "—"}</p>
                  <p className="text-xs text-muted-foreground">{hopDong.bien_so || ct?.xe?.bien_so || "—"}</p>
                </div>
                <div className="bg-secondary/20 rounded-xl p-3 space-y-1">
                  <p className="text-xs text-muted-foreground font-medium flex items-center gap-1"><User className="w-3 h-3" /> Bên thuê</p>
                  <p className="font-semibold">{o.khach_hang?.ten || "—"}</p>
                  <p className="text-xs text-muted-foreground">{o.khach_hang?.sdt || "—"}</p>
                </div>
                <div className="bg-secondary/20 rounded-xl p-3 space-y-1 col-span-2">
                  <p className="text-xs text-muted-foreground font-medium flex items-center gap-1"><Calendar className="w-3 h-3" /> Thời gian thuê</p>
                  <p className="font-medium">{formatDateTime(hopDong.ngay_thue)} → {formatDateTime(hopDong.ngay_tra)}</p>
                </div>
              </div>

              {/* Terms */}
              <div className="border border-border rounded-xl p-4 space-y-2 text-foreground/80 leading-relaxed">
                <p className="font-semibold text-foreground text-sm mb-2">Điều khoản hợp đồng</p>
                <p>Điều khoản 1: Bên thuê có trách nhiệm bảo quản xe trong tình trạng nguyên vẹn.</p>
                <p>Điều khoản 2: Bên thuê thanh toán đầy đủ chi phí theo thỏa thuận.</p>
                <p>Điều khoản 3: Hợp đồng có giá trị pháp lý tương đương bản giấy khi được ký điện tử qua hệ thống.</p>
              </div>

              {/* Money */}
              <div className="bg-secondary/20 rounded-xl p-4 space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tổng tiền thuê</span>
                  <span className="font-semibold">{fmtMoney(Number(hopDong.tong_tien_du_kien || hopDong.tong_tien || 0))}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tiền cọc</span>
                  <span className="font-semibold text-orange-600">{fmtMoney(Number(hopDong.tien_coc || 0))}</span>
                </div>
              </div>

              {/* Sign status */}
              {hopDong.trang_thai === "da_ky" ? (
                <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-800 rounded-xl p-4 text-center">
                  <CheckCircle className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                  <p className="font-semibold text-emerald-700 dark:text-emerald-400">Hợp đồng đã có hiệu lực</p>
                  <p className="text-xs text-emerald-600/80 dark:text-emerald-500/80 mt-1">
                    Ký xác thực điện tử qua hệ thống
                  </p>
                </div>
              ) : (
                <div className="bg-yellow-50 dark:bg-yellow-950/30 border border-yellow-100 dark:border-yellow-800 rounded-xl p-4 text-center">
                  <Clock className="w-7 h-7 text-yellow-500 mx-auto mb-2" />
                  <p className="font-semibold text-yellow-700 dark:text-yellow-400">Chưa ký hợp đồng</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeCustomerTab === "thong_tin" && (
      <div className="p-5 space-y-4">

      {/* Per-vehicle: photo left + dates/locations right */}
      {(o.chi_tiet || []).map((chiTiet: any, idx: number) => {
        const xe = chiTiet.xe;
        const imgSrc = xe?.hinh_anh?.[0]
          || "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=600&q=75&fm=webp&auto=format";
        return (
          <div key={chiTiet.id_chitiet || idx} className="flex gap-3 items-stretch">
            {/* Left: bike card */}
            <div className="rounded-2xl border border-border bg-card p-4 flex flex-col items-center gap-3 flex-shrink-0" style={{ width: "42%" }}>
              {(o.chi_tiet || []).length > 1 && (
                <p className="text-[10px] text-muted-foreground font-medium self-start">Xe #{idx + 1}</p>
              )}
              <div className="w-full rounded-xl overflow-hidden bg-muted" style={{ aspectRatio: "4/3" }}>
                <img src={imgSrc} alt={xe?.ten_xe || "Xe"} className="w-full h-full object-contain" />
              </div>
              <div className="text-center space-y-0.5">
                <p className="font-bold text-sm text-foreground leading-tight">{xe?.ten_xe || "—"}</p>
                <p className="text-xs text-muted-foreground">{xe?.bien_so || "—"}</p>
                <p className="text-sm font-bold text-primary pt-1">
                  {fmtMoney(Number(chiTiet.gia_thue || xe?.gia_thue || 0))}
                  <span className="font-normal text-muted-foreground text-xs">/ngày</span>
                </p>
              </div>
            </div>

            {/* Right: dates + locations stacked, fill full height */}
            <div className="flex-1 min-w-0 flex flex-col gap-3">
              <div className="flex-1 rounded-2xl border border-border bg-card px-4 py-3.5 flex flex-col justify-center space-y-2.5">
                <div className="flex justify-between items-center gap-2">
                  <span className="text-sm text-muted-foreground flex-shrink-0">Ngày nhận:</span>
                  <span className="text-sm font-medium text-foreground text-right">{formatDateTime(chiTiet.ngay_thue)}</span>
                </div>
                <div className="flex justify-between items-center gap-2">
                  <span className="text-sm text-muted-foreground flex-shrink-0">Ngày trả:</span>
                  <span className="text-sm font-medium text-foreground text-right">{formatDateTime(chiTiet.ngay_tra)}</span>
                </div>
              </div>
              <div className="flex-1 rounded-2xl border border-border bg-card px-4 py-3.5 flex flex-col justify-center space-y-2.5">
                <div className="flex justify-between items-start gap-2">
                  <span className="text-sm text-muted-foreground flex-shrink-0">Nơi nhận:</span>
                  <span className="text-sm font-medium text-foreground text-right leading-snug">{chiTiet.noi_nhan_xe || "—"}</span>
                </div>
                <div className="flex justify-between items-start gap-2">
                  <span className="text-sm text-muted-foreground flex-shrink-0">Nơi trả:</span>
                  <span className="text-sm font-medium text-foreground text-right leading-snug">{chiTiet.noi_tra_xe || "—"}</span>
                </div>
              </div>
              {chiTiet.phu_kien?.length > 0 && (
                <div className="rounded-2xl border border-border bg-card px-4 py-3.5">
                  <p className="text-xs text-muted-foreground mb-2 font-medium">Phụ kiện kèm theo</p>
                  <div className="space-y-1">
                    {chiTiet.phu_kien.map((pk: any) => (
                      <div key={pk.id_phukien} className="flex items-center gap-1.5">
                        <div className="w-1 h-1 rounded-full bg-muted-foreground/50 flex-shrink-0" />
                        <span className="text-xs text-foreground">{pk.ten_phu_kien}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })}

      {/* Pricing — all inside one card */}
      <div className="rounded-2xl border border-border bg-card px-4 py-3 space-y-3">
        <div className="flex justify-between items-center text-sm">
          <span className="text-muted-foreground">Giá thuê</span>
          <span className="font-bold text-foreground">{fmtMoney(Number(o.tong_gia_thue || 0))}</span>
        </div>
        <div className="flex justify-between items-center text-sm">
          <span className="text-muted-foreground">Tiền cọc</span>
          <span className="font-bold text-foreground">{fmtMoney(Number(o.tien_coc || 0))}</span>
        </div>
        <div className="border-t border-border" />
        <div className="flex justify-between items-center">
          <span className="text-sm text-foreground">Tổng tiền thuê</span>
          <span className="font-bold text-primary text-base">{fmtMoney(Number(o.tong_gia_thue || 0) + Number(o.tien_coc || 0))}</span>
        </div>
      </div>

      {/* Status-based actions */}
      {o.trang_thai === "cho_xac_nhan" && o.trang_thai !== "cho_nhan_xe" && (
        <button onClick={onCancel}
          disabled={hopDong?.trang_thai === "da_ky"}
          className="w-full py-2.5 rounded-xl border border-destructive/40 text-destructive text-sm font-medium hover:bg-destructive/5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
          Hủy đơn thuê
        </button>
      )}

      {showSignBtn && (
        <div className="rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/20 p-4 space-y-3">
          <div className="flex items-center gap-2">
            <FileSignature className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <p className="text-sm font-medium text-blue-800 dark:text-blue-300">Hợp đồng chờ ký</p>
          </div>
          <p className="text-xs text-blue-700/70 dark:text-blue-400/70">Vui lòng ký hợp đồng để tiến hành đặt cọc và nhận xe.</p>
          {o.han_ky_hop_dong && (
            <p className="text-xs text-amber-600 dark:text-amber-400 font-medium">
              ⏳ Hạn ký:{" "}
              {new Date(o.han_ky_hop_dong).toLocaleString("vi-VN", {
                day: "2-digit", month: "2-digit", year: "numeric",
                hour: "2-digit", minute: "2-digit",
              })}
              {" "}— nếu quá hạn đơn sẽ tự động bị hủy.
            </p>
          )}
          <Button className="w-full gap-2" onClick={() => setShowSignModal(true)}>
            <PenLine className="w-4 h-4" />Ký hợp đồng
          </Button>
          <button
            onClick={onCancel}
            className="w-full py-2 rounded-lg border border-destructive/40 text-destructive text-sm font-medium hover:bg-destructive/5 transition-colors"
          >
            Hủy đơn thuê
          </button>
        </div>
      )}

      {showDepositBtn && (
        <div className="rounded-xl border border-orange-200 dark:border-orange-800 bg-orange-50 dark:bg-orange-900/20 p-4 space-y-3">
          <div className="flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-orange-600 dark:text-orange-400" />
            <p className="text-sm font-medium text-orange-800 dark:text-orange-300">Hợp đồng đã ký — Thanh toán đơn thuê</p>
          </div>
          <p className="text-sm text-muted-foreground">
            Số tiền thanh toán: <span className="font-bold text-foreground">{fmtMoney(Number(o.tong_tien_thue || o.tien_coc || 0))}</span>
          </p>
          <Button className="w-full gap-2 bg-amber-600 hover:bg-amber-700 text-white" onClick={() => setShowDepositModal(true)}>
            <CreditCard className="w-4 h-4" />Thanh toán ngay
          </Button>
        </div>
      )}

      {showDepositFlash && (
        <div className="rounded-xl border border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/20 p-4 flex items-center gap-3">
          <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0" />
          <div>
            <p className="text-sm font-medium text-green-800 dark:text-green-300">Thanh toán đơn thuê thành công</p>
            <p className="text-xs text-green-700/70 dark:text-green-400/70">Đơn thuê đã được xác nhận, vui lòng đến nhận xe.</p>
          </div>
        </div>
      )}

      {o.trang_thai === "dang_thue" && (
        <button
          onClick={() => setShowGiaHan(true)}
          className="w-full py-4 rounded-2xl border border-border bg-card text-foreground text-base font-medium hover:bg-secondary/20 active:bg-secondary/40 transition-colors mt-2"
        >
          Gia hạn thuê xe
        </button>
      )}

      {/* Phụ lục chờ ký */}
      {(o.phu_luc || []).filter((pl: any) => pl.trang_thai === "chua_ky").map((pl: any) => (
        <PhuLucSignCard key={pl.id_phuluc} pl={pl} orderId={o.id_don} onDone={onRefresh} />
      ))}

      {o.trang_thai === "hoan_tat" && (
        <div className="rounded-xl border border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/20 p-4 flex items-center gap-3">
          <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0" />
          <p className="text-sm font-medium text-green-800 dark:text-green-300">Đơn thuê đã hoàn tất. Cảm ơn bạn đã sử dụng dịch vụ!</p>
        </div>
      )}

      {o.trang_thai === "hoan_tat" && (
        <ReviewSection orderId={o.id_don} />
      )}

      {/* Thanh toán thêm — chỉ hiện sau khi đã đặt cọc xong (hóa đơn phát sinh từ quyết toán) */}
      {pendingThanhToanHD && depositDone && (
        <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20 p-4 space-y-3">
          <div className="flex items-center gap-3">
            <CreditCard className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-amber-800 dark:text-amber-300">Có khoản thanh toán chờ xử lý</p>
              <p className="text-xs text-amber-700/80 dark:text-amber-400/80">
                Số tiền: <span className="font-semibold">{fmtMoney(Number(pendingThanhToanHD.tong_tien || 0))}</span>
              </p>
            </div>
          </div>
          <Button
            className="w-full gap-2 bg-amber-600 hover:bg-amber-700 text-white"
            onClick={() => setShowThanhToanThem(true)}
          >
            <CreditCard className="w-4 h-4" />Thanh toán thêm
          </Button>
        </div>
      )}

      {/* Modals */}
      {showSignModal && hopDong && (
        <KyHopDongModal o={o} hopDong={hopDong} onClose={() => setShowSignModal(false)} onDone={handleSigned} />
      )}
      {showDepositModal && hopDong && (
        <DatCocModal o={o} hopDong={hopDong} onClose={() => setShowDepositModal(false)} onDone={handleDeposited} />
      )}
      {showThanhToanThem && pendingThanhToanHD && (
        <ThanhToanThemModal
          hoadon={pendingThanhToanHD}
          idDon={o.id_don}
          onClose={() => setShowThanhToanThem(false)}
          onDone={() => { setShowThanhToanThem(false); onRefresh(); }}
        />
      )}
      {showGiaHan && ct && (
        <GiaHanModal
          orderId={o.id_don}
          currentCt={ct}
          order={o}
          onClose={() => setShowGiaHan(false)}
          onDone={() => onRefresh()}
        />
      )}
      </div>
      )}
    </div>
  );
}

// ===== THONG TIN KHACH TAB (customer view - driver info + documents) =====
const LOAI_GT_LABEL: Record<string, string> = {
  cccd_truoc: "CCCD mặt trước", cccd_sau: "CCCD mặt sau",
  ho_chieu: "Hộ chiếu", bang_lai: "Bằng lái xe", khac: "Giấy tờ khác",
};
const GT_STATUS_COLOR: Record<string, string> = {
  cho_duyet: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  hop_le: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  khong_hop_le: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
};
const GT_STATUS_LABEL: Record<string, string> = {
  cho_duyet: "Chờ duyệt", hop_le: "Hợp lệ", khong_hop_le: "Không hợp lệ",
};

const LOAI_GT_ICON: Record<string, typeof IdCard> = {
  cccd_truoc: IdCard,
  cccd_sau: IdCard,
  ho_chieu: FileText,
  bang_lai: FileText,
  khac: FileText,
};

function ThongTinKhachTab({ o, onRefresh }: { o: any; onRefresh: () => void }) {
  const [uploading, setUploading] = useState<Record<string, boolean>>({});
  const [previewImg, setPreviewImg] = useState<string | null>(null);
  const { toast } = useToast();
  const { isStaff, isAdmin } = useAuth();
  const isStaffOrAdmin = isStaff || isAdmin;

  const chiTietList: any[] = o.chi_tiet || [];
  const drivers = chiTietList.filter((ct: any) => ct.nguoi_lai);

  const uploadGiayTo = async (file: File, loai: string, id_nguoilai: number) => {
    const key = `${id_nguoilai}_${loai}`;
    setUploading(prev => ({ ...prev, [key]: true }));
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("loai_giay_to", loai);
      fd.append("id_nguoilai", String(id_nguoilai));
      const res = await fetch(`${API}/upload/giayto`, { method: "POST", body: fd });
      if (!res.ok) throw new Error("Tải lên thất bại");
      toast({ title: "Tải lên thành công", description: "Giấy tờ đang chờ admin duyệt" });
      onRefresh();
    } catch (err: any) {
      toast({ variant: "destructive", title: "Lỗi", description: err.message });
    } finally {
      setUploading(prev => ({ ...prev, [key]: false }));
    }
  };

  if (drivers.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
        <div className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center mb-4">
          <Users className="w-8 h-8 opacity-40" />
        </div>
        <p className="text-sm font-medium">Chưa có thông tin người lái</p>
        <p className="text-xs mt-1 opacity-60">Thông tin sẽ hiển thị sau khi được điền đầy đủ</p>
      </div>
    );
  }

  return (
    <div className="p-5 space-y-5">
      {previewImg && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewImg(null)}
        >
          <div className="relative max-w-2xl w-full">
            <button
              onClick={() => setPreviewImg(null)}
              className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-white text-black flex items-center justify-center shadow-lg z-10"
            >
              <X className="w-4 h-4" />
            </button>
            <img src={previewImg} alt="Xem giấy tờ" className="w-full rounded-2xl shadow-2xl object-contain max-h-[80vh]" />
          </div>
        </div>
      )}

      {drivers.map((ct: any, idx: number) => {
        const nl = ct.nguoi_lai;
        const giayToAll: any[] = ct.giay_to || [];

        // Nhóm theo loại, sắp xếp mới nhất (id lớn nhất) trước
        const grouped = Object.values(
          giayToAll.reduce((acc: Record<string, any[]>, g: any) => {
            if (!acc[g.loai_giay_to]) acc[g.loai_giay_to] = [];
            acc[g.loai_giay_to].push(g);
            return acc;
          }, {})
        ).map((group: any[]) => group.sort((a, b) => b.id_giayto - a.id_giayto));

        // Trạng thái tổng dựa trên record mới nhất của mỗi loại
        const latestPerType = grouped.map(g => g[0]);
        const allApproved = latestPerType.length > 0 && latestPerType.every(g => g.trang_thai === "hop_le");
        const hasRejected = latestPerType.some(g => g.trang_thai === "khong_hop_le");

        const initials = nl.ten?.split(" ").slice(-2).map((w: string) => w[0]).join("").toUpperCase() || "?";

        return (
          <div key={ct.id_chitiet || idx} className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
            {/* Driver header */}
            <div className="relative bg-gradient-to-r from-primary/10 via-primary/5 to-transparent px-5 py-4 flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-primary/20 border-2 border-primary/30 flex items-center justify-center flex-shrink-0 text-primary font-bold text-sm shadow-sm">
                {initials}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-semibold text-foreground text-base leading-tight">{nl.ten}</p>
                  {isStaffOrAdmin && (
                    <Link
                      href={`/admin/nguoi-lai?id=${nl.id_nguoilai}`}
                      className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-colors font-medium flex-shrink-0"
                    >
                      <User className="w-2.5 h-2.5" />Người lái
                    </Link>
                  )}
                </div>
                {nl.sdt && (
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <Phone className="w-3 h-3 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">{nl.sdt}</span>
                  </div>
                )}
              </div>
              <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                {ct.xe && (
                  <div className="flex items-center gap-1.5 bg-secondary/60 rounded-full px-3 py-1">
                    <Bike className="w-3 h-3 text-muted-foreground" />
                    <span className="text-xs font-medium text-muted-foreground">{ct.xe.ten_xe}</span>
                  </div>
                )}
                {allApproved && (
                  <div className="flex items-center gap-1 text-xs text-green-600 dark:text-green-400 font-medium">
                    <CheckCircle className="w-3.5 h-3.5" />Đã xác minh
                  </div>
                )}
                {hasRejected && (
                  <div className="flex items-center gap-1 text-xs text-destructive font-medium">
                    <AlertCircle className="w-3.5 h-3.5" />Cần bổ sung
                  </div>
                )}
              </div>
            </div>

            {/* Documents section */}
            <div className="p-4">
              <div className="flex items-center gap-2 mb-3">
                <IdCard className="w-3.5 h-3.5 text-muted-foreground" />
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Giấy tờ tùy thân</p>
                {grouped.length > 0 && (
                  <span className="ml-auto text-xs text-muted-foreground">{grouped.length} loại</span>
                )}
              </div>

              {grouped.length === 0 ? (
                <div className="flex items-center gap-3 py-4 px-3 rounded-xl bg-muted/30 border border-dashed border-border">
                  <FileX className="w-5 h-5 text-muted-foreground/50 flex-shrink-0" />
                  <div>
                    <p className="text-sm text-muted-foreground font-medium">Chưa có giấy tờ nào</p>
                    <p className="text-xs text-muted-foreground/60 mt-0.5">Vui lòng liên hệ nhân viên để bổ sung</p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {grouped.map((group: any[]) => {
                    const gt = group[0]; // Record mới nhất
                    const history = group.slice(1); // Các phiên bản cũ hơn
                    const isRejected = gt.trang_thai === "khong_hop_le";
                    const isApproved = gt.trang_thai === "hop_le";
                    const isPending = gt.trang_thai === "cho_duyet";
                    const uploadKey = `${nl.id_nguoilai}_${gt.loai_giay_to}`;
                    const DocIcon = LOAI_GT_ICON[gt.loai_giay_to] || FileText;
                    const hasImage = gt.file_anh && /\.(jpg|jpeg|png|gif|webp)$/i.test(gt.file_anh);

                    return (
                      <div
                        key={gt.id_giayto}
                        className={`rounded-xl border overflow-hidden transition-all ${
                          isRejected
                            ? "border-destructive/40 bg-destructive/5"
                            : isApproved
                            ? "border-green-200 dark:border-green-800 bg-green-50/50 dark:bg-green-900/10"
                            : "border-border bg-card"
                        }`}
                      >
                        {/* Card header */}
                        <div className="flex items-center gap-2.5 px-3 py-2.5 border-b border-inherit">
                          <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${
                            isRejected ? "bg-destructive/10 text-destructive"
                            : isApproved ? "bg-green-100 dark:bg-green-900/40 text-green-600 dark:text-green-400"
                            : "bg-primary/10 text-primary"
                          }`}>
                            <DocIcon className="w-3.5 h-3.5" />
                          </div>
                          <span className="text-xs font-semibold text-foreground flex-1 min-w-0 truncate">
                            {LOAI_GT_LABEL[gt.loai_giay_to] || gt.loai_giay_to}
                          </span>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold flex-shrink-0 ${GT_STATUS_COLOR[gt.trang_thai] || "bg-muted text-muted-foreground"}`}>
                            {GT_STATUS_LABEL[gt.trang_thai] || gt.trang_thai}
                          </span>
                        </div>

                        {/* Image preview — ảnh mới nhất */}
                        {hasImage ? (
                          <button
                            type="button"
                            onClick={() => setPreviewImg(gt.file_anh)}
                            className="block w-full group relative overflow-hidden bg-muted/20"
                          >
                            <img src={gt.file_anh} alt="Giấy tờ" className="w-full h-36 object-contain group-hover:scale-105 transition-transform duration-200" />
                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                              <Eye className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition-opacity drop-shadow-md" />
                            </div>
                          </button>
                        ) : (
                          <div className="h-20 flex items-center justify-center bg-muted/20">
                            <div className="text-center">
                              <ImagePlus className="w-6 h-6 text-muted-foreground/40 mx-auto mb-1" />
                              <p className="text-[10px] text-muted-foreground/50">Chưa có ảnh</p>
                            </div>
                          </div>
                        )}

                        {/* Status footer */}
                        <div className="px-3 py-2.5">
                          {isApproved && (
                            <div className="flex items-center gap-1.5 text-xs text-green-600 dark:text-green-400 font-medium">
                              <FileCheck className="w-3.5 h-3.5" /><span>Đã xác minh và hợp lệ</span>
                            </div>
                          )}
                          {isPending && (
                            <div className="flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400">
                              <Clock className="w-3.5 h-3.5" /><span>Đang chờ admin xem xét</span>
                            </div>
                          )}
                          {isRejected && (
                            <div className="space-y-2">
                              {gt.ghi_chu && (
                                <div className="flex items-start gap-1.5 text-xs text-destructive bg-destructive/10 rounded-lg p-2">
                                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                                  <span className="leading-relaxed">{gt.ghi_chu}</span>
                                </div>
                              )}
                              <label className={`flex items-center justify-center gap-2 w-full py-2 rounded-lg border-2 border-dashed text-xs font-semibold cursor-pointer transition-colors ${
                                uploading[uploadKey]
                                  ? "border-muted text-muted-foreground opacity-60 cursor-not-allowed"
                                  : "border-primary/50 text-primary hover:bg-primary/5 hover:border-primary"
                              }`}>
                                {uploading[uploadKey] ? (
                                  <><Loader2 className="w-3.5 h-3.5 animate-spin" />Đang tải lên…</>
                                ) : (
                                  <><Upload className="w-3.5 h-3.5" />Tải giấy tờ mới</>
                                )}
                                <input type="file" accept="image/*" className="hidden"
                                  disabled={uploading[uploadKey]}
                                  onChange={e => {
                                    const file = e.target.files?.[0];
                                    if (file) uploadGiayTo(file, gt.loai_giay_to, nl.id_nguoilai);
                                    e.target.value = "";
                                  }} />
                              </label>
                            </div>
                          )}
                        </div>

                        {/* Lịch sử các phiên bản cũ */}
                        {history.length > 0 && (
                          <div className="border-t border-border/50 bg-muted/20 px-3 py-2 space-y-1.5">
                            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1">
                              <History className="w-3 h-3" />Phiên bản trước ({history.length})
                            </p>
                            {history.map((old: any) => (
                              <div key={old.id_giayto} className="flex items-center gap-2">
                                {old.file_anh && /\.(jpg|jpeg|png|gif|webp)$/i.test(old.file_anh) ? (
                                  <button type="button" onClick={() => setPreviewImg(old.file_anh)} className="w-8 h-8 rounded border border-border overflow-hidden bg-muted flex-shrink-0 hover:opacity-80 transition-opacity">
                                    <img src={old.file_anh} alt="" className="w-full h-full object-cover" />
                                  </button>
                                ) : (
                                  <div className="w-8 h-8 rounded border border-border bg-muted flex-shrink-0 flex items-center justify-center">
                                    <FileText className="w-3.5 h-3.5 text-muted-foreground/50" />
                                  </div>
                                )}
                                <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${GT_STATUS_COLOR[old.trang_thai] || "bg-muted text-muted-foreground"}`}>
                                  {GT_STATUS_LABEL[old.trang_thai] || old.trang_thai}
                                </span>
                                {old.ghi_chu && (
                                  <span className="text-[10px] text-muted-foreground truncate flex-1" title={old.ghi_chu}>{old.ghi_chu}</span>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── Extend rental modal (customer-facing) ─────────────────────────────────────
function GiaHanModal({ orderId, currentCt, order, onClose, onDone }: {
  orderId: number;
  currentCt: any;
  order: any;
  onClose: () => void;
  onDone: () => void;
}) {
  const { toast } = useToast();
  const [submitting, setSubmitting] = useState(false);

  const oldEnd = currentCt?.ngay_tra ? new Date(currentCt.ngay_tra) : null;
  const minDatetimeLocal = oldEnd
    ? toVNInput(new Date(oldEnd.getTime() + 60 * 60 * 1000))
    : "";

  const [ngayTraMoi, setNgayTraMoi] = useState<string>(minDatetimeLocal);

  const xeRate = Number(currentCt?.xe?.gia_thue || 0);
  const oldTotal = Number(order?.tong_gia_thue || 0);
  const fmtM = (n: number) => n.toLocaleString("vi-VN") + "đ";

  const newEnd = ngayTraMoi ? fromVNInput(ngayTraMoi) : null;
  const extraDays = oldEnd && newEnd && newEnd > oldEnd ? calcCharge(oldEnd, newEnd) : 0;
  const extraPrice = extraDays * xeRate;
  const newTotal = oldTotal + extraPrice;

  const handleSubmit = async () => {
    if (!ngayTraMoi) { toast({ variant: "destructive", title: "Vui lòng chọn ngày trả mới" }); return; }
    if (!newEnd || !oldEnd || newEnd <= oldEnd) {
      toast({ variant: "destructive", title: "Ngày trả mới phải sau ngày trả hiện tại" }); return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch(`${API}/donthue/${orderId}/gia-han`, "PUT", { ngay_tra_moi: fromVNInput(ngayTraMoi).toISOString() });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Gia hạn thất bại");
      toast({ title: "Gia hạn thành công!", description: `Ngày trả mới: ${fromVNInput(ngayTraMoi).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour12: false })}` });
      onDone();
      onClose();
    } catch (err: any) {
      toast({ variant: "destructive", title: "Lỗi", description: err.message });
    } finally { setSubmitting(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-card rounded-2xl border border-border shadow-2xl w-full max-w-md" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div className="flex items-center gap-2">
            <CalendarClock className="w-5 h-5 text-primary" />
            <h3 className="font-semibold text-foreground">Gia hạn thuê xe</h3>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground p-1 rounded-lg hover:bg-muted">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-5">
          <div className="bg-secondary/30 rounded-xl p-3 space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Ngày trả hiện tại:</span>
              <span className="font-medium">{oldEnd ? oldEnd.toLocaleString("vi-VN") : "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Giá thuê:</span>
              <span className="font-medium">{fmtM(xeRate)} / ngày</span>
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-muted-foreground mb-1.5 uppercase tracking-wide">Ngày trả mới</p>
            <DateTimePicker24h value={ngayTraMoi} min={minDatetimeLocal} onChange={setNgayTraMoi} />
          </div>

          {extraDays > 0 && (
            <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">Chi phí gia hạn</p>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Tổng tiền hiện tại:</span>
                <span>{fmtM(oldTotal)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Thêm {extraDays} ngày × {fmtM(xeRate)}:</span>
                <span className="text-green-600 font-medium">+{fmtM(extraPrice)}</span>
              </div>
              <div className="flex justify-between text-sm font-bold border-t border-border pt-2 mt-1">
                <span>Tổng tiền mới:</span>
                <span className="text-primary">{fmtM(newTotal)}</span>
              </div>
            </div>
          )}
        </div>

        <div className="flex gap-3 px-6 py-4 border-t border-border">
          <Button variant="outline" className="flex-1" onClick={onClose}>Hủy</Button>
          <Button className="flex-1 gap-1.5" onClick={handleSubmit} disabled={submitting || extraDays <= 0}>
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CalendarClock className="w-4 h-4" />}
            {submitting ? "Đang xử lý…" : "Xác nhận gia hạn"}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ===== STAFF TABS =====
type TabId = "thong_tin" | "khach_hang" | "lich_su";

function InfoRow({ label, value, icon: Icon }: { label: string; value: React.ReactNode; icon?: any }) {
  return (
    <div className="flex items-start gap-3 py-2.5 border-b border-border/50 last:border-0">
      {Icon && <Icon className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />}
      <span className="text-muted-foreground text-sm min-w-[120px]">{label}</span>
      <span className="text-sm font-medium text-foreground flex-1">{value || "—"}</span>
    </div>
  );
}

const CHECKLIST_ITEMS = [
  "Phanh trước / sau hoạt động bình thường",
  "Động cơ nổ êm, không rò rỉ dầu",
  "Mức xăng đầy đủ",
  "Đèn trước hoạt động",
  "Đèn sau / xi-nhan hoạt động",
  "Gương chiếu hậu đầy đủ, không vỡ",
  "Khung xe / thân xe không trầy xước mới",
  "Bánh xe đủ áp suất, không mòn bất thường",
  "Giấy tờ xe đầy đủ trong cốp",
  "Chìa khóa giao đầy đủ",
];

function BanGiaoModal({ idHopdong, onClose, onConfirm }: { idHopdong: number; onClose: () => void; onConfirm: () => Promise<void> }) {
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const [previews, setPreviews] = useState<{ file: File; url: string }[]>([]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const token = localStorage.getItem("token");

  const allChecked = CHECKLIST_ITEMS.every((_, i) => checked[i]);

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    const newItems = Array.from(files).map(file => ({ file, url: URL.createObjectURL(file) }));
    setPreviews(p => [...p, ...newItems]);
  };

  const removePreview = (idx: number) => {
    setPreviews(p => { URL.revokeObjectURL(p[idx].url); return p.filter((_, i) => i !== idx); });
  };

  const handleConfirm = async () => {
    setSaving(true);
    try {
      let urls: string[] = [];
      if (previews.length > 0) {
        setUploading(true);
        const fd = new FormData();
        previews.forEach(p => fd.append("images", p.file));
        const r = await fetch(`${API}/upload/images`, { method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : {}, body: fd });
        const data = await r.json();
        urls = Array.isArray(data.urls) ? data.urls : [];
        setUploading(false);
      }
      await fetch(`${API}/hopdong/${idHopdong}/ban-giao`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ anh_ban_giao: urls }),
      });
      await onConfirm();
      onClose();
    } catch { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b dark:border-gray-800">
          <div>
            <h2 className="text-base font-semibold">Checklist bàn giao xe</h2>
            <p className="text-xs text-gray-400 mt-0.5">Kiểm tra trước khi giao xe cho khách</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400"><X className="w-4 h-4" /></button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
          <div className="space-y-2">
            {CHECKLIST_ITEMS.map((item, i) => (
              <label key={i} className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-colors border ${checked[i] ? "bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800" : "bg-gray-50 dark:bg-gray-800/50 border-transparent"}`}>
                <input type="checkbox" className="accent-emerald-500 w-4 h-4 flex-shrink-0"
                  checked={!!checked[i]} onChange={e => setChecked(p => ({ ...p, [i]: e.target.checked }))} />
                <span className="text-sm">{item}</span>
                {checked[i] && <CheckCircle className="w-4 h-4 text-emerald-500 ml-auto flex-shrink-0" />}
              </label>
            ))}
          </div>

          {!allChecked && (
            <p className="text-xs text-amber-500 flex items-center gap-1.5"><AlertCircle className="w-3.5 h-3.5" />Vui lòng tick đầy đủ checklist trước khi xác nhận</p>
          )}

          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Ảnh xe khi bàn giao</p>
            <label className={`flex flex-col items-center justify-center gap-2 w-full border-2 border-dashed rounded-xl p-4 cursor-pointer transition-colors ${uploading ? "opacity-50 pointer-events-none" : "hover:border-primary/50 dark:border-gray-700"}`}>
              <ImagePlus className="w-6 h-6 text-gray-400" />
              <span className="text-sm text-gray-400">Chọn ảnh (nhiều ảnh)</span>
              <input type="file" accept="image/*" multiple className="hidden" onChange={e => handleFiles(e.target.files)} disabled={uploading} />
            </label>
            {previews.length > 0 && (
              <div className="grid grid-cols-3 gap-2 mt-3">
                {previews.map((p, i) => (
                  <div key={i} className="relative aspect-square rounded-lg overflow-hidden group">
                    <img src={p.url} className="w-full h-full object-cover" />
                    <button onClick={() => removePreview(i)} className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="px-6 py-4 border-t dark:border-gray-800 flex justify-end gap-3">
          <Button variant="outline" size="sm" onClick={onClose} disabled={saving}>Hủy</Button>
          <Button size="sm" onClick={handleConfirm} disabled={!allChecked || saving} className="gap-1.5">
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
            {uploading ? "Đang tải ảnh..." : saving ? "Đang xử lý..." : "Xác nhận bàn giao"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function ThongTinTab({ order, onUpdateStatus, isPending, onRefresh }: { order: any; onUpdateStatus: (s: string) => void; isPending: boolean; onRefresh: () => void }) {
  const o = order;
  const ct = o.chi_tiet?.[0];
  const xe = ct?.xe;
  const [showDoiXe, setShowDoiXe] = useState(false);
  const [showBanGiao, setShowBanGiao] = useState(false);

  const canDoiXe = ct && !["huy", "hoan_tat"].includes(o.trang_thai);

  return (
    <div className="space-y-5">
      {/* Xe info */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
            <Bike className="w-3.5 h-3.5" />Thông tin xe
          </h4>
          {canDoiXe && (
            <Button size="sm" variant="outline" className="gap-1.5 text-xs h-7 px-2.5" onClick={() => setShowDoiXe(true)}>
              <ArrowLeftRight className="w-3 h-3" />Đổi xe / Sửa thông tin
            </Button>
          )}
        </div>
        {xe ? (
          <div className="bg-secondary/30 rounded-xl p-4 space-y-0">
            <InfoRow label="Tên xe" value={<span className="font-bold">{xe.ten_xe}</span>} />
            <InfoRow label="Biển số" value={<span className="">{xe.bien_so}</span>} />
            {xe.loai_xe && <InfoRow label="Loại xe" value={xe.loai_xe} />}
            {xe.mau_sac && <InfoRow label="Màu sắc" value={xe.mau_sac} />}
            {xe.gia_thue && <InfoRow label="Giá thuê/ngày" value={<span className="font-medium text-primary">{fmtMoney(Number(xe.gia_thue))}</span>} />}
          </div>
        ) : (
          <div className="bg-secondary/30 rounded-xl p-4 text-sm text-muted-foreground italic">
            Chưa có thông tin xe
          </div>
        )}
      </div>

      {/* Phụ kiện */}
      {ct?.phu_kien?.length > 0 && (
        <div>
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 flex items-center gap-1.5">
            <Package className="w-3.5 h-3.5" />Phụ kiện xe
          </h4>
          <div className="bg-secondary/30 rounded-xl divide-y divide-border/50">
            {ct.phu_kien.map((pk: any) => {
              const statusColor = pk.trang_thai === "san_sang"
                ? "text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20"
                : pk.trang_thai === "dang_thue"
                ? "text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20"
                : "text-muted-foreground bg-secondary";
              const statusLabel = pk.trang_thai === "san_sang" ? "Sẵn sàng"
                : pk.trang_thai === "dang_thue" ? "Đang thuê" : "Không khả dụng";
              return (
                <div key={pk.id_phukien} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">{pk.ten_phu_kien}</p>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    {pk.gia && <span className="text-xs text-muted-foreground">{fmtMoney(Number(pk.gia))}</span>}
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${statusColor}`}>{statusLabel}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Time & location */}
      <div>
        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5" />Thời gian & địa điểm
        </h4>
        {ct ? (
          <div className="bg-secondary/30 rounded-xl p-4">
            <InfoRow label="Ngày thuê" value={formatDateTime(ct.ngay_thue)} icon={Calendar} />
            <InfoRow label="Ngày trả" value={formatDateTime(ct.ngay_tra)} icon={Calendar} />
            <InfoRow label="Nơi nhận xe" value={ct.noi_nhan_xe || "—"} icon={MapPin} />
            <InfoRow label="Nơi trả xe" value={ct.noi_tra_xe || "—"} icon={MapPin} />
          </div>
        ) : (
          <div className="bg-secondary/30 rounded-xl p-4 text-sm text-muted-foreground italic">
            Chưa có thông tin thời gian
          </div>
        )}
      </div>

      {/* Financial */}
      <div>
        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 flex items-center gap-1.5">
          <CreditCard className="w-3.5 h-3.5" />Tài chính
        </h4>
        <div className="bg-secondary/30 rounded-xl p-4">
          <InfoRow label="Tổng tiền thuê" value={<span className="font-bold text-primary">{fmtMoney(Number(o.tong_gia_thue || 0))}</span>} />
          <InfoRow label="Tổng thanh toán" value={<span className="font-bold text-blue-600">{fmtMoney(Number(o.tong_tien_thue || 0))}</span>} />
          <InfoRow label="Tiền cọc" value={<span className="font-semibold text-orange-600">{fmtMoney(Number(o.tien_coc || 0))}</span>} />
          {ct?.gia_thue && <InfoRow label="Đơn giá thuê" value={fmtMoney(Number(ct.gia_thue))} />}
        </div>
      </div>

      {/* Status actions */}
      <div>
        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 flex items-center gap-1.5">
          <ClipboardList className="w-3.5 h-3.5" />Cập nhật trạng thái
        </h4>
        <div className="flex flex-wrap gap-2">
          {o.trang_thai === "cho_xac_nhan" && (
            <Button onClick={() => onUpdateStatus("cho_ky_hop_dong")} disabled={isPending} size="sm" className="gap-1.5">
              {isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
              Xác nhận đơn
            </Button>
          )}
          {(o.trang_thai === "cho_ky_hop_dong" || o.trang_thai === "cho_nhan_xe") && (
            <Button onClick={() => setShowBanGiao(true)} disabled={isPending} size="sm" variant="outline" className="gap-1.5">
              <Check className="w-3.5 h-3.5" />Bàn giao xe
            </Button>
          )}
          {o.trang_thai === "dang_thue" && (
            <Button onClick={() => onUpdateStatus("hoan_tat")} disabled={isPending} size="sm" variant="outline" className="gap-1.5">
              <Check className="w-3.5 h-3.5" />Hoàn tất
            </Button>
          )}
          {["cho_xac_nhan", "cho_ky_hop_dong"].includes(o.trang_thai) && o.trang_thai !== "cho_nhan_xe" && (
            <Button
              onClick={() => onUpdateStatus("huy")}
              disabled={isPending || o.hop_dong?.trang_thai === "da_ky"}
              size="sm" variant="outline" className="text-destructive border-destructive/30 gap-1.5">
              <Ban className="w-3.5 h-3.5" />Hủy đơn
            </Button>
          )}
          {["cho_xac_nhan", "cho_ky_hop_dong", "dang_thue", "hoan_tat", "huy"].includes(o.trang_thai) && (
            <p className="text-xs text-muted-foreground self-center ml-1">
              Trạng thái hiện tại: <span className="font-medium text-foreground">{STATUS_LABELS[o.trang_thai] || o.trang_thai}</span>
            </p>
          )}
        </div>
      </div>

      {showDoiXe && ct && (
        <DoiXeModal
          orderId={o.id_don}
          currentCt={ct}
          order={o}
          onClose={() => setShowDoiXe(false)}
          onDone={() => { onRefresh(); }}
        />
      )}
      {showBanGiao && o.hop_dong?.id_hopdong && (
        <BanGiaoModal
          idHopdong={o.hop_dong.id_hopdong}
          onClose={() => setShowBanGiao(false)}
          onConfirm={async () => { await onUpdateStatus("dang_thue"); onRefresh(); }}
        />
      )}
    </div>
  );
}

function KhachHangTab({ order }: { order: any }) {
  const kh = order.khach_hang;
  const chiTiet: any[] = order.chi_tiet || [];
  const drivers = chiTiet.filter((ct: any) => ct.nguoi_lai);

  if (!kh) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <User className="w-10 h-10 mx-auto mb-3 opacity-30" />
        <p className="text-sm">Không tìm thấy thông tin khách hàng</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-4 p-4 bg-secondary/30 rounded-xl">
        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
          <User className="w-6 h-6 text-primary" />
        </div>
        <div>
          <p className="font-bold text-foreground text-lg">{kh.ten || "—"}</p>
          <p className="text-sm text-muted-foreground">KH #{kh.id_khach}</p>
        </div>
      </div>
      <div className="bg-secondary/30 rounded-xl p-4">
        <InfoRow label="Số điện thoại" value={kh.sdt} icon={Phone} />
        <InfoRow label="Email" value={kh.email} icon={Mail} />
        <InfoRow label="CCCD/CMND" value={kh.so_cccd} icon={IdCard} />
        <InfoRow label="Địa chỉ" value={kh.dia_chi} icon={Home} />
        <InfoRow label="Ngày tạo TK" value={kh.ngay_tao ? formatDate(kh.ngay_tao) : "—"} icon={Calendar} />
      </div>

      {drivers.length > 0 && (
        <div>
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5" />Người lái
          </h4>
          <div className="space-y-2">
            {drivers.map((ct: any, idx: number) => {
              const nl = ct.nguoi_lai;
              return (
                <div key={ct.id_chitiet || idx} className="bg-secondary/30 rounded-xl p-3 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <User className="w-4 h-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground">{nl.ten}</p>
                    <p className="text-xs text-muted-foreground">{nl.sdt || "—"}</p>
                  </div>
                  {ct.xe && <span className="text-xs text-muted-foreground flex-shrink-0 truncate max-w-[120px]">{ct.xe.ten_xe}</span>}
                  <Link
                    href={`/admin/giay-to?id_don=${order.id_don}`}
                    className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-colors font-medium flex-shrink-0"
                  >
                    <FileText className="w-2.5 h-2.5" />Xem giấy tờ
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function LichSuTab({ orderId }: { orderId: number }) {
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token") || sessionStorage.getItem("token");
      const res = await fetch(`${API}/donthue/${orderId}/lich-su`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.ok) {
        const data = await res.json();
        setHistory(data.data || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchHistory(); }, [orderId]);

  const ACTION_META: Record<string, { icon: any; label: string; color: string; iconColor: string; bg: string }> = {
    tao_don:              { icon: ClipboardList, label: "Tạo đơn",           color: "text-blue-700 dark:text-blue-300",   iconColor: "text-blue-600 dark:text-blue-400",  bg: "bg-blue-50 dark:bg-blue-900/30" },
    cap_nhat_trang_thai:  { icon: ChevronRight,  label: "Cập nhật trạng thái", color: "text-violet-700 dark:text-violet-300", iconColor: "text-violet-600 dark:text-violet-400", bg: "bg-violet-50 dark:bg-violet-900/30" },
    huy_don:              { icon: Ban,           label: "Hủy đơn",           color: "text-red-700 dark:text-red-300",     iconColor: "text-red-600 dark:text-red-400",    bg: "bg-red-50 dark:bg-red-900/30" },
    doi_xe:               { icon: ArrowLeftRight,label: "Đổi xe",            color: "text-orange-700 dark:text-orange-300",iconColor: "text-orange-600 dark:text-orange-400",bg: "bg-orange-50 dark:bg-orange-900/30" },
    gia_han:              { icon: Calendar,      label: "Gia hạn",           color: "text-teal-700 dark:text-teal-300",   iconColor: "text-teal-600 dark:text-teal-400",  bg: "bg-teal-50 dark:bg-teal-900/30" },
    cap_nhat_thoi_gian:   { icon: Calendar,      label: "Cập nhật thời gian",color: "text-teal-700 dark:text-teal-300",   iconColor: "text-teal-600 dark:text-teal-400",  bg: "bg-teal-50 dark:bg-teal-900/30" },
    cap_nhat_gia:         { icon: CreditCard,    label: "Cập nhật giá",      color: "text-green-700 dark:text-green-300", iconColor: "text-green-600 dark:text-green-400",bg: "bg-green-50 dark:bg-green-900/30" },
  };
  const DEFAULT_META = { icon: Clock, label: "Hoạt động", color: "text-gray-700 dark:text-gray-300", iconColor: "text-gray-500", bg: "bg-gray-100 dark:bg-gray-800" };

  if (loading) {
    return <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>;
  }

  if (history.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <History className="w-10 h-10 mx-auto mb-3 opacity-30" />
        <p className="text-sm">Chưa có lịch sử hoạt động</p>
      </div>
    );
  }

  return (
    <div className="space-y-0">
      {history.map((item, idx) => {
        const meta = ACTION_META[item.hanh_dong] || DEFAULT_META;
        const Icon = meta.icon;
        const isLast = idx === history.length - 1;
        // Split noi_dung on " | " for multi-part messages
        const parts = (item.noi_dung || "").split(" | ").map((s: string) => s.trim()).filter(Boolean);
        return (
          <div key={item.id_lichsu} className="flex gap-3">
            <div className="flex flex-col items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${meta.bg}`}>
                <Icon className={`w-3.5 h-3.5 ${meta.iconColor}`} />
              </div>
              {!isLast && <div className="w-px bg-border flex-1 my-1" style={{ minHeight: "20px" }} />}
            </div>
            <div className="pb-4 flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className={`text-[10px] font-bold uppercase tracking-wide ${meta.color}`}>{meta.label}</span>
                {item.nguoi_thuc_hien && (
                  <span className="text-[10px] text-muted-foreground bg-muted/60 rounded px-1.5 py-0.5">{item.nguoi_thuc_hien}</span>
                )}
                <span className="text-[10px] text-muted-foreground ml-auto">{item.thoi_gian ? formatDateTime(item.thoi_gian) : "—"}</span>
              </div>
              {parts.length <= 1 ? (
                <p className="text-sm text-foreground leading-relaxed">{item.noi_dung || item.hanh_dong}</p>
              ) : (
                <ul className="space-y-0.5">
                  {parts.map((part: string, i: number) => (
                    <li key={i} className="text-sm text-foreground leading-relaxed flex items-start gap-1.5">
                      <span className="text-muted-foreground mt-1 flex-shrink-0">•</span>
                      <span>{part}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        );
      })}
      <button onClick={fetchHistory} className="text-xs text-primary hover:underline mt-2 flex items-center gap-1">
        <RotateCcw className="w-3 h-3" />Làm mới
      </button>
    </div>
  );
}

// ── Customer-filtered history tab ─────────────────────────────────────────────
function KhachHangLichSuTab({ orderId }: { orderId: number }) {
  const ALLOWED = ["doi_xe", "cap_nhat_thoi_gian", "cap_nhat_gia", "cap_nhat_trang_thai", "huy_don"];
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token") || sessionStorage.getItem("token");
    fetch(`${API}/donthue/${orderId}/lich-su`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then(r => r.json())
      .then(d => {
        setHistory((d.data || []).filter((h: any) => ALLOWED.includes(h.hanh_dong)));
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [orderId]);

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>;
  if (history.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <History className="w-10 h-10 mx-auto mb-3 opacity-30" />
        <p className="text-sm">Chưa có thay đổi nào</p>
      </div>
    );
  }

  const KH_ACTION_META: Record<string, { icon: any; label: string; color: string; iconColor: string; bg: string }> = {
    doi_xe:             { icon: ArrowLeftRight, label: "Đổi xe",             color: "text-orange-700 dark:text-orange-300", iconColor: "text-orange-600 dark:text-orange-400", bg: "bg-orange-50 dark:bg-orange-900/30" },
    cap_nhat_thoi_gian: { icon: Calendar,       label: "Cập nhật thời gian", color: "text-teal-700 dark:text-teal-300",    iconColor: "text-teal-600 dark:text-teal-400",    bg: "bg-teal-50 dark:bg-teal-900/30" },
    cap_nhat_gia:       { icon: CreditCard,     label: "Cập nhật giá thuê",  color: "text-green-700 dark:text-green-300",  iconColor: "text-green-600 dark:text-green-400",  bg: "bg-green-50 dark:bg-green-900/30" },
    cap_nhat_trang_thai:{ icon: ChevronRight,   label: "Cập nhật trạng thái",color: "text-violet-700 dark:text-violet-300",iconColor: "text-violet-600 dark:text-violet-400",bg: "bg-violet-50 dark:bg-violet-900/30" },
    huy_don:            { icon: Ban,            label: "Hủy đơn",            color: "text-red-700 dark:text-red-300",      iconColor: "text-red-600 dark:text-red-400",      bg: "bg-red-50 dark:bg-red-900/30" },
  };
  const KH_DEFAULT_META = { icon: Clock, label: "Hoạt động", color: "text-gray-600 dark:text-gray-400", iconColor: "text-gray-500", bg: "bg-gray-100 dark:bg-gray-800" };

  return (
    <div className="space-y-0">
      {history.map((item, idx) => {
        const meta = KH_ACTION_META[item.hanh_dong] || KH_DEFAULT_META;
        const Icon = meta.icon;
        const isLast = idx === history.length - 1;
        const parts = (item.noi_dung || "").split(" | ").map((s: string) => s.trim()).filter(Boolean);
        return (
          <div key={item.id_lichsu} className="flex gap-3">
            <div className="flex flex-col items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${meta.bg}`}>
                <Icon className={`w-3.5 h-3.5 ${meta.iconColor}`} />
              </div>
              {!isLast && <div className="w-px bg-border flex-1 my-1" style={{ minHeight: "20px" }} />}
            </div>
            <div className="pb-4 flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className={`text-[10px] font-bold uppercase tracking-wide ${meta.color}`}>{meta.label}</span>
                <span className="text-[10px] text-muted-foreground ml-auto">{item.thoi_gian ? formatDateTime(item.thoi_gian) : "—"}</span>
              </div>
              {parts.length <= 1 ? (
                <p className="text-sm text-foreground leading-relaxed">{item.noi_dung || item.hanh_dong}</p>
              ) : (
                <ul className="space-y-0.5">
                  {parts.map((part: string, i: number) => (
                    <li key={i} className="text-sm text-foreground leading-relaxed flex items-start gap-1.5">
                      <span className="text-muted-foreground mt-1 flex-shrink-0">•</span>
                      <span>{part}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ===== MAIN EXPORT =====
export default function OrderDetail({ adminMode }: { adminMode?: boolean } = {}) {
  const { id } = useParams();
  const orderId = Number(id);
  const { isStaff, isAdmin } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();

  const [activeTab, setActiveTab] = useState<TabId>("thong_tin");
  const [hoaDonConfig, setHoaDonConfig] = useState<DocConfig>(DEFAULT_HOA_DON);
  const [hopDongConfig, setHopDongConfig] = useState<DocConfig>(DEFAULT_HOP_DONG);

  const { data: order, isLoading } = useGetDonThue(orderId);
  const { mutateAsync: updateStatus, isPending } = useUpdateDonThueTrangThai();

  const isStaffOrAdmin = isStaff || isAdmin;

  // Detect return from PayOS — auto verify & update invoice status
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const orderCode = params.get("orderCode");
    const cancel = params.get("cancel");
    if (!orderCode || cancel === "true") {
      if (cancel === "true") {
        window.history.replaceState({}, "", window.location.pathname);
      }
      return;
    }
    // Clean URL immediately
    window.history.replaceState({}, "", window.location.pathname);
    // Call verify endpoint to confirm payment and update DB
    const token = localStorage.getItem("token");
    fetch(`${API}/payment/verify/${orderCode}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    })
      .then(r => r.json())
      .then(data => {
        if (data.paid) {
          toast({ title: "Thanh toán thành công!", description: "Trạng thái hóa đơn đã được cập nhật." });
          queryClient.invalidateQueries({ queryKey: [`/api/donthue/${orderId}`] });
        }
      })
      .catch(() => {});
  }, [orderId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!isStaffOrAdmin) return;
    try {
      const saved = localStorage.getItem(STORAGE_KEY(orderId));
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.hoa_don) setHoaDonConfig(parsed.hoa_don);
        if (parsed.hop_dong) setHopDongConfig(parsed.hop_dong);
      }
    } catch {}
  }, [orderId, isStaffOrAdmin]);

  const handleSave = useCallback((type: "hoa_don" | "hop_dong") => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY(orderId)) || "{}");
      if (type === "hoa_don") saved.hoa_don = hoaDonConfig;
      else saved.hop_dong = hopDongConfig;
      localStorage.setItem(STORAGE_KEY(orderId), JSON.stringify(saved));
      toast({ title: "Đã lưu cài đặt" });
    } catch {
      toast({ variant: "destructive", title: "Lưu thất bại" });
    }
  }, [orderId, hoaDonConfig, hopDongConfig, toast]);

  const handleUpdateStatus = async (newStatus: string) => {
    try {
      await updateStatus({ id: orderId, data: { trang_thai: newStatus } });
      toast({ title: "Cập nhật thành công!" });
      queryClient.invalidateQueries({ queryKey: [`/api/donthue/${orderId}`] });
    } catch {
      toast({ variant: "destructive", title: "Lỗi", description: "Không thể cập nhật" });
    }
  };

  const handleCancel = async () => {
    try {
      const res = await fetch(`${API}/donthue/${orderId}/huy`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Không thể hủy");
      toast({ title: "Đã hủy đơn thuê" });
      queryClient.invalidateQueries({ queryKey: [`/api/donthue/${orderId}`] });
    } catch (err: any) {
      toast({ variant: "destructive", title: "Lỗi", description: err.message });
    }
  };

  if (isLoading) {
    const loader = <div className="flex justify-center py-24"><Loader2 className="w-10 h-10 animate-spin text-primary" /></div>;
    return adminMode ? loader : <MainLayout>{loader}</MainLayout>;
  }
  if (!order) {
    const notFound = <div className="text-center py-24 text-muted-foreground">Không tìm thấy đơn hàng</div>;
    return adminMode ? notFound : <MainLayout>{notFound}</MainLayout>;
  }

  const o = order as any;
  const maDon = `DH${String(o.id_don).padStart(5, "0")}`;

  const STAFF_TABS: { id: TabId; label: string; icon: any }[] = [
    { id: "thong_tin", label: "Thông tin đơn", icon: ClipboardList },
    { id: "khach_hang", label: "Khách hàng", icon: User },
    { id: "lich_su", label: "Lịch sử", icon: History },
  ];

  const cardContent = (
    <div className="bg-card rounded-2xl border border-border shadow-sm overflow-hidden">
            {/* Header */}
            <div className="px-6 py-5 border-b border-border/60 bg-gradient-to-r from-card to-secondary/10">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <div className="flex items-center gap-3 mb-1.5 flex-wrap">
                    <h1 className="text-xl font-bold text-foreground">{maDon}</h1>
                    <StatusBadge status={o.trang_thai} className="text-xs" />
                    {(o.phu_luc || []).length > 0 && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400 border border-amber-300 dark:border-amber-700">
                        <svg className="w-2.5 h-2.5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd"/></svg>
                        Đã thay đổi
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground space-x-2">
                    <span>Đặt ngày: {formatDateTime(o.ngay_dat)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* STAFF: Tab layout */}
            {isStaffOrAdmin ? (
              <>
                <div className="flex border-b border-border overflow-x-auto">
                  {STAFF_TABS.map(tab => (
                    <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                      className={`flex items-center gap-1.5 px-5 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap flex-shrink-0 ${
                        activeTab === tab.id
                          ? "border-primary text-primary bg-primary/5"
                          : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/30"
                      }`}>
                      <tab.icon className="w-3.5 h-3.5" />{tab.label}
                    </button>
                  ))}
                </div>
                <div className="p-6">
                  {activeTab === "thong_tin" && (
                    <ThongTinTab
                      order={o}
                      onUpdateStatus={handleUpdateStatus}
                      isPending={isPending}
                      onRefresh={() => queryClient.invalidateQueries({ queryKey: [`/api/donthue/${orderId}`] })}
                    />
                  )}
                  {activeTab === "khach_hang" && <KhachHangTab order={o} />}
                  {activeTab === "lich_su" && <LichSuTab orderId={orderId} />}
                </div>
              </>
            ) : (
              /* CUSTOMER VIEW */
              <CustomerOrderView o={o} onCancel={handleCancel}
                onRefresh={() => queryClient.invalidateQueries({ queryKey: [`/api/donthue/${orderId}`] })} />
            )}
          </div>
  );

  if (adminMode) return (
    <div>
      <button
        onClick={() => setLocation("/admin/don-thue")}
        className="mb-4 flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Quay lại danh sách đơn
      </button>
      {cardContent}
    </div>
  );

  return (
    <MainLayout>
      <div className="bg-secondary/10 min-h-[80vh] py-8">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <Breadcrumb
            items={[
              { label: "Đơn thuê của tôi", href: "/don-thue" },
              { label: `Đơn #${orderId}` },
            ]}
            className="mb-6"
          />
          {cardContent}
        </div>
      </div>
    </MainLayout>
  );
}
