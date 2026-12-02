import { Response } from 'express';

export type PageMeta = { page: number; limit: number; total: number; totalPages: number };

type SuccessOptions = { message?: string; status?: number; meta?: PageMeta };

// Mọi response thành công đều đi qua hàm này để luôn có cùng một dạng
export const sendSuccess = (res: Response, data: unknown, options: SuccessOptions = {}) => {
  const { message = 'Thành công', status = 200, meta } = options;
  // meta chỉ có ở API danh sách; undefined sẽ tự bị bỏ khi chuyển sang JSON
  res.status(status).json({ success: true, message, data, meta });
};
