import { z } from 'zod';

// Chỉ khai báo các trường cần dùng, Zod tự bỏ các trường còn lại của SePay.
// Tài liệu: https://docs.sepay.vn/tich-hop-webhooks.html
export const sepayWebhookSchema = z.object({
  id: z.number().int(), // mã giao dịch bên SePay, để tra cứu khi cần đối chiếu
  transferType: z.enum(['in', 'out']), // tiền vào hay tiền ra
  transferAmount: z.number().nonnegative(),
  content: z.string().nullish(), // nội dung chuyển khoản, có chứa mã đơn
});

export type SepayWebhookInput = z.infer<typeof sepayWebhookSchema>;
