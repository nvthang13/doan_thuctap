import bcrypt from 'bcryptjs';
import request from 'supertest';
import { Role } from '@prisma/client';
import app from '../src/app';
import prisma from '../src/config/prisma';
import { formatDateOnly, getToday, parseDateOnly } from '../src/utils/date';
import { signToken } from '../src/utils/jwt';

export const api = request(app);
export const PASSWORD = 'MatKhau@123';

// Ngày cách hôm nay N ngày, dạng YYYY-MM-DD, để test không bị "hết hạn" theo thời gian
export const day = (offset: number): string => {
  const date = parseDateOnly(getToday());
  date.setUTCDate(date.getUTCDate() + offset);
  return formatDateOnly(date);
};

// Xóa theo thứ tự bảng con trước, bảng cha sau (do khóa ngoại)
export const resetDatabase = async () => {
  const [{ name }] = await prisma.$queryRaw<{ name: string }[]>`SELECT DATABASE() AS name`;
  // Chốt an toàn cuối cùng: không phải database test thì dừng ngay
  if (!name.endsWith('_test')) throw new Error(`Từ chối xóa dữ liệu của database "${name}"`);

  await prisma.booking.deleteMany();
  await prisma.room.deleteMany();
  await prisma.roomType.deleteMany();
  await prisma.amenity.deleteMany();
  await prisma.user.deleteMany();
};

// Tạo user và trả về header Authorization dùng ngay được
export const createUser = async (email: string, role: Role = 'USER') => {
  const user = await prisma.user.create({
    data: { email, role, fullName: `Test ${email}`, password: await bcrypt.hash(PASSWORD, 4) },
  });
  return { id: user.id, auth: { Authorization: `Bearer ${signToken(user)}` } };
};

// Tạo 1 loại phòng kèm các phòng có số cho trước
export const createRoomType = async (
  roomNumbers: string[],
  fields: { name?: string; pricePerNight?: number; capacity?: number } = {},
) =>
  prisma.roomType.create({
    data: {
      name: 'Standard',
      pricePerNight: 500000,
      capacity: 2,
      ...fields,
      rooms: { create: roomNumbers.map((roomNumber) => ({ roomNumber })) },
    },
    include: { rooms: true },
  });
