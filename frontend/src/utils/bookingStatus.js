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

// Bước tiếp theo admin được bấm. Backend vẫn kiểm tra lại, ở đây chỉ để hiện đúng nút.
export const NEXT_STEP = {
  PENDING: { status: 'CONFIRMED', label: 'Xác nhận' },
  CONFIRMED: { status: 'CHECKED_IN', label: 'Nhận phòng' },
  CHECKED_IN: { status: 'COMPLETED', label: 'Trả phòng' },
};

export const canCancel = (status) => status === 'PENDING' || status === 'CONFIRMED';
