import { BookingStatus } from '@prisma/client';
import prisma from '../src/config/prisma';
import { api, createBooking, createRoomType, createUser, day, resetDatabase } from './helpers';

type Account = { id: number; auth: { Authorization: string } };
type RoomStatistic = { roomNumber: string; bookingCount: number; revenue: number };

const URL = '/api/v1/admin/statistics/rooms';
let user: Account;
let admin: Account;
let roomIds: Record<string, number>;

// 3 phòng: 101, 102, 103. Giá mỗi đêm 500.000
beforeEach(async () => {
  await resetDatabase();
  user = await createUser('user@test.com');
  admin = await createUser('admin@test.com', 'ADMIN');
  const { rooms } = await createRoomType(['101', '102', '103']);
  roomIds = Object.fromEntries(rooms.map((room) => [room.roomNumber, room.id]));
});
afterAll(() => prisma.$disconnect());

const book = (roomNumber: string, from: number, to: number, status: BookingStatus = 'COMPLETED') =>
  createBooking({
    userId: user.id,
    roomId: roomIds[roomNumber],
    checkIn: day(from),
    checkOut: day(to),
    status,
  });

const getStatistics = (query: object = {}) => api.get(URL).set(admin.auth).query(query);

// Đổi kết quả thành dạng gọn { '101': [số lượt, doanh thu] } để so sánh
const summary = (rooms: RoomStatistic[]) =>
  Object.fromEntries(rooms.map((room) => [room.roomNumber, [room.bookingCount, room.revenue]]));
const numbers = (rooms: RoomStatistic[]) => rooms.map((room) => room.roomNumber);

describe('Thống kê lượt đặt theo phòng', () => {
  it('T1: phòng chưa từng được đặt vẫn có trong danh sách với 0 lượt', async () => {
    await book('101', -10, -8);
    await book('101', -5, -4);
    await book('102', -5, -4);

    const res = await getStatistics();
    expect(res.status).toBe(200);
    expect(summary(res.body.data.rooms)).toEqual({
      101: [2, 1500000],
      102: [1, 500000],
      103: [0, 0],
    });
    expect(numbers(res.body.data.mostBooked)).toEqual(['101']);
    expect(numbers(res.body.data.leastBooked)).toEqual(['103']);
  });

  it('T2: đồng hạng thì trả về tất cả phòng cùng hạng', async () => {
    const { rooms } = await createRoomType(['201'], { name: 'Deluxe' });
    roomIds['201'] = rooms[0].id;
    await book('101', -5, -4);
    await book('201', -5, -4);

    const { data } = (await getStatistics()).body;
    expect(numbers(data.mostBooked)).toEqual(['101', '201']);
    expect(numbers(data.leastBooked)).toEqual(['102', '103']);
  });

  it('T3: chưa có đơn nào thì không có phòng "nhiều nhất"', async () => {
    const { data } = (await getStatistics()).body;
    expect(data.mostBooked).toEqual([]);
    expect(numbers(data.leastBooked)).toEqual(['101', '102', '103']);
  });

  it('T4: đơn đã hủy mặc định không đếm, bật lên thì đếm nhưng không cộng doanh thu', async () => {
    await book('101', -5, -4);
    await book('102', -5, -4, 'CANCELLED');
    await book('102', -3, -2, 'CANCELLED');

    const without = (await getStatistics({ includeCancelled: 'false' })).body.data;
    expect(summary(without.rooms)).toEqual({ 101: [1, 500000], 102: [0, 0], 103: [0, 0] });
    expect(numbers(without.leastBooked)).toEqual(['102', '103']);

    const withCancelled = (await getStatistics({ includeCancelled: 'true' })).body.data;
    expect(summary(withCancelled.rooms)).toEqual({ 101: [1, 500000], 102: [2, 0], 103: [0, 0] });
    expect(numbers(withCancelled.mostBooked)).toEqual(['102']);
  });

  it('T5: lọc theo ngày nhận phòng, tính cả ngày đầu và ngày cuối', async () => {
    await book('101', -10, -9); // đúng ngày đầu: có
    await book('101', -5, -2); // đúng ngày cuối, trả phòng sau khoảng lọc: có
    await book('102', -11, -8); // nhận trước khoảng lọc: không
    await book('103', -4, -3); // nhận sau khoảng lọc: không

    const { data } = (await getStatistics({ from: day(-10), to: day(-5) })).body;
    expect(summary(data.rooms)).toEqual({ 101: [2, 2000000], 102: [0, 0], 103: [0, 0] });
  });

  it('T6: đơn chưa hoàn tất có lượt đặt nhưng chưa có doanh thu', async () => {
    await book('101', 0, 2, 'CHECKED_IN');
    await book('101', 3, 4, 'CONFIRMED');
    await book('101', 5, 6, 'PENDING');
    expect(summary((await getStatistics()).body.data.rooms)['101']).toEqual([3, 0]);
  });

  it('T7: chặn query sai và người không có quyền', async () => {
    expect((await getStatistics({ from: day(0) })).status).toBe(400);
    expect((await getStatistics({ from: day(2), to: day(1) })).status).toBe(400);
    expect((await getStatistics({ includeCancelled: 'abc' })).status).toBe(400);
    expect((await api.get(URL)).status).toBe(401);
    expect((await api.get(URL).set(user.auth)).status).toBe(403);
  });
});
