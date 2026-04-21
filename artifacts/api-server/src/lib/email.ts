const AGENTMAIL_BASE = "https://api.agentmail.to/v0";
const AGENTMAIL_INBOX = "motorent@agentmail.to";

function getApiKey(): string | null {
  return process.env.AGENTMAIL_API_KEY ?? null;
}

export interface SendEmailParams {
  to: string;
  subject: string;
  body: string;
}

export async function sendEmail(params: SendEmailParams): Promise<void> {
  const apiKey = getApiKey();
  if (!apiKey) {
    console.error("[email] AGENTMAIL_API_KEY not set — skipping email to:", params.to);
    return;
  }
  try {
    console.log("[email] Sending to:", params.to, "subject:", params.subject);
    const res = await fetch(`${AGENTMAIL_BASE}/inboxes/${AGENTMAIL_INBOX}/messages/send`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        to: params.to,
        subject: params.subject,
        text: params.body,
      }),
    });
    const responseText = await res.text();
    console.log("[email] Response:", res.status, responseText.slice(0, 200));
  } catch (err) {
    console.error("[email] Failed to send email:", err);
  }
}

function fmt(n: number) {
  return n.toLocaleString("vi-VN");
}
function fmtDon(id: number) {
  return "DH" + String(id).padStart(5, "0");
}
function fmtDate(d: string | Date | null) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("vi-VN");
}

export async function emailXacNhanDon(params: {
  email: string;
  ten: string;
  id_don: number;
  ngay_bat_dau: string | Date | null;
  ngay_ket_thuc: string | Date | null;
  tong_tien: number;
}): Promise<void> {
  if (!params.email) return;
  await sendEmail({
    to: params.email,
    subject: `[MotoRent] Xác nhận đơn thuê ${fmtDon(params.id_don)}`,
    body: `Kính gửi ${params.ten},\n\nĐơn thuê xe ${fmtDon(params.id_don)} của bạn đã được xác nhận.\n\n- Ngày bắt đầu: ${fmtDate(params.ngay_bat_dau)}\n- Ngày kết thúc: ${fmtDate(params.ngay_ket_thuc)}\n- Tổng tiền: ${fmt(params.tong_tien)} VNĐ\n\nVui lòng kiểm tra ứng dụng để xem chi tiết và hoàn tất đặt cọc.\n\nTrân trọng,\nMotoRent`,
  });
}

export async function emailThanhToanThanhCong(params: {
  email: string;
  ten: string;
  id_don: number;
  so_tien: number;
  loai: string;
}): Promise<void> {
  if (!params.email) return;
  const loaiStr = params.loai === "tien_coc" ? "đặt cọc" : "thanh toán";
  await sendEmail({
    to: params.email,
    subject: `[MotoRent] Xác nhận ${loaiStr} thành công - ${fmtDon(params.id_don)}`,
    body: `Kính gửi ${params.ten},\n\nChúng tôi xác nhận đã nhận được khoản ${loaiStr} của bạn.\n\n- Đơn thuê: ${fmtDon(params.id_don)}\n- Số tiền: ${fmt(params.so_tien)} VNĐ\n- Hình thức: Online (PayOS)\n\nCảm ơn bạn đã thanh toán. Chúng tôi sẽ liên hệ để hoàn tất các bước tiếp theo.\n\nTrân trọng,\nMotoRent`,
  });
}

export async function emailHopDongSanSang(params: {
  email: string;
  ten: string;
  id_don: number;
  id_hopdong: number;
}): Promise<void> {
  if (!params.email) return;
  await sendEmail({
    to: params.email,
    subject: `[MotoRent] Hợp đồng sẵn sàng ký - ${fmtDon(params.id_don)}`,
    body: `Kính gửi ${params.ten},\n\nHợp đồng cho đơn thuê ${fmtDon(params.id_don)} đã được tạo và sẵn sàng để ký.\n\nVui lòng đăng nhập vào ứng dụng MotoRent để xem và ký hợp đồng.\n\nTrân trọng,\nMotoRent`,
  });
}

export async function emailBanGiaoXe(params: {
  email: string;
  ten: string;
  id_don: number;
  bien_so: string;
  ngay_ban_giao: string | Date | null;
}): Promise<void> {
  if (!params.email) return;
  await sendEmail({
    to: params.email,
    subject: `[MotoRent] Bàn giao xe - ${fmtDon(params.id_don)}`,
    body: `Kính gửi ${params.ten},\n\nXe của bạn đã được bàn giao.\n\n- Đơn thuê: ${fmtDon(params.id_don)}\n- Biển số: ${params.bien_so}\n- Ngày bàn giao: ${fmtDate(params.ngay_ban_giao)}\n\nChúc bạn có chuyến đi vui vẻ! Nếu có vấn đề gì, hãy liên hệ ngay với chúng tôi.\n\nTrân trọng,\nMotoRent`,
  });
}

export async function emailQuenMatKhau(params: {
  email: string;
  ten: string;
  resetUrl: string;
}): Promise<void> {
  if (!params.email) return;
  await sendEmail({
    to: params.email,
    subject: "[Hưng Thịnh] Yêu cầu đặt lại mật khẩu",
    body: `Kính gửi ${params.ten},\n\nChúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn.\n\nNhấp vào đường dẫn sau để tạo mật khẩu mới (có hiệu lực trong 15 phút):\n${params.resetUrl}\n\nNếu bạn không yêu cầu điều này, hãy bỏ qua email này.\n\nTrân trọng,\nHưng Thịnh`,
  });
}

export async function emailThuHoiXe(params: {
  email: string;
  ten: string;
  id_don: number;
  bien_so: string;
  so_tien_phat?: number;
}): Promise<void> {
  if (!params.email) return;
  const phatNote = params.so_tien_phat && params.so_tien_phat > 0
    ? `\n- Phí phát sinh: ${fmt(params.so_tien_phat)} VNĐ`
    : "";
  await sendEmail({
    to: params.email,
    subject: `[MotoRent] Xác nhận trả xe - ${fmtDon(params.id_don)}`,
    body: `Kính gửi ${params.ten},\n\nChúng tôi xác nhận đã nhận lại xe của bạn.\n\n- Đơn thuê: ${fmtDon(params.id_don)}\n- Biển số: ${params.bien_so}${phatNote}\n\nCảm ơn bạn đã sử dụng dịch vụ MotoRent. Hẹn gặp lại!\n\nTrân trọng,\nMotoRent`,
  });
}
