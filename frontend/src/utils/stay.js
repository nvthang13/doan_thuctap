import dayjs from 'dayjs';

// Thông tin kỳ nghỉ (ngày ở, số khách) được lưu trên URL:
//   /rooms?checkIn=2026-12-10&checkOut=2026-12-12&guests=2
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

export const countNights = ({ checkIn, checkOut }) => dayjs(checkOut).diff(dayjs(checkIn), 'day');

// Bỏ các ô để trống rồi ghép thành chuỗi query
export const toQueryString = (values) =>
  new URLSearchParams(
    Object.entries(values).filter(([, value]) => value !== undefined && value !== null && value !== ''),
  ).toString();
