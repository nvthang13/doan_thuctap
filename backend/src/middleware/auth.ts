import { RequestHandler } from 'express';
import { verifyToken } from '../utils/jwt';
import { AppError } from '../utils/AppError';

// XÁC THỰC (authentication): bạn là ai?
// Client gửi header  Authorization: Bearer <token>
export const requireAuth: RequestHandler = (req, res, next) => {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    throw new AppError(401, 'Bạn cần đăng nhập để tiếp tục');
  }

  // verifyToken tự ném lỗi 401 nếu token bị sửa hoặc hết hạn
  res.locals.user = verifyToken(token);
  next();
};

// PHÂN QUYỀN (authorization): bạn có được phép không?
// Luôn đặt SAU requireAuth vì cần res.locals.user
export const requireAdmin: RequestHandler = (_req, res, next) => {
  if (res.locals.user?.role !== 'ADMIN') {
    throw new AppError(403, 'Bạn không có quyền thực hiện thao tác này');
  }
  next();
};
