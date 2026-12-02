import prisma from '../config/prisma';
import { AppError } from '../utils/AppError';
import { buildMeta, toSkipTake } from '../utils/pagination';
import { RoomInput, RoomQuery } from '../validators/room.validator';

const includeRoomType = { roomType: { select: { id: true, name: true } } };

const getRooms = async ({ page, limit, roomTypeId, status }: RoomQuery) => {
  const where = { roomTypeId, status };
  const [rooms, total] = await Promise.all([
    prisma.room.findMany({
      where,
      include: includeRoomType,
      orderBy: { roomNumber: 'asc' },
      ...toSkipTake(page, limit),
    }),
    prisma.room.count({ where }),
  ]);
  return { rooms, meta: buildMeta(page, limit, total) };
};

const assertRoomTypeExists = async (roomTypeId: number) => {
  const roomType = await prisma.roomType.findUnique({ where: { id: roomTypeId } });
  if (!roomType) {
    throw new AppError(400, 'Dữ liệu không hợp lệ', [
      { field: 'roomTypeId', message: 'Loại phòng không tồn tại' },
    ]);
  }
};

// Số phòng trùng => P2002 => errorHandler trả 409
const createRoom = async (input: RoomInput) => {
  await assertRoomTypeExists(input.roomTypeId);
  return prisma.room.create({ data: input, include: includeRoomType });
};

const updateRoom = async (id: number, input: RoomInput) => {
  const room = await prisma.room.findUnique({
    where: { id },
    include: { _count: { select: { bookings: true } } },
  });
  if (!room) throw new AppError(404, 'Không tìm thấy phòng');

  // Booking biết loại phòng thông qua phòng. Đổi loại của phòng đã có booking
  // sẽ làm sai lịch sử (khách đặt Standard lại hiện thành Suite).
  if (room.roomTypeId !== input.roomTypeId) {
    if (room._count.bookings > 0) {
      throw new AppError(409, 'Phòng đã có đơn đặt nên không thể đổi loại phòng');
    }
    await assertRoomTypeExists(input.roomTypeId);
  }

  return prisma.room.update({ where: { id }, data: input, include: includeRoomType });
};

const deleteRoom = async (id: number) => {
  const bookingCount = await prisma.booking.count({ where: { roomId: id } });
  if (bookingCount > 0) {
    throw new AppError(
      409,
      'Phòng đã có đơn đặt nên không thể xóa. Hãy chuyển phòng sang trạng thái bảo trì.',
    );
  }
  await prisma.room.delete({ where: { id } });
};

export { getRooms, createRoom, updateRoom, deleteRoom };
