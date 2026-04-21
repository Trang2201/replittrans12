import { Link } from "wouter";

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" xmlns="http://www.w3.org/2000/svg">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/>
    </svg>
  );
}

function TikTokIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" xmlns="http://www.w3.org/2000/svg">
      <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 00-.79-.05 6.34 6.34 0 00-6.34 6.34 6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.33-6.34V8.69a8.18 8.18 0 004.77 1.52V6.75a4.85 4.85 0 01-1-.06z"/>
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5" xmlns="http://www.w3.org/2000/svg">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
    </svg>
  );
}

function TripAdvisorIcon() {
  return (
    <svg viewBox="0 0 60 40" className="w-7 h-5" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="14" cy="20" rx="12" ry="12" fill="#00AF87"/>
      <ellipse cx="14" cy="20" rx="6" ry="6" fill="white"/>
      <ellipse cx="14" cy="20" rx="3" ry="3" fill="#00AF87"/>
      <ellipse cx="46" cy="20" rx="12" ry="12" fill="#FF0000"/>
      <ellipse cx="46" cy="20" rx="6" ry="6" fill="white"/>
      <ellipse cx="46" cy="20" rx="3" ry="3" fill="#FF0000"/>
    </svg>
  );
}

export function Footer() {
  return (
    <footer className="bg-background text-foreground border-t border-border pt-16 pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center gap-3 mb-6">
              <img src={`${import.meta.env.BASE_URL}images/logo-hungthinh.jpg`} alt="Hưng Thịnh Logo" className="h-10 w-10 rounded-full object-cover" />
              <span className="font-display font-bold text-2xl tracking-tight">Hưng <span className="text-primary">Thịnh</span></span>
            </div>
            <p className="text-muted-foreground max-w-sm leading-relaxed text-balance mb-6">
              Dịch vụ cho thuê xe máy uy tín Đà Nẵng. Khám phá mọi nẻo đường với những chiếc xe chất lượng tốt nhất.
            </p>
            <div className="flex items-center gap-3 flex-wrap">
              <a href="#" aria-label="Facebook" className="w-9 h-9 rounded-full bg-muted hover:bg-[#1877F2] hover:text-white text-muted-foreground flex items-center justify-center transition-all">
                <FacebookIcon />
              </a>
              <a href="#" aria-label="Instagram" className="w-9 h-9 rounded-full bg-muted hover:bg-gradient-to-br hover:from-[#f09433] hover:via-[#e6683c] hover:to-[#bc1888] hover:text-white text-muted-foreground flex items-center justify-center transition-all">
                <InstagramIcon />
              </a>
              <a href="#" aria-label="TikTok" className="w-9 h-9 rounded-full bg-muted hover:bg-black hover:text-white text-muted-foreground flex items-center justify-center transition-all">
                <TikTokIcon />
              </a>
              <a href="#" aria-label="Google" className="w-9 h-9 rounded-full bg-muted hover:bg-white text-muted-foreground flex items-center justify-center transition-all border border-transparent hover:border-gray-200">
                <GoogleIcon />
              </a>
              <a href="#" aria-label="TripAdvisor" className="w-9 h-9 rounded-full bg-muted hover:bg-[#00AF87] text-muted-foreground flex items-center justify-center transition-all">
                <TripAdvisorIcon />
              </a>
            </div>
          </div>

          <div>
            <h4 className="font-display font-bold mb-6">Liên kết nhanh</h4>
            <ul className="space-y-4">
              <li><Link href="/" className="text-muted-foreground hover:text-foreground transition-colors">Trang chủ</Link></li>
              <li><Link href="/xe" className="text-muted-foreground hover:text-foreground transition-colors">Thuê xe</Link></li>
              <li><Link href="/ho-tro" className="text-muted-foreground hover:text-foreground transition-colors">Hỗ trợ</Link></li>
              <li><Link href="/dang-nhap" className="text-muted-foreground hover:text-foreground transition-colors">Đăng nhập</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display font-bold mb-6">Liên hệ</h4>
            <ul className="space-y-4 text-muted-foreground">
              <li>📍 105/11 Trần Xuân Lê, Thanh Khê, Đà Nẵng</li>
              <li>📞 0968 991 537</li>
              <li>✉️ hungthinhhotro@gmail.com</li>
            </ul>
          </div>
        </div>

        <div className="border-t border-border pt-8 flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-muted-foreground">
          <p>© {new Date().getFullYear()} Hưng Thịnh. Tất cả quyền được bảo lưu.</p>
          <div className="flex gap-6">
            <a href="#" className="hover:text-foreground transition-colors">Điều khoản</a>
            <a href="#" className="hover:text-foreground transition-colors">Bảo mật</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
