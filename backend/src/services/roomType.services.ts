import { Prisma } from '@prisma/client';
import prisma from '../config/prisma';
import { AppError } from '../utils/AppError';
import { availableRoom } from '../utils/bookingRules';
import { parseDateOnly } from '../utils/date';
import { buildMeta, toSkipTake } from '../utils/pagination';
import { buildQuote } from '../utils/pricing';
import { RoomTypeDetailQuery, RoomTypeInput, RoomTypeQuery } from '../validators/roomType.validator';

// Luôn thêm id ở cuối để 2 loại phòng bằng giá không bị đảo chỗ giữa các trang
const SORT_OPTIONS: Record<RoomTypeQuery['sort'], Prisma.RoomTypeOrderByWithRelationInput[]> = {
  newest: [{ createdAt: 'desc' }, { id: 'desc' }],
  price_asc: [{ pricePerNight: 'asc' }, { id: 'asc' }],
  price_desc: [{ pricePerNight: 'desc' }, { id: 'asc' }],
  capacity_desc: [{ capacity: 'desc' }, { id: 'asc' }],
};

// Điều kiện "phòng còn trống" nếu khách đã chọn ngày, chưa chọn thì trả undefined
const toFreeRoomWhere = (stay: { checkIn?: string; checkOut?: string }) =>
  stay.checkIn && stay.checkOut
    ? availableRoom(parseDateOnly(stay.checkIn), parseDateOnly(stay.checkOut))
    : undefined;

// Dữ liệu liên quan cần lấy kèm. _count.rooms đếm số phòng thỏa roomWhere:
// có ngày => đếm phòng còn trống, không có ngày => đếm tất cả phòng.
const buildInclude = (freeRoomWhere?: Prisma.RoomWhereInput) =>
  ({
    images: { select: { id: true, url: true }, orderBy: { id: 'asc' } },
    amenities: { orderBy: { name: 'asc' } },
    _count: { select: { rooms: { where: freeRoomWhere ?? {} } } },
  }) satisfies Prisma.RoomTypeInclude;

type RoomTypeRecord = Prisma.RoomTypeGetPayload<{ include: ReturnType<typeof buildInclude> }>;

const formatRoomType = ({ _count, ...roomType }: RoomTypeRecord, hasDates: boolean) => ({
  ...roomType,
  // Prisma trả Decimal (sẽ thành chuỗi trong JSON), đổi sang number cho frontend dễ dùng.
  // An toàn vì giá VND là số nguyên, nhỏ hơn nhiều giới hạn chính xác của number.
  pricePerNight: roomType.pricePerNight.toNumber(),
  totalRooms: hasDates ? undefined : _count.rooms,
  availableRooms: hasDates ? _count.rooms : undefined,
});

const searchRoomTypes = async (query: RoomTypeQuery) => {
  const { page, limit, adults, children, minPrice, maxPrice, sort } = query;
  const freeRoomWhere = toFreeRoomWhere(query);

  const where: Prisma.RoomTypeWhereInput = {
    // Cùng quy tắc sức chứa với findCapacityError, viết thành điều kiện truy vấn
    maxAdults: { gte: adults },
    capacity: { gte: adults + children },
    pricePerNight: { gte: minPrice, lte: maxPrice }, // undefined thì Prisma tự bỏ qua
    // "some": loại phòng phải có ÍT NHẤT 1 phòng còn trống trong khoảng ngày đã chọn
    rooms: freeRoomWhere && { some: freeRoomWhere },
  };

  const [roomTypes, total] = await Promise.all([
    prisma.roomType.findMany({
      where,
      include: buildInclude(freeRoomWhere),
      orderBy: SORT_OPTIONS[sort],
      ...toSkipTake(page, limit),
    }),
    prisma.roomType.count({ where }),
  ]);

  return {
    roomTypes: roomTypes.map((item) => formatRoomType(item, Boolean(freeRoomWhere))),
    meta: buildMeta(page, limit, total),
  };
};

const getRoomTypeById = async (id: number, stay: RoomTypeDetailQuery = {}) => {
  const { checkIn, checkOut } = stay;
  const freeRoomWhere = toFreeRoomWhere(stay);
  const roomType = await prisma.roomType.findUnique({
    where: { id },
    include: buildInclude(freeRoomWhere),
  });
  if (!roomType) throw new AppError(404, 'Không tìm thấy loại phòng');

  return {
    ...formatRoomType(roomType, Boolean(freeRoomWhere)),
    // Đã chọn ngày thì kèm báo giá, tính bằng đúng hàm mà lúc tạo đơn sẽ dùng
    quote:
      checkIn && checkOut
        ? buildQuote(
            roomType.pricePerNight.toNumber(),
            parseDateOnly(checkIn),
            parseDateOnly(checkOut),
          )
        : undefined,
  };
};

const assertAmenitiesExist = async (amenityIds: number[]) => {
  const found = await prisma.amenity.count({ where: { id: { in: amenityIds } } });
  if (found !== amenityIds.length) {
    throw new AppError(400, 'Dữ liệu không hợp lệ', [
      { field: 'amenityIds', message: 'Có tiện nghi không tồn tại' },
    ]);
  }
};

const createRoomType = async ({ amenityIds, imageUrls, ...fields }: RoomTypeInput) => {
  await assertAmenitiesExist(amenityIds);

  const { id } = await prisma.roomType.create({
    data: {
      ...fields,
      amenities: { connect: amenityIds.map((amenityId) => ({ id: amenityId })) },
      images: { create: imageUrls.map((url) => ({ url })) },
    },
  });
  return getRoomTypeById(id);
};

const updateRoomType = async (
  id: number,
  { amenityIds, imageUrls, ...fields }: RoomTypeInput,
) => {
  await assertAmenitiesExist(amenityIds);

  // Prisma gói toàn bộ thao tác lồng nhau này trong 1 transaction:
  // lỗi giữa chừng thì không bị mất ảnh cũ.
  await prisma.roomType.update({
    where: { id },
    data: {
      ...fields,
      amenities: { set: amenityIds.map((amenityId) => ({ id: amenityId })) },
      images: { deleteMany: {}, create: imageUrls.map((url) => ({ url })) },
    },
  });
  return getRoomTypeById(id);
};

const deleteRoomType = async (id: number) => {
  const roomCount = await prisma.room.count({ where: { roomTypeId: id } });
  if (roomCount > 0) {
    throw new AppError(409, `Không thể xóa: còn ${roomCount} phòng thuộc loại phòng này`);
  }
  await prisma.roomType.delete({ where: { id } });
};

export { searchRoomTypes, getRoomTypeById, createRoomType, updateRoomType, deleteRoomType };
