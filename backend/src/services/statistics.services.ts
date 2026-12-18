import { Prisma, RoomStatus } from '@prisma/client';
import prisma from '../config/prisma';
import { parseDateOnly } from '../utils/date';
import { RoomStatisticsQuery } from '../validators/statistics.validator';

type RoomStatisticRow = {
  id: number;
  roomNumber: string;
  status: RoomStatus;
  roomTypeName: string;
  bookingCount: bigint;
  revenue: Prisma.Decimal;
};

// Nhiều phòng có thể cùng đứng đầu hoặc cùng đứng cuối, nên trả về CẢ NHÓM chứ không chọn bừa 1 phòng.
// Chưa có đơn nào (max = 0) thì không phòng nào được coi là "đặt nhiều nhất".
const pickMostAndLeast = <T extends { bookingCount: number }>(rooms: T[]) => {
  const counts = rooms.map((room) => room.bookingCount);
  const max = Math.max(...counts);
  const min = Math.min(...counts);
  return {
    mostBooked: max > 0 ? rooms.filter((room) => room.bookingCount === max) : [],
    leastBooked: rooms.filter((room) => room.bookingCount === min),
  };
};

// SỐ LƯỢT ĐẶT VÀ DOANH THU CỦA TỪNG PHÒNG, kể cả phòng chưa có đơn nào.
//
// INNER JOIN chỉ giữ phòng có đơn nên phòng 0 lượt sẽ biến mất khỏi kết quả.
// LEFT JOIN giữ lại mọi phòng, phòng không có đơn thì các cột của Booking (b) là NULL.
const getRoomStatistics = async ({ from, to, includeCancelled }: RoomStatisticsQuery) => {
  // Mọi điều kiện về Booking phải nằm trong ON, KHÔNG đặt ở WHERE.
  // Phòng chưa có đơn có b.status là NULL, đặt ở WHERE thì dòng đó bị loại
  // và LEFT JOIN coi như thành INNER JOIN.
  const conditions = [Prisma.sql`b.roomId = r.id`];
  if (from && to) {
    // Xếp đơn theo ngày nhận phòng, nên mỗi đơn chỉ được đếm đúng 1 lần
    conditions.push(
      Prisma.sql`b.checkIn >= ${parseDateOnly(from)} AND b.checkIn <= ${parseDateOnly(to)}`,
    );
  }
  if (!includeCancelled) conditions.push(Prisma.sql`b.status <> 'CANCELLED'`);

  // COUNT(b.id) chứ không phải COUNT(*): phòng không có đơn vẫn có 1 dòng toàn NULL,
  // COUNT(*) đếm cả dòng đó nên ra 1, còn COUNT(b.id) bỏ qua NULL nên ra đúng 0.
  // Doanh thu chỉ cộng đơn đã hoàn tất, phòng chưa có thì SUM là NULL nên COALESCE đổi thành 0.
  const rows = await prisma.$queryRaw<RoomStatisticRow[]>`
    SELECT r.id, r.roomNumber, r.status, rt.name AS roomTypeName,
           COUNT(b.id) AS bookingCount,
           COALESCE(SUM(CASE WHEN b.status = 'COMPLETED' THEN b.totalPrice END), 0) AS revenue
    FROM Room r
    JOIN RoomType rt ON rt.id = r.roomTypeId
    LEFT JOIN Booking b ON ${Prisma.join(conditions, ' AND ')}
    GROUP BY r.id, r.roomNumber, r.status, rt.name
    ORDER BY bookingCount DESC, revenue DESC, r.roomNumber ASC`;

  // COUNT trả về BigInt và SUM trả về Decimal, đều phải đổi sang number (JSON không chứa được BigInt)
  const rooms = rows.map((row) => ({
    ...row,
    bookingCount: Number(row.bookingCount),
    revenue: row.revenue.toNumber(),
  }));
  return { rooms, ...pickMostAndLeast(rooms) };
};

export { getRoomStatistics };
