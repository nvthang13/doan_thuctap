import dayjs from 'dayjs';

const priceFormatter = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });

// 1500000 -> "1.500.000 ₫"
export const formatPrice = (value) => priceFormatter.format(value);

// "2026-12-05" -> "05/12/2026"
export const formatDate = (value) => dayjs(value).format('DD/MM/YYYY');

// { adults: 2, children: 1 } -> "2 người lớn, 1 trẻ em"
export const formatGuests = ({ adults, children }) =>
  children > 0 ? `${adults} người lớn, ${children} trẻ em` : `${adults} người lớn`;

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
