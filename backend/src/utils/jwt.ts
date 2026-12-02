import jwt, { SignOptions } from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { env } from '../config/env';
import { AppError } from './AppError';

// Thông tin nằm trong token. Ai cầm token cũng đọc được phần này (chỉ không sửa được),
// nên KHÔNG bao giờ để mật khẩu hay dữ liệu nhạy cảm ở đây.
export type AuthUser = { id: number; role: Role };

// Ký token bằng JWT_SECRET. Chỉ server biết khóa này nên người khác không tự làm giả token được.
export const signToken = (user: AuthUser): string =>
  jwt.sign({ id: user.id, role: user.role }, env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  });

export const verifyToken = (token: string): AuthUser => {
  try {
    const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] }) as AuthUser;
    return { id: payload.id, role: payload.role };
  } catch {
    // Sai chữ ký, hết hạn hay token rác đều trả về cùng một lỗi
    throw new AppError(401, 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn');
  }
};
