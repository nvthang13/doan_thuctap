import { BookingPaymentStatus, BookingStatus } from '@prisma/client';
import { countNights } from './date';

// Khách phải đặt cọc bao nhiêu phần trăm tổng tiền. Muốn đổi chính sách thì chỉ sửa ở đây.
export const DEPOSIT_PERCENT = 30;

// BÁO GIÁ - chỗ DUY NHẤT tính tiền cho một kỳ nghỉ.
// Trang xem giá và lúc tạo đơn đều gọi hàm này, nên giá khách xem và giá bị tính không thể khác nhau.
// Tiền VND là số nguyên nên mọi kết quả đều làm tròn về số nguyên.
export const buildQuote = (pricePerNight: number, checkIn: Date, checkOut: Date) => {
  const nights = countNights(checkIn, checkOut);
  const subtotal = pricePerNight * nights;
  const totalPrice = subtotal;
  const depositAmount = Math.round((totalPrice * DEPOSIT_PERCENT) / 100);
  return {
    nights,
    subtotal,
    totalPrice,
    depositPercent: DEPOSIT_PERCENT,
    depositAmount,
    // Lấy hiệu chứ không tính riêng 70%, để cọc + còn lại luôn đúng bằng tổng tiền dù có làm tròn
    remainingAmount: totalPrice - depositAmount,
  };
};

// Tiền khách còn phải trả tại quầy, ngoài tiền cọc.
// Không lưu trong database vì lúc nào cũng tính lại được từ các cột khác.
export const getRemainingAmount = (booking: {
  status: BookingStatus;
  paymentStatus: BookingPaymentStatus;
  totalPrice: number;
  depositAmount: number;
}): number =>
  booking.status === 'CANCELLED' || booking.paymentStatus === 'PAID'
    ? 0
    : booking.totalPrice - booking.depositAmount;
