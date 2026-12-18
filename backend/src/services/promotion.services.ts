import { Prisma } from '@prisma/client';
import prisma from '../config/prisma';
import { AppError } from '../utils/AppError';
import { formatDateOnly, parseDateOnly } from '../utils/date';
import { buildMeta, toSkipTake } from '../utils/pagination';
import { PromotionInput, PromotionQuery } from '../validators/promotion.validator';

const promotionInclude = {
  roomTypes: { select: { id: true, name: true }, orderBy: { id: 'asc' } },
  _count: { select: { bookings: true } },
} satisfies Prisma.PromotionInclude;

type PromotionRecord = Prisma.PromotionGetPayload<{ include: typeof promotionInclude }>;

const formatPromotion = ({ _count, ...promotion }: PromotionRecord) => ({
  ...promotion,
  discountValue: promotion.discountValue.toNumber(),
  maxDiscount: promotion.maxDiscount?.toNumber() ?? null,
  startDate: formatDateOnly(promotion.startDate),
  endDate: formatDateOnly(promotion.endDate),
  bookingCount: _count.bookings, // số đơn đã dùng chương trình này
});

const getPromotions = async ({ page, limit }: PromotionQuery) => {
  const [promotions, total] = await Promise.all([
    prisma.promotion.findMany({
      include: promotionInclude,
      orderBy: [{ startDate: 'desc' }, { id: 'desc' }],
      ...toSkipTake(page, limit),
    }),
    prisma.promotion.count(),
  ]);
  return { promotions: promotions.map(formatPromotion), meta: buildMeta(page, limit, total) };
};

// Đổi body đã validate thành dữ liệu ghi vào DB, dùng chung cho thêm và sửa
const toPromotionData = async ({ roomTypeIds, ...input }: PromotionInput) => {
  // "Áp dụng tất cả" thì không cần giữ danh sách loại phòng
  const ids = input.appliesToAll ? [] : roomTypeIds;
  const found = await prisma.roomType.count({ where: { id: { in: ids } } });
  if (found !== ids.length) {
    throw new AppError(400, 'Dữ liệu không hợp lệ', [
      { field: 'roomTypeIds', message: 'Có loại phòng không tồn tại' },
    ]);
  }

  return {
    fields: {
      ...input,
      startDate: parseDateOnly(input.startDate),
      endDate: parseDateOnly(input.endDate),
      // Giảm số tiền cố định thì bản thân nó đã là mức tối đa
      maxDiscount: input.discountType === 'PERCENT' ? (input.maxDiscount ?? null) : null,
    },
    roomTypes: ids.map((id) => ({ id })),
  };
};

const createPromotion = async (input: PromotionInput) => {
  const { fields, roomTypes } = await toPromotionData(input);
  const promotion = await prisma.promotion.create({
    data: { ...fields, roomTypes: { connect: roomTypes } },
    include: promotionInclude,
  });
  return formatPromotion(promotion);
};

// Đơn đã đặt lưu sẵn tên chương trình và số tiền giảm, nên sửa hay tắt ở đây không đổi giá đơn cũ
const updatePromotion = async (id: number, input: PromotionInput) => {
  const { fields, roomTypes } = await toPromotionData(input);
  const promotion = await prisma.promotion.update({
    where: { id },
    data: { ...fields, roomTypes: { set: roomTypes } },
    include: promotionInclude,
  });
  return formatPromotion(promotion);
};

const deletePromotion = async (id: number) => {
  const bookingCount = await prisma.booking.count({ where: { promotionId: id } });
  if (bookingCount > 0) {
    throw new AppError(
      409,
      `Chương trình đã có ${bookingCount} đơn sử dụng nên không thể xóa. Hãy tắt chương trình.`,
    );
  }
  await prisma.promotion.delete({ where: { id } });
};

export { getPromotions, createPromotion, updatePromotion, deletePromotion };
