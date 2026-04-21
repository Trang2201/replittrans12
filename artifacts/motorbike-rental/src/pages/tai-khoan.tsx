import { useState, useEffect } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import {
  Loader2, User, Phone, MapPin, Lock, CheckCircle, ChevronRight,
  Mail, Globe, UserCheck, Calendar, Pencil, X, Sparkles, CreditCard, BookOpen, Car,
} from "lucide-react";
import { Link } from "wouter";
import { useLang } from "@/lib/lang-context";
import { format } from "date-fns";

const API = import.meta.env.BASE_URL.replace(/\/$/, "") + "/api";

const GIOI_TINH_OPTIONS = [
  { value: "", label: "-- Chưa chọn --" },
  { value: "Nam", label: "Nam" },
  { value: "Nữ", label: "Nữ" },
  { value: "Khác", label: "Khác" },
];

type KhachHangData = {
  id_khach: number;
  ten: string;
  sdt: string | null;
  email: string | null;
  gioi_tinh: string | null;
  quoc_tich: string | null;
  dia_chi: string | null;
  cccd: string | null;
  ho_chieu: string | null;
  bang_lai_xe: string | null;
  ngay_tao: string | null;
  id_phankhuc: number | null;
};

export default function TaiKhoan() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { t } = useLang();
  const u = user as any;

  const isNew = new URLSearchParams(window.location.search).get("moi") === "1";

  const [profile, setProfile] = useState<KhachHangData | null>(null);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(isNew);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    ten: "",
    sdt: "",
    email: "",
    gioi_tinh: "",
    quoc_tich: "",
    dia_chi: "",
    cccd: "",
    ho_chieu: "",
    bang_lai_xe: "",
  });

  const [showPwForm, setShowPwForm] = useState(false);
  const [matKhauCu, setMatKhauCu] = useState("");
  const [matKhauMoi, setMatKhauMoi] = useState("");
  const [xacNhanMK, setXacNhanMK] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    if (!u) return;
    fetch(`${API}/taikhoan/ho-so`)
      .then(r => r.json())
      .then(res => {
        if (res.data) {
          setProfile(res.data);
          setForm({
            ten: res.data.ten || "",
            sdt: res.data.sdt || "",
            email: res.data.email || "",
            gioi_tinh: res.data.gioi_tinh || "",
            quoc_tich: res.data.quoc_tich || "",
            dia_chi: res.data.dia_chi || "",
            cccd: res.data.cccd || "",
            ho_chieu: res.data.ho_chieu || "",
            bang_lai_xe: res.data.bang_lai_xe || "",
          });
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [u]);

  const handleSaveProfile = async () => {
    if (!form.ten.trim()) {
      toast({ variant: "destructive", title: "Lỗi", description: "Họ và tên không được để trống" });
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`${API}/taikhoan/ho-so`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error("Lưu thất bại");
      const updated = data.khach_hang || data.nhan_vien;
      if (updated) {
        setProfile(updated);
        setForm({
          ten: updated.ten || "",
          sdt: updated.sdt || "",
          email: updated.email || "",
          gioi_tinh: updated.gioi_tinh || "",
          quoc_tich: updated.quoc_tich || "",
          dia_chi: updated.dia_chi || "",
          cccd: updated.cccd || "",
          ho_chieu: updated.ho_chieu || "",
          bang_lai_xe: updated.bang_lai_xe || "",
        });
      }
      toast({ title: "Đã lưu", description: "Thông tin cá nhân đã được cập nhật" });
      setEditMode(false);
      if (isNew) window.history.replaceState({}, "", window.location.pathname);
    } catch {
      toast({ variant: "destructive", title: "Lỗi", description: "Không thể lưu thông tin" });
    } finally { setSaving(false); }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (matKhauMoi !== xacNhanMK) { toast({ variant: "destructive", title: "Lỗi", description: "Mật khẩu xác nhận không khớp" }); return; }
    if (matKhauMoi.length < 6) { toast({ variant: "destructive", title: "Lỗi", description: "Mật khẩu mới cần ít nhất 6 ký tự" }); return; }
    setSavingPw(true);
    try {
      const res = await fetch(`${API}/taikhoan/doi-mat-khau`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mat_khau_cu: matKhauCu, mat_khau_moi: matKhauMoi }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Đổi mật khẩu thất bại");
      toast({ title: "Thành công", description: "Đổi mật khẩu thành công" });
      setShowPwForm(false);
      setMatKhauCu(""); setMatKhauMoi(""); setXacNhanMK("");
    } catch (err: any) {
      toast({ variant: "destructive", title: "Lỗi", description: err.message });
    } finally { setSavingPw(false); }
  };

  const Field = ({ icon: Icon, label, value }: { icon: any; label: string; value: string | null | undefined }) => (
    <div className="flex items-start gap-3 py-3 border-b border-border/40 last:border-0">
      <Icon className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <div className="text-xs text-muted-foreground mb-0.5">{label}</div>
        {value
          ? <div className="font-medium text-sm break-words">{value}</div>
          : <div className="text-sm text-muted-foreground/60 italic">Chưa cập nhật</div>}
      </div>
    </div>
  );

  return (
    <MainLayout>
      <div className="bg-secondary/10 min-h-[80vh] py-8">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">

          {/* Welcome banner for new users */}
          {isNew && (
            <div className="bg-primary/10 border border-primary/20 rounded-2xl p-5 flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                <Sparkles className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Chào mừng đến với Hưng Thịnh! 🎉</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Hãy điền đầy đủ thông tin cá nhân để có trải nghiệm thuê xe tốt nhất.
                </p>
              </div>
            </div>
          )}

          {/* Header */}
          <div>
            <h1 className="text-2xl font-bold">{t("account", "title")}</h1>
            <p className="text-muted-foreground text-sm mt-1">{t("account", "subtitle")}</p>
          </div>

          {/* Quick links */}
          {!isNew && (
            <div className="grid grid-cols-2 gap-3">
              <Link href="/don-thue">
                <div className="p-4 bg-card border border-border rounded-xl hover:border-primary/30 hover:shadow-sm transition-all cursor-pointer flex items-center justify-between">
                  <span className="font-medium text-sm">{t("account", "myOrders")}</span>
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </div>
              </Link>
              <Link href="/gio-hang">
                <div className="p-4 bg-card border border-border rounded-xl hover:border-primary/30 hover:shadow-sm transition-all cursor-pointer flex items-center justify-between">
                  <span className="font-medium text-sm">{t("account", "cart")}</span>
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </div>
              </Link>
            </div>
          )}

          {/* Profile card */}
          <div className="bg-card rounded-2xl border border-border shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-border/60 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-muted-foreground" />
                <h2 className="font-semibold">{t("account", "personalInfo")}</h2>
              </div>
              {!editMode && (
                <Button variant="outline" size="sm" onClick={() => setEditMode(true)}>
                  <Pencil className="w-3.5 h-3.5 mr-1.5" />{t("account", "edit")}
                </Button>
              )}
            </div>

            {loading ? (
              <div className="p-8 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
            ) : (
              <div className="p-6">
                {/* Avatar + account info */}
                <div className="flex items-center gap-4 p-4 bg-muted/30 rounded-xl mb-5">
                  <div className="w-14 h-14 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-xl flex-shrink-0">
                    {(u?.ten || u?.ten_tai_khoan || "?")[0]?.toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold">{u?.ten_tai_khoan}</div>
                    <div className="text-sm text-muted-foreground">{u?.vai_tro === "khach" ? "Khách hàng" : u?.vai_tro}</div>
                    {profile?.id_khach && (
                      <div className="text-xs text-muted-foreground/60 mt-0.5">Mã khách: KH{String(profile.id_khach).padStart(4, "0")}</div>
                    )}
                  </div>
                  {profile?.ngay_tao && (
                    <div className="text-xs text-muted-foreground text-right">
                      <div>Ngày tạo</div>
                      <div className="font-medium">{format(new Date(profile.ngay_tao), "dd/MM/yyyy")}</div>
                    </div>
                  )}
                </div>

                {editMode ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="flex items-center gap-1.5"><User className="w-3.5 h-3.5" /> Họ và tên <span className="text-destructive">*</span></Label>
                        <Input value={form.ten} onChange={e => setForm(f => ({ ...f, ten: e.target.value }))} placeholder="Nguyễn Văn A" className="h-11 rounded-xl" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5" /> Số điện thoại</Label>
                        <Input value={form.sdt} onChange={e => setForm(f => ({ ...f, sdt: e.target.value }))} placeholder="0901 234 567" className="h-11 rounded-xl" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="flex items-center gap-1.5"><Mail className="w-3.5 h-3.5" /> Email</Label>
                        <Input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="ten@gmail.com" className="h-11 rounded-xl" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="flex items-center gap-1.5"><UserCheck className="w-3.5 h-3.5" /> Giới tính</Label>
                        <select
                          value={form.gioi_tinh}
                          onChange={e => setForm(f => ({ ...f, gioi_tinh: e.target.value }))}
                          className="w-full h-11 rounded-xl border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                        >
                          {GIOI_TINH_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                        </select>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="flex items-center gap-1.5"><Globe className="w-3.5 h-3.5" /> Quốc tịch</Label>
                        <Input value={form.quoc_tich} onChange={e => setForm(f => ({ ...f, quoc_tich: e.target.value }))} placeholder="Việt Nam" className="h-11 rounded-xl" />
                      </div>
                      <div className="space-y-1.5 sm:col-span-2">
                        <Label className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" /> Địa chỉ</Label>
                        <textarea
                          value={form.dia_chi}
                          onChange={e => setForm(f => ({ ...f, dia_chi: e.target.value }))}
                          placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành phố"
                          rows={3}
                          className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="flex items-center gap-1.5"><CreditCard className="w-3.5 h-3.5" /> CCCD / CMND</Label>
                        <Input value={form.cccd} onChange={e => setForm(f => ({ ...f, cccd: e.target.value }))} placeholder="012345678901" className="h-11 rounded-xl" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="flex items-center gap-1.5"><BookOpen className="w-3.5 h-3.5" /> Hộ chiếu</Label>
                        <Input value={form.ho_chieu} onChange={e => setForm(f => ({ ...f, ho_chieu: e.target.value }))} placeholder="B1234567" className="h-11 rounded-xl" />
                      </div>
                      <div className="space-y-1.5 sm:col-span-2">
                        <Label className="flex items-center gap-1.5"><Car className="w-3.5 h-3.5" /> Bằng lái xe</Label>
                        <Input value={form.bang_lai_xe} onChange={e => setForm(f => ({ ...f, bang_lai_xe: e.target.value }))} placeholder="Số bằng lái xe" className="h-11 rounded-xl" />
                      </div>
                    </div>
                    <div className="flex gap-3 pt-1">
                      <Button variant="outline" className="flex-1" onClick={() => { setEditMode(false); if (profile) setForm({ ten: profile.ten || "", sdt: profile.sdt || "", email: profile.email || "", gioi_tinh: profile.gioi_tinh || "", quoc_tich: profile.quoc_tich || "", dia_chi: profile.dia_chi || "", cccd: profile.cccd || "", ho_chieu: profile.ho_chieu || "", bang_lai_xe: profile.bang_lai_xe || "" }); }}>
                        <X className="w-4 h-4 mr-1.5" />{t("account", "cancel")}
                      </Button>
                      <Button className="flex-1" onClick={handleSaveProfile} disabled={saving}>
                        {saving ? <Loader2 className="w-4 h-4 animate-spin mr-1.5" /> : <CheckCircle className="w-4 h-4 mr-1.5" />}
                        {t("account", "save")}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="divide-y divide-border/40">
                    <Field icon={User} label="Họ và tên" value={profile?.ten} />
                    <Field icon={Phone} label="Số điện thoại" value={profile?.sdt} />
                    <Field icon={Mail} label="Email" value={profile?.email} />
                    <Field icon={UserCheck} label="Giới tính" value={profile?.gioi_tinh} />
                    <Field icon={Globe} label="Quốc tịch" value={profile?.quoc_tich} />
                    <Field icon={MapPin} label="Địa chỉ" value={profile?.dia_chi} />
                    <Field icon={CreditCard} label="CCCD / CMND" value={profile?.cccd} />
                    <Field icon={BookOpen} label="Hộ chiếu" value={profile?.ho_chieu} />
                    <Field icon={Car} label="Bằng lái xe" value={profile?.bang_lai_xe} />
                    {profile?.ngay_tao && (
                      <Field icon={Calendar} label="Ngày tạo tài khoản" value={format(new Date(profile.ngay_tao), "dd/MM/yyyy HH:mm")} />
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Change password */}
          <div className="bg-card rounded-2xl border border-border shadow-sm overflow-hidden">
            <button
              className="w-full px-6 py-4 flex items-center justify-between hover:bg-muted/30 transition-colors"
              onClick={() => setShowPwForm(!showPwForm)}
            >
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-muted-foreground" />
                <h2 className="font-semibold">{t("account", "changePassword")}</h2>
              </div>
              <ChevronRight className={`w-4 h-4 text-muted-foreground transition-transform ${showPwForm ? "rotate-90" : ""}`} />
            </button>

            {showPwForm && (
              <div className="px-6 pb-6 border-t border-border/60 pt-5">
                <form onSubmit={handleChangePassword} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label>{t("account", "currentPass")}</Label>
                    <Input type="password" value={matKhauCu} onChange={e => setMatKhauCu(e.target.value)} placeholder={t("account", "currentPass")} className="h-11 rounded-xl" required />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("account", "newPass")}</Label>
                    <Input type="password" value={matKhauMoi} onChange={e => setMatKhauMoi(e.target.value)} placeholder={t("account", "newPass")} className="h-11 rounded-xl" required />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("account", "confirmPass")}</Label>
                    <Input type="password" value={xacNhanMK} onChange={e => setXacNhanMK(e.target.value)} placeholder={t("account", "confirmPass")} className="h-11 rounded-xl" required />
                  </div>
                  <Button type="submit" className="w-full" disabled={savingPw}>
                    {savingPw ? <Loader2 className="w-4 h-4 animate-spin mr-1.5" /> : null}
                    {t("account", "changePassword")}
                  </Button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
