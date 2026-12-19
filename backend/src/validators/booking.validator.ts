import { z } from 'zod';
import { BookingPaymentStatus, BookingStatus } from '@prisma/client';
import { MAX_CHILDREN } from '../utils/bookingRules';
import {
  checkDateRange,
  checkStayDates,
  dateOnlySchema,
  dateRangeShape,
  idSchema,
  paginationSchema,
} from './common.validator';

// Khách chỉ gửi LOẠI phòng và ngày ở.
// Giá tiền, phòng cụ thể và người đặt đều do server tự quyết định, không tin dữ liệu từ client.
export const createBookingSchema = z
  .object({
    roomTypeId: idSchema,
    checkIn: dateOnlySchema,
    checkOut: dateOnlySchema,
    // Zod chỉ kiểm tra được từng con số. Số khách có vượt sức chứa hay không thì phải biết
    // khách chọn phòng nào, nên việc đó nằm ở service (findCapacityError).
    adults: z
      .number()
      .int('Phải là số nguyên')
      .min(1, 'Phải có ít nhất 1 người lớn')
      .max(20, 'Số người lớn không hợp lệ'),
    // Trẻ dưới 12 tuổi, không tính vào sức chứa
    children: z
      .number()
      .int('Phải là số nguyên')
      .min(0, 'Số trẻ em không được âm')
      .max(MAX_CHILDREN, `Mỗi phòng tối đa ${MAX_CHILDREN} trẻ dưới 12 tuổi`)
      .default(0),
    note: z.string().trim().max(500, 'Ghi chú tối đa 500 ký tự').optional(),
  })
  .superRefine(checkStayDates);

export const bookingQuerySchema = paginationSchema.extend({
  status: z.nativeEnum(BookingStatus).optional(),
});

export const adminBookingQuerySchema = bookingQuerySchema.extend({
  paymentStatus: z.nativeEnum(BookingPaymentStatus).optional(),
  keyword: z.string().trim().max(100).optional(),
});

// GET /admin/booked-rooms?from=&to=&page=&limit=  (không gửi ngày thì xem hôm nay)
export const bookedRoomsQuerySchema = paginationSchema
  .extend(dateRangeShape)
  .superRefine(checkDateRange);

export const updateStatusSchema = z.object({
  status: z.nativeEnum(BookingStatus),
});

export const updatePaymentStatusSchema = z.object({
  paymentStatus: z.nativeEnum(BookingPaymentStatus),
});

// Kết quả khách chọn ở trang thanh toán giả lập. Không có số tiền: server tự lấy từ đơn.
export const payDepositSchema = z.object({
  result: z.enum(['SUCCESS', 'FAILED']),
});

export type PayDepositInput = z.infer<typeof payDepositSchema>;
export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type BookingQuery = z.infer<typeof bookingQuerySchema>;
export type AdminBookingQuery = z.infer<typeof adminBookingQuerySchema>;
export type BookedRoomsQuery = z.infer<typeof bookedRoomsQuerySchema>;
