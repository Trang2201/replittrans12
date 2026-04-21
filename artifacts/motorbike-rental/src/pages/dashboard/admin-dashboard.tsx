import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/theme-context";
import { useLocation, useRoute } from "wouter";
import OrderDetail from "@/pages/order-detail";
import {
  LayoutDashboard, Users, Bike, FileText, ClipboardList, MessageSquare,
  BarChart2, Bell, Wrench, Shield, ChevronLeft, ChevronRight,
  CreditCard, Tag, Star, LogOut, Sun, Moon,
  Calendar,
} from "lucide-react";
import { API, authFetch } from "./panels/shared";
import { DashboardPanel } from "./panels/DashboardPanel";
import { DonThuePanel } from "./panels/DonThuePanel";
import { KhachHangPanel } from "./panels/KhachHangPanel";
import { GiayToPanel } from "./panels/GiayToPanel";
import { HopDongPanel } from "./panels/HopDongPanel";
import { HoaDonPanel } from "./panels/HoaDonPanel";
import { KhuyenMaiPanel } from "./panels/KhuyenMaiPanel";
import { XePanel } from "./panels/XePanel";
import { PhuKienPanel } from "./panels/PhuKienPanel";
import { HinhAnhXePanel } from "./panels/HinhAnhXePanel";
import { LichCongViecPanel } from "./panels/LichCongViecPanel";
import { BaoTriPanel } from "./panels/BaoTriPanel";
import { TinNhanPanel } from "./panels/TinNhanPanel";
import { TicketPanel } from "./panels/TicketPanel";
import { TaiKhoanPanel } from "./panels/TaiKhoanPanel";
import { ThongBaoPanel } from "./panels/ThongBaoPanel";
import { WelcomePopup } from "./panels/WelcomePopup";
import { BaoCaoPanel } from "./panels/BaoCaoPanel";
import { DanhGiaPanel } from "./panels/DanhGiaPanel";

type Panel =
  | "dashboard" | "donthue" | "khachhang" | "giayto" | "hopdong" | "hoadon" | "khuyenmai" | "danhgia"
  | "xe"
  | "lichcongviec" | "baotri"
  | "tinnhan" | "ticket"
  | "taikhoan"
  | "thongbao"
  | "baocao";

const SIDEBAR_SECTIONS: { label: string | null; items: { id: Panel; label: string; icon: any }[] }[] = [
  { label: null, items: [{ id: "dashboard", label: "Trang chủ", icon: LayoutDashboard }] },
  {
    label: "KINH DOANH",
    items: [
      { id: "donthue", label: "Đơn Thuê", icon: ClipboardList },
      { id: "khachhang", label: "Khách Hàng", icon: Users },
      { id: "giayto", label: "Giấy Tờ", icon: FileText },
      { id: "hopdong", label: "Hợp Đồng", icon: FileText },
      { id: "hoadon", label: "Hóa Đơn", icon: CreditCard },
      { id: "khuyenmai", label: "Khuyến Mãi", icon: Tag },
      { id: "danhgia", label: "Đánh Giá", icon: Star },
    ],
  },
  {
    label: "TÀI SẢN",
    items: [
      { id: "xe", label: "Xe", icon: Bike },
    ],
  },
  {
    label: "VẬN HÀNH",
    items: [
      { id: "lichcongviec", label: "Lịch Thuê Xe", icon: Calendar },
      { id: "baotri", label: "Bảo Trì", icon: Wrench },
    ],
  },
  {
    label: "HỖ TRỢ",
    items: [
      { id: "tinnhan", label: "Tin Nhắn", icon: MessageSquare },
      { id: "ticket", label: "Ticket", icon: Bell },
    ],
  },
  { label: "HỆ THỐNG", items: [
    { id: "taikhoan", label: "Tài Khoản", icon: Shield },
  ] },
  { label: "BÁO CÁO", items: [{ id: "baocao", label: "Báo Cáo Thống Kê", icon: BarChart2 }] },
];

const SLUG_TO_PANEL: Record<string, Panel> = {
  "dashboard": "dashboard", "don-thue": "donthue", "khach-hang": "khachhang",
  "giay-to": "giayto", "hop-dong": "hopdong", "hoa-don": "hoadon",
  "khuyen-mai": "khuyenmai", "danh-gia": "danhgia", "xe": "xe",
  "lich-cong-viec": "lichcongviec",
  "bao-tri": "baotri",
  "tin-nhan": "tinnhan", "ticket": "ticket",
  "tai-khoan": "taikhoan", "thong-bao": "thongbao", "bao-cao": "baocao",
};

const PANEL_TO_SLUG: Record<Panel, string> = {
  dashboard: "dashboard", donthue: "don-thue", khachhang: "khach-hang",
  giayto: "giay-to", hopdong: "hop-dong", hoadon: "hoa-don", khuyenmai: "khuyen-mai", danhgia: "danh-gia",
  xe: "xe",
  lichcongviec: "lich-cong-viec", baotri: "bao-tri",
  tinnhan: "tin-nhan", ticket: "ticket",
  taikhoan: "tai-khoan",
  thongbao: "thong-bao", baocao: "bao-cao",
};

function PanelContent({ panel }: { panel: Panel }) {
  switch (panel) {
    case "dashboard": return <DashboardPanel />;
    case "donthue": return <DonThuePanel />;
    case "khachhang": return <KhachHangPanel />;
    case "giayto": return <GiayToPanel />;
    case "hopdong": return <HopDongPanel />;
    case "hoadon": return <HoaDonPanel />;
    case "khuyenmai": return <KhuyenMaiPanel />;
    case "danhgia": return <DanhGiaPanel />;
    case "xe": return <XePanel />;
    case "lichcongviec": return <LichCongViecPanel />;
    case "baotri": return <BaoTriPanel />;
    case "tinnhan": return <TinNhanPanel />;
    case "ticket": return <TicketPanel />;
    case "taikhoan": return <TaiKhoanPanel />;
    case "thongbao": return <ThongBaoPanel />;
    case "baocao": return <BaoCaoPanel />;
    default: return <div className="text-center text-gray-400 py-20">Chọn mục từ thanh bên</div>;
  }
}

export default function AdminDashboard() {
  const { user, isAuthenticated, isAdmin, isStaff, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [, setLocation] = useLocation();
  const [matchPanel, params] = useRoute("/admin/:panel");
  const [matchOrder, orderParams] = useRoute("/admin/orders/:id");
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showPopup, setShowPopup] = useState(false);
  const [chuaDocCount, setChuaDocCount] = useState(0);
  const [chuaDocMsgCount, setChuaDocMsgCount] = useState(0);

  const activePanel: Panel = matchOrder
    ? "donthue"
    : (matchPanel && params?.panel && SLUG_TO_PANEL[params.panel])
      ? SLUG_TO_PANEL[params.panel]
      : "dashboard";

  useEffect(() => {
    if (!isAuthenticated) { setLocation("/dang-nhap"); return; }
    if (!isStaff && !isAdmin) { setLocation("/dashboard"); return; }
    if (!matchPanel && !matchOrder) { setLocation("/admin/dashboard"); }
  }, [isAuthenticated, isAdmin, isStaff, matchPanel, matchOrder]);

  useEffect(() => {
    if (!isAuthenticated || (!isStaff && !isAdmin)) return;
    const key = "admin_popup_shown_" + (new Date().toDateString());
    if (!sessionStorage.getItem(key)) {
      sessionStorage.setItem(key, "1");
      setShowPopup(true);
    }
  }, [isAuthenticated, isStaff, isAdmin]);

  useEffect(() => {
    if (!isAuthenticated || (!isStaff && !isAdmin)) return;
    const fetchMsgCount = () => {
      authFetch(`${API}/tinnhan/conversations`).then(r => r.json()).then(d => {
        const convs = d.data || [];
        setChuaDocMsgCount(convs.filter((c: any) => c.nguoi_gui_cuoi === "khach").length);
      }).catch(() => {});
    };
    fetchMsgCount();
    const interval = setInterval(fetchMsgCount, 10000);
    return () => clearInterval(interval);
  }, [isAuthenticated, isStaff, isAdmin]);

  useEffect(() => {
    if (!isAuthenticated || (!isStaff && !isAdmin)) return;
    const fetchCount = () => {
      authFetch(`${API}/thongbaoadmin/chua-doc`).then(r => r.json()).then(d => setChuaDocCount(d.count || 0)).catch(() => {});
    };
    fetchCount();
    const interval = setInterval(fetchCount, 60000);
    let delayTimer: ReturnType<typeof setTimeout> | null = null;
    const handleNotifRead = () => {
      if (delayTimer) clearTimeout(delayTimer);
      delayTimer = setTimeout(fetchCount, 10000);
    };
    window.addEventListener("admin-notif-read", handleNotifRead);
    return () => {
      clearInterval(interval);
      window.removeEventListener("admin-notif-read", handleNotifRead);
      if (delayTimer) clearTimeout(delayTimer);
    };
  }, [isAuthenticated, isStaff, isAdmin]);

  const handleNav = (id: Panel) => { setLocation(`/admin/${PANEL_TO_SLUG[id]}`); setMobileOpen(false); };
  const currentLabel = matchOrder
    ? `Chi tiết đơn thuê #${orderParams?.id}`
    : SIDEBAR_SECTIONS.flatMap(s => s.items).find(i => i.id === activePanel)?.label || "Dashboard";

  const SidebarContent = (
    <aside className={`${collapsed ? "w-16" : "w-56"} bg-white dark:bg-gray-900 border-r dark:border-gray-800 flex flex-col h-full transition-all duration-300 flex-shrink-0`}>
      <div className={`flex items-center ${collapsed ? "justify-center px-3" : "justify-between px-4"} py-4 border-b dark:border-gray-800`}>
        {!collapsed && <span className="font-bold text-gray-900 dark:text-white text-sm truncate">Hưng Thịnh Admin</span>}
        <button onClick={() => setCollapsed(p => !p)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 flex-shrink-0">
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>
      <nav className="flex-1 overflow-y-auto py-3 px-2">
        {SIDEBAR_SECTIONS.map((section, si) => (
          <div key={si} className={si > 0 ? "mt-1.5" : ""}>
            {section.label && !collapsed && (
              <div className="px-2 py-1.5 text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">{section.label}</div>
            )}
            {section.label && collapsed && <div className="border-t dark:border-gray-700/50 my-1.5 mx-2" />}
            {section.items.map(item => {
              const active = activePanel === item.id;
              const badge = item.id === "tinnhan" ? chuaDocMsgCount : 0;
              return (
                <button key={item.id} onClick={() => handleNav(item.id)} title={collapsed ? item.label : undefined}
                  className={`w-full flex items-center ${collapsed ? "justify-center" : "gap-2.5"} px-2 py-2 rounded-lg text-sm font-medium transition-all mb-0.5 ${active ? "bg-primary/10 text-primary" : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white"}`}>
                  <item.icon className={`${collapsed ? "w-5 h-5" : "w-4 h-4"} flex-shrink-0`} />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                  {!collapsed && badge > 0 && (
                    <span className="ml-auto flex-shrink-0 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center leading-none">
                      {badge > 9 ? "9+" : badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="px-2 pb-3 pt-2 border-t dark:border-gray-800 space-y-1">
        <button onClick={toggleTheme} className={`w-full flex items-center ${collapsed ? "justify-center" : "gap-2"} px-2 py-2 text-xs text-gray-500 dark:text-gray-400 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800`}>
          {theme === "dark" ? <Sun className="w-4 h-4 flex-shrink-0" /> : <Moon className="w-4 h-4 flex-shrink-0" />}
          {!collapsed && (theme === "dark" ? "Chế độ sáng" : "Chế độ tối")}
        </button>
        <button onClick={logout} className={`w-full flex items-center ${collapsed ? "justify-center" : "gap-2"} px-2 py-2 text-xs text-red-500 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20`}>
          <LogOut className="w-4 h-4 flex-shrink-0" />
          {!collapsed && "Đăng xuất"}
        </button>
      </div>
    </aside>
  );

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-950 overflow-hidden">
      {showPopup && <WelcomePopup onClose={() => setShowPopup(false)} />}
      <div className="hidden md:flex h-full">{SidebarContent}</div>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 h-full">{SidebarContent}</div>
        </div>
      )}
      <main className="flex-1 flex flex-col overflow-hidden min-w-0">
        <header className="h-14 bg-white dark:bg-gray-900 border-b dark:border-gray-800 flex items-center px-4 gap-3 flex-shrink-0">
          <button className="md:hidden text-gray-500 p-1" onClick={() => setMobileOpen(true)}>
            <ChevronRight className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2 text-sm min-w-0">
            <span className="text-gray-400 hidden sm:block">Admin</span>
            <ChevronRight className="w-3 h-3 text-gray-300 hidden sm:block" />
            <span className="font-semibold text-gray-900 dark:text-white truncate">{currentLabel}</span>
          </div>
          <div className="ml-auto flex items-center gap-3">
            <button onClick={() => handleNav("thongbao")} className="relative p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors" title="Thông báo nội bộ">
              <Bell className="w-5 h-5" />
              {chuaDocCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-0.5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center leading-none">
                  {chuaDocCount > 99 ? "99+" : chuaDocCount}
                </span>
              )}
            </button>
            <div className="text-right hidden sm:block">
              <div className="text-xs font-medium text-gray-900 dark:text-white">{user?.ten || user?.ten_tai_khoan || "Admin"}</div>
              <div className="text-xs text-gray-400">{user?.vai_tro === "admin" ? "Quản trị viên" : "Nhân viên"}</div>
            </div>
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white text-sm font-bold">
              {(user?.ten || user?.ten_tai_khoan || "A")[0].toUpperCase()}
            </div>
          </div>
        </header>
        <div className="flex-1 overflow-y-auto p-5 md:p-6">
          {matchOrder
            ? <OrderDetail adminMode={true} />
            : <PanelContent panel={activePanel} />}
        </div>
      </main>
    </div>
  );
}
