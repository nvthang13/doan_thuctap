import { env } from '../src/config/env';
import prisma from '../src/config/prisma';
import { api, createBooking, createRoomType, createUser, day, resetDatabase } from './helpers';

const CODE = 'BK261219-9F3A1C';
const DEPOSIT = 300000;
let id: number;

beforeEach(async () => {
  await resetDatabase();
  jest.spyOn(console, 'warn').mockImplementation(() => {}); // giao dịch không khớp có ghi log
  const user = await createUser('user@test.com');
  const roomId = (await createRoomType(['101'])).rooms[0].id;
  const stay = { checkIn: day(1), checkOut: day(3) };
  id = (await createBooking({ userId: user.id, roomId, ...stay, depositAmount: DEPOSIT })).id;
  await prisma.booking.update({ where: { id }, data: { code: CODE } });
});
afterEach(() => jest.restoreAllMocks());
afterAll(() => prisma.$disconnect());

// Mẫu dữ liệu theo tài liệu của SePay
const transfer = {
  id: 92704,
  gateway: 'MBBank',
  transactionDate: '2026-12-19 15:08:33',
  accountNumber: '0000000000',
  subAccount: '',
  code: null,
  content: 'MBVCB.123456.BK2612199F3A1C.CT tu 0011 NGUYEN VAN A',
  transferType: 'in',
  description: 'NGUYEN VAN A chuyen tien',
  transferAmount: DEPOSIT,
  accumulated: 105000000,
  referenceCode: 'FT24012345678',
};
const send = (changes: object = {}, authorization = `Apikey ${env.SEPAY_API_KEY}`) =>
  api
    .post('/api/v1/webhooks/sepay')
    .set('Authorization', authorization)
    .send({ ...transfer, ...changes });
const getBooking = () =>
  prisma.booking.findUniqueOrThrow({ where: { id }, include: { payment: true } });

describe('SePay báo có tiền vào', () => {
  it('đúng mã đơn và số tiền: nhận cọc và xác nhận đơn luôn', async () => {
    const res = await send();
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ success: true, data: { matched: true, code: CODE } });

    const booking = await getBooking();
    expect(booking).toMatchObject({ status: 'CONFIRMED', paymentStatus: 'DEPOSITED' });
    expect(booking.depositPaidAt).not.toBeNull();
    expect(booking.payment).toMatchObject({ method: 'BANK_TRANSFER', status: 'PAID' });
    expect(booking.payment?.amount.toNumber()).toBe(DEPOSIT);
  });

  it('nhận ra mã đơn viết thường hoặc còn dấu gạch', async () => {
    expect((await send({ content: 'ck bk261219-9f3a1c' })).body.data.matched).toBe(true);
  });

  it('báo trùng 5 lần CÙNG LÚC rồi báo lại: chỉ ghi nhận 1 lần, lần nào cũng trả 200', async () => {
    const responses = await Promise.all(Array.from({ length: 5 }, () => send()));
    expect(responses.map((res) => res.status)).toEqual([200, 200, 200, 200, 200]);
    expect(responses.filter((res) => res.body.data.matched)).toHaveLength(1);
    expect((await send()).body).toMatchObject({ success: true, data: { matched: false } });
    expect(await prisma.payment.count()).toBe(1);
  });

  it('không khớp thì không đổi đơn nhưng vẫn trả 200', async () => {
    const cases = [
      { transferAmount: DEPOSIT - 1 },
      { transferAmount: DEPOSIT * 2 },
      { transferType: 'out' },
      { content: 'chuyen tien an trua' },
      { content: null },
      { content: 'BK261219000000' },
    ];
    for (const changes of cases) {
      const res = await send(changes);
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ success: true, data: { matched: false } });
    }
    const booking = await getBooking();
    expect(booking).toMatchObject({ status: 'PENDING', paymentStatus: 'UNPAID', payment: null });
  });

  it('đơn đã hủy thì tiền vào không làm đơn sống lại', async () => {
    await prisma.booking.update({ where: { id }, data: { status: 'CANCELLED' } });
    expect((await send()).body.data.matched).toBe(false);
    expect(await getBooking()).toMatchObject({ status: 'CANCELLED', paymentStatus: 'UNPAID' });
  });

  it('sai khóa, thiếu khóa hoặc chưa cấu hình khóa thì bị chặn', async () => {
    const key = env.SEPAY_API_KEY;
    expect((await send({}, 'Apikey sai')).status).toBe(401);
    expect((await send({}, `Bearer ${key}`)).status).toBe(401);
    expect((await api.post('/api/v1/webhooks/sepay').send(transfer)).status).toBe(401);
    env.SEPAY_API_KEY = '';
    try {
      expect((await send({}, 'Apikey ')).status).toBe(401);
    } finally {
      env.SEPAY_API_KEY = key;
    }
    expect((await getBooking()).status).toBe('PENDING');
    expect((await send({ transferAmount: 'abc' })).status).toBe(400);
  });
});
