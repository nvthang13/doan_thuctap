import { BookingStatus } from '@prisma/client';
import prisma from '../src/config/prisma';
import { api, createBooking, createRoomType, createUser, day, resetDatabase } from './helpers';

type Account = { id: number; auth: { Authorization: string } };
type Row = { room: { roomNumber: string } };

const URL = '/api/v1/admin/booked-rooms';
let user: Account;
let admin: Account;

beforeEach(async () => {
  await resetDatabase();
  user = await createUser('user@test.com');
  admin = await createUser('admin@test.com', 'ADMIN');
});
afterAll(() => prisma.$disconnect());

const getRows = (query: object = {}) =>
  api
    .get(URL)
    .set(admin.auth)
    .query({ limit: 100, ...query });
const roomNumbers = (res: { body: { data: Row[] } }) => res.body.data.map((x) => x.room.roomNumber);

// Tạo các phòng 101, 102... mỗi phòng đúng 1 đơn [ngày nhận, ngày trả, trạng thái]
const seedRooms = async (bookings: [number, number, BookingStatus][]) => {
  const { rooms } = await createRoomType(bookings.map((_, index) => String(101 + index)));
  for (const [index, [from, to, status]] of bookings.entries()) {
    await createBooking({
      userId: user.id,
      roomId: rooms[index].id,
      checkIn: day(from),
      checkOut: day(to),
      status,
    });
  }
};

describe('Phòng đang được đặt', () => {
  it('D1: mặc định là hôm nay, gồm mọi đơn chưa hủy chạm đêm nay', async () => {
    await seedRooms([
      [0, 1, 'PENDING'],
      [-1, 2, 'CONFIRMED'],
      [-3, 1, 'CHECKED_IN'],
      [0, 1, 'CANCELLED'], // đã hủy: không tính
      [1, 3, 'CONFIRMED'], // ngày mai mới tới: không tính
    ]);

    const res = await getRows();
    expect(res.status).toBe(200);
    expect(roomNumbers(res)).toEqual(['101', '102', '103']);
    expect(res.body.meta.total).toBe(3);
  });

  it('D2: ngày trả là hôm nay thì chỉ hiện nếu khách còn ở trong phòng', async () => {
    await seedRooms([
      [-2, 0, 'CHECKED_IN'], // trả hôm nay nhưng chưa trả phòng: hiện
      [-2, 0, 'CONFIRMED'], // không đến nhận phòng: không hiện
      [-5, -2, 'CHECKED_IN'], // ở quá ngày trả: hiện
    ]);
    expect(roomNumbers(await getRows())).toEqual(['101', '103']);
  });

  it('D3: chọn khoảng ngày thì tính cả ngày cuối, không tính đơn trả phòng đúng ngày đầu', async () => {
    await seedRooms([
      [3, 5, 'CONFIRMED'], // trả phòng đúng ngày đầu: không
      [7, 9, 'CONFIRMED'], // nhận phòng đúng ngày cuối: có
      [8, 9, 'CONFIRMED'], // nhận sau ngày cuối: không
      [1, 12, 'PENDING'], // bao trùm cả khoảng: có
      [-1, 1, 'CHECKED_IN'], // khách đang ở hôm nay không liên quan khoảng tương lai: không
    ]);
    expect(roomNumbers(await getRows({ from: day(5), to: day(7) }))).toEqual(['102', '104']);
  });

  it('D4: số phòng trống + số phòng đang được đặt = tổng số phòng hoạt động', async () => {
    const standard = await createRoomType(['101', '102', '103', '104']);
    const deluxe = await createRoomType(['201', '202'], { name: 'Deluxe' });
    await prisma.room.create({
      data: { roomNumber: '999', status: 'MAINTENANCE', roomTypeId: standard.id },
    });
    // Đặt qua API thật với đủ kiểu: chồng đầu, chồng cuối, nằm trong, sát hai đầu
    for (const [roomTypeId, from, to] of [
      [standard.id, 4, 6],
      [standard.id, 8, 10],
      [standard.id, 6, 7],
      [standard.id, 2, 5], // trả đúng ngày đầu: không chiếm
      [deluxe.id, 5, 9],
      [deluxe.id, 9, 11], // nhận sau ngày cuối: không chiếm
    ]) {
      const body = { roomTypeId, checkIn: day(from), checkOut: day(to), adults: 1 };
      expect((await api.post('/api/v1/bookings').set(user.auth).send(body)).status).toBe(201);
    }

    // Xem từ ngày 5 đến hết ngày 8 = tìm phòng nhận ngày 5, trả ngày 9
    const search = await api.get('/api/v1/room-types').query({ checkIn: day(5), checkOut: day(9) });
    const free = search.body.data.reduce(
      (sum: number, roomType: { availableRooms: number }) => sum + roomType.availableRooms,
      0,
    );
    const booked = new Set(roomNumbers(await getRows({ from: day(5), to: day(8) })));

    expect(booked.size).toBeGreaterThan(0);
    expect(free + booked.size).toBe(await prisma.room.count({ where: { status: 'ACTIVE' } }));
  });

  it('D5: mỗi dòng có đủ thông tin phòng, khách, ngày, tiền và trạng thái', async () => {
    await prisma.user.update({ where: { id: user.id }, data: { phone: '0912345678' } });
    await seedRooms([[0, 2, 'CONFIRMED']]);
    await prisma.booking.updateMany({
      data: { depositAmount: 300000, paymentStatus: 'DEPOSITED' },
    });

    const [row] = (await getRows()).body.data;
    expect(row).toMatchObject({
      room: { roomNumber: '101' },
      roomType: { name: 'Standard' },
      user: { fullName: 'Test user@test.com', phone: '0912345678' },
      checkIn: day(0),
      checkOut: day(2),
      nights: 2,
      adults: 1,
      children: 0,
      totalPrice: 1000000,
      depositAmount: 300000,
      remainingAmount: 700000,
      status: 'CONFIRMED',
      paymentStatus: 'DEPOSITED',
    });
    expect(JSON.stringify(row)).not.toContain('password');
  });

  it('D6: chặn query sai và người không có quyền, số trên dashboard khớp danh sách', async () => {
    expect((await getRows({ from: day(0) })).status).toBe(400);
    expect((await getRows({ from: day(3), to: day(1) })).status).toBe(400);
    expect((await getRows({ from: '2026-02-30', to: day(1) })).status).toBe(400);
    expect((await api.get(URL)).status).toBe(401);
    expect((await api.get(URL).set(user.auth)).status).toBe(403);

    await seedRooms([
      [0, 1, 'PENDING'],
      [-2, 0, 'CHECKED_IN'],
      [2, 3, 'CONFIRMED'],
    ]);
    const dashboard = await api.get('/api/v1/admin/dashboard').set(admin.auth);
    expect(dashboard.body.data.bookedRooms).toBe(2);
    expect((await getRows()).body.meta.total).toBe(2);
  });
});
