// Quy ước của cả dự án: ngày nhận/trả phòng là chuỗi "YYYY-MM-DD".
// Khi đưa vào Prisma thì đổi thành Date lúc 00:00 giờ UTC, vì cột kiểu DATE chỉ lưu phần ngày theo UTC.
// Không dùng new Date(2026, 11, 5) vì nó tạo theo giờ máy (UTC+7) và sẽ bị lùi 1 ngày khi lưu.

const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const VIETNAM_OFFSET_MS = 7 * 60 * 60 * 1000;

export const parseDateOnly = (value: string): Date => new Date(`${value}T00:00:00.000Z`);

export const formatDateOnly = (date: Date): string => date.toISOString().slice(0, 10);

// Chặn cả ngày không tồn tại như 2026-02-30:
// JavaScript tự nhảy sang 02/03 nên đổi ngược lại thành chuỗi sẽ khác chuỗi ban đầu.
export const isValidDateOnly = (value: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = parseDateOnly(value);
  return !Number.isNaN(date.getTime()) && formatDateOnly(date) === value;
};

// "Hôm nay" theo giờ Việt Nam, không phụ thuộc server đặt ở múi giờ nào
export const getToday = (now: Date = new Date()): string =>
  formatDateOnly(new Date(now.getTime() + VIETNAM_OFFSET_MS));

// Cộng thêm số ngày (số âm là lùi lại). Trả về Date mới, không sửa Date truyền vào
export const addDays = (date: Date, days: number): Date =>
  new Date(date.getTime() + days * ONE_DAY_MS);

// Số đêm = số ngày chênh lệch. Nhận ngày 10, trả ngày 12 => 2 đêm
export const countNights = (checkIn: Date, checkOut: Date): number =>
  Math.round((checkOut.getTime() - checkIn.getTime()) / ONE_DAY_MS);
