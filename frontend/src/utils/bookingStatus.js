// Tên tiếng Việt và màu của từng trạng thái đơn, dùng chung cho trang khách và admin
export const BOOKING_STATUS = {
  PENDING: { label: 'Chờ xác nhận', color: 'orange' },
  CONFIRMED: { label: 'Đã xác nhận', color: 'blue' },
  CHECKED_IN: { label: 'Đang ở', color: 'green' },
  COMPLETED: { label: 'Hoàn tất', color: 'default' },
  CANCELLED: { label: 'Đã hủy', color: 'red' },
};

export const STATUS_OPTIONS = Object.entries(BOOKING_STATUS).map(([value, { label }]) => ({
  value,
  label,
}));

// Trạng thái TIỀN của đơn, tách riêng khỏi trạng thái đơn ở trên
const PAYMENT_STATUS = {
  UNPAID: { label: 'Chưa đặt cọc', color: 'orange' },
  DEPOSITED: { label: 'Đã đặt cọc', color: 'blue' },
  PAID: { label: 'Đã thanh toán đủ', color: 'green' },
  REFUNDED: { label: 'Đã hoàn cọc', color: 'default' },
};

export const PAYMENT_OPTIONS = Object.entries(PAYMENT_STATUS).map(([value, { label }]) => ({
  value,
  label,
}));

// Khách còn trả cọc được không. Chỉ để ẩn hiện nút, backend vẫn kiểm tra lại.
export const canPayDeposit = ({ status, paymentStatus, depositAmount }) =>
  status === 'PENDING' && paymentStatus === 'UNPAID' && depositAmount > 0;

// Nhãn tiền của một đơn. Phần lớn lấy thẳng ở bảng trên, trừ 3 trường hợp:
export const getPaymentTag = ({ status, paymentStatus, depositAmount }) => {
  // Đơn đã hủy mà tiền vẫn "đã cọc" nghĩa là khách sạn còn phải trả lại tiền cho khách
  if (status === 'CANCELLED' && paymentStatus === 'DEPOSITED') {
    return { label: 'Chờ hoàn cọc', color: 'red' };
  }
  // Đã hủy khi chưa cọc: không ai nợ ai, không cần tô màu cho nổi
  if (status === 'CANCELLED' && paymentStatus === 'UNPAID') {
    return { label: 'Chưa đặt cọc', color: 'default' };
  }
  // Đơn không cần cọc (đơn có từ trước khi thêm tính năng cọc)
  if (paymentStatus === 'UNPAID' && depositAmount === 0) {
    return { label: 'Chưa thanh toán', color: 'orange' };
  }
  return PAYMENT_STATUS[paymentStatus];
};

// BƯỚC TIẾP THEO của admin, mỗi đơn chỉ hiện đúng 1 nút chính nên không phải nhớ thứ tự:
//   Đã nhận cọc -> Xác nhận -> Nhận phòng -> Đã thu đủ -> Trả phòng
// Có paymentStatus là đổi trạng thái tiền (kèm số tiền), có status là đổi trạng thái đơn.
// Backend vẫn kiểm tra lại, ở đây chỉ để hiện đúng nút.
export const getNextStep = ({ status, paymentStatus, depositAmount, remainingAmount }) => {
  if (status === 'PENDING') {
    return depositAmount > 0 && paymentStatus === 'UNPAID'
      ? { paymentStatus: 'DEPOSITED', label: 'Đã nhận cọc', amount: depositAmount }
      : { status: 'CONFIRMED', label: 'Xác nhận' };
  }
  if (status === 'CONFIRMED') return { status: 'CHECKED_IN', label: 'Nhận phòng' };
  if (status === 'CHECKED_IN') {
    return paymentStatus === 'PAID'
      ? { status: 'COMPLETED', label: 'Trả phòng' }
      : { paymentStatus: 'PAID', label: 'Đã thu đủ', amount: remainingAmount };
  }
  if (status === 'CANCELLED' && paymentStatus === 'DEPOSITED') {
    return { paymentStatus: 'REFUNDED', label: 'Đã hoàn cọc', amount: depositAmount };
  }
  return null;
};

export const canCancel = (status) => status === 'PENDING' || status === 'CONFIRMED';
