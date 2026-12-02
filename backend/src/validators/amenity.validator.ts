import { z } from 'zod';

export const amenityBodySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập tên tiện nghi')
    .max(100, 'Tên tiện nghi tối đa 100 ký tự'),
});

export type AmenityInput = z.infer<typeof amenityBodySchema>;
