import bcrypt from 'bcryptjs';
import prisma from '../config/prisma';
import { AppError } from '../utils/AppError';
import { signToken } from '../utils/jwt';
import { LoginInput, RegisterInput } from '../validators/auth.validator';
import { getUserById, publicUserSelect } from './user.services';

// Số vòng băm: càng cao càng khó dò mật khẩu nhưng càng chậm. 10 là mức thông dụng.
export const SALT_ROUNDS = 10;

const register = async (input: RegisterInput) => {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) {
    throw new AppError(409, 'Email đã được sử dụng', [
      { field: 'email', message: 'Email đã được sử dụng' },
    ]);
  }

  // Không lưu mật khẩu gốc, chỉ lưu bản băm (không đảo ngược được)
  const password = await bcrypt.hash(input.password, SALT_ROUNDS);

  // role không truyền vào => luôn là USER theo giá trị mặc định trong schema
  const user = await prisma.user.create({
    data: { ...input, password },
    select: publicUserSelect,
  });

  // Đăng ký xong cho đăng nhập luôn
  return { token: signToken(user), user };
};

const login = async ({ email, password }: LoginInput) => {
  const account = await prisma.user.findUnique({ where: { email } });

  // compare tự băm mật khẩu vừa nhập rồi so với bản băm trong DB
  const isMatch = account !== null && (await bcrypt.compare(password, account.password));

  // Cố ý dùng CHUNG một câu cho "sai email" và "sai mật khẩu",
  // nếu tách ra thì kẻ xấu dò được email nào có tài khoản.
  if (!isMatch) throw new AppError(401, 'Email hoặc mật khẩu không đúng');

  const user = await getUserById(account.id);
  return { token: signToken(account), user };
};

const getMe = async (userId: number) => {
  const user = await getUserById(userId);
  // Token còn hạn nhưng tài khoản đã bị xóa
  if (!user) throw new AppError(401, 'Tài khoản không còn tồn tại');
  return user;
};

export { register, login, getMe };
