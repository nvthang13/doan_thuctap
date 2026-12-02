import { z } from 'zod';

// Đổi email về chữ thường để A@x.com và a@x.com là một tài khoản
const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Email không hợp lệ')
  .max(255, 'Email quá dài');

// Không có trường "role": Zod tự bỏ các trường lạ nên khách không thể tự đăng ký làm ADMIN
export const registerSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Họ tên phải có ít nhất 2 ký tự')
    .max(255, 'Họ tên quá dài'),
  email: emailSchema,
  password: z
    .string()
    .min(6, 'Mật khẩu phải có ít nhất 6 ký tự')
    // bcrypt chỉ dùng 72 byte đầu, phần dài hơn bị bỏ qua nên phải chặn
    .refine((value) => Buffer.byteLength(value) <= 72, 'Mật khẩu quá dài'),
  phone: z
    .string()
    .trim()
    .regex(/^0\d{9}$/, 'Số điện thoại phải gồm 10 chữ số và bắt đầu bằng 0')
    .optional(),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
