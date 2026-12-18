import prisma from '../src/config/prisma';
import { api, createBooking, createRoomType, createUser, day, resetDatabase } from './helpers';

type Account = { id: number; auth: { Authorization: string } };

let user: Account;
let admin: Account;
let roomTypeId: number;
let roomId: number;

beforeEach(async () => {
  await resetDatabase();
  user = await createUser('user@test.com');
  admin = await createUser('admin@test.com', 'ADMIN');
  // Chỉ có 1 phòng, giá 1 triệu: ở 2 đêm là 2 triệu, cọc 600 nghìn, còn lại 1 triệu 4
  const roomType = await createRoomType(['101'], { pricePerNight: 1000000 });
  roomTypeId = roomType.id;
  roomId = roomType.rooms[0].id;
});
afterAll(() => prisma.$disconnect());

const stay = { checkIn: day(0), checkOut: day(2) };
const book = (extra: object = {}) =>
  api
    .post('/api/v1/bookings')
    .set(user.auth)
    .send({ roomTypeId, ...stay, adults: 1, ...extra });
const cancel = (id: number) => api.patch(`/api/v1/bookings/${id}/cancel`).set(user.auth);
const setStatus = (id: number, status: string) =>
  api.patch(`/api/v1/admin/bookings/${id}/status`).set(admin.auth).send({ status });
const setPayment = (id: number, paymentStatus: string) =>
  api.patch(`/api/v1/admin/bookings/${id}/payment-status`).set(admin.auth).send({ paymentStatus });

describe('Đặt cọc', () => {
  it('C1: đơn mới chưa cọc, tiền cọc là 30%, khớp báo giá khách đã xem', async () => {
    // Client cố tình gửi kèm tiền cọc và trạng thái: server phải bỏ qua
    const res = await book({ depositAmount: 1, paymentStatus: 'PAID' });
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      paymentStatus: 'UNPAID',
      subtotal: 2000000,
      totalPrice: 2000000,
      depositAmount: 600000,
      remainingAmount: 1400000,
      depositPaidAt: null,
    });

    const detail = await api.get(`/api/v1/room-types/${roomTypeId}`).query(stay);
    expect(detail.body.data.quote).toMatchObject({
      nights: 2,
      subtotal: 2000000,
      totalPrice: 2000000,
      depositPercent: 30,
      depositAmount: 600000,
      remainingAmount: 1400000,
    });
    // Chưa chọn ngày thì chưa có gì để báo giá
    const noDates = await api.get(`/api/v1/room-types/${roomTypeId}`);
    expect(noDates.body.data.quote).toBeUndefined();
  });

  it('C2: chưa nhận cọc thì không xác nhận được đơn', async () => {
    const { id } = (await book()).body.data;

    const blocked = await setStatus(id, 'CONFIRMED');
    expect(blocked.status).toBe(409);
    expect(blocked.body.message).toContain('chưa đặt cọc');

    const deposited = await setPayment(id, 'DEPOSITED');
    expect(deposited.status).toBe(200);
    expect(deposited.body.data).toMatchObject({
      status: 'PENDING', // nhận cọc không tự xác nhận đơn
      paymentStatus: 'DEPOSITED',
      depositPaidAt: expect.any(String),
      paidAt: null,
      refundedAt: null,
      remainingAmount: 1400000,
    });
    expect((await setStatus(id, 'CONFIRMED')).status).toBe(200);
  });

  it('C3: chưa thu đủ thì không trả phòng được, thu đủ rồi thì còn lại 0', async () => {
    const { id } = (await book()).body.data;
    await setPayment(id, 'DEPOSITED');
    await setStatus(id, 'CONFIRMED');
    expect((await setStatus(id, 'CHECKED_IN')).status).toBe(200);

    const blocked = await setStatus(id, 'COMPLETED');
    expect(blocked.status).toBe(409);
    expect(blocked.body.message).toContain('chưa thanh toán đủ');

    const paid = await setPayment(id, 'PAID');
    expect(paid.body.data).toMatchObject({
      paymentStatus: 'PAID',
      remainingAmount: 0,
      depositPaidAt: expect.any(String), // mốc nhận cọc vẫn còn
      paidAt: expect.any(String),
    });
    expect((await setStatus(id, 'COMPLETED')).body.data.status).toBe('COMPLETED');
  });

  it('C4: chặn thao tác tiền sai lúc', async () => {
    const { id } = (await book()).body.data;
    expect((await setPayment(id, 'PAID')).status).toBe(409); // chưa cọc, chưa nhận phòng
    expect((await setPayment(id, 'DEPOSITED')).status).toBe(200);
    expect((await setPayment(id, 'DEPOSITED')).status).toBe(409); // nhận cọc lần 2
    expect((await setPayment(id, 'PAID')).status).toBe(409); // khách chưa nhận phòng
    expect((await setPayment(id, 'REFUNDED')).status).toBe(409); // đơn chưa hủy
    expect((await setPayment(id, 'UNPAID')).status).toBe(409); // không đi lùi
    expect((await setPayment(id, 'LINHTINH')).status).toBe(400);
    expect((await setPayment(999999, 'DEPOSITED')).status).toBe(404);
  });

  it('5 người bấm cùng một nút CÙNG LÚC thì chỉ 1 lần được ghi nhận', async () => {
    const { id } = (await book()).body.data;
    const pressFiveTimes = async (action: () => PromiseLike<{ status: number }>) =>
      (await Promise.all(Array.from({ length: 5 }, action))).map((res) => res.status).sort();

    const oneWinner = [200, 409, 409, 409, 409];
    expect(await pressFiveTimes(() => setPayment(id, 'DEPOSITED'))).toEqual(oneWinner);
    expect(await pressFiveTimes(() => setStatus(id, 'CONFIRMED'))).toEqual(oneWinner);
  });

  it('C5: hủy đơn đã cọc thì phòng trống lại ngay, tiền cọc chờ admin hoàn', async () => {
    const { id } = (await book()).body.data;
    await setPayment(id, 'DEPOSITED');
    await setStatus(id, 'CONFIRMED');
    expect((await book()).status).toBe(409); // đang hết phòng

    const cancelled = await cancel(id);
    expect(cancelled.status).toBe(200);
    // Hủy đơn không được tự đánh dấu là đã hoàn tiền
    expect(cancelled.body.data).toMatchObject({
      status: 'CANCELLED',
      paymentStatus: 'DEPOSITED',
      depositAmount: 600000,
      remainingAmount: 0,
      refundedAt: null,
    });
    expect((await book()).status).toBe(201); // phòng đã trống lại

    const refunded = await setPayment(id, 'REFUNDED');
    expect(refunded.status).toBe(200);
    expect(refunded.body.data).toMatchObject({
      status: 'CANCELLED',
      paymentStatus: 'REFUNDED',
      refundedAt: expect.any(String),
    });
    expect((await setPayment(id, 'REFUNDED')).status).toBe(409);
  });

  it('C6: hủy đơn chưa cọc thì không có gì để hoàn', async () => {
    const { id } = (await book()).body.data;
    await cancel(id);
    expect((await setPayment(id, 'REFUNDED')).status).toBe(409);
    expect((await setPayment(id, 'DEPOSITED')).status).toBe(409); // đơn đã hủy, không nhận cọc nữa
    const booking = await prisma.booking.findUniqueOrThrow({ where: { id } });
    expect(booking.paymentStatus).toBe('UNPAID');
  });

  it('C7: đơn cũ có tiền cọc = 0 thì không bị bắt cọc, nhưng vẫn phải thu đủ', async () => {
    // Tạo thẳng trong DB, giống đơn đã có từ trước khi thêm tính năng cọc
    const { id } = await createBooking({ userId: user.id, roomId, ...stay });

    expect((await setPayment(id, 'DEPOSITED')).status).toBe(409); // không có cọc để nhận
    expect((await setStatus(id, 'CONFIRMED')).status).toBe(200);
    const staying = await setStatus(id, 'CHECKED_IN');
    expect(staying.body.data).toMatchObject({ depositAmount: 0, remainingAmount: 1000000 });

    expect((await setStatus(id, 'COMPLETED')).status).toBe(409);
    expect((await setPayment(id, 'PAID')).body.data.remainingAmount).toBe(0);
    expect((await setStatus(id, 'COMPLETED')).status).toBe(200);
  });

  it('C8: chỉ admin xác nhận được tiền, và lọc được đơn theo trạng thái tiền', async () => {
    const { id } = (await book()).body.data;
    const url = `/api/v1/admin/bookings/${id}/payment-status`;
    const body = { paymentStatus: 'DEPOSITED' };
    expect((await api.patch(url).send(body)).status).toBe(401);
    expect((await api.patch(url).set(user.auth).send(body)).status).toBe(403);
    const booking = await prisma.booking.findUniqueOrThrow({ where: { id } });
    expect(booking.paymentStatus).toBe('UNPAID');

    const count = async (query: object) =>
      (await api.get('/api/v1/admin/bookings').set(admin.auth).query(query)).body.meta?.total;
    expect(await count({ paymentStatus: 'UNPAID' })).toBe(1);
    expect(await count({ paymentStatus: 'DEPOSITED' })).toBe(0);
    await setPayment(id, 'DEPOSITED');
    await cancel(id);
    // Hủy + đã cọc = danh sách đơn đang chờ hoàn tiền
    expect(await count({ status: 'CANCELLED', paymentStatus: 'DEPOSITED' })).toBe(1);
    const invalid = await api
      .get('/api/v1/admin/bookings')
      .set(admin.auth)
      .query({ paymentStatus: 'abc' });
    expect(invalid.status).toBe(400);
  });
});
