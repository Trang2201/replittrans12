import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/theme-context";
import { useLang } from "@/lib/lang-context";
import { LogOut, Menu, User, ShieldCheck, Sun, Moon, ShoppingCart, ClipboardList, Bell, Languages } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const API = import.meta.env.BASE_URL.replace(/\/$/, "") + "/api";

export function Navbar() {
  const [location] = useLocation();
  const { user, isAuthenticated, isStaff, isAdmin, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { lang, toggleLang, t } = useLang();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);

  const isActive = (path: string) => location === path;
  const isCustomer = isAuthenticated && !isStaff && !isAdmin;

  useEffect(() => {
    if (!isCustomer) { setCartCount(0); setUnreadCount(0); return; }
    let cancelled = false;
    fetch(`${API}/giohang`)
      .then(r => r.ok ? r.json() : null)
      .then(data => { if (!cancelled && data) setCartCount(data.chi_tiet?.length || 0); })
      .catch(() => {});
    fetch(`${API}/thongbao/unread-count`)
      .then(r => r.ok ? r.json() : null)
      .then(data => { if (!cancelled && data) setUnreadCount(data.count || 0); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [isCustomer, location]);

  const CartIcon = () => (
    <Link href="/gio-hang" className="relative flex items-center justify-center w-12 h-12 rounded-xl hover:bg-secondary/80 transition-colors">
      <ShoppingCart className="w-5 h-5" />
      {cartCount > 0 && (
        <span className="absolute -top-1 -right-1 w-5 h-5 bg-primary text-primary-foreground text-xs font-bold rounded-full flex items-center justify-center leading-none">
          {cartCount > 9 ? "9+" : cartCount}
        </span>
      )}
    </Link>
  );

  const BellIcon = () => (
    <Link href="/thong-bao" className="relative flex items-center justify-center w-12 h-12 rounded-xl hover:bg-secondary/80 transition-colors">
      <Bell className="w-5 h-5" />
      {unreadCount > 0 && (
        <span className="absolute -top-1 -right-1 w-5 h-5 bg-destructive text-destructive-foreground text-xs font-bold rounded-full flex items-center justify-center leading-none">
          {unreadCount > 9 ? "9+" : unreadCount}
        </span>
      )}
    </Link>
  );

  const ThemeToggle = () => (
    <button
      onClick={toggleTheme}
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-sm font-medium transition-all duration-200 hover:border-primary hover:text-primary"
      aria-label="Toggle theme"
    >
      {theme === "dark" ? (
        <>
          <Sun className="w-4 h-4" />
          <span className="hidden sm:inline">Light</span>
        </>
      ) : (
        <>
          <Moon className="w-4 h-4" />
          <span className="hidden sm:inline">Dark</span>
        </>
      )}
    </button>
  );

  const LangToggle = () => (
    <button
      onClick={toggleLang}
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-sm font-medium transition-all duration-200 hover:border-primary hover:text-primary"
      aria-label="Toggle language"
      title={lang === "vi" ? "Switch to English" : "Chuyển sang Tiếng Việt"}
    >
      <Languages className="w-4 h-4" />
      <span className="font-semibold">{lang === "vi" ? "EN" : "VI"}</span>
    </button>
  );

  return (
    <header className="fixed top-0 left-0 right-0 z-50 glass-nav transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          <Link href="/" className="flex items-center gap-3 group">
            <picture>
              <source srcSet={`${import.meta.env.BASE_URL}images/logo-hungthinh.webp`} type="image/webp" />
              <img src={`${import.meta.env.BASE_URL}images/logo-hungthinh.jpg`} alt="Hưng Thịnh Logo" className="h-10 w-10 rounded-full object-cover shadow-lg shadow-primary/20 group-hover:shadow-primary/40 transition-all duration-300 group-hover:-translate-y-0.5" width={40} height={40} />
            </picture>
            <span className="font-bold text-xl tracking-tight">Hưng <span className="text-primary">Thịnh</span></span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-6">
            <Link href="/" className={`font-medium transition-colors hover:text-primary ${isActive("/") ? "text-primary" : "text-foreground/80"}`}>{t("nav", "home")}</Link>
            <Link href="/xe" className={`font-medium transition-colors hover:text-primary ${isActive("/xe") ? "text-primary" : "text-foreground/80"}`}>{t("nav", "rent")}</Link>
            <Link href="/huong-dan" className={`font-medium transition-colors hover:text-primary ${isActive("/huong-dan") ? "text-primary" : "text-foreground/80"}`}>Hướng dẫn</Link>
            <Link href="/ho-tro" className={`font-medium transition-colors hover:text-primary ${isActive("/ho-tro") ? "text-primary" : "text-foreground/80"}`}>{t("nav", "support")}</Link>

            <LangToggle />
            <ThemeToggle />

            {isCustomer && <BellIcon />}
            {isCustomer && <CartIcon />}

            {isAuthenticated ? (
              <div className="flex items-center gap-2">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="gap-2 px-2 hover:bg-secondary/80">
                      <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary">
                        <User className="w-4 h-4" />
                      </div>
                      <span className="font-medium max-w-[120px] truncate">{(user as any)?.ten || (user as any)?.ten_tai_khoan}</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56 rounded-xl bg-white text-gray-900 border border-gray-200 shadow-lg">
                    <div className="px-3 py-2 text-sm text-gray-500 border-b border-gray-100 mb-1">
                      {isAdmin ? t("nav", "adminAccount") : isStaff ? t("nav", "staffAccount") : t("nav", "customerAccount")}
                    </div>
                    {isAdmin ? (
                      <Link href="/admin">
                        <DropdownMenuItem className="cursor-pointer font-medium text-primary focus:text-primary focus:bg-primary/5">
                          <ShieldCheck className="w-4 h-4 mr-2" /> {t("nav", "admin")}
                        </DropdownMenuItem>
                      </Link>
                    ) : isStaff ? (
                      <Link href="/staff">
                        <DropdownMenuItem className="cursor-pointer font-medium text-primary focus:text-primary focus:bg-primary/5">
                          <ShieldCheck className="w-4 h-4 mr-2" /> {t("nav", "staff")}
                        </DropdownMenuItem>
                      </Link>
                    ) : (
                      <>
                        <Link href="/tai-khoan">
                          <DropdownMenuItem className="cursor-pointer">
                            <User className="w-4 h-4 mr-2" /> {t("nav", "account")}
                          </DropdownMenuItem>
                        </Link>
                        <Link href="/don-thue">
                          <DropdownMenuItem className="cursor-pointer">
                            <ClipboardList className="w-4 h-4 mr-2" /> {t("nav", "myOrders")}
                          </DropdownMenuItem>
                        </Link>
                      </>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem className="text-destructive focus:text-destructive cursor-pointer" onClick={logout}>
                      <LogOut className="w-4 h-4 mr-2" /> {t("nav", "logout")}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <Link href="/dang-nhap">
                  <Button variant="ghost" className="font-medium hover:bg-secondary">{t("nav", "login")}</Button>
                </Link>
                <Link href="/dang-ky">
                  <Button className="font-semibold shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 transition-all hover:-translate-y-0.5 rounded-xl text-primary-foreground">{t("nav", "register")}</Button>
                </Link>
              </div>
            )}
          </nav>

          {/* Mobile: bell + cart + lang + theme + hamburger */}
          <div className="md:hidden flex items-center gap-1">
            {isCustomer && <BellIcon />}
            {isCustomer && <CartIcon />}
            <LangToggle />
            <ThemeToggle />
            <Button variant="ghost" size="icon" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
              <Menu className="w-6 h-6" />
            </Button>
          </div>
        </div>
      </div>

      {/* Mobile Nav */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-background border-b border-border px-4 py-6 shadow-xl animate-in slide-in-from-top-2 transition-colors duration-300">
          <div className="flex flex-col gap-4">
            <Link href="/" className="font-medium px-2 py-3 min-h-[48px] flex items-center" onClick={() => setMobileMenuOpen(false)}>{t("nav", "home")}</Link>
            <Link href="/xe" className="font-medium px-2 py-3 min-h-[48px] flex items-center" onClick={() => setMobileMenuOpen(false)}>{t("nav", "rent")}</Link>
            <Link href="/huong-dan" className="font-medium px-2 py-3 min-h-[48px] flex items-center" onClick={() => setMobileMenuOpen(false)}>Hướng dẫn</Link>
            <Link href="/ho-tro" className="font-medium px-2 py-3 min-h-[48px] flex items-center" onClick={() => setMobileMenuOpen(false)}>{t("nav", "support")}</Link>
            {isCustomer && (
              <Link href="/thong-bao" className="font-medium px-2 py-3 min-h-[48px] flex items-center gap-2" onClick={() => setMobileMenuOpen(false)}>
                <Bell className="w-4 h-4" /> {t("nav", "notifications")}
                {unreadCount > 0 && <span className="bg-destructive text-destructive-foreground text-xs font-bold px-1.5 py-0.5 rounded-full">{unreadCount}</span>}
              </Link>
            )}
            {isCustomer && (
              <Link href="/gio-hang" className="font-medium px-2 py-3 min-h-[48px] flex items-center gap-2" onClick={() => setMobileMenuOpen(false)}>
                <ShoppingCart className="w-4 h-4" /> {t("nav", "cart")}
                {cartCount > 0 && <span className="bg-primary text-primary-foreground text-xs font-bold px-1.5 py-0.5 rounded-full">{cartCount}</span>}
              </Link>
            )}
            <hr className="border-border" />
            {isAuthenticated ? (
              <>
                <Link
                  href={isAdmin ? "/admin" : isStaff ? "/staff" : "/don-thue"}
                  className="font-medium px-2 py-3 min-h-[48px] flex items-center text-primary"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {isAdmin ? t("nav", "admin") : isStaff ? t("nav", "staff") : t("nav", "dashboard")}
                </Link>
                <Button
                  variant="outline"
                  className="justify-start text-destructive border-destructive/20"
                  onClick={() => { logout(); setMobileMenuOpen(false); }}
                >
                  <LogOut className="w-4 h-4 mr-2" /> {t("nav", "logout")}
                </Button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-3 mt-2">
                <Link href="/dang-nhap" onClick={() => setMobileMenuOpen(false)}>
                  <Button variant="outline" className="w-full">{t("nav", "login")}</Button>
                </Link>
                <Link href="/dang-ky" onClick={() => setMobileMenuOpen(false)}>
                  <Button className="w-full shadow-lg shadow-primary/20 text-primary-foreground">{t("nav", "register")}</Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
