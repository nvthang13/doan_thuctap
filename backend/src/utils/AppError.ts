export type FieldError = { field: string; message: string };

// Lỗi "có chủ đích" của nghiệp vụ (không tìm thấy, hết phòng, không có quyền...).
// Service chỉ cần throw new AppError(409, '...'), errorHandler sẽ biến nó thành response.
// Nhờ vậy service không phải đụng tới req/res.
export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly errors: FieldError[] = [],
  ) {
    super(message);
  }
}
