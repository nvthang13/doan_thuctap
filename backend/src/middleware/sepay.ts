import { timingSafeEqual } from 'crypto';
import { RequestHandler } from 'express';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';

// Webhook không có người đăng nhập nên không dùng JWT. SePay chứng minh mình là SePay bằng
// khóa bí mật chỉ hai bên biết, gửi trong header  Authorization: Apikey <khóa>
// Thiếu bước này thì ai biết URL cũng báo "đã có tiền" được.
export const requireSepayKey: RequestHandler = (req, _res, next) => {
  const received = Buffer.from(req.headers.authorization ?? '');
  const expected = Buffer.from(`Apikey ${env.SEPAY_API_KEY}`);

  // timingSafeEqual luôn tốn thời gian như nhau, kẻ xấu không đo thời gian để đoán dần khóa được.
  // Hàm này bắt buộc 2 chuỗi dài bằng nhau nên phải so độ dài trước.
  const isValid =
    env.SEPAY_API_KEY !== '' && // chưa cấu hình khóa thì từ chối hết
    received.length === expected.length &&
    timingSafeEqual(received, expected);
  if (!isValid) throw new AppError(401, 'Khóa webhook không hợp lệ');
  next();
};
