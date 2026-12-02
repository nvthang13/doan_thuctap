import prisma from '../src/config/prisma';
import { api, createUser, PASSWORD, resetDatabase } from './helpers';

beforeEach(resetDatabase);
afterAll(() => prisma.$disconnect());

const newUser = { fullName: 'Trần Thị An', email: 'an@test.com', password: PASSWORD };

describe('POST /auth/register', () => {
  it('đăng ký thành công, không trả mật khẩu và lưu mật khẩu đã băm', async () => {
    const res = await api.post('/api/v1/auth/register').send(newUser);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toEqual(expect.any(String));
    expect(res.body.data.user).toMatchObject({ email: 'an@test.com', role: 'USER' });
    expect(JSON.stringify(res.body)).not.toContain('password');

    const saved = await prisma.user.findUniqueOrThrow({ where: { email: 'an@test.com' } });
    expect(saved.password).not.toBe(PASSWORD);
  });

  it('không cho tự đăng ký làm ADMIN', async () => {
    const res = await api.post('/api/v1/auth/register').send({ ...newUser, role: 'ADMIN' });
    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe('USER');
  });

  it('từ chối email đã tồn tại (không phân biệt hoa thường)', async () => {
    await createUser('an@test.com');
    const res = await api.post('/api/v1/auth/register').send({ ...newUser, email: 'AN@test.com' });
    expect(res.status).toBe(409);
  });

  it('báo lỗi từng trường khi dữ liệu sai', async () => {
    const res = await api.post('/api/v1/auth/register').send({ email: 'sai', password: '123' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    const fields = res.body.errors.map((error: { field: string }) => error.field);
    expect(fields).toEqual(expect.arrayContaining(['fullName', 'email', 'password']));
  });
});

describe('POST /auth/login và GET /auth/me', () => {
  it('đăng nhập đúng thì dùng được token để lấy thông tin', async () => {
    await createUser('an@test.com');
    const login = await api
      .post('/api/v1/auth/login')
      .send({ email: 'an@test.com', password: PASSWORD });
    expect(login.status).toBe(200);

    const me = await api
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${login.body.data.token}`);
    expect(me.status).toBe(200);
    expect(me.body.data.email).toBe('an@test.com');
    expect(me.body.data).not.toHaveProperty('password');
  });

  it('sai mật khẩu và sai email đều trả 401 với cùng một câu', async () => {
    await createUser('an@test.com');
    const wrongPassword = await api
      .post('/api/v1/auth/login')
      .send({ email: 'an@test.com', password: 'khongdung' });
    const wrongEmail = await api
      .post('/api/v1/auth/login')
      .send({ email: 'khongco@test.com', password: PASSWORD });

    expect(wrongPassword.status).toBe(401);
    expect(wrongEmail.status).toBe(401);
    expect(wrongPassword.body.message).toBe(wrongEmail.body.message);
  });

  it('từ chối khi thiếu token hoặc token bị sửa', async () => {
    const { auth } = await createUser('an@test.com');
    expect((await api.get('/api/v1/auth/me')).status).toBe(401);
    const tampered = { Authorization: `${auth.Authorization}x` };
    expect((await api.get('/api/v1/auth/me').set(tampered)).status).toBe(401);
  });
});

describe('Phân quyền /admin', () => {
  const adminUrls = ['/dashboard', '/rooms', '/bookings'];

  it('chưa đăng nhập: 401, khách: 403, admin: 200', async () => {
    const user = await createUser('user@test.com');
    const admin = await createUser('admin@test.com', 'ADMIN');

    for (const url of adminUrls) {
      const path = `/api/v1/admin${url}`;
      expect((await api.get(path)).status).toBe(401);
      expect((await api.get(path).set(user.auth)).status).toBe(403);
      expect((await api.get(path).set(admin.auth)).status).toBe(200);
    }
  });
});
