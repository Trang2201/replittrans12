import { lazy, Suspense } from "react";
import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/lib/auth-context";
import { ThemeProvider } from "@/lib/theme-context";
import { LangProvider } from "@/lib/lang-context";
import { FloatingChat } from "@/components/shared/FloatingChat";
import { HelmetProvider } from "react-helmet-async";

import Home from "@/pages/home";
import BikesPage from "@/pages/bikes";
import BikeDetail from "@/pages/bike-detail";
import HoTro from "@/pages/ho-tro";
import HuongDan from "@/pages/huong-dan";
import NotFound from "@/pages/not-found";

const Login = lazy(() => import("@/pages/auth/login"));
const Register = lazy(() => import("@/pages/auth/register"));
const QuenMatKhau = lazy(() => import("@/pages/auth/quen-mat-khau"));
const DatLaiMatKhau = lazy(() => import("@/pages/auth/dat-lai-mat-khau"));
const Booking = lazy(() => import("@/pages/booking"));
const CustomerDashboard = lazy(() => import("@/pages/dashboard/customer-dashboard"));
const StaffDashboard = lazy(() => import("@/pages/dashboard/staff-dashboard"));
const AdminDashboard = lazy(() => import("@/pages/dashboard/admin-dashboard"));
const OrderDetail = lazy(() => import("@/pages/order-detail"));
const CreateOrder = lazy(() => import("@/pages/admin/create-order"));
const ContractDetail = lazy(() => import("@/pages/admin/contract-detail"));
const InvoiceDetail = lazy(() => import("@/pages/admin/invoice-detail"));
const VehicleDetail = lazy(() => import("@/pages/admin/vehicle-detail"));
const Contract = lazy(() => import("@/pages/contract"));
const GioHang = lazy(() => import("@/pages/gio-hang"));
const TaiKhoan = lazy(() => import("@/pages/tai-khoan"));
const ThanhToan = lazy(() => import("@/pages/thanh-toan"));
const ThongBao = lazy(() => import("@/pages/thong-bao"));

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");
const originalFetch = window.fetch;
window.fetch = async (input, init) => {
  const token = localStorage.getItem("token");
  const url = typeof input === "string" ? input : input instanceof Request ? input.url : String(input);
  if (token && (url.startsWith("/api") || url.startsWith(BASE + "/api"))) {
    init = init || {};
    const mergedHeaders = new Headers(init.headers as HeadersInit | undefined);
    mergedHeaders.set("Authorization", `Bearer ${token}`);
    init = { ...init, headers: mergedHeaders };
  }
  return originalFetch(input, init);
};

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function PageLoader() {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

function Router() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/xe" component={BikesPage} />
        <Route path="/xe/:id" component={BikeDetail} />
        <Route path="/ho-tro" component={HoTro} />
        <Route path="/huong-dan" component={HuongDan} />
        <Route path="/dang-nhap" component={Login} />
        <Route path="/dang-ky" component={Register} />
        <Route path="/quen-mat-khau" component={QuenMatKhau} />
        <Route path="/dat-lai-mat-khau" component={DatLaiMatKhau} />
        <Route path="/thanh-toan/:id" component={Booking} />
        <Route path="/don-thue" component={CustomerDashboard} />
        <Route path="/staff" component={StaffDashboard} />
        <Route path="/admin" component={AdminDashboard} />
        <Route path="/admin/don-thue/tao-moi" component={CreateOrder} />
        <Route path="/admin/contracts/:id" component={ContractDetail} />
        <Route path="/admin/invoices/:id" component={InvoiceDetail} />
        <Route path="/admin/orders/:id" component={AdminDashboard} />
        <Route path="/admin/vehicles/:id" component={VehicleDetail} />
        <Route path="/admin/:panel" component={AdminDashboard} />
        <Route path="/don-thue/:id" component={() => <OrderDetail />} />
        <Route path="/hop-dong/:id" component={Contract} />
        <Route path="/gio-hang" component={GioHang} />
        <Route path="/thanh-toan" component={ThanhToan} />
        <Route path="/tai-khoan" component={TaiKhoan} />
        <Route path="/thong-bao" component={ThongBao} />
        <Route component={NotFound} />
      </Switch>
    </Suspense>
  );
}

function App() {
  return (
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <LangProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <AuthProvider>
                <TooltipProvider>
                  <Router />
                  <Toaster />
                  <FloatingChat />
                </TooltipProvider>
              </AuthProvider>
            </WouterRouter>
          </LangProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </HelmetProvider>
  );
}

export default App;
