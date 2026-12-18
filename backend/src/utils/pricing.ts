import { BookingPaymentStatus, BookingStatus, DiscountType } from '@prisma/client';
import { addDays, countNights } from './date';

// Khách phải đặt cọc bao nhiêu phần trăm tổng tiền. Muốn đổi chính sách thì chỉ sửa ở đây.
export const DEPOSIT_PERCENT = 30;

// Phần của một chương trình khuyến mãi cần cho việc tính tiền
export type PromotionRule = {
  id: number;
  name: string;
  discountType: DiscountType;
  discountValue: number; // PERCENT: 1-100, FIXED: số tiền VND
  maxDiscount: number | null;
  startDate: Date;
  endDate: Date;
};

// SỐ ĐÊM ĐƯỢC GIẢM = phần giao giữa kỳ nghỉ và thời gian của chương trình.
// Ví dụ ở từ 30/12 đến 03/01 (4 đêm), chương trình 31/12 đến 01/01 => giảm 2 đêm.
// endDate tính cả đêm đó còn checkOut thì không, nên phải cộng 1 ngày cho endDate trước khi so.
export const countDiscountedNights = (
  promotion: PromotionRule,
  checkIn: Date,
  checkOut: Date,
): number => {
  const promotionEnd = addDays(promotion.endDate, 1);
  const start = promotion.startDate > checkIn ? promotion.startDate : checkIn; // ngày muộn hơn
  const end = promotionEnd < checkOut ? promotionEnd : checkOut; // ngày sớm hơn
  return Math.max(0, countNights(start, end)); // không giao nhau thì ra số âm => 0
};

// TIỀN GIẢM của MỘT chương trình, chỉ tính trên tiền của các đêm rơi vào dịp lễ.
export const calculateDiscount = (
  promotion: PromotionRule,
  pricePerNight: number,
  checkIn: Date,
  checkOut: Date,
): number => {
  const base = pricePerNight * countDiscountedNights(promotion, checkIn, checkOut);
  const discount =
    promotion.discountType === 'PERCENT'
      ? Math.min(
          Math.floor((base * promotion.discountValue) / 100),
          promotion.maxDiscount ?? Infinity, // không đặt mức tối đa thì không giới hạn
        )
      : promotion.discountValue;
  // Không bao giờ giảm quá tiền của chính các đêm đó, nên tổng tiền không thể âm
  return Math.min(discount, base);
};

// BÁO GIÁ - chỗ DUY NHẤT tính tiền cho một kỳ nghỉ.
// Trang xem giá và lúc tạo đơn đều đi qua hàm này (xem getQuote trong pricing.services.ts).
//
// Trùng nhiều chương trình thì KHÔNG cộng dồn: tính thử từng cái, giữ đúng 1 cái giảm nhiều tiền nhất.
// Tiền VND là số nguyên nên mọi kết quả đều làm tròn về số nguyên.
export const buildQuote = (
  pricePerNight: number,
  checkIn: Date,
  checkOut: Date,
  promotions: PromotionRule[] = [],
) => {
  const nights = countNights(checkIn, checkOut);
  const subtotal = pricePerNight * nights;

  let best: PromotionRule | null = null;
  let discountAmount = 0;
  for (const promotion of promotions) {
    const discount = calculateDiscount(promotion, pricePerNight, checkIn, checkOut);
    // Dấu > chứ không phải >=: hai chương trình bằng tiền nhau thì luôn lấy cái đứng trước
    if (discount > discountAmount) {
      best = promotion;
      discountAmount = discount;
    }
  }

  const totalPrice = subtotal - discountAmount;
  const depositAmount = Math.round((totalPrice * DEPOSIT_PERCENT) / 100); // cọc tính SAU khi giảm giá
  return {
    nights,
    subtotal,
    discountAmount,
    promotionId: best?.id ?? null,
    promotionName: best?.name ?? null,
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
