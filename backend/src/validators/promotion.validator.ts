import { z } from 'zod';
import { DiscountType } from '@prisma/client';
import { dateOnlySchema, idSchema, paginationSchema } from './common.validator';

export const promotionQuerySchema = paginationSchema;

// POST và PUT dùng chung: PUT thay toàn bộ nên cũng phải gửi đủ trường
export const promotionBodySchema = z
  .object({
    name: z.string().trim().min(1, 'Vui lòng nhập tên dịp lễ').max(255, 'Tên quá dài'),
    discountType: z.nativeEnum(DiscountType),
    // Ý nghĩa tùy discountType: phần trăm (1-100) hoặc số tiền VND
    discountValue: z
      .number()
      .int('Phải là số nguyên')
      .positive('Mức giảm phải lớn hơn 0')
      .max(999_999_999, 'Mức giảm quá lớn'),
    maxDiscount: z
      .number()
      .int('Phải là số nguyên')
      .positive('Mức giảm tối đa phải lớn hơn 0')
      .max(999_999_999, 'Mức giảm tối đa quá lớn')
      .nullish(),
    // Không chặn ngày quá khứ: admin vẫn cần sửa được chương trình đang chạy hoặc đã hết hạn
    startDate: dateOnlySchema,
    endDate: dateOnlySchema,
    isActive: z.boolean().default(true),
    appliesToAll: z.boolean().default(true),
    roomTypeIds: z
      .array(idSchema)
      .max(100)
      .default([])
      .transform((ids) => [...new Set(ids)]), // bỏ id trùng
  })
  .superRefine((promotion, ctx) => {
    const addError = (field: string, message: string) =>
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: [field], message });

    if (promotion.discountType === 'PERCENT' && promotion.discountValue > 100) {
      addError('discountValue', 'Phần trăm giảm tối đa là 100');
    }
    if (promotion.endDate < promotion.startDate) {
      addError('endDate', 'Ngày kết thúc phải từ ngày bắt đầu trở đi');
    }
    if (!promotion.appliesToAll && promotion.roomTypeIds.length === 0) {
      addError('roomTypeIds', 'Chọn ít nhất 1 loại phòng');
    }
  });

export type PromotionQuery = z.infer<typeof promotionQuerySchema>;
export type PromotionInput = z.infer<typeof promotionBodySchema>;
