import dotenv from 'dotenv';
import { z } from 'zod';

// .env được commit cho cả nhóm, nên bí mật riêng (SEPAY_API_KEY) để ở .env.local, không lên git.
// File đứng trước được ưu tiên.
dotenv.config({ path: ['.env.local', '.env'] });

// Kiểm tra biến môi trường NGAY KHI KHỞI ĐỘNG.
// Thiếu JWT_SECRET thì dừng luôn với thông báo rõ ràng, tốt hơn là chạy rồi mới lỗi lúc đăng nhập.
const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(8080),
  DATABASE_URL: z.string({ required_error: 'Thiếu DATABASE_URL' }).min(1, 'Thiếu DATABASE_URL'),
  JWT_SECRET: z
    .string({ required_error: 'Thiếu JWT_SECRET' })
    .min(32, 'JWT_SECRET phải dài ít nhất 32 ký tự'),
  JWT_EXPIRES_IN: z.string().default('1d'),
  // Biến môi trường luôn là chuỗi, nên đổi 'true'/'false' sang boolean. Mặc định tắt cho an toàn.
  MOCK_PAYMENT: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
  // Khóa SePay gửi kèm khi báo có tiền vào. Bỏ trống thì webhook từ chối mọi request.
  SEPAY_API_KEY: z.string().default(''),
  FRONTEND_URL: z.string().default('http://localhost:5173'),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  const details = result.error.issues.map((i) => `- ${i.path.join('.')}: ${i.message}`).join('\n');
  throw new Error(`File .env chưa đúng (xem mẫu ở .env.example):\n${details}`);
}

export const env = result.data;
