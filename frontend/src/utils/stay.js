import dayjs from 'dayjs';

// Thông tin kỳ nghỉ (ngày ở, số khách) được lưu trên URL:
//   /rooms?checkIn=2026-12-10&checkOut=2026-12-12&adults=2&children=1
// Nhờ vậy F5 không mất, bấm Back quay lại đúng kết quả, và gửi link cho người khác được.

export const API_DATE = 'YYYY-MM-DD';

// [dayjs, dayjs] của RangePicker -> { checkIn, checkOut } để gửi API
export const rangeToStay = (range) => ({
  checkIn: range?.[0]?.format(API_DATE),
  checkOut: range?.[1]?.format(API_DATE),
});

// Ngược lại: { checkIn, checkOut } trên URL -> giá trị cho RangePicker
export const stayToRange = ({ checkIn, checkOut }) =>
  checkIn && checkOut ? [dayjs(checkIn), dayjs(checkOut)] : undefined;

// Các lựa chọn số khách dùng chung cho trang chủ, bộ lọc và trang chi tiết: [{ value: 1, label: 1 }...]
export const toNumberOptions = (from, to) =>
  Array.from({ length: to - from + 1 }, (_, index) => ({ value: from + index, label: from + index }));

export const ADULT_OPTIONS = toNumberOptions(1, 6);
export const CHILD_OPTIONS = toNumberOptions(0, 4); // tối đa 4, khớp MAX_CHILDREN ở backend

// Cùng quy tắc với findCapacityError ở backend: trẻ dưới 12 tuổi không tính vào số khách.
// Vẫn cần kiểm tra dù chỉ được bấm chọn, vì số khách có thể đến từ URL của trang tìm phòng.
export const findCapacityError = ({ capacity }, { adults }) =>
  adults > capacity ? `Loại phòng này chỉ ở tối đa ${capacity} khách từ 12 tuổi` : null;

// Bỏ các ô để trống rồi ghép thành chuỗi query
export const toQueryString = (values) =>
  new URLSearchParams(
    Object.entries(values).filter(
      ([, value]) => value !== undefined && value !== null && value !== '',
    ),
  ).toString();
