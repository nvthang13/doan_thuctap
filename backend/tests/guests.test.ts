import prisma from '../src/config/prisma';
import { api, createRoomType, createUser, day, resetDatabase } from './helpers';

type Auth = { Authorization: string };
type Failure = { body: { errors: { field: string }[] } };

let userAuth: Auth;
let adminAuth: Auth;

beforeEach(async () => {
  await resetDatabase();
  userAuth = (await createUser('user@test.com')).auth;
  adminAuth = (await createUser('admin@test.com', 'ADMIN')).auth;
});
afterAll(() => prisma.$disconnect());

// guests là các trường về khách cần thử, ví dụ { adults: 2, children: 1 }
const book = (roomTypeId: number, guests: object) =>
  api
    .post('/api/v1/bookings')
    .set(userAuth)
    .send({ roomTypeId, checkIn: day(1), checkOut: day(3), ...guests });

const errorFields = (res: Failure) => res.body.errors.map((error) => error.field);

describe('Số khách người lớn và trẻ em', () => {
  it('G1: lưu riêng người lớn và trẻ em, trẻ em không tính thêm tiền', async () => {
    const { id } = await createRoomType(['101', '102'], { capacity: 3, maxAdults: 2 });

    const withChild = await book(id, { adults: 2, children: 1 });
    expect(withChild.status).toBe(201);
    expect(withChild.body.data).toMatchObject({ adults: 2, children: 1, guests: 3 });

    const withoutChild = await book(id, { adults: 2, children: 0 });
    expect(withChild.body.data.totalPrice).toBe(withoutChild.body.data.totalPrice);
  });

  it('G2: vượt sức chứa thì báo lỗi đúng ô và không tạo đơn', async () => {
    const { id } = await createRoomType(['101'], { capacity: 3, maxAdults: 2 });

    const tooManyAdults = await book(id, { adults: 3, children: 0 });
    expect(tooManyAdults.status).toBe(400);
    expect(errorFields(tooManyAdults)).toEqual(['adults']);

    const tooManyGuests = await book(id, { adults: 2, children: 2 });
    expect(tooManyGuests.status).toBe(400);
    expect(errorFields(tooManyGuests)).toEqual(['children']);

    expect(await prisma.booking.count()).toBe(0);
  });

  it('G3: phải có ít nhất 1 người lớn, trẻ em không được âm, thiếu trẻ em thì là 0', async () => {
    const { id } = await createRoomType(['101'], { capacity: 3 });

    for (const adults of [0, 1.5, '2', undefined]) {
      const res = await book(id, { adults, children: 1 });
      expect(res.status).toBe(400);
      expect(errorFields(res)).toEqual(['adults']);
    }
    const negative = await book(id, { adults: 1, children: -1 });
    expect(negative.status).toBe(400);
    expect(errorFields(negative)).toEqual(['children']);

    const noChildren = await book(id, { adults: 2 });
    expect(noChildren.body.data).toMatchObject({ adults: 2, children: 0, guests: 2 });
  });

  it('G4: tìm phòng chỉ hiện loại phòng đủ chỗ cho cả người lớn và trẻ em', async () => {
    await createRoomType(['101'], { name: 'Đôi', capacity: 2, maxAdults: 2 });
    await createRoomType(['201'], { name: 'Ba', capacity: 3, maxAdults: 2 });
    await createRoomType(['301'], { name: 'Nhóm', capacity: 4, maxAdults: 4 });

    const search = async (query: object) => {
      const res = await api.get('/api/v1/room-types').query({ sort: 'capacity_desc', ...query });
      return res.body.data.map((roomType: { name: string }) => roomType.name);
    };
    expect(await search({})).toEqual(['Nhóm', 'Ba', 'Đôi']);
    expect(await search({ adults: 2, children: 1 })).toEqual(['Nhóm', 'Ba']);
    expect(await search({ adults: 3 })).toEqual(['Nhóm']); // phòng "Ba" đủ chỗ nhưng tối đa 2 người lớn
    expect(await search({ children: 3 })).toEqual(['Nhóm']); // luôn phải có ít nhất 1 người lớn đi cùng

    expect((await api.get('/api/v1/room-types').query({ adults: 0 })).status).toBe(400);
    expect((await api.get('/api/v1/room-types').query({ children: -1 })).status).toBe(400);
  });

  it('G5: số người lớn tối đa không được lớn hơn tổng số khách, không gửi thì bằng tổng', async () => {
    const save = (fields: object) =>
      api
        .post('/api/v1/admin/room-types')
        .set(adminAuth)
        .send({ name: 'Gia đình', pricePerNight: 1000000, capacity: 4, ...fields });

    const tooMany = await save({ maxAdults: 5 });
    expect(tooMany.status).toBe(400);
    expect(errorFields(tooMany)).toEqual(['maxAdults']);

    expect((await save({ maxAdults: 2 })).body.data).toMatchObject({ capacity: 4, maxAdults: 2 });
    expect((await save({})).body.data).toMatchObject({ capacity: 4, maxAdults: 4 });
  });
});
