// Tài khoản nhận tiền cọc, đọc từ file .env (không đưa lên GitHub). Chưa điền thì dùng số minh họa.
const { VITE_BANK_ID, VITE_BANK_NAME, VITE_BANK_ACCOUNT, VITE_BANK_HOLDER, VITE_MOCK_PAYMENT } =
  import.meta.env;

export const DEPOSIT_ACCOUNT = {
  bank: VITE_BANK_NAME || 'Ngân hàng ABC (minh họa)',
  number: VITE_BANK_ACCOUNT || '0000 0000 0000',
  holder: VITE_BANK_HOLDER || 'KHACH SAN BEN SONG',
};

// Biến .env luôn là chuỗi, nên phải so sánh với 'true' (chuỗi 'false' vẫn được coi là đúng)
export const IS_MOCK_PAYMENT = VITE_MOCK_PAYMENT === 'true';

// Nội dung chuyển khoản là mã đơn bỏ dấu gạch ngang, vì ngân hàng thường xóa ký tự đặc biệt.
// Admin chép nội dung này vào ô tìm đơn vẫn ra, backend tự thêm lại dấu gạch.
export const getTransferContent = ({ code }) => code.replace('-', '');

// Link ảnh QR do VietQR tạo, đã điền sẵn số tiền và nội dung là mã đơn.
// Chưa cấu hình tài khoản thì trả về null để không hiện QR của tài khoản không có thật.
export const getDepositQrUrl = (booking) => {
  if (!VITE_BANK_ID || !VITE_BANK_ACCOUNT) return null;
  const params = new URLSearchParams({
    amount: booking.depositAmount,
    addInfo: getTransferContent(booking),
    accountName: DEPOSIT_ACCOUNT.holder,
  });
  return `https://img.vietqr.io/image/${VITE_BANK_ID}-${VITE_BANK_ACCOUNT}-qr_only.png?${params}`;
};
