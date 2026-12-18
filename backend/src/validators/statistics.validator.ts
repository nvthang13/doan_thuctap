import { z } from 'zod';
import { checkDateRange, dateRangeShape } from './common.validator';

// GET /admin/statistics/rooms?from=&to=&includeCancelled=
export const roomStatisticsQuerySchema = z
  .object({
    ...dateRangeShape,
    // Không dùng z.coerce.boolean(): nó đổi chuỗi "false" thành true (chuỗi nào khác rỗng cũng là true)
    includeCancelled: z
      .enum(['true', 'false'])
      .default('false')
      .transform((value) => value === 'true'),
  })
  .superRefine(checkDateRange);

export type RoomStatisticsQuery = z.infer<typeof roomStatisticsQuerySchema>;
