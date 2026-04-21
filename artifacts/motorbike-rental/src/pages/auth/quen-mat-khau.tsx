import { useState } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import { Loader2, Mail, ArrowLeft, CheckCircle } from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export default function QuenMatKhau() {
  const [input, setInput] = useState("");
  const [isPending, setIsPending] = useState(false);
  const [sent, setSent] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    setIsPending(true);
    try {
      const res = await fetch(`${BASE}/api/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: input.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Gửi yêu cầu thất bại");
      setSent(true);
    } catch (err: any) {
      toast({
        variant: "destructive",
        title: "Lỗi",
        description: err.message,
      });
    } finally {
      setIsPending(false);
    }
  };

  return (
    <MainLayout>
      <div className="min-h-[80vh] flex items-center justify-center py-12 px-4 bg-secondary/30">
        <div className="max-w-md w-full bg-card p-8 rounded-3xl border border-border shadow-xl">

          {sent ? (
            <div className="text-center space-y-4">
              <div className="flex justify-center">
                <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                  <CheckCircle className="w-8 h-8 text-green-600 dark:text-green-400" />
                </div>
              </div>
              <h2 className="text-2xl font-display font-bold text-foreground">Đã gửi yêu cầu</h2>
              <p className="text-muted-foreground text-sm leading-relaxed">
                Nếu email của bạn khớp với tài khoản, chúng tôi đã gửi đường dẫn đặt lại mật khẩu. Vui lòng kiểm tra hộp thư (kể cả mục Spam).
              </p>
              <p className="text-xs text-muted-foreground">Đường dẫn có hiệu lực trong <strong>15 phút</strong>.</p>
              <Link href="/dang-nhap">
                <Button variant="outline" className="mt-2 gap-2 rounded-xl">
                  <ArrowLeft className="w-4 h-4" /> Quay lại đăng nhập
                </Button>
              </Link>
            </div>
          ) : (
            <>
              <div className="text-center mb-8">
                <div className="flex justify-center mb-4">
                  <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
                    <Mail className="w-7 h-7 text-primary" />
                  </div>
                </div>
                <h2 className="text-2xl font-display font-bold text-foreground">Quên mật khẩu?</h2>
                <p className="text-muted-foreground mt-2 text-sm">
                  Nhập email hoặc tên tài khoản của bạn để nhận đường dẫn đặt lại.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="input">Email hoặc tên tài khoản</Label>
                  <Input
                    id="input"
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    required
                    className="h-12 rounded-xl bg-background"
                    placeholder="email@example.com hoặc tên tài khoản"
                    autoComplete="email"
                  />
                </div>

                <Button
                  type="submit"
                  className="w-full h-12 rounded-xl text-base font-semibold shadow-lg shadow-primary/20"
                  disabled={isPending}
                >
                  {isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : "Gửi yêu cầu"}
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
