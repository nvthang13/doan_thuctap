import { env } from '../src/config/env';
import prisma from '../src/config/prisma';
import { api, createBooking, createRoomType, createUser, day, resetDatabase } from './helpers';

type Account = { id: number; auth: { Authorization: string } };

let user: Account;
let admin: Account;
let roomId: number;
let id: number; // đơn đang chờ cọc 300 nghìn

const stay = { checkIn: day(1), checkOut: day(3) };

beforeEach(async () => {
  await resetDatabase();
  user = await createUser('user@test.com');
  admin = await createUser('admin@test.com', 'ADMIN');
  roomId = (await createRoomType(['101'])).rooms[0].id;
  id = (await createBooking({ userId: user.id, roomId, ...stay, depositAmount: 300000 })).id;
});
afterAll(() => prisma.$disconnect());

const pay = (bookingId: number, body: object = { result: 'SUCCESS' }, account = user) =>
  api.post(`/api/v1/bookings/${bookingId}/payments`).set(account.auth).send(body);
const setPayment = (paymentStatus: string) =>
  api.patch(`/api/v1/admin/bookings/${id}/payment-status`).set(admin.auth).send({ paymentStatus });
const getPayments = () => prisma.payment.findMany();

describe('Trả cọc online (giả lập)', () => {
  it('trả thành công: đơn thành đã cọc, lưu giao dịch đúng số tiền của server', async () => {
    // Client cố tình gửi số tiền khác: server phải bỏ qua
    const res = await pay(id, { result: 'SUCCESS', amount: 1 });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      status: 'PENDING', // vẫn chờ admin xác nhận đơn
      paymentStatus: 'DEPOSITED',
      depositPaidAt: expect.any(String),
      payment: { method: 'ONLINE', status: 'PAID' },
    });

    const payments = await getPayments();
    expect(payments).toHaveLength(1);
    expect(payments[0]).toMatchObject({ bookingId: id, method: 'ONLINE', status: 'PAID' });
    expect(payments[0].amount.toNumber()).toBe(300000);
    expect(payments[0].paidAt).not.toBeNull();
  });

  it('trả thất bại: đơn vẫn chưa cọc và được trả lại', async () => {
    const failed = await pay(id, { result: 'FAILED' });
    expect(failed.status).toBe(200);
    expect(failed.body.data).toMatchObject({ paymentStatus: 'UNPAID', depositPaidAt: null });
    expect(await getPayments()).toMatchObject([{ status: 'FAILED', paidAt: null }]);

    expect((await pay(id, { result: 'FAILED' })).status).toBe(200);
    expect((await pay(id)).body.data.paymentStatus).toBe('DEPOSITED');
    expect(await getPayments()).toMatchObject([{ status: 'PAID' }]);
  });

  it('không trả được lần 2, kể cả khi bấm 5 lần CÙNG LÚC', async () => {
    const responses = await Promise.all(Array.from({ length: 5 }, () => pay(id)));
    expect(responses.map((res) => res.status).sort()).toEqual([200, 409, 409, 409, 409]);
    expect((await pay(id, { result: 'FAILED' })).status).toBe(409);
    expect(await getPayments()).toMatchObject([{ status: 'PAID' }]);
  });

  it('không trả được cho đơn đã hủy hoặc đơn không cần cọc', async () => {
    const cancelled = { userId: user.id, roomId, ...stay, depositAmount: 300000 };
    const { id: cancelledId } = await createBooking({ ...cancelled, status: 'CANCELLED' });
    const { id: noDepositId } = await createBooking({
      userId: user.id,
      roomId,
      checkIn: day(5),
      checkOut: day(6),
    });
    expect((await pay(cancelledId)).status).toBe(409);
    expect((await pay(noDepositId)).status).toBe(409);
    expect(await getPayments()).toHaveLength(0);
  });

  it('chỉ chủ đơn trả được, dữ liệu sai thì bị chặn', async () => {
    const other = await createUser('other@test.com');
    const noToken = await api.post(`/api/v1/bookings/${id}/payments`).send({ result: 'SUCCESS' });
    expect(noToken.status).toBe(401);
    expect((await pay(id, undefined, other)).status).toBe(403);
    expect((await pay(id, undefined, admin)).status).toBe(403);
    expect((await pay(999999)).status).toBe(404);
    expect((await pay(id, {})).status).toBe(400);
    expect((await pay(id, { result: 'PAID' })).status).toBe(400);
    expect(await getPayments()).toHaveLength(0);
  });

  it('tắt chế độ giả lập thì gọi thẳng API cũng không trả được', async () => {
    env.MOCK_PAYMENT = false;
    try {
      expect((await pay(id)).status).toBe(403);
      expect(await getPayments()).toHaveLength(0);
    } finally {
      env.MOCK_PAYMENT = true;
    }
  });

  it('admin tìm được đơn bằng nội dung chuyển khoản (mã đơn không có dấu gạch)', async () => {
    await prisma.booking.update({ where: { id }, data: { code: 'BK261219-9F3A1C' } });
    const search = async (keyword: string) =>
      (await api.get('/api/v1/admin/bookings').set(admin.auth).query({ keyword })).body.meta.total;
    expect(await search('BK2612199F3A1C')).toBe(1);
    expect(await search('BK261219-9F3A1C')).toBe(1);
    expect(await search('BK261219000000')).toBe(0);
  });

  it('admin hoàn cọc thì giao dịch online cũng thành đã hoàn', async () => {
    await pay(id);
    await api.patch(`/api/v1/bookings/${id}/cancel`).set(user.auth);
    expect(await getPayments()).toMatchObject([{ status: 'PAID' }]); // hủy chưa phải là hoàn tiền

    expect((await setPayment('REFUNDED')).status).toBe(200);
    expect(await getPayments()).toMatchObject([{ status: 'REFUNDED' }]);
  });
});
