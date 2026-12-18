import { BookingPaymentStatus, BookingStatus, Prisma } from '@prisma/client';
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

// ĐẶT CỌC: tiền có trạng thái riêng (paymentStatus), đi song song với trạng thái đơn (status).
//   Chưa cọc -> Đã đặt cọc -> Đã thanh toán đủ
//                          -> Đã hoàn cọc (khi đơn bị hủy)
type PaymentState = {
  status: BookingStatus;
  paymentStatus: BookingPaymentStatus;
  depositAmount: number;
};

// Thao tác TIỀN có hợp lệ không. Mỗi thao tác chỉ làm được ở đúng một bước của đơn.
export const canChangePayment = (booking: PaymentState, to: BookingPaymentStatus): boolean => {
  const { status, paymentStatus, depositAmount } = booking;
  switch (to) {
    case 'DEPOSITED': // nhận cọc
      return status === 'PENDING' && paymentStatus === 'UNPAID' && depositAmount > 0;
    case 'PAID': // thu đủ. Đang ở mà vẫn UNPAID thì chỉ có thể là đơn không cần cọc
      return (
        status === 'CHECKED_IN' && (paymentStatus === 'DEPOSITED' || paymentStatus === 'UNPAID')
      );
    case 'REFUNDED': // hoàn cọc
      return status === 'CANCELLED' && paymentStatus === 'DEPOSITED';
    default: // không bao giờ quay về UNPAID
      return false;
  }
};

// Điều kiện TIỀN để đơn được đi tiếp, xét sau khi canTransition đã cho phép.
// Trả về lý do bị chặn, hoặc null nếu được đi tiếp.
export const findPaymentBlock = (booking: PaymentState, to: BookingStatus): string | null => {
  if (to === 'CONFIRMED' && booking.depositAmount > 0 && booking.paymentStatus === 'UNPAID') {
    return 'Khách chưa đặt cọc nên chưa thể xác nhận đơn';
  }
  if (to === 'COMPLETED' && booking.paymentStatus !== 'PAID') {
    return 'Khách chưa thanh toán đủ nên chưa thể trả phòng';
  }
  return null;
};
