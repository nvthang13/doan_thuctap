import { BookingStatus, Prisma } from '@prisma/client';

// Một lần đặt không được quá số đêm này (tránh giữ phòng hàng năm trời)
export const MAX_NIGHTS = 30;

// ĐIỀU KIỆN TRÙNG LỊCH - trái tim của hệ thống, chỉ viết ở MỘT chỗ và dùng lại ở mọi nơi.
//
// Hai khoảng ngày "cũ" và "mới" chồng lên nhau khi:
//     checkIn_cũ < checkOut_mới   VÀ   checkOut_cũ > checkIn_mới
//
// Dùng dấu < và > (không có dấu bằng) nên khách cũ trả phòng ngày 12
// thì khách mới vẫn nhận phòng ngày 12 được.
// Booking đã CANCELLED coi như không tồn tại.
export const overlappingBooking = (checkIn: Date, checkOut: Date) =>
  ({
    status: { not: 'CANCELLED' },
    checkIn: { lt: checkOut },
    checkOut: { gt: checkIn },
  }) satisfies Prisma.BookingWhereInput;

// Phòng còn trống = đang hoạt động VÀ không có booking nào trùng lịch
export const availableRoom = (checkIn: Date, checkOut: Date) =>
  ({
    status: 'ACTIVE',
    bookings: { none: overlappingBooking(checkIn, checkOut) },
  }) satisfies Prisma.RoomWhereInput;

// Từ trạng thái bên trái chỉ được chuyển sang các trạng thái bên phải (không nhảy cóc)
const ALLOWED_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['CHECKED_IN', 'CANCELLED'],
  CHECKED_IN: ['COMPLETED'],
  COMPLETED: [],
  CANCELLED: [],
};

export const canTransition = (from: BookingStatus, to: BookingStatus): boolean =>
  ALLOWED_TRANSITIONS[from].includes(to);
