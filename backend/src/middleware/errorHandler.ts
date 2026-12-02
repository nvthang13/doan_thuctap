import { ErrorRequestHandler, RequestHandler } from 'express';
import { Prisma } from '@prisma/client';
import { AppError } from '../utils/AppError';

// Không route nào khớp => 404
export const notFoundHandler: RequestHandler = (req) => {
  throw new AppError(404, `Không tìm thấy đường dẫn ${req.method} ${req.path}`);
};

// Đổi lỗi của thư viện (Prisma, express.json) sang AppError. Trả về null nếu là lỗi lạ.
const toAppError = (err: unknown): AppError | null => {
  if (err instanceof AppError) return err;

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    switch (err.code) {
      case 'P2002':
        return new AppError(409, 'Dữ liệu đã tồn tại, không được trùng');
      case 'P2003':
        return new AppError(409, 'Dữ liệu đang được liên kết ở nơi khác');
      case 'P2025':
        return new AppError(404, 'Không tìm thấy dữ liệu');
      case 'P2028': // chờ transaction quá lâu
      case 'P2034': // deadlock
        return new AppError(409, 'Hệ thống đang bận, vui lòng thử lại');
      default:
        return null;
    }
  }

  // Client gửi JSON sai cú pháp hoặc body quá lớn: express.json() gắn sẵn mã 4xx vào lỗi
  if (err instanceof Error && 'status' in err) {
    const status = Number(err.status);
    if (status >= 400 && status < 500) return new AppError(status, 'Request không hợp lệ');
  }

  return null;
};

// Express nhận ra đây là middleware xử lý lỗi nhờ có ĐỦ 4 tham số, nên không được bỏ _next.
// Express 5 tự chuyển lỗi của hàm async vào đây, vì vậy controller không cần try/catch.
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  const appError = toAppError(err);

  if (!appError) {
    // Lỗi lạ = bug của mình: ghi log đầy đủ ở server nhưng không lộ chi tiết ra ngoài
    console.error(err);
    res
      .status(500)
      .json({ success: false, message: 'Lỗi hệ thống, vui lòng thử lại sau', errors: [] });
    return;
  }

  res
    .status(appError.statusCode)
    .json({ success: false, message: appError.message, errors: appError.errors });
};
