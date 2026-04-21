import { useRef, useState, useEffect, useCallback } from "react";
import { Helmet } from "react-helmet-async";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Upload, X, Loader2, AlertTriangle } from "lucide-react";
import { useAuth } from "@/lib/auth-context";

const API = import.meta.env.BASE_URL.replace(/\/$/, "") + "/api";

const steps = [
  {
    number: 1,
    title: "Truy cập trang chủ",
    content: [
      { type: "text" as const, text: "Truy cập vào trang chủ của web Hưng Thịnh." },
    ],
  },
  {
    number: 2,
    title: "Đăng ký / Đăng nhập tài khoản",
    content: [
      { type: "text" as const, text: "Nếu bạn chưa có tài khoản, hãy nhấn nút <strong>Đăng ký</strong> ở góc trên bên phải màn hình để đăng ký tài khoản. Nếu bạn đã có tài khoản, vui lòng chọn <strong>Đăng nhập</strong> để có thể tiến hành đặt xe." },
      { type: "image" as const, alt: "Trang chủ" },
    ],
  },
  {
    number: 3,
    title: "Vào trang Thuê xe",
    content: [
      { type: "text" as const, text: "Vào trang <strong>Thuê xe</strong>. Tại đây sẽ hiển thị một trang danh sách toàn bộ xe có thể thuê tại cửa hàng. Bạn có thể gõ tên xe cần tìm vào ô tìm kiếm, hoặc chọn các tiêu chí lọc trong bộ lọc." },
      { type: "image" as const, alt: "Trang thuê xe" },
    ],
  },
  {
    number: 4,
    title: "Xem chi tiết xe",
    content: [
      { type: "text" as const, text: "Chọn xe mà bạn muốn thuê. Sau đó, bạn có thể xem chi tiết về thông tin xe, như loại xe, hãng xe, mô tả xe hay giá thuê của xe như thế nào." },
      { type: "image" as const, alt: "Trang chi tiết xe" },
      { type: "text" as const, text: "Ngoài ra, bạn cũng có thể xem các <strong>đánh giá của những khách hàng trước</strong> đã thuê xe tại Hưng Thịnh để cân nhắc thêm về việc lựa chọn." },
      { type: "image" as const, alt: "Đánh giá từ khách hàng cũ" },
    ],
  },
  {
    number: 5,
    title: "Chọn ngày & đặt xe",
    content: [
      { type: "text" as const, text: "Để tiến hành đặt xe, bạn sẽ chọn <strong>ngày thuê và ngày trả</strong> trên giao diện lịch." },
      { type: "image" as const, alt: "Giao diện lịch đặt xe" },
      { type: "text" as const, text: "Sau khi chọn ngày xong, bạn tiếp tục chọn <strong>khoảng thời gian mong muốn</strong>. Sau đó, nhấn nút <strong>Đặt xe với ngày đã chọn</strong>." },
      { type: "image" as const, alt: "Chọn thời gian nhận và trả xe" },
      { type: "tip" as const, text: "Bạn cũng có thể chọn <strong>Thêm xe vào giỏ hàng</strong> và sau đó chọn thêm nhiều xe khác để thuê cùng một lúc. Nếu bạn thêm xe vào giỏ thì bạn sẽ bấm vào biểu tượng giỏ hàng, tick chọn những xe bạn muốn thuê và tiến hành đặt thuê." },
      { type: "image" as const, alt: "Trang giỏ hàng" },
    ],
  },
  {
    number: 6,
    title: "Điền thông tin thanh toán",
    content: [
      { type: "text" as const, text: "Ở trang <strong>Thanh toán</strong>, bạn sẽ tiến hành điền đầy đủ các thông tin như sau:" },
      { type: "list" as const, items: ["Địa điểm nhận và trả xe", "Thông tin và file ảnh giấy tờ xe của người lái", "Lựa chọn phụ kiện đi kèm mà bạn muốn", "Nhập mã khuyến mãi nếu có"] },
      { type: "image" as const, alt: "Trang thanh toán 1" },
      { type: "image" as const, alt: "Trang thanh toán 2" },
      { type: "text" as const, text: "Sau khi đã điền đủ thông tin, bạn xem và xác nhận lại tổng tiền thuê. Sau đó, nhấn nút <strong>Xác nhận đặt xe</strong>." },
    ],
  },
  {
    number: 7,
    title: "Theo dõi trạng thái đơn thuê",
    content: [
      { type: "text" as const, text: "Để theo dõi trạng thái đơn thuê, bạn chọn mục <strong>Đơn thuê của tôi</strong> từ mục xổ xuống trên avatar. Tại đây, bạn sẽ theo dõi được trạng thái xử lý hiện tại của đơn thuê đã đặt." },
      { type: "image" as const, alt: "Mục đơn thuê của tôi" },
    ],
  },
  {
    number: 8,
    title: "Ký hợp đồng & Thanh toán",
    content: [
      { type: "text" as const, text: "Khi đơn thuê đã được duyệt, sẽ có <strong>thông báo gửi đến email</strong> của bạn và gửi trên hệ thống. Bạn hãy truy cập vào <strong>Đơn thuê của tôi</strong>, chọn đơn ở trạng thái <strong>Chờ ký hợp đồng</strong> và nhấn nút <strong>Ký hợp đồng</strong>, sau đó nhấn <strong>Xác nhận</strong>." },
      { type: "image" as const, alt: "Ký hợp đồng" },
      { type: "image" as const, alt: "Xác nhận ký hợp đồng" },
      { type: "text" as const, text: "Tiếp theo, bạn tiến hành <strong>Thanh toán</strong> cho đơn thuê. Bạn có thể thanh toán online hoặc thanh toán trực tiếp khi đến nhận xe." },
      { type: "image" as const, alt: "Chọn phương thức thanh toán đơn thuê" },
      { type: "text" as const, text: "Sau khi đã thanh toán, bạn sẽ chờ đến ngày nhận xe đã đăng ký và sử dụng xe." },
    ],
  },
  {
    number: 9,
    title: "Trả xe & Hoàn tất",
    content: [
      { type: "text" as const, text: "Khi đến ngày trả xe, bạn sẽ được gửi <strong>email thông báo nhắc lịch trả</strong>. Bạn chỉ cần để xe ở địa điểm trả xe đã đăng ký thì sẽ có nhân viên đến thu lại xe. Sau đó chúng tôi sẽ tính toán lại toàn bộ chi phí phát sinh nếu có và <strong>hoàn lại tiền cọc</strong> cho bạn." },
    ],
  },
];

type ContentItem =
  | { type: "text"; text: string }
  | { type: "image"; alt: string }
  | { type: "tip"; text: string }
  | { type: "list"; items: string[] };

function GuideImage({ alt, imageMap, isAdmin, onUploaded, onRemoved }: {
  alt: string;
  imageMap: Record<string, string>;
  isAdmin: boolean;
  onUploaded: (alt: string, url: string) => void;
  onRemoved: (alt: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const url = imageMap[alt];

  const handleFile = useCallback(async (file: File) => {
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("alt", alt);
      const res = await fetch(`${API}/upload/guide-images`, { method: "POST", body: form });
      if (!res.ok) throw new Error("Upload thất bại");
      const data = await res.json();
      onUploaded(alt, data.url);
    } catch (err: any) {
      alert(err.message || "Lỗi upload ảnh");
    } finally {
      setUploading(false);
    }
  }, [alt, onUploaded]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith("image/")) handleFile(file);
  }, [handleFile]);

  const handleRemove = async () => {
    try {
      await fetch(`${API}/upload/guide-images`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ alt }),
      });
      onRemoved(alt);
    } catch { /* ignore */ }
  };

  if (url) {
    return (
      <div className="relative w-full my-4 group">
        <img
          src={`${import.meta.env.BASE_URL.replace(/\/$/, "")}${url}`}
          alt={alt}
          className="w-full rounded-xl border border-border object-contain max-h-[480px] bg-muted/30"
        />
        <p className="text-xs text-muted-foreground italic text-center mt-1">{alt}</p>
        {isAdmin && (
          <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={() => inputRef.current?.click()}
              className="bg-black/70 text-white text-xs px-2 py-1 rounded-lg flex items-center gap-1 hover:bg-black/90"
            >
              <Upload className="w-3 h-3" /> Thay ảnh
            </button>
            <button
              onClick={handleRemove}
              className="bg-red-600/80 text-white text-xs px-2 py-1 rounded-lg flex items-center gap-1 hover:bg-red-700"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ""; }}
        />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="w-full rounded-xl border-2 border-dashed border-border bg-muted/20 flex flex-col items-center justify-center py-8 gap-1 my-4">
        <p className="text-xs text-muted-foreground italic">{alt}</p>
      </div>
    );
  }

  return (
    <div
      className="w-full rounded-xl border-2 border-dashed border-primary/40 bg-primary/3 hover:border-primary hover:bg-primary/8 transition-colors flex flex-col items-center justify-center py-10 gap-3 my-4 cursor-pointer group"
      onClick={() => inputRef.current?.click()}
      onDrop={handleDrop}
      onDragOver={e => e.preventDefault()}
    >
      {uploading ? (
        <Loader2 className="w-6 h-6 text-primary animate-spin" />
      ) : (
        <Upload className="w-6 h-6 text-primary/50 group-hover:text-primary transition-colors" />
      )}
      <div className="text-center">
        <p className="text-sm font-medium text-primary/70 group-hover:text-primary transition-colors">
          {uploading ? "Đang tải lên..." : "Nhấn hoặc kéo ảnh vào đây"}
        </p>
        <p className="text-xs text-muted-foreground mt-0.5 italic">{alt}</p>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ""; }}
      />
    </div>
  );
}

function StepContent({ items, imageMap, isAdmin, onUploaded, onRemoved }: {
  items: ContentItem[];
  imageMap: Record<string, string>;
  isAdmin: boolean;
  onUploaded: (alt: string, url: string) => void;
  onRemoved: (alt: string) => void;
}) {
  return (
    <div className="space-y-1">
      {items.map((item, i) => {
        if (item.type === "text") {
          return <p key={i} className="text-foreground/85 leading-relaxed" dangerouslySetInnerHTML={{ __html: item.text }} />;
        }
        if (item.type === "image") {
          return <GuideImage key={i} alt={item.alt} imageMap={imageMap} isAdmin={isAdmin} onUploaded={onUploaded} onRemoved={onRemoved} />;
        }
        if (item.type === "tip") {
          return (
            <div key={i} className="bg-primary/5 border border-primary/20 rounded-lg px-4 py-3 my-3">
              <p className="text-sm text-foreground/80 leading-relaxed" dangerouslySetInnerHTML={{ __html: "💡 " + item.text }} />
            </div>
          );
        }
        if (item.type === "list") {
          return (
            <ul key={i} className="space-y-1.5 my-2 pl-1">
              {item.items.map((li, j) => (
                <li key={j} className="flex items-start gap-2 text-foreground/85">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-primary flex-shrink-0" />
                  {li}
                </li>
              ))}
            </ul>
          );
        }
        return null;
      })}
    </div>
  );
}

export default function HuongDan() {
  const { isAdmin, isStaff } = useAuth();
  const canEdit = isAdmin || isStaff;
  const [imageMap, setImageMap] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch(`${API}/upload/guide-images`)
      .then(r => r.json())
      .then(data => setImageMap(data))
      .catch(() => {});
  }, []);

  const handleUploaded = useCallback((alt: string, url: string) => {
    setImageMap(prev => ({ ...prev, [alt]: url }));
  }, []);

  const handleRemoved = useCallback((alt: string) => {
    setImageMap(prev => { const next = { ...prev }; delete next[alt]; return next; });
  }, []);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Helmet>
        <title>Hướng Dẫn Thuê Xe Máy Tại Đà Nẵng | Hưng Thịnh MotoRent</title>
        <meta name="description" content="Hướng dẫn chi tiết cách thuê xe máy tại Hưng Thịnh MotoRent: đăng ký tài khoản, tìm xe, đặt lịch, thanh toán và nhận xe. Đơn giản, nhanh chóng, an toàn." />
        <meta name="keywords" content="hướng dẫn thuê xe máy, cách đặt xe, quy trình thuê xe, thuê xe máy Đà Nẵng" />
        <meta property="og:title" content="Hướng Dẫn Thuê Xe Máy Tại Đà Nẵng" />
        <meta property="og:description" content="Hướng dẫn chi tiết cách thuê xe máy tại Hưng Thịnh MotoRent. Đơn giản, nhanh chóng, an toàn." />
        <meta property="og:url" content="https://hungthinhmotor.replit.app/huong-dan" />
        <meta property="og:image" content="https://hungthinhmotor.replit.app/opengraph.jpg" />
        <meta property="og:locale" content="vi_VN" />
        <meta name="twitter:card" content="summary" />
        <meta name="twitter:title" content="Hướng Dẫn Thuê Xe Máy Tại Đà Nẵng" />
        <meta name="twitter:description" content="Hướng dẫn chi tiết cách thuê xe máy tại Hưng Thịnh MotoRent. Đơn giản, nhanh chóng." />
        <link rel="canonical" href="https://hungthinhmotor.replit.app/huong-dan" />
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "HowTo",
          "name": "Hướng dẫn thuê xe máy tại Hưng Thịnh MotoRent",
          "description": "Các bước để thuê xe máy tại Hưng Thịnh MotoRent, Đà Nẵng.",
          "step": [
            { "@type": "HowToStep", "position": 1, "name": "Truy cập trang chủ", "text": "Truy cập vào trang chủ của Hưng Thịnh MotoRent." },
            { "@type": "HowToStep", "position": 2, "name": "Đăng ký tài khoản", "text": "Tạo tài khoản hoặc đăng nhập nếu đã có." },
            { "@type": "HowToStep", "position": 3, "name": "Chọn xe", "text": "Xem danh sách xe, lọc theo loại và chọn xe phù hợp." },
            { "@type": "HowToStep", "position": 4, "name": "Đặt lịch", "text": "Chọn ngày bắt đầu và kết thúc, thêm vào giỏ hàng." },
            { "@type": "HowToStep", "position": 5, "name": "Thanh toán & Nhận xe", "text": "Thanh toán online và nhận xe tại địa điểm thỏa thuận." }
          ]
        })}</script>
      </Helmet>
      <Navbar />

      <main className="flex-1">
        {/* Hero */}
        <div className="bg-gradient-to-b from-primary/8 to-transparent border-b border-border/50 py-14 px-4 text-center">
          <div className="inline-flex items-center gap-2 bg-primary/10 text-primary text-xs font-semibold px-3 py-1.5 rounded-full mb-4 border border-primary/20">
            Dành cho khách hàng mới
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-3">
            Hướng dẫn đặt xe tại Hưng Thịnh
          </h1>
          <p className="text-muted-foreground max-w-xl mx-auto text-base">
            Chỉ 9 bước đơn giản — từ đăng ký tài khoản đến khi nhận xe và trả xe — bạn đã hoàn thành một trải nghiệm thuê xe trọn vẹn.
          </p>
          {canEdit && (
            <p className="mt-3 text-xs text-primary/70 bg-primary/5 border border-primary/20 inline-block px-3 py-1 rounded-full">
              Chế độ quản trị: nhấn vào ô ảnh để tải ảnh lên
            </p>
          )}
        </div>

        {/* Steps */}
        <div className="max-w-2xl mx-auto px-4 py-12 space-y-0">
          {steps.map((step, idx) => (
            <div key={step.number} className="relative flex gap-5">
              <div className="flex flex-col items-center">
                <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground font-bold text-sm flex items-center justify-center flex-shrink-0 shadow-sm shadow-primary/30 z-10">
                  {step.number}
                </div>
                {idx < steps.length - 1 && (
                  <div className="w-0.5 flex-1 bg-border mt-1 mb-1 min-h-[24px]" />
                )}
              </div>
              <div className={`pb-10 flex-1 min-w-0 ${idx < steps.length - 1 ? "" : "pb-4"}`}>
                <h2 className="text-lg font-bold text-foreground mb-3 mt-1.5">{step.title}</h2>
                <StepContent
                  items={step.content}
                  imageMap={imageMap}
                  isAdmin={canEdit}
                  onUploaded={handleUploaded}
                  onRemoved={handleRemoved}
                />
              </div>
            </div>
          ))}

          {/* Phí phát sinh */}
          <div className="mt-10 rounded-2xl border border-amber-200 dark:border-amber-700/50 bg-amber-50/60 dark:bg-amber-900/10 overflow-hidden">
            <div className="flex items-center gap-3 px-6 py-4 border-b border-amber-200 dark:border-amber-700/50 bg-amber-100/60 dark:bg-amber-800/20">
              <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0" />
              <h3 className="font-bold text-foreground text-base">Các phí phát sinh có thể phát sinh trong quá trình thuê xe</h3>
            </div>
            <div className="px-6 py-4">
              <p className="text-sm text-muted-foreground mb-4">
                Ngoài chi phí thuê xe cơ bản, một số khoản phí bổ sung có thể được tính tùy theo tình trạng thực tế khi trả xe hoặc thay đổi đơn thuê.
              </p>
              <div className="space-y-3">
                {[
                  {
                    title: "Phí thiệt hại xe",
                    desc: "Áp dụng khi xe bị hư hỏng, trầy xước, va chạm trong thời gian thuê. Mức phí tính theo mức độ thiệt hại thực tế và sẽ được thông báo khi kiểm tra xe lúc trả.",
                  },
                  {
                    title: "Phí mất hoặc hư phụ kiện",
                    desc: "Áp dụng khi các phụ kiện đi kèm xe (mũ bảo hiểm, áo mưa, khóa xe, bơm tay,…) bị mất hoặc hư hỏng. Phí tính theo giá trị thực tế của từng phụ kiện.",
                  },
                  {
                    title: "Phí trả xe trễ",
                    desc: "Khi trả xe sau giờ quy định, phí trễ sẽ được tính theo đơn giá thuê theo giờ hoặc theo ngày tùy thời gian trễ. Vui lòng liên hệ trước nếu biết mình sẽ trả trễ để được hỗ trợ.",
                  },
                  {
                    title: "Phí gia hạn thuê xe",
                    desc: "Khi muốn thuê thêm ngày so với đơn ban đầu, phần ngày gia hạn sẽ được tính theo đơn giá thuê hiện hành tại thời điểm gia hạn (có thể khác với đơn giá ban đầu).",
                  },
                  {
                    title: "Phí đổi xe",
                    desc: "Khi có yêu cầu đổi sang xe khác trong thời gian thuê, chênh lệch giá thuê giữa xe cũ và xe mới sẽ được tính lại theo đơn giá hiện hành của xe mới.",
                  },
                ].map((item, i) => (
                  <div key={i} className="flex gap-3 bg-white/70 dark:bg-gray-800/40 rounded-xl px-4 py-3 border border-amber-100 dark:border-amber-800/30">
                    <span className="w-2 h-2 rounded-full bg-amber-500 flex-shrink-0 mt-2" />
                    <div>
                      <p className="font-semibold text-sm text-foreground">{item.title}</p>
                      <p className="text-sm text-muted-foreground leading-relaxed mt-0.5">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-xs text-muted-foreground mt-4 italic">
                * Tất cả các khoản phí phát sinh sẽ được nhân viên thông báo rõ ràng và có xác nhận từ khách hàng trước khi thu.
              </p>
            </div>
          </div>

          {/* Completion banner */}
          <div className="mt-6 rounded-2xl bg-primary/8 border border-primary/20 px-6 py-8 text-center">

            <h3 className="text-lg font-bold text-foreground mb-2">
              Vậy là bạn đã hoàn thành đặt thuê xe trên web Hưng Thịnh rồi!
            </h3>
            <p className="text-muted-foreground text-sm">
              Chúc bạn có một trải nghiệm tuyệt vời trên những con xe xịn xò nhất tại Hưng Thịnh nhé!
            </p>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
