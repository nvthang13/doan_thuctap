import dotenv from 'dotenv';

// Lấy địa chỉ database test bằng cách thêm "_test" vào tên database trong .env:
//   .../booking_hotel  =>  .../booking_hotel_test
// Test xóa sạch dữ liệu nên TUYỆT ĐỐI không được chạy trên database thật.
export const getTestDatabaseUrl = (): string => {
  // Đọc thẳng file .env thay vì process.env, vì process.env có thể đã bị đổi sang bản _test
  const url = new URL(dotenv.config({ processEnv: {} }).parsed?.DATABASE_URL ?? process.env.DATABASE_URL ?? '');
  if (!url.pathname.endsWith('_test')) url.pathname += '_test';
  return url.toString();
};
