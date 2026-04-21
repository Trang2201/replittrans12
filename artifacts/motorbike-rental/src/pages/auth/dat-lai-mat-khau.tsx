import { useState, useEffect } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Link, useLocation } from "wouter";
import { Loader2, Lock, ArrowLeft, CheckCircle, AlertCircle, Eye, EyeOff } from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export default function DatLaiMatKhau() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const token = new URLSearchParams(window.location.search).get("token") || "";

  const [matKhau, setMatKhau] = useState("");
  const [xacNhan, setXacNhan] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [showXn, setShowXn] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [done, setDone] = useState(false);
  const [tokenInvalid, setTokenInvalid] = useState(false);

  useEffect(() => {
    if (!token) setTokenInvalid(true);
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (matKhau.length < 6) {
      toast({ variant: "destructive", title: "Mật khẩu quá ngắn", description: "Mật khẩu phải có ít nhất 6 ký tự." });
      return;
    }
    if (matKhau !== xacNhan) {
      toast({ variant: "destructive", title: "Mật khẩu không khớp", description: "Vui lòng nhập lại mật khẩu xác nhận." });
      return;
    }
    setIsPending(true);
    try {
      const res = await fetch(`${BASE}/api/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, mat_khau_moi: matKhau }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 400 && data.message?.includes("hết hạn")) {
          setTokenInvalid(true);
        }
        throw new Error(data.message || "Đặt lại mật khẩu thất bại");
      }
      setDone(true);
      setTimeout(() => setLocation("/dang-nhap"), 3000);
    } catch (err: any) {
      toast({ variant: "destructive", title: "Lỗi", description: err.message });
    } finally {
      setIsPending(false);
    }
  };

  return (
    <MainLayout>
      <div className="min-h-[80vh] flex items-center justify-center py-12 px-4 bg-secondary/30">
        <div className="max-w-md w-full bg-card p-8 rounded-3xl border border-border shadow-xl">

          {tokenInvalid ? (
            <div className="text-center space-y-4">
              <div className="flex justify-center">
                <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center">
                  <AlertCircle className="w-8 h-8 text-destructive" />
                </div>
              </div>
              <h2 className="text-2xl font-display font-bold text-foreground">Đường dẫn không hợp lệ</h2>
              <p className="text-muted-foreground text-sm">
                Đường dẫn đặt lại mật khẩu đã hết hạn hoặc không đúng. Vui lòng gửi yêu cầu mới.
              </p>
              <Link href="/quen-mat-khau">
                <Button className="mt-2 rounded-xl">Gửi yêu cầu mới</Button>
              </Link>
            </div>
          ) : done ? (
            <div className="text-center space-y-4">
              <div className="flex justify-center">
                <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                  <CheckCircle className="w-8 h-8 text-green-600 dark:text-green-400" />
                </div>
              </div>
              <h2 className="text-2xl font-display font-bold text-foreground">Đặt lại thành công!</h2>
              <p className="text-muted-foreground text-sm">
                Mật khẩu của bạn đã được cập nhật. Đang chuyển về trang đăng nhập...
              </p>
            </div>
          ) : (
            <>
              <div className="text-center mb-8">
                <div className="flex justify-center mb-4">
                  <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
                    <Lock className="w-7 h-7 text-primary" />
                  </div>
                </div>
                <h2 className="text-2xl font-display font-bold text-foreground">Đặt lại mật khẩu</h2>
                <p className="text-muted-foreground mt-2 text-sm">Nhập mật khẩu mới cho tài khoản của bạn.</p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="pw">Mật khẩu mới</Label>
                  <div className="relative">
                    <Input
                      id="pw"
                      type={showPw ? "text" : "password"}
                      value={matKhau}
                      onChange={e => setMatKhau(e.target.value)}
                      required
                      minLength={6}
                      className="h-12 rounded-xl bg-background pr-10"
                      placeholder="Ít nhất 6 ký tự"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw(v => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="xn">Xác nhận mật khẩu</Label>
                  <div className="relative">
                    <Input
                      id="xn"
                      type={showXn ? "text" : "password"}
                      value={xacNhan}
                      onChange={e => setXacNhan(e.target.value)}
                      required
                      className="h-12 rounded-xl bg-background pr-10"
                      placeholder="Nhập lại mật khẩu mới"
                    />
                    <button
                      type="button"
                      onClick={() => setShowXn(v => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showXn ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {xacNhan && matKhau !== xacNhan && (
                    <p className="text-xs text-destructive">Mật khẩu không khớp</p>
                  )}
                </div>

                <Button
                  type="submit"
                  className="w-full h-12 rounded-xl text-base font-semibold shadow-lg shadow-primary/20"
                  disabled={isPending || (!!xacNhan && matKhau !== xacNhan)}
                >
                  {isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : "Đặt lại mật khẩu"}
                </Button>
              </form>

              <div className="mt-6 text-center">
                <Link href="/dang-nhap" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
                  <ArrowLeft className="w-3.5 h-3.5" /> Quay lại đăng nhập
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </MainLayout>
  );
}
