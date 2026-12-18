import { z } from 'zod';
import { checkStayDates, dateOnlySchema, idSchema, paginationSchema } from './common.validator';

const priceFilterSchema = z.coerce.number().int().min(0, 'Giá không được âm').max(999_999_999);

// GET /room-types?checkIn=&checkOut=&adults=&children=&minPrice=&maxPrice=&sort=&page=&limit=
export const roomTypeQuerySchema = paginationSchema
  .extend({
    checkIn: dateOnlySchema.optional(),
    checkOut: dateOnlySchema.optional(),
    // Không gửi thì coi như 1 người lớn, phòng nào cũng ở được nên không lọc gì cả
    adults: z.coerce.number().int().min(1, 'Phải có ít nhất 1 người lớn').max(20).default(1),
    children: z.coerce.number().int().min(0, 'Số trẻ em không được âm').max(20).default(0),
    minPrice: priceFilterSchema.optional(),
    maxPrice: priceFilterSchema.optional(),
    sort: z.enum(['newest', 'price_asc', 'price_desc', 'capacity_desc']).default('newest'),
  })
  .superRefine((query, ctx) => {
    checkStayDates(query, ctx);

    const { minPrice, maxPrice } = query;
    if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['maxPrice'],
        message: 'Giá đến phải lớn hơn hoặc bằng giá từ',
      });
    }
  });

// GET /room-types/:id?checkIn=&checkOut=
export const roomTypeDetailQuerySchema = z
  .object({ checkIn: dateOnlySchema.optional(), checkOut: dateOnlySchema.optional() })
  .superRefine(checkStayDates);

const imageUrlSchema = z
  .string()
  .trim()
  .url('Link ảnh không hợp lệ')
  .regex(/^https?:\/\//i, 'Link ảnh phải bắt đầu bằng http:// hoặc https://')
  .max(500, 'Link ảnh tối đa 500 ký tự');

// POST và PUT dùng chung: PUT thay toàn bộ nên cũng phải gửi đủ trường
export const roomTypeBodySchema = z
  .object({
    name: z.string().trim().min(1, 'Vui lòng nhập tên loại phòng').max(255, 'Tên quá dài'),
    description: z.string().trim().max(5000, 'Mô tả tối đa 5000 ký tự').nullish(),
    pricePerNight: z
      .number()
      .int('Giá phải là số nguyên (VND)')
      .positive('Giá phải lớn hơn 0')
      .max(999_999_999, 'Giá quá lớn'),
    capacity: z.number().int().min(1, 'Sức chứa phải từ 1').max(20, 'Sức chứa tối đa 20'),
    maxAdults: z.number().int().min(1, 'Số người lớn phải từ 1').max(20).optional(),
    bedType: z.string().trim().max(100, 'Loại giường tối đa 100 ký tự').nullish(),
    areaM2: z.number().int().positive('Diện tích phải lớn hơn 0').max(1000).nullish(),
    amenityIds: z
      .array(idSchema)
      .max(50)
      .default([])
      .transform((ids) => [...new Set(ids)]), // bỏ id trùng
    imageUrls: z.array(imageUrlSchema).max(10, 'Tối đa 10 ảnh').default([]),
  })
  .superRefine(({ capacity, maxAdults }, ctx) => {
    if (maxAdults !== undefined && maxAdults > capacity) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['maxAdults'],
        message: 'Số người lớn không được lớn hơn tổng số khách tối đa',
      });
    }
  })
  // Không gửi maxAdults thì cho phép toàn bộ chỗ là người lớn
  .transform((roomType) => ({ ...roomType, maxAdults: roomType.maxAdults ?? roomType.capacity }));

export type RoomTypeQuery = z.infer<typeof roomTypeQuerySchema>;
export type RoomTypeDetailQuery = z.infer<typeof roomTypeDetailQuerySchema>;
export type RoomTypeInput = z.infer<typeof roomTypeBodySchema>;
