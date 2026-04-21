import { MainLayout } from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuth } from "@/lib/auth-context";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Link, useLocation } from "wouter";
import { Loader2, CheckCircle2, XCircle } from "lucide-react";
import { useLang } from "@/lib/lang-context";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

function validateEmail(email: string) {
  return /^[^\s@]+@gmail\.com$/i.test(email.trim());
}

function validatePassword(pw: string) {
  return {
    minLength: pw.length >= 8,
    hasUpper: /[A-Z]/.test(pw),
    hasLower: /[a-z]/.test(pw),
    hasDigit: /[0-9]/.test(pw),
  };
}

export default function Register() {
  const [formData, setFormData] = useState({
    ten_tai_khoan: "",
    mat_khau: "",
    ten: "",
    sdt: "",
    email: ""
  });
  const [touched, setTouched] = useState({ email: false, mat_khau: false });
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [consentTouched, setConsentTouched] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const { login } = useAuth();
  const { toast } = useToast();
  const { t } = useLang();
  const [, setLocation] = useLocation();

  const pwRules = validatePassword(formData.mat_khau);
  const pwValid = pwRules.minLength && pwRules.hasUpper && pwRules.hasLower && pwRules.hasDigit;
  const emailValid = !formData.email || validateEmail(formData.email);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ email: true, mat_khau: true });
    setConsentTouched(true);

    if (formData.email && !validateEmail(formData.email)) {
      toast({ variant: "destructive", title: "Email không hợp lệ", description: "Email phải có đuôi @gmail.com" });
      return;
    }
    if (!pwValid) {
      toast({ variant: "destructive", title: "Mật khẩu không hợp lệ", description: "Mật khẩu phải có ít nhất 8 ký tự, bao gồm chữ hoa, chữ thường và chữ số" });
      return;
    }
    if (!consentAccepted) {
      toast({ variant: "destructive", title: "Vui lòng đồng ý điều khoản", description: "Bạn cần chấp nhận chính sách thu thập thông tin để tiếp tục." });
      return;
    }

    setIsPending(true);
    try {
      const res = await fetch(`${BASE}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, vai_tro: "khach" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Đăng ký thất bại");

      login(data.token);
      toast({ title: "Đăng ký thành công", description: "Hãy điền đầy đủ thông tin cá nhân để bắt đầu thuê xe!" });
      setLocation("/tai-khoan?moi=1");
    } catch (err: any) {
      toast({
        variant: "destructive",
        title: "Đăng ký thất bại",
        description: err?.message || "Tên tài khoản hoặc SĐT có thể đã tồn tại",
      });
    } finally {
      setIsPending(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    setTouched(prev => ({ ...prev, [e.target.name]: true }));
  };

  const RuleItem = ({ ok, label }: { ok: boolean; label: string }) => (
    <div className={`flex items-center gap-1.5 text-xs ${ok ? "text-green-500" : "text-muted-foreground"}`}>
      {ok ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> : <XCircle className="w-3.5 h-3.5 shrink-0" />}
      {label}
    </div>
  );

  return (
    <MainLayout>
      <div className="min-h-[80vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-secondary/30">
        <div className="max-w-md w-full bg-card p-8 rounded-3xl border border-border shadow-xl">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-display font-bold text-foreground">{t("auth", "registerTitle")}</h2>
            <p className="text-muted-foreground mt-2">{t("auth", "registerDesc")}</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="ten">{t("auth", "fullName")}</Label>
              <Input id="ten" name="ten" value={formData.ten} onChange={handleChange} required className="h-12 rounded-xl" placeholder="Nguyễn Văn A" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="ten_tai_khoan">{t("auth", "username")}</Label>
                <Input id="ten_tai_khoan" name="ten_tai_khoan" value={formData.ten_tai_khoan} onChange={handleChange} required className="h-12 rounded-xl" placeholder="khach01" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sdt">{t("account", "phone")}</Label>
                <Input id="sdt" name="sdt" value={formData.sdt} onChange={handleChange} className="h-12 rounded-xl" placeholder="0901234567" />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">{t("support", "email")}</Label>
              <Input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                onBlur={handleBlur}
                className={`h-12 rounded-xl ${touched.email && formData.email && !emailValid ? "border-destructive focus-visible:ring-destructive" : ""}`}
                placeholder="ten@gmail.com"
              />
              {touched.email && formData.email && !emailValid && (
                <p className="text-xs text-destructive flex items-center gap-1">
                  <XCircle className="w-3.5 h-3.5" /> Email phải có đuôi @gmail.com
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="mat_khau">{t("auth", "password")}</Label>
              <Input
                id="mat_khau"
                name="mat_khau"
                type="password"
                value={formData.mat_khau}
                onChange={handleChange}
                onBlur={handleBlur}
                className={`h-12 rounded-xl ${touched.mat_khau && formData.mat_khau && !pwValid ? "border-destructive focus-visible:ring-destructive" : ""}`}
                placeholder="••••••••"
              />
              {(touched.mat_khau && formData.mat_khau) && (
                <div className="grid grid-cols-2 gap-1 pt-1">
                  <RuleItem ok={pwRules.minLength} label="Ít nhất 8 ký tự" />
                  <RuleItem ok={pwRules.hasUpper} label="Chữ hoa (A–Z)" />
                  <RuleItem ok={pwRules.hasLower} label="Chữ thường (a–z)" />
                  <RuleItem ok={pwRules.hasDigit} label="Chữ số (0–9)" />
                </div>
              )}
            </div>

            <div className={`flex items-start gap-3 p-3 rounded-xl border ${consentTouched && !consentAccepted ? "border-destructive bg-destructive/5" : "border-border bg-muted/40"}`}>
              <Checkbox
                id="consent"
                checked={consentAccepted}
                onCheckedChange={(checked) => {
                  setConsentAccepted(!!checked);
                  setConsentTouched(true);
                }}
                className="mt-0.5 shrink-0"
              />
              <label htmlFor="consent" className="text-sm text-muted-foreground leading-relaxed cursor-pointer select-none">
                Tôi đồng ý để <span className="font-medium text-foreground">Hưng Thịnh</span> thu thập và xử lý thông tin cá nhân của tôi nhằm mục đích hỗ trợ dịch vụ thuê xe, chăm sóc khách hàng và cải thiện trải nghiệm sử dụng theo{" "}
                <a href="#" className="text-primary hover:underline font-medium" onClick={(e) => e.preventDefault()}>Chính sách Bảo mật</a>.
              </label>
            </div>
            {consentTouched && !consentAccepted && (
              <p className="text-xs text-destructive flex items-center gap-1 -mt-2">
                <XCircle className="w-3.5 h-3.5 shrink-0" /> Bạn cần đồng ý để tiếp tục đăng ký.
              </p>
            )}

            <Button type="submit" className="w-full h-12 rounded-xl text-lg font-semibold shadow-lg shadow-primary/20 mt-2" disabled={isPending}>
              {isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : t("auth", "registerBtn")}
            </Button>
          </form>

          <div className="mt-8 text-center text-sm text-muted-foreground">
            {t("auth", "haveAccount")} <Link href="/dang-nhap" className="font-medium text-primary hover:underline">{t("auth", "loginLink")}</Link>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
