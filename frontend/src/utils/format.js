import dayjs from 'dayjs';

const priceFormatter = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });

// 1500000 -> "1.500.000 ₫"
export const formatPrice = (value) => priceFormatter.format(value);

// "2026-12-05" -> "05/12/2026"
export const formatDate = (value) => dayjs(value).format('DD/MM/YYYY');

// "2026-12-05T02:30:00.000Z" -> "09:30 05/12/2026" theo giờ máy người xem, chưa có thì trả null
export const formatDateTime = (value) => (value ? dayjs(value).format('HH:mm DD/MM/YYYY') : null);

// Khoảng ngày ở viết gọn cho bảng: "17/12 đến 20/12/2026". Qua năm mới thì ghi đủ cả 2 năm.
export const formatStay = ({ checkIn, checkOut }) => {
  const isSameYear = checkIn.slice(0, 4) === checkOut.slice(0, 4);
  return `${dayjs(checkIn).format(isSameYear ? 'DD/MM' : 'DD/MM/YYYY')} đến ${formatDate(checkOut)}`;
};

// { adults: 2, children: 1 } -> "2 người lớn, 1 trẻ em"
// \u00a0 là dấu cách không ngắt dòng: ô hẹp thì xuống dòng sau dấu phẩy, không tách "trẻ" khỏi "em"
export const formatGuests = ({ adults, children }) =>
  children > 0
    ? `${adults}\u00a0người\u00a0lớn, ${children}\u00a0trẻ\u00a0em`
    : `${adults}\u00a0người\u00a0lớn`;

// Phòng 4 khách nhưng chỉ 2 người lớn -> "4 khách (2 người lớn)"
export const formatCapacity = ({ capacity, maxAdults }) =>
  maxAdults < capacity ? `${capacity} khách (${maxAdults} người lớn)` : `${capacity} khách`;

// Cho ô nhập tiền InputNumber: hiện 1.500.000 nhưng giá trị vẫn là số 1500000
export const priceInputProps = {
  min: 0,
  step: 50000,
  formatter: (value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, '.'),
  parser: (text) => text.replace(/\D/g, ''),
};
