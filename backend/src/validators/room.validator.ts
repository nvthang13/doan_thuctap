import { z } from 'zod';
import { RoomStatus } from '@prisma/client';
import { idQuerySchema, idSchema, paginationSchema } from './common.validator';

export const roomQuerySchema = paginationSchema.extend({
  roomTypeId: idQuerySchema.optional(),
  status: z.nativeEnum(RoomStatus).optional(),
});

export const roomBodySchema = z.object({
  roomNumber: z.string().trim().min(1, 'Vui lòng nhập số phòng').max(20, 'Số phòng quá dài'),
  floor: z.number().int().min(0, 'Tầng không hợp lệ').max(200, 'Tầng không hợp lệ').nullish(),
  status: z.nativeEnum(RoomStatus).default('ACTIVE'),
  roomTypeId: idSchema,
});

export type RoomQuery = z.infer<typeof roomQuerySchema>;
export type RoomInput = z.infer<typeof roomBodySchema>;
