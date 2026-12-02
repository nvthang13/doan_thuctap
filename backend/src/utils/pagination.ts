import { PageMeta } from './response';

// Trang 1 bỏ qua 0 bản ghi, trang 2 bỏ qua "limit" bản ghi...
export const toSkipTake = (page: number, limit: number) => ({
  skip: (page - 1) * limit,
  take: limit,
});

export const buildMeta = (page: number, limit: number, total: number): PageMeta => ({
  page,
  limit,
  total,
  totalPages: Math.ceil(total / limit),
});
