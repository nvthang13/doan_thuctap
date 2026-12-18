import prisma from '../src/config/prisma';
import { api, createRoomType, createUser, day, resetDatabase } from './helpers';

let userAuth: { Authorization: string };
let adminAuth: { Authorization: string };

beforeEach(async () => {
  await resetDatabase();
  userAuth = (await createUser('user@test.com')).auth;
  adminAuth = (await createUser('admin@test.com', 'ADMIN')).auth;
});
afterAll(() => prisma.$disconnect());

const search = (query: object) => api.get('/api/v1/room-types').query(query);
const names = (res: { body: { data: { name: string }[] } }) => res.body.data.map((x) => x.name);

describe('Tìm phòng', () => {
  it('lọc theo giá và số khách, sắp xếp theo giá', async () => {
    await createRoomType(['101'], { name: 'Rẻ', pricePerNight: 300000, capacity: 2 });
    await createRoomType(['201'], { name: 'Vừa', pricePerNight: 600000, capacity: 4 });
    await createRoomType(['301'], { name: 'Đắt', pricePerNight: 900000, capacity: 6 });

    expect(names(await search({ sort: 'price_asc' }))).toEqual(['Rẻ', 'Vừa', 'Đắt']);
    expect(names(await search({ sort: 'price_desc', adults: 3 }))).toEqual(['Đắt', 'Vừa']);
    expect(names(await search({ minPrice: 400000, maxPrice: 700000 }))).toEqual(['Vừa']);
  });

  it('phân trang trả đúng meta', async () => {
    for (const number of ['1', '2', '3']) await createRoomType([number], { name: number });
    const res = await search({ page: 2, limit: 2 });
    expect(res.body.data).toHaveLength(1);
    expect(res.body.meta).toEqual({ page: 2, limit: 2, total: 3, totalPages: 2 });
  });

  it('theo ngày: đếm đúng số phòng trống và ẩn loại đã hết phòng', async () => {
    const { id } = await createRoomType(['101', '102']);
    const stay = { checkIn: day(5), checkOut: day(7) };
    const book = () =>
      api
        .post('/api/v1/bookings')
        .set(userAuth)
        .send({ roomTypeId: id, adults: 1, ...stay });

    expect((await search(stay)).body.data[0].availableRooms).toBe(2);
    await book();
    expect((await search(stay)).body.data[0].availableRooms).toBe(1);
    await book();
    expect((await search(stay)).body.meta.total).toBe(0);

    // Trang chi tiết vẫn xem được nhưng báo còn 0 phòng
    const detail = await api.get(`/api/v1/room-types/${id}`).query(stay);
    expect(detail.body.data.availableRooms).toBe(0);
    // Ngày ngay sau đó thì vẫn trống
    const next = await search({ checkIn: day(7), checkOut: day(8) });
    expect(next.body.data[0].availableRooms).toBe(2);
  });

  it('từ chối query sai', async () => {
    expect((await search({ checkIn: day(1) })).status).toBe(400);
    expect((await search({ checkIn: '2026-02-30', checkOut: day(3) })).status).toBe(400);
    expect((await search({ minPrice: 500, maxPrice: 100 })).status).toBe(400);
    expect((await search({ limit: 1000 })).status).toBe(400);
    expect((await api.get('/api/v1/room-types/abc')).status).toBe(400);
    expect((await api.get('/api/v1/room-types/999999')).status).toBe(404);
  });
});

describe('Admin CRUD', () => {
  const post = (url: string, body: object) =>
    api.post(`/api/v1/admin${url}`).set(adminAuth).send(body);
  const put = (url: string, body: object) =>
    api.put(`/api/v1/admin${url}`).set(adminAuth).send(body);
  const remove = (url: string) => api.delete(`/api/v1/admin${url}`).set(adminAuth);

  it('loại phòng: thêm, sửa (thay ảnh và tiện nghi), xóa', async () => {
    const wifi = (await post('/amenities', { name: 'Wi-Fi' })).body.data;
    const tv = (await post('/amenities', { name: 'TV' })).body.data;
    const body = {
      name: 'Deluxe',
      pricePerNight: 800000,
      capacity: 2,
      amenityIds: [wifi.id],
      imageUrls: ['https://example.com/a.jpg', 'https://example.com/b.jpg'],
    };

    const created = await post('/room-types', body);
    expect(created.status).toBe(201);
    expect(created.body.data.images).toHaveLength(2);

    const { id } = created.body.data;
    const updated = await put(`/room-types/${id}`, {
      ...body,
      pricePerNight: 900000,
      amenityIds: [tv.id],
      imageUrls: ['https://example.com/c.jpg'],
    });
    expect(updated.body.data.pricePerNight).toBe(900000);
    expect(updated.body.data.amenities.map((x: { name: string }) => x.name)).toEqual(['TV']);
    expect(updated.body.data.images).toHaveLength(1);

    expect((await remove(`/room-types/${id}`)).status).toBe(200);
    expect((await remove(`/room-types/${id}`)).status).toBe(404);
  });

  it('loại phòng: từ chối giá âm, link ảnh lạ, tiện nghi không tồn tại', async () => {
    const body = { name: 'X', pricePerNight: 100000, capacity: 2 };
    expect((await post('/room-types', { ...body, pricePerNight: -1 })).status).toBe(400);
    expect(
      (await post('/room-types', { ...body, imageUrls: ['javascript:alert(1)'] })).status,
    ).toBe(400);
    expect((await post('/room-types', { ...body, amenityIds: [999999] })).status).toBe(400);
  });

  it('không xóa được loại phòng còn phòng', async () => {
    const { id } = await createRoomType(['101']);
    expect((await remove(`/room-types/${id}`)).status).toBe(409);
  });

  it('phòng: thêm, trùng số phòng, sửa, xóa', async () => {
    const { id: roomTypeId } = await createRoomType([]);
    const created = await post('/rooms', { roomNumber: '101', floor: 1, roomTypeId });
    expect(created.status).toBe(201);
    expect((await post('/rooms', { roomNumber: '101', roomTypeId })).status).toBe(409);
    expect((await post('/rooms', { roomNumber: '102', roomTypeId: 999999 })).status).toBe(400);

    const { id } = created.body.data;
    const updated = await put(`/rooms/${id}`, {
      roomNumber: '101',
      status: 'MAINTENANCE',
      roomTypeId,
    });
    expect(updated.body.data.status).toBe('MAINTENANCE');
    expect((await remove(`/rooms/${id}`)).status).toBe(200);
  });

  it('phòng đã có đơn: không xóa, không đổi loại được', async () => {
    const standard = await createRoomType(['101']);
    const other = await createRoomType([], { name: 'Khác' });
    await api
      .post('/api/v1/bookings')
      .set(userAuth)
      .send({ roomTypeId: standard.id, checkIn: day(1), checkOut: day(2), adults: 1 });

    const roomId = standard.rooms[0].id;
    expect((await remove(`/rooms/${roomId}`)).status).toBe(409);
    const move = await put(`/rooms/${roomId}`, { roomNumber: '101', roomTypeId: other.id });
    expect(move.status).toBe(409);
  });
});

describe('Xử lý lỗi chung', () => {
  it('URL lạ trả 404, JSON hỏng trả 400, đều đúng định dạng lỗi', async () => {
    const notFound = await api.get('/api/v1/khong-ton-tai');
    expect(notFound.status).toBe(404);
    expect(notFound.body).toMatchObject({ success: false, errors: [] });

    const badJson = await api
      .post('/api/v1/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": ');
    expect(badJson.status).toBe(400);
    expect(badJson.body.success).toBe(false);
  });
});
