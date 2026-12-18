import { z } from 'zod';
import { countNights, getToday, isValidDateOnly, parseDateOnly } from '../utils/date';
import { MAX_NIGHTS } from '../utils/bookingRules';

// Cột INT của MySQL chỉ chứa tới số này, lớn hơn sẽ làm Prisma báo lỗi 500
const MAX_INT = 2147483647;

export const idSchema = z
  .number()
  .int('Phải là số nguyên')
  .positive('Phải lớn hơn 0')
  .max(MAX_INT, 'Giá trị không hợp lệ');

// Trên URL mọi thứ đều là chuỗi ("5") nên dùng z.coerce để đổi sang số trước khi kiểm tra
export const idQuerySchema = z.coerce
  .number({ invalid_type_error: 'Phải là số' })
  .pipe(idSchema);

export const idParamSchema = z.object({ id: idQuerySchema });

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1, 'page phải từ 1').max(100000, 'page quá lớn').default(1),
  limit: z.coerce.number().int().min(1, 'limit phải từ 1').max(100, 'limit tối đa 100').default(10),
});

export const dateOnlySchema = z
  .string()
  .refine(isValidDateOnly, 'Ngày không hợp lệ, định dạng đúng là YYYY-MM-DD');

// Khoảng ngày để admin XEM số liệu. Khác checkStayDates ở 2 điểm:
// được chọn ngày quá khứ, và "to" tính cả ngày đó (từ 18 đến 18 là xem 1 ngày).
export const dateRangeShape = {
  from: dateOnlySchema.optional(),
  to: dateOnlySchema.optional(),
};

export const checkDateRange = (
  range: { from?: string; to?: string },
  ctx: z.RefinementCtx,
): void => {
  const { from, to } = range;
  const addError = (field: string, message: string) =>
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: [field], message });

  if (Boolean(from) !== Boolean(to)) {
    addError(from ? 'to' : 'from', 'Phải chọn cả từ ngày và đến ngày');
  }
  if (from && to && to < from) addError('to', 'Đến ngày phải từ ngày bắt đầu trở đi');
};

// Quy tắc ngày ở, dùng chung cho TÌM phòng và ĐẶT phòng.
// So sánh chuỗi được vì dạng YYYY-MM-DD có thứ tự chữ cái trùng với thứ tự thời gian.
export const checkStayDates = (
  stay: { checkIn?: string; checkOut?: string },
  ctx: z.RefinementCtx,
): void => {
  const { checkIn, checkOut } = stay;
  if (!checkIn && !checkOut) return;

  const addError = (field: string, message: string) =>
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: [field], message });

  if (!checkIn) return addError('checkIn', 'Vui lòng chọn ngày nhận phòng');
  if (!checkOut) return addError('checkOut', 'Vui lòng chọn ngày trả phòng');

  if (checkIn < getToday()) addError('checkIn', 'Ngày nhận phòng không được ở trong quá khứ');

  if (checkOut <= checkIn) {
    addError('checkOut', 'Ngày trả phòng phải sau ngày nhận phòng');
  } else if (countNights(parseDateOnly(checkIn), parseDateOnly(checkOut)) > MAX_NIGHTS) {
    addError('checkOut', `Chỉ được đặt tối đa ${MAX_NIGHTS} đêm`);
  }
};
