import { RequestHandler } from 'express';
import { z, ZodTypeAny } from 'zod';
import { AppError, FieldError } from '../utils/AppError';

// Đổi câu báo lỗi mặc định của Zod sang tiếng Việt (câu riêng trong từng schema vẫn được ưu tiên)
z.setErrorMap((issue, ctx) => {
  switch (issue.code) {
    case 'invalid_type':
      return {
        message: issue.received === 'undefined' ? 'Trường này là bắt buộc' : 'Sai kiểu dữ liệu',
      };
    case 'invalid_enum_value':
      return { message: `Chỉ nhận: ${issue.options.join(', ')}` };
    case 'too_small':
      return { message: 'Giá trị quá nhỏ hoặc quá ngắn' };
    case 'too_big':
      return { message: 'Giá trị quá lớn hoặc quá dài' };
    default:
      return { message: ctx.defaultError };
  }
});

type Schemas = { params?: ZodTypeAny; query?: ZodTypeAny; body?: ZodTypeAny };

// Kiểm tra dữ liệu đầu vào TRƯỚC khi vào controller.
// Dữ liệu đã kiểm tra được đặt vào res.locals (chỗ để dùng chung dữ liệu trong 1 request),
// vì ở Express 5 req.query chỉ đọc, không gán lại được.
export const validate =
  (schemas: Schemas): RequestHandler =>
  (req, res, next) => {
    const errors: FieldError[] = [];

    for (const part of ['params', 'query', 'body'] as const) {
      const schema = schemas[part];
      if (!schema) continue;

      // req.body là undefined khi client không gửi gì => coi như object rỗng để báo lỗi từng trường
      const result = schema.safeParse(req[part] ?? {});
      if (result.success) {
        res.locals[part] = result.data;
      } else {
        for (const issue of result.error.issues) {
          errors.push({ field: issue.path.join('.') || part, message: issue.message });
        }
      }
    }

    if (errors.length > 0) throw new AppError(400, 'Dữ liệu không hợp lệ', errors);
    next();
  };
