import { Prisma } from '@prisma/client';
import { buildQuote } from '../utils/pricing';

// BÁO GIÁ CÓ KHUYẾN MÃI: lấy các chương trình áp dụng được rồi để buildQuote chọn cái lợi nhất.
//
// Trang xem giá gọi với db = prisma, lúc tạo đơn gọi với db = tx (đang nằm trong transaction).
// Dùng chung một hàm nên giá khách xem và giá bị tính không thể ra từ hai công thức khác nhau.
const getQuote = async (
  db: Prisma.TransactionClient,
  roomType: { id: number; pricePerNight: Prisma.Decimal },
  checkIn: Date,
  checkOut: Date,
) => {
  const promotions = await db.promotion.findMany({
    where: {
      isActive: true,
      // Chương trình có ít nhất 1 đêm chạm kỳ nghỉ. endDate tính cả đêm đó nên có dấu bằng,
      // còn đêm checkOut khách không ở nên startDate phải nhỏ hơn hẳn.
      startDate: { lt: checkOut },
      endDate: { gte: checkIn },
      // Áp dụng cho cả khách sạn, hoặc cho đúng loại phòng này
      OR: [{ appliesToAll: true }, { roomTypes: { some: { id: roomType.id } } }],
    },
    orderBy: { id: 'asc' },
  });

  const rules = promotions.map((promotion) => ({
    ...promotion,
    discountValue: promotion.discountValue.toNumber(),
    maxDiscount: promotion.maxDiscount?.toNumber() ?? null,
  }));
  return buildQuote(roomType.pricePerNight.toNumber(), checkIn, checkOut, rules);
};

export { getQuote };
