import prisma from '../src/config/prisma';
import { api, createRoomType, createUser, day, resetDatabase } from './helpers';

type Auth = { Authorization: string };
type Account = { id: number; auth: Auth };

const URL = '/api/v1/admin/promotions';
let user: Account;
let admin: Account;
let roomTypeId: number;

beforeEach(async () => {
  await resetDatabase();
  user = await createUser('user@test.com');
  admin = await createUser('admin@test.com', 'ADMIN');
  roomTypeId = (await createRoomType(['101', '102'], { pricePerNight: 1000000 })).id;
});
afterAll(() => prisma.$disconnect());

// Mặc định: giảm 10% cho mọi loại phòng, từ hôm nay đến 30 ngày sau
const validBody = () => ({
  name: 'Tết Dương lịch',
  discountType: 'PERCENT',
  discountValue: 10,
  startDate: day(0),
  endDate: day(30),
});
const create = (fields: object = {}) =>
  api
    .post(URL)
    .set(admin.auth)
    .send({ ...validBody(), ...fields });

// Khách ở 2 đêm, giá gốc 2 triệu
const stay = { checkIn: day(1), checkOut: day(3) };
const book = (extra: object = {}) =>
  api
    .post('/api/v1/bookings')
    .set(user.auth)
    .send({ roomTypeId, ...stay, adults: 1, ...extra });
const getQuote = async (id = roomTypeId) =>
  (await api.get(`/api/v1/room-types/${id}`).query(stay)).body.data.quote;

const errorFields = (res: { body: { errors: { field: string }[] } }) =>
  res.body.errors.map((error) => error.field);

describe('Giảm giá khi đặt phòng', () => {
  it('K1: đặt trong dịp lễ thì được giảm, cọc tính sau khi giảm, khớp giá khách đã xem', async () => {
    const { id } = (await create()).body.data;
    const quote = await getQuote();
    const res = await book();

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      subtotal: 2000000,
      discountAmount: 200000,
      promotionId: id,
      promotionName: 'Tết Dương lịch',
      totalPrice: 1800000,
      depositAmount: 540000,
      remainingAmount: 1260000,
    });
    // Giá lúc xem và giá lúc đặt phải giống nhau ở mọi con số
    const { depositPercent, ...amounts } = quote;
    expect(depositPercent).toBe(30);
    expect(res.body.data).toMatchObject(amounts);
  });

  // Khách ở đêm 1 và đêm 2, chỉ 1 trong 2 đêm rơi vào dịp lễ
  it.each([
    ['kết thúc đúng đêm đầu tiên', -5, 1],
    ['bắt đầu đúng đêm cuối cùng', 2, 9],
  ])('chỉ giảm trên những đêm rơi vào dịp lễ: %s', async (_name, from, to) => {
    await create({ startDate: day(from), endDate: day(to) });
    expect((await book()).body.data.discountAmount).toBe(100000);
  });

  it('K2: trùng 2 chương trình thì chọn cái giảm nhiều tiền hơn, không cộng dồn', async () => {
    await create(); // 10% của 2 triệu = 200.000
    const best = await create({
      name: 'Nghỉ lễ',
      discountType: 'FIXED',
      discountValue: 300000,
      appliesToAll: false,
      roomTypeIds: [roomTypeId],
    });
    await create({ name: 'Nhỏ hơn', discountType: 'FIXED', discountValue: 150000 });

    expect((await book()).body.data).toMatchObject({
      discountAmount: 300000,
      promotionId: best.body.data.id,
      promotionName: 'Nghỉ lễ',
    });
  });

  it('K3: hết hạn, chưa tới, đang tắt hoặc của loại phòng khác thì không giảm', async () => {
    const suite = await createRoomType(['601'], { name: 'Suite', pricePerNight: 1000000 });
    await create({ startDate: day(-10), endDate: day(0) }); // hết hạn trước đêm đầu tiên
    await create({ startDate: day(3), endDate: day(9) }); // bắt đầu đúng ngày khách trả phòng
    await create({ isActive: false });
    await create({ appliesToAll: false, roomTypeIds: [suite.id] });

    expect((await book()).body.data).toMatchObject({
      discountAmount: 0,
      promotionId: null,
      promotionName: null,
      totalPrice: 2000000,
    });
    // Đúng loại phòng đó thì vẫn được giảm
    expect((await getQuote(suite.id)).discountAmount).toBe(200000);
  });

  it('K4: khách tự gửi tiền giảm, mã chương trình, tổng tiền thì bị bỏ qua', async () => {
    const hidden = (await create({ isActive: false, discountValue: 90 })).body.data;
    const res = await book({
      discountAmount: 1999999,
      promotionId: hidden.id,
      promotionName: 'Tự giảm',
      totalPrice: 1,
      depositAmount: 1,
    });
    expect(res.body.data).toMatchObject({
      discountAmount: 0,
      promotionId: null,
      promotionName: null,
      totalPrice: 2000000,
      depositAmount: 600000,
    });
  });

  it('K5: admin sửa rồi tắt chương trình thì đơn cũ giữ nguyên, giá mới hết giảm', async () => {
    const promotion = (await create()).body.data;
    const booking = (await book()).body.data;

    const update = (fields: object) =>
      api
        .put(`${URL}/${promotion.id}`)
        .set(admin.auth)
        .send({ ...validBody(), ...fields });
    expect((await update({ name: 'Tên mới', discountValue: 50 })).status).toBe(200);
    expect((await getQuote()).discountAmount).toBe(1000000);
    expect((await update({ name: 'Tên mới', isActive: false })).status).toBe(200);
    expect((await getQuote()).discountAmount).toBe(0);

    const after = await api.get(`/api/v1/bookings/${booking.id}`).set(user.auth);
    expect(after.body.data).toMatchObject({
      promotionName: 'Tết Dương lịch',
      discountAmount: 200000,
      totalPrice: 1800000,
      depositAmount: 540000,
    });
  });
});

describe('Admin quản lý khuyến mãi', () => {
  it('K6: thêm, xem, sửa, xóa; chương trình đã có đơn thì không xóa được', async () => {
    const created = await create({
      appliesToAll: false,
      roomTypeIds: [roomTypeId],
      maxDiscount: 500000,
    });
    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({
      startDate: day(0),
      endDate: day(30),
      discountValue: 10,
      maxDiscount: 500000,
      isActive: true,
      roomTypes: [{ id: roomTypeId, name: 'Standard' }],
      bookingCount: 0,
    });

    const { id } = created.body.data;
    // Đổi sang giảm số tiền cố định thì mức tối đa không còn ý nghĩa, đổi sang áp dụng tất cả
    // thì không giữ danh sách loại phòng
    const updated = await api
      .put(`${URL}/${id}`)
      .set(admin.auth)
      .send({
        ...validBody(),
        discountType: 'FIXED',
        discountValue: 250000,
        maxDiscount: 500000,
        roomTypeIds: [roomTypeId],
      });
    expect(updated.body.data).toMatchObject({
      discountType: 'FIXED',
      maxDiscount: null,
      appliesToAll: true,
      roomTypes: [],
    });

    await book();
    const list = await api.get(URL).set(admin.auth);
    expect(list.body.meta.total).toBe(1);
    expect(list.body.data[0].bookingCount).toBe(1);

    const blocked = await api.delete(`${URL}/${id}`).set(admin.auth);
    expect(blocked.status).toBe(409);
    expect(blocked.body.message).toContain('Hãy tắt');

    const unused = (await create()).body.data.id;
    expect((await api.delete(`${URL}/${unused}`).set(admin.auth)).status).toBe(200);
    expect((await api.delete(`${URL}/${unused}`).set(admin.auth)).status).toBe(404);
    expect((await api.put(`${URL}/${unused}`).set(admin.auth).send(validBody())).status).toBe(404);
  });

  it.each([
    ['giảm 150%', { discountValue: 150 }, 'discountValue'],
    ['mức giảm 0', { discountValue: 0 }, 'discountValue'],
    ['mức giảm lẻ', { discountValue: 10.5 }, 'discountValue'],
    ['ngày kết thúc trước ngày bắt đầu', { startDate: day(5), endDate: day(4) }, 'endDate'],
    ['không chọn loại phòng nào', { appliesToAll: false }, 'roomTypeIds'],
    ['loại phòng không tồn tại', { appliesToAll: false, roomTypeIds: [999999] }, 'roomTypeIds'],
    ['tên toàn dấu cách', { name: '   ' }, 'name'],
    ['mức tối đa bằng 0', { maxDiscount: 0 }, 'maxDiscount'],
  ])('K7: từ chối %s', async (_name, fields, expectedField) => {
    const res = await create(fields);
    expect(res.status).toBe(400);
    expect(errorFields(res)).toEqual([expectedField]);
    expect(await prisma.promotion.count()).toBe(0);
  });

  it('chấp nhận chương trình chỉ 1 ngày và giảm đúng 100%', async () => {
    expect((await create({ startDate: day(1), endDate: day(1) })).status).toBe(201);
    expect((await create({ discountValue: 100 })).status).toBe(201);
    // Được giảm hết tiền thì không cần cọc, xác nhận được luôn
    const booking = (await book()).body.data;
    expect(booking).toMatchObject({ totalPrice: 0, depositAmount: 0 });
    const confirmed = await api
      .patch(`/api/v1/admin/bookings/${booking.id}/status`)
      .set(admin.auth)
      .send({ status: 'CONFIRMED' });
    expect(confirmed.status).toBe(200);
  });

  it('K8: xóa loại phòng cuối cùng của chương trình thì không thành áp dụng cho tất cả', async () => {
    const empty = await createRoomType([], { name: 'Sắp bỏ' });
    await create({ appliesToAll: false, roomTypeIds: [empty.id] });
    const deleted = await api.delete(`/api/v1/admin/room-types/${empty.id}`).set(admin.auth);
    expect(deleted.status).toBe(200);

    const [promotion] = (await api.get(URL).set(admin.auth)).body.data;
    expect(promotion).toMatchObject({ appliesToAll: false, roomTypes: [] });
    expect((await getQuote()).discountAmount).toBe(0);
  });

  it('K9: chỉ admin được xem và sửa khuyến mãi', async () => {
    const { id } = (await create()).body.data;
    const calls = (auth: Partial<Auth>) => [
      api.get(URL).set(auth),
      api.post(URL).set(auth).send(validBody()),
      api.put(`${URL}/${id}`).set(auth).send(validBody()),
      api.delete(`${URL}/${id}`).set(auth),
    ];
    for (const res of await Promise.all(calls({}))) expect(res.status).toBe(401);
    for (const res of await Promise.all(calls(user.auth))) expect(res.status).toBe(403);
    expect(await prisma.promotion.count()).toBe(1);
  });
});
