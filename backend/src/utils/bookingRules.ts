import { BookingStatus, Prisma } from '@prisma/client';
import { FieldError } from './AppError';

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

// PHÒNG ĐANG ĐƯỢC ĐẶT trong khoảng [from, to): dùng lại ĐÚNG điều kiện chống trùng lịch ở trên.
// Nếu khoảng đang xem có chứa hôm nay thì cộng thêm khách đã nhận phòng mà chưa trả:
// theo lịch thì phòng trống từ đêm nay, nhưng thực tế khách vẫn còn trong phòng.
export const occupyingBooking = (from: Date, to: Date, today: Date): Prisma.BookingWhereInput => {
  const overlapping = overlappingBooking(from, to);
  const includesToday = from <= today && today < to;
  return includesToday ? { OR: [overlapping, { status: 'CHECKED_IN' }] } : overlapping;
};

// SỨC CHỨA gồm 2 điều kiện:
//   - người lớn <= maxAdults
//   - người lớn + trẻ em <= capacity (trẻ em được dùng chỗ trống của người lớn)
// Ví dụ phòng 3 khách, tối đa 2 người lớn: nhận 2+1 và 1+2, không nhận 3+0 và 2+2.
// Trả về lỗi của đúng ô nhập sai, hoặc null nếu ở được.
export const findCapacityError = (
  roomType: { capacity: number; maxAdults: number },
  adults: number,
  children: number,
): FieldError | null => {
  if (adults > roomType.maxAdults) {
    return {
      field: 'adults',
      message: `Loại phòng này chỉ ở tối đa ${roomType.maxAdults} người lớn`,
    };
  }
  if (adults + children > roomType.capacity) {
    return {
      field: 'children',
      message: `Loại phòng này chỉ ở tối đa ${roomType.capacity} khách, tính cả trẻ em`,
    };
  }
  return null;
};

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
