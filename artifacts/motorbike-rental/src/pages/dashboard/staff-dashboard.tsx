import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/lib/auth-context";
import { useLocation, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { useToast } from "@/hooks/use-toast";
import {
  Bike, FileText, Wrench, Ticket, BarChart2, ShieldCheck, Users, UserCog,
  LogOut, CreditCard, Package, Menu, ChevronDown, ChevronUp, TrendingUp,
  Paperclip, Send, X, RefreshCw, Lock, ChevronLeft,
} from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

async function api(path: string, method = "GET", body?: any) {
  const token = localStorage.getItem("token");
  const res = await fetch(`${BASE}/api${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Có lỗi xảy ra");
  }
  return res.json();
}

const SIDEBAR = [
  { id: "overview", label: "Tổng quan", icon: BarChart2 },
  { section: "KINH DOANH" },
  { id: "donthue", label: "Đơn thuê", icon: FileText },
  { id: "khachhang", label: "Khách hàng", icon: Users },
  { section: "TÀI SẢN" },
  { id: "xe", label: "Đội xe", icon: Bike },
  { section: "VẬN HÀNH" },
  { id: "baotri", label: "Bảo trì", icon: Wrench },
  { section: "HỖ TRỢ" },
  { id: "ticket", label: "Ticket", icon: Ticket },
];

function StatCard({ title, value, sub, icon: Icon, color }: any) {
  return (
    <Card className="p-5 border-border/50 shadow-sm rounded-2xl flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
        <Icon className="w-6 h-6" />
      </div>
      <div>
        <div className="text-xs text-muted-foreground font-medium">{title}</div>
        <div className="text-2xl font-bold">{value}</div>
        {sub && <div className="text-xs text-muted-foreground">{sub}</div>}
      </div>
    </Card>
  );
}

function Overview({ stats }: { stats: any }) {
  if (!stats) return <div className="text-muted-foreground">Đang tải...</div>;
  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">Tổng quan hôm nay</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard title="Xe sẵn sàng" value={stats.xe_san_sang} sub={`/ ${stats.tong_xe} xe`} icon={Bike} color="bg-emerald-500/10 text-emerald-500" />
        <StatCard title="Đang sử dụng" value={stats.xe_dang_su_dung} icon={TrendingUp} color="bg-blue-500/10 text-blue-500" />
        <StatCard title="Đơn cần duyệt" value={stats.don_cho_xac_nhan} icon={FileText} color="bg-amber-500/10 text-amber-500" />
        <StatCard title="Đang bảo trì" value={stats.xe_dang_bao_tri} icon={Wrench} color="bg-orange-500/10 text-orange-500" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-6 rounded-2xl border-border/50">
          <div className="text-sm text-muted-foreground mb-1">Doanh thu tháng này</div>
          <div className="text-3xl font-bold text-primary">{(stats.doanh_thu_thang || 0).toLocaleString("vi-VN")}đ</div>
        </Card>
        <Card className="p-6 rounded-2xl border-border/50">
          <div className="text-sm text-muted-foreground mb-1">Ticket chờ xử lý</div>
          <div className="text-3xl font-bold text-red-500">{stats.ticket_chua_xu_ly}</div>
        </Card>
      </div>
    </div>
  );
}

function DonThueStaff() {
  const [data, setData] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState("");
  const { toast } = useToast();

  const load = () => {
    const q = filter ? `&trang_thai=${filter}` : "";
    api(`/donthue?page=${page}&limit=10${q}`).then(r => { setData(r.data || []); setTotal(r.total || 0); }).catch(() => {});
  };

  useEffect(() => { load(); }, [page, filter]);

  const updateStatus = async (id: number, trang_thai: string) => {
    try {
      await api(`/donthue/${id}/trang-thai`, "PUT", { trang_thai });
      toast({ title: "Đã cập nhật trạng thái" });
      load();
    } catch (e: any) {
      toast({ variant: "destructive", title: "Lỗi", description: e.message });
    }
  };

  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">Quản lý Đơn thuê</h2>
      <div className="flex gap-2 mb-4 flex-wrap">
        {["", "cho_xac_nhan", "cho_ky_hop_dong", "cho_nhan_xe", "dang_thue", "hoan_tat", "huy"].map(s => (
          <button key={s} onClick={() => { setFilter(s); setPage(1); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${filter === s ? "bg-primary text-black border-primary" : "border-border text-muted-foreground hover:border-primary"}`}>
            {s || "Tất cả"}
          </button>
        ))}
      </div>
      <div className="bg-card rounded-2xl border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-muted-foreground">
              <tr>
                <th className="px-4 py-3 text-left">Mã đơn</th>
                <th className="px-4 py-3 text-left">KH</th>
                <th className="px-4 py-3 text-left">Ngày thuê</th>
                <th className="px-4 py-3 text-left">Ngày trả</th>
                <th className="px-4 py-3 text-left">Tổng tiền</th>
                <th className="px-4 py-3 text-left">Trạng thái</th>
                <th className="px-4 py-3 text-left">Hành động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {data.map(d => (
                <tr key={d.id_don} className="hover:bg-muted/20">
                  <td className="px-4 py-3 font-medium">#{d.id_don}</td>
                  <td className="px-4 py-3">KH-{d.id_khach}</td>
                  <td className="px-4 py-3">{d.ngay_thue ? new Date(d.ngay_thue).toLocaleString("vi-VN", { day:"2-digit", month:"2-digit", year:"numeric", hour:"2-digit", minute:"2-digit", timeZone:"Asia/Ho_Chi_Minh" }) : "—"}</td>
                  <td className="px-4 py-3">{d.ngay_tra ? new Date(d.ngay_tra).toLocaleString("vi-VN", { day:"2-digit", month:"2-digit", year:"numeric", hour:"2-digit", minute:"2-digit", timeZone:"Asia/Ho_Chi_Minh" }) : "—"}</td>
                  <td className="px-4 py-3 text-primary font-medium">{Number(d.tong_gia_thue).toLocaleString("vi-VN")}đ</td>
                  <td className="px-4 py-3"><StatusBadge status={d.trang_thai} /></td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1 flex-wrap">
                      {d.trang_thai === "cho_xac_nhan" && (
                        <button onClick={() => updateStatus(d.id_don, "cho_ky_hop_dong")} className="px-2 py-1 rounded bg-emerald-500/10 text-emerald-600 text-xs font-medium hover:bg-emerald-500/20">Duyệt</button>
                      )}
                      {d.trang_thai === "cho_nhan_xe" && (
                        <button onClick={() => updateStatus(d.id_don, "dang_thue")} className="px-2 py-1 rounded bg-blue-500/10 text-blue-600 text-xs font-medium hover:bg-blue-500/20">Giao xe</button>
                      )}
                      {d.trang_thai === "dang_thue" && (
                        <button onClick={() => updateStatus(d.id_don, "hoan_tat")} className="px-2 py-1 rounded bg-primary/10 text-primary text-xs font-medium hover:bg-primary/20">Hoàn tất</button>
                      )}
                      {["cho_xac_nhan", "cho_ky_hop_dong"].includes(d.trang_thai) && (
                        <button onClick={() => updateStatus(d.id_don, "huy")} className="px-2 py-1 rounded bg-red-500/10 text-red-600 text-xs font-medium hover:bg-red-500/20">Hủy</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="p-3 border-t border-border/50 flex items-center justify-between text-sm text-muted-foreground">
          <span>Tổng: {total} đơn</span>
          <div className="flex gap-2">
            <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="px-3 py-1 rounded border border-border disabled:opacity-40">‹</button>
            <span className="px-3 py-1">{page}</span>
            <button disabled={page * 10 >= total} onClick={() => setPage(p => p + 1)} className="px-3 py-1 rounded border border-border disabled:opacity-40">›</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function KhachHangStaff() {
  const [data, setData] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);

  useEffect(() => {
    api(`/khachhang?page=${page}&limit=10`).then(r => { setData(r.data || []); setTotal(r.total || 0); }).catch(() => {});
  }, [page]);

  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">Danh sách Khách hàng</h2>
      <div className="bg-card rounded-2xl border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-muted-foreground">
              <tr>
                <th className="px-4 py-3 text-left">ID</th>
                <th className="px-4 py-3 text-left">Họ tên</th>
                <th className="px-4 py-3 text-left">SĐT</th>
                <th className="px-4 py-3 text-left">Email</th>
                <th className="px-4 py-3 text-left">Số đơn</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {data.map(kh => (
                <tr key={kh.id_khach} className="hover:bg-muted/20">
                  <td className="px-4 py-3">#{kh.id_khach}</td>
                  <td className="px-4 py-3 font-medium">{kh.ten}</td>
                  <td className="px-4 py-3">{kh.sdt}</td>
                  <td className="px-4 py-3 text-muted-foreground">{kh.email}</td>
                  <td className="px-4 py-3"><Badge variant="secondary">{kh.so_don_thue} đơn</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="p-3 border-t border-border/50 flex items-center justify-between text-sm text-muted-foreground">
          <span>Tổng: {total} khách</span>
          <div className="flex gap-2">
            <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="px-3 py-1 rounded border border-border disabled:opacity-40">‹</button>
            <span className="px-3 py-1">{page}</span>
            <button disabled={page * 10 >= total} onClick={() => setPage(p => p + 1)} className="px-3 py-1 rounded border border-border disabled:opacity-40">›</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function XeStaff() {
  const [data, setData] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);

  useEffect(() => {
    api(`/xe/all?page=${page}&limit=10`).then(r => { setData(r.data || []); setTotal(r.total || 0); }).catch(() => {});
  }, [page]);

  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">Đội xe</h2>
      <div className="bg-card rounded-2xl border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-muted-foreground">
              <tr>
                <th className="px-4 py-3 text-left">ID</th>
                <th className="px-4 py-3 text-left">Xe</th>
                <th className="px-4 py-3 text-left">Biển số</th>
                <th className="px-4 py-3 text-left">Giá thuê</th>
                <th className="px-4 py-3 text-left">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {data.map(xe => (
                <tr key={xe.id_xe} className="hover:bg-muted/20">
                  <td className="px-4 py-3">#{xe.id_xe}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium">{xe.ten_xe}</div>
                    <div className="text-xs text-muted-foreground">{xe.hang_xe}</div>
                  </td>
                  <td className="px-4 py-3">{xe.bien_so}</td>
                  <td className="px-4 py-3 text-primary">{Number(xe.gia_thue).toLocaleString("vi-VN")}đ</td>
                  <td className="px-4 py-3"><StatusBadge status={xe.trang_thai} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="p-3 border-t border-border/50 flex items-center justify-between text-sm text-muted-foreground">
          <span>Tổng: {total} xe</span>
          <div className="flex gap-2">
            <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="px-3 py-1 rounded border border-border disabled:opacity-40">‹</button>
            <span className="px-3 py-1">{page}</span>
            <button disabled={page * 10 >= total} onClick={() => setPage(p => p + 1)} className="px-3 py-1 rounded border border-border disabled:opacity-40">›</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function BaoTriStaff() {
  const [data, setData] = useState<any[]>([]);
  const { toast } = useToast();

  const load = () => api("/baotri").then(r => setData(r.data || [])).catch(() => {});
  useEffect(() => { load(); }, []);

  const updateStatus = async (id: number, trang_thai: string) => {
    try {
      await api(`/baotri/${id}`, "PUT", { trang_thai });
      toast({ title: "Đã cập nhật trạng thái" });
      load();
    } catch (e: any) {
      toast({ variant: "destructive", title: "Lỗi", description: e.message });
    }
  };

  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">Bảo trì xe</h2>
      <div className="space-y-3">
        {data.map(bt => (
          <Card key={bt.id_baotri} className="p-4 rounded-2xl border-border/50">
            <div className="flex items-start justify-between">
              <div>
                <div className="font-medium">Xe #{bt.id_xe} {bt.ten_xe && `– ${bt.ten_xe}`} {bt.bien_so && `(${bt.bien_so})`}</div>
                <div className="text-sm text-muted-foreground mt-1">{bt.mo_ta}</div>
                <div className="text-xs text-muted-foreground mt-1">{bt.ngay_bat_dau} · {bt.loai_bao_tri}</div>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={bt.trang_thai} />
                {bt.trang_thai === "cho_xu_ly" && (
                  <button onClick={() => updateStatus(bt.id_baotri, "dang_bao_tri")} className="px-2 py-1 rounded text-xs bg-blue-500/10 text-blue-600 hover:bg-blue-500/20">Bắt đầu</button>
                )}
                {bt.trang_thai === "dang_bao_tri" && (
                  <button onClick={() => updateStatus(bt.id_baotri, "hoan_thanh")} className="px-2 py-1 rounded text-xs bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20">Xong</button>
                )}
              </div>
            </div>
          </Card>
        ))}
        {data.length === 0 && <div className="text-muted-foreground text-center py-8">Không có lịch bảo trì</div>}
      </div>
    </div>
  );
}

function parseTicketContent(noi_dung: string) {
  const lines = (noi_dung || "").split("\n");
  const imgLines = lines.filter(l => {
    const t = l.trim();
    return /^(https?:\/\/.+\.(jpg|jpeg|png|gif|webp|bmp)(\?.*)?$|\/api\/uploads\/.+)$/i.test(t);
  });
  const textLines = lines.filter(l => !imgLines.includes(l));
  return { text: textLines.join("\n").trim(), images: imgLines.map(l => l.trim()) };
}

function TicketStaff() {
  const { token } = useAuth();
  const [data, setData] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState("");
  const [selected, setSelected] = useState<any>(null);
  const [detail, setDetail] = useState<any>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [replyImgUrls, setReplyImgUrls] = useState<string[]>([]);
  const [replyImgUploading, setReplyImgUploading] = useState(false);
  const replyFileRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const load = () => {
    const q = filter ? `&trang_thai=${filter}` : "";
    api(`/ticket?page=${page}&limit=10${q}`).then(r => { setData(r.data || []); setTotal(r.total || 0); }).catch(() => {});
  };
  useEffect(() => { load(); }, [page, filter]);

  const openTicket = async (t: any) => {
    setSelected(t); setLoadingDetail(true); setReplyText(""); setReplyImgUrls([]);
    try {
      const d = await api(`/ticket/${t.id_ticket}`);
      setDetail(d);
    } catch { setDetail(null); } finally { setLoadingDetail(false); }
  };

  const updateStatus = async (id: number, trang_thai: string) => {
    try {
      await api(`/ticket/${id}`, "PUT", { trang_thai });
      toast({ title: "Đã cập nhật ticket" });
      load();
      if (selected?.id_ticket === id) setSelected((p: any) => ({ ...p, trang_thai }));
    } catch (e: any) {
      toast({ variant: "destructive", title: "Lỗi", description: e.message });
    }
  };

  const handleReplyImgChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files?.length) return;
    setReplyImgUploading(true);
    try {
      const form = new FormData();
      Array.from(files).forEach(f => form.append("images", f));
      const r = await fetch(`${BASE}/api/upload/images`, { method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : {}, body: form });
      const d = await r.json();
      if (d.urls?.length) setReplyImgUrls(prev => [...prev, ...d.urls]);
    } finally { setReplyImgUploading(false); if (replyFileRef.current) replyFileRef.current.value = ""; }
  };

  const sendReply = async () => {
    if ((!replyText.trim() && !replyImgUrls.length) || !selected) return;
    try {
      const noi_dung = [replyText.trim(), ...replyImgUrls].filter(Boolean).join("\n");
      await api(`/ticket/${selected.id_ticket}/reply`, "POST", { noi_dung });
      setReplyText(""); setReplyImgUrls([]);
      toast({ title: "Đã gửi phản hồi" });
      await openTicket(selected); load();
    } catch (e: any) { toast({ variant: "destructive", title: "Lỗi", description: e.message }); }
  };

  const FILTER_LABELS: Record<string, string> = { "": "Tất cả", cho_tiep_nhan: "Chờ tiếp nhận", dang_xu_ly: "Đang xử lý", da_xu_ly: "Đã xử lý" };

  if (selected) {
    return (
      <div className="flex flex-col h-[calc(100vh-160px)]">
        <div className="flex items-center gap-3 mb-4">
          <button onClick={() => { setSelected(null); setDetail(null); }} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
            <ChevronLeft className="w-4 h-4" />Quay lại
          </button>
          <div className="flex-1">
            <h3 className="font-semibold">{selected.tieu_de}</h3>
            <div className="flex items-center gap-2 mt-0.5">
              <StatusBadge status={selected.trang_thai} />
              <span className="text-xs text-muted-foreground">#{selected.id_ticket} · KH-{selected.id_khach}</span>
            </div>
          </div>
          <div className="flex gap-2">
            {selected.trang_thai === "cho_tiep_nhan" && (
              <button onClick={() => updateStatus(selected.id_ticket, "dang_xu_ly")} className="px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-500/10 text-blue-600 hover:bg-blue-500/20 border border-blue-500/20">Tiếp nhận</button>
            )}
            {selected.trang_thai === "dang_xu_ly" && (
              <button onClick={() => updateStatus(selected.id_ticket, "da_xu_ly")} className="px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 border border-emerald-500/20">Hoàn thành</button>
            )}
            {selected.trang_thai !== "da_dong" && (
              <button onClick={() => updateStatus(selected.id_ticket, "da_dong")}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-500 hover:bg-red-600 text-white transition-colors">
                <Lock className="w-3 h-3" />Đóng ticket
              </button>
            )}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto border border-border/50 rounded-2xl bg-muted/20 p-4 space-y-3 mb-3">
          {loadingDetail ? (
            <div className="flex justify-center py-10"><RefreshCw className="w-5 h-5 animate-spin text-muted-foreground" /></div>
          ) : <>
            <div className="bg-background rounded-xl p-3 border border-border/50">
              <p className="text-xs font-medium text-muted-foreground mb-1">Yêu cầu ban đầu:</p>
              {(() => { const { text, images } = parseTicketContent(detail?.noi_dung || selected.noi_dung || ""); return (<>
                {text && <p className="text-sm">{text}</p>}
                {images.length > 0 && <div className="flex flex-wrap gap-2 mt-2">{images.map((url: string, i: number) => <a key={i} href={url} target="_blank" rel="noreferrer"><img src={url} alt="" className="h-20 rounded-lg object-cover border border-border/50 hover:opacity-90 transition-opacity" /></a>)}</div>}
              </>); })()}
            </div>
            {(detail?.phan_hoi || []).map((p: any, i: number) => {
              const { text, images } = parseTicketContent(p.noi_dung || "");
              return (
                <div key={i} className={`flex ${p.nguoi_gui === "admin" ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-sm px-3 py-2 rounded-xl text-sm ${p.nguoi_gui === "admin" ? "bg-primary text-primary-foreground" : "bg-background border border-border/50"}`}>
                    <p className="text-xs font-medium mb-1 opacity-60">{p.nguoi_gui === "admin" ? "Admin" : "Khách hàng"}</p>
                    {text && <p>{text}</p>}
                    {images.length > 0 && <div className="flex flex-wrap gap-1.5 mt-1.5">{images.map((url: string, j: number) => <a key={j} href={url} target="_blank" rel="noreferrer"><img src={url} alt="" className="h-20 rounded-lg object-cover border border-white/20 hover:opacity-90 transition-opacity" /></a>)}</div>}
                  </div>
                </div>
              );
            })}
          </>}
        </div>
        {selected.trang_thai !== "da_dong" && (
          <div className="space-y-2">
            {replyImgUrls.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {replyImgUrls.map((url, i) => (
                  <div key={i} className="relative group">
                    <img src={url} alt="" className="h-14 rounded-lg object-cover border border-border/50" />
                    <button onClick={() => setReplyImgUrls(prev => prev.filter((_, j) => j !== i))} className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"><X className="w-2.5 h-2.5" /></button>
                  </div>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <input ref={replyFileRef} type="file" accept="image/*" multiple className="hidden" onChange={handleReplyImgChange} />
              <button onClick={() => replyFileRef.current?.click()} disabled={replyImgUploading}
                className="w-9 h-9 rounded-lg border border-border flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary transition-colors flex-shrink-0 disabled:opacity-50">
                {replyImgUploading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Paperclip className="w-4 h-4" />}
              </button>
              <input value={replyText} onChange={e => setReplyText(e.target.value)}
                onKeyDown={e => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), sendReply())}
                placeholder="Phản hồi ticket..." className="flex-1 px-3 py-2 text-sm rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/50" />
              <button onClick={sendReply} disabled={!replyText.trim() && !replyImgUrls.length}
                className="w-9 h-9 rounded-lg bg-primary text-primary-foreground flex items-center justify-center disabled:opacity-40 hover:bg-primary/90 transition-colors flex-shrink-0">
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">Ticket hỗ trợ</h2>
      <div className="flex gap-2 mb-4 flex-wrap">
        {Object.entries(FILTER_LABELS).map(([s, label]) => (
          <button key={s} onClick={() => { setFilter(s); setPage(1); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${filter === s ? "bg-primary text-black border-primary" : "border-border text-muted-foreground hover:border-primary"}`}>
            {label}
          </button>
        ))}
      </div>
      <div className="space-y-3">
        {data.map(t => (
          <Card key={t.id_ticket} onClick={() => openTicket(t)} className="p-4 rounded-2xl border-border/50 cursor-pointer hover:border-primary/50 transition-colors">
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium truncate">{t.tieu_de}</span>
                  {t.do_uu_tien === "khan_cap" && <Badge className="bg-red-500/10 text-red-600 border-0 text-xs flex-shrink-0">Khẩn cấp</Badge>}
                </div>
                <div className="text-sm text-muted-foreground line-clamp-1">{t.noi_dung}</div>
                <div className="text-xs text-muted-foreground mt-1">KH-{t.id_khach} · {t.thoi_gian_tao?.split("T")[0]}</div>
              </div>
              <div className="flex items-center gap-2 ml-4 flex-shrink-0">
                <StatusBadge status={t.trang_thai} />
              </div>
            </div>
          </Card>
        ))}
        {data.length === 0 && <div className="text-muted-foreground text-center py-8">Không có ticket</div>}
      </div>
    </div>
  );
}

export default function StaffDashboard() {
  const { user, isStaff, isAdmin, logout } = useAuth();
  const [, setLocation] = useLocation();
  const [active, setActive] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    if (!isStaff && !isAdmin) { setLocation("/dang-nhap"); return; }
    if (isAdmin) { setLocation("/admin"); return; }
    api("/dashboard/stats").then(setStats).catch(() => {});
  }, [isStaff, isAdmin]);

  if (!isStaff) return null;

  const renderContent = () => {
    switch (active) {
      case "overview": return <Overview stats={stats} />;
      case "donthue": return <DonThueStaff />;
      case "khachhang": return <KhachHangStaff />;
      case "xe": return <XeStaff />;
      case "baotri": return <BaoTriStaff />;
      case "ticket": return <TicketStaff />;
      default: return null;
    }
  };

  return (
    <div className="min-h-screen bg-background flex">
      <aside className={`${sidebarOpen ? "w-60" : "w-16"} bg-card border-r border-border flex flex-col transition-all duration-300 fixed h-full z-40`}>
        <div className="h-16 flex items-center gap-3 px-4 border-b border-border">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
            <ShieldCheck className="w-4 h-4 text-black" />
          </div>
          {sidebarOpen && <span className="font-display font-bold text-lg">Nhân viên</span>}
        </div>

        <nav className="flex-1 py-4 overflow-y-auto">
          {SIDEBAR.map((item, i) => {
            if ("section" in item) {
              return sidebarOpen ? (
                <div key={i} className="px-4 pt-4 pb-1 text-xs font-semibold text-muted-foreground/60 uppercase tracking-wider">{item.section}</div>
              ) : <div key={i} className="my-1 border-t border-border/30 mx-2" />;
            }
            const isActive = active === item.id;
            return (
              <button key={item.id} onClick={() => setActive(item.id!)}
                className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium transition-colors ${isActive ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`}>
                <item.icon className="w-4 h-4 flex-shrink-0" />
                {sidebarOpen && <span>{item.label}</span>}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-border p-3">
          {sidebarOpen ? (
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary text-xs font-bold flex-shrink-0">
                {(user?.ten || user?.ten_tai_khoan || "NV").charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate">{user?.ten || user?.ten_tai_khoan}</div>
                <div className="text-xs text-muted-foreground">Nhân viên</div>
              </div>
              <button onClick={logout} className="p-1.5 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive">
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button onClick={logout} className="w-full flex justify-center p-2 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive">
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>

        <button onClick={() => setSidebarOpen(!sidebarOpen)}
          className="absolute -right-3 top-20 w-6 h-6 rounded-full bg-card border border-border flex items-center justify-center shadow-sm hover:bg-secondary">
          {sidebarOpen ? <ChevronDown className="w-3 h-3 rotate-90" /> : <ChevronUp className="w-3 h-3 rotate-90" />}
        </button>
      </aside>

      <main className={`flex-1 ${sidebarOpen ? "ml-60" : "ml-16"} transition-all duration-300`}>
        <div className="h-16 bg-card border-b border-border flex items-center justify-between px-6 sticky top-0 z-30">
          <h1 className="font-bold text-lg">
            {SIDEBAR.find(s => "id" in s && s.id === active)?.label || "Nhân viên"}
          </h1>
          {stats && stats.don_cho_xac_nhan > 0 && (
            <Badge className="bg-amber-500/10 text-amber-600 border-0">{stats.don_cho_xac_nhan} đơn chờ duyệt</Badge>
          )}
        </div>
        <div className="p-6 md:p-8">
          {renderContent()}
        </div>
      </main>
    </div>
  );
}
