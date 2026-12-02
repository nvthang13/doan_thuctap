import { z } from 'zod';
import { BookingStatus } from '@prisma/client';
import { checkStayDates, dateOnlySchema, idSchema, paginationSchema } from './common.validator';

// Khách chỉ gửi LOẠI phòng và ngày ở.
// Giá tiền, phòng cụ thể và người đặt đều do server tự quyết định, không tin dữ liệu từ client.
export const createBookingSchema = z
  .object({
    roomTypeId: idSchema,
    checkIn: dateOnlySchema,
    checkOut: dateOnlySchema,
    guests: z.number().int().min(1, 'Số khách phải từ 1').max(100, 'Số khách không hợp lệ'),
    note: z.string().trim().max(500, 'Ghi chú tối đa 500 ký tự').optional(),
  })
  .superRefine(checkStayDates);

export const bookingQuerySchema = paginationSchema.extend({
  status: z.nativeEnum(BookingStatus).optional(),
});

export const adminBookingQuerySchema = bookingQuerySchema.extend({
  keyword: z.string().trim().max(100).optional(),
});

export const updateStatusSchema = z.object({
  status: z.nativeEnum(BookingStatus),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type BookingQuery = z.infer<typeof bookingQuerySchema>;
export type AdminBookingQuery = z.infer<typeof adminBookingQuerySchema>;
