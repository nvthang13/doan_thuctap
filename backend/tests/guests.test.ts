import prisma from '../src/config/prisma';
import { api, createRoomType, createUser, day, resetDatabase } from './helpers';

type Auth = { Authorization: string };
type Failure = { body: { errors: { field: string }[] } };

let userAuth: Auth;

beforeEach(async () => {
  await resetDatabase();
  userAuth = (await createUser('user@test.com')).auth;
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
  it('G1: trẻ dưới 12 tuổi không tính vào số khách và không tính thêm tiền', async () => {
    const { id } = await createRoomType(['101', '102'], { capacity: 2 });

    const withChild = await book(id, { adults: 2, children: 1 });
    expect(withChild.status).toBe(201);
    expect(withChild.body.data).toMatchObject({ adults: 2, children: 1, guests: 2 });

    const withoutChild = await book(id, { adults: 2, children: 0 });
    expect(withChild.body.data.totalPrice).toBe(withoutChild.body.data.totalPrice);
  });

  it('G2: quá số khách hoặc quá 4 trẻ em thì báo lỗi đúng ô và không tạo đơn', async () => {
    const { id } = await createRoomType(['101'], { capacity: 2 });

    const tooManyAdults = await book(id, { adults: 3, children: 0 });
    expect(tooManyAdults.status).toBe(400);
    expect(errorFields(tooManyAdults)).toEqual(['adults']);

    const tooManyChildren = await book(id, { adults: 2, children: 5 });
    expect(tooManyChildren.status).toBe(400);
    expect(errorFields(tooManyChildren)).toEqual(['children']);

    expect(await prisma.booking.count()).toBe(0);

    expect((await book(id, { adults: 2, children: 4 })).status).toBe(201); // đúng giới hạn thì được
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

  it('G4: tìm phòng chỉ xét số người từ 12 tuổi, trẻ em không làm mất kết quả', async () => {
    await createRoomType(['101'], { name: 'Đôi', capacity: 2 });
    await createRoomType(['201'], { name: 'Ba', capacity: 3 });
    await createRoomType(['301'], { name: 'Nhóm', capacity: 4 });

    const search = async (query: object) => {
      const res = await api.get('/api/v1/room-types').query({ sort: 'capacity_desc', ...query });
      return res.body.data.map((roomType: { name: string }) => roomType.name);
    };
    expect(await search({})).toEqual(['Nhóm', 'Ba', 'Đôi']);
    expect(await search({ adults: 2, children: 4 })).toEqual(['Nhóm', 'Ba', 'Đôi']);
    expect(await search({ adults: 3 })).toEqual(['Nhóm', 'Ba']);
    expect(await search({ adults: 4, children: 2 })).toEqual(['Nhóm']);

    expect((await api.get('/api/v1/room-types').query({ adults: 0 })).status).toBe(400);
    expect((await api.get('/api/v1/room-types').query({ children: -1 })).status).toBe(400);
  });
});
