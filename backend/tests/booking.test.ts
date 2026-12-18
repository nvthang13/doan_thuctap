import prisma from '../src/config/prisma';
import { api, createRoomType, createUser, day, resetDatabase } from './helpers';

type Auth = { Authorization: string };

let user: { id: number; auth: Auth };
let admin: { id: number; auth: Auth };

beforeEach(async () => {
  await resetDatabase();
  user = await createUser('user@test.com');
  admin = await createUser('admin@test.com', 'ADMIN');
});
afterAll(() => prisma.$disconnect());

const book = (auth: Auth, roomTypeId: number, checkIn: string, checkOut: string, adults = 1) =>
  api.post('/api/v1/bookings').set(auth).send({ roomTypeId, checkIn, checkOut, adults });

const setStatus = (id: number, status: string) =>
  api.patch(`/api/v1/admin/bookings/${id}/status`).set(admin.auth).send({ status });

const setPayment = (id: number, paymentStatus: string) =>
  api.patch(`/api/v1/admin/bookings/${id}/payment-status`).set(admin.auth).send({ paymentStatus });

describe('Đặt phòng', () => {
  it('tự gán phòng và tính đúng tổng tiền = giá x số đêm', async () => {
    const roomType = await createRoomType(['101'], { pricePerNight: 500000 });
    const res = await book(user.auth, roomType.id, day(1), day(4));

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      checkIn: day(1),
      checkOut: day(4),
      nights: 3,
      pricePerNight: 500000,
      totalPrice: 1500000,
      status: 'PENDING',
      room: { roomNumber: '101' },
    });
  });

  it('bỏ qua giá tiền do client tự gửi lên', async () => {
    const roomType = await createRoomType(['101'], { pricePerNight: 500000 });
    const res = await api
      .post('/api/v1/bookings')
      .set(user.auth)
      .send({
        roomTypeId: roomType.id,
        checkIn: day(1),
        checkOut: day(2),
        adults: 1,
        totalPrice: 1,
        pricePerNight: 1,
        userId: admin.id,
      });
    expect(res.body.data.totalPrice).toBe(500000);
    expect(res.body.data.userId).toBe(user.id);
  });

  it('chưa đăng nhập thì không đặt được', async () => {
    const res = await api.post('/api/v1/bookings').send({});
    expect(res.status).toBe(401);
  });

  it('từ chối ngày quá khứ, ngày ngược, quá 30 đêm và quá sức chứa', async () => {
    const { id } = await createRoomType(['101'], { capacity: 2 });
    expect((await book(user.auth, id, day(-1), day(1))).status).toBe(400);
    expect((await book(user.auth, id, day(3), day(3))).status).toBe(400);
    expect((await book(user.auth, id, day(3), day(2))).status).toBe(400);
    expect((await book(user.auth, id, day(1), day(32))).status).toBe(400);
    expect((await book(user.auth, id, day(1), day(2), 3)).status).toBe(400);
    expect(await prisma.booking.count()).toBe(0);
  });

  it('cho nhận phòng ngay hôm nay', async () => {
    const { id } = await createRoomType(['101']);
    expect((await book(user.auth, id, day(0), day(1))).status).toBe(201);
  });
});

describe('Chống trùng lịch', () => {
  // Phòng duy nhất đã có đơn từ ngày 10 đến ngày 13
  it.each([
    ['trùng khít', 10, 13, 409],
    ['chồng phần đầu', 8, 11, 409],
    ['chồng phần cuối', 12, 15, 409],
    ['nằm lọt bên trong', 11, 12, 409],
    ['bao trùm bên ngoài', 9, 14, 409],
    ['nhận đúng ngày khách cũ trả', 13, 15, 201],
    ['trả đúng ngày khách cũ nhận', 8, 10, 201],
    ['cách xa', 20, 22, 201],
  ])('%s (ngày %i đến %i) => %i', async (_name, from, to, expectedStatus) => {
    const { id } = await createRoomType(['101']);
    expect((await book(user.auth, id, day(10), day(13))).status).toBe(201);
    expect((await book(user.auth, id, day(from), day(to))).status).toBe(expectedStatus);
  });

  it('còn phòng khác cùng loại thì gán phòng khác', async () => {
    const { id } = await createRoomType(['101', '102']);
    const first = await book(user.auth, id, day(1), day(3));
    const second = await book(user.auth, id, day(1), day(3));
    const third = await book(user.auth, id, day(1), day(3));

    expect(first.body.data.room.roomNumber).toBe('101');
    expect(second.body.data.room.roomNumber).toBe('102');
    expect(third.status).toBe(409);
  });

  it('không gán phòng đang bảo trì', async () => {
    const { id, rooms } = await createRoomType(['101']);
    await prisma.room.update({ where: { id: rooms[0].id }, data: { status: 'MAINTENANCE' } });
    expect((await book(user.auth, id, day(1), day(2))).status).toBe(409);
  });

  it('đơn đã hủy trả lại phòng trống', async () => {
    const { id } = await createRoomType(['101']);
    const first = await book(user.auth, id, day(1), day(3));
    await api.patch(`/api/v1/bookings/${first.body.data.id}/cancel`).set(user.auth);
    expect((await book(user.auth, id, day(1), day(3))).status).toBe(201);
  });

  it('20 người đặt CÙNG LÚC khi còn 3 phòng => đúng 3 người thành công', async () => {
    const { id } = await createRoomType(['101', '102', '103']);

    const responses = await Promise.all(
      Array.from({ length: 20 }, () => book(user.auth, id, day(5), day(7))),
    );
    const statuses = responses.map((res) => res.status);

    expect(statuses.filter((status) => status === 201)).toHaveLength(3);
    expect(statuses.filter((status) => status === 409)).toHaveLength(17);

    // 3 đơn phải nằm ở 3 phòng khác nhau
    const bookings = await prisma.booking.findMany();
    expect(new Set(bookings.map((booking) => booking.roomId)).size).toBe(3);
  });
});

describe('Xem và hủy đơn', () => {
  it('khách chỉ thấy đơn của mình, không xem hay hủy được đơn người khác', async () => {
    const { id } = await createRoomType(['101']);
    const other = await createUser('other@test.com');
    const bookingId = (await book(user.auth, id, day(1), day(2))).body.data.id;

    const mine = await api.get('/api/v1/bookings').set(user.auth);
    const others = await api.get('/api/v1/bookings').set(other.auth);
    expect(mine.body.meta.total).toBe(1);
    expect(others.body.meta.total).toBe(0);

    expect((await api.get(`/api/v1/bookings/${bookingId}`).set(other.auth)).status).toBe(403);
    const cancel = await api.patch(`/api/v1/bookings/${bookingId}/cancel`).set(other.auth);
    expect(cancel.status).toBe(403);
    expect((await api.get(`/api/v1/bookings/${bookingId}`).set(user.auth)).status).toBe(200);
  });

  it('không hủy được đơn đã hủy hoặc đã nhận phòng', async () => {
    const { id } = await createRoomType(['101', '102']);
    const cancel = (bookingId: number) =>
      api.patch(`/api/v1/bookings/${bookingId}/cancel`).set(user.auth);

    const first = (await book(user.auth, id, day(0), day(1))).body.data.id;
    expect((await cancel(first)).body.data.status).toBe('CANCELLED');
    expect((await cancel(first)).status).toBe(409);

    const second = (await book(user.auth, id, day(0), day(1))).body.data.id;
    await setPayment(second, 'DEPOSITED');
    await setStatus(second, 'CONFIRMED');
    await setStatus(second, 'CHECKED_IN');
    expect((await cancel(second)).status).toBe(409);
  });
});

describe('Admin quản lý đơn', () => {
  it('đi hết luồng trạng thái và chặn nhảy cóc', async () => {
    const { id } = await createRoomType(['101']);
    const bookingId = (await book(user.auth, id, day(0), day(1))).body.data.id;

    expect((await setStatus(bookingId, 'CHECKED_IN')).status).toBe(409);
    expect((await setStatus(bookingId, 'LINHTINH')).status).toBe(400);
    await setPayment(bookingId, 'DEPOSITED');
    expect((await setStatus(bookingId, 'CONFIRMED')).status).toBe(200);
    expect((await setStatus(bookingId, 'CHECKED_IN')).status).toBe(200);
    await setPayment(bookingId, 'PAID');
    const done = await setStatus(bookingId, 'COMPLETED');
    expect(done.body.data.status).toBe('COMPLETED');
    expect((await setStatus(bookingId, 'CANCELLED')).status).toBe(409);
  });

  it('lọc đơn theo trạng thái và từ khóa', async () => {
    const { id } = await createRoomType(['101', '102']);
    const first = (await book(user.auth, id, day(1), day(2))).body.data;
    await book(user.auth, id, day(1), day(2));
    await setPayment(first.id, 'DEPOSITED');
    await setStatus(first.id, 'CONFIRMED');

    const list = (query: object) => api.get('/api/v1/admin/bookings').set(admin.auth).query(query);
    expect((await list({})).body.meta.total).toBe(2);
    expect((await list({ status: 'CONFIRMED' })).body.data[0].id).toBe(first.id);
    expect((await list({ keyword: first.code })).body.meta.total).toBe(1);
    expect((await list({ keyword: 'khong-co-gi' })).body.meta.total).toBe(0);
  });

  it('dashboard đếm đúng', async () => {
    const { id } = await createRoomType(['101', '102', '103']);
    await book(user.auth, id, day(0), day(1)); // PENDING, nhận hôm nay
    const staying = (await book(user.auth, id, day(0), day(2))).body.data.id;
    await setPayment(staying, 'DEPOSITED');
    await setStatus(staying, 'CONFIRMED');
    await setStatus(staying, 'CHECKED_IN');

    // Đơn đã trả phòng hôm nay: tạo thẳng trong DB vì API không cho đặt ngày quá khứ
    const { rooms } = await prisma.roomType.findUniqueOrThrow({
      where: { id },
      include: { rooms: true },
    });
    await prisma.booking.create({
      data: {
        code: 'DONE',
        userId: user.id,
        roomId: rooms[2].id,
        checkIn: new Date(day(-2)),
        checkOut: new Date(day(0)),
        guests: 1,
        pricePerNight: 500000,
        totalPrice: 1000000,
        status: 'COMPLETED',
      },
    });

    const res = await api.get('/api/v1/admin/dashboard').set(admin.auth);
    expect(res.body.data).toMatchObject({
      totalRoomTypes: 1,
      totalRooms: 3,
      occupiedRooms: 1,
      pendingBookings: 1,
      todayCheckIns: 1,
      monthRevenue: 1000000,
    });
    expect(res.body.data.recentBookings).toHaveLength(3);
  });
});
