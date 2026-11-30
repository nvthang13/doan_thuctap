import { PrismaClient } from '@prisma/client';

// Tạo MỘT PrismaClient duy nhất và dùng chung cho cả app.
// Lý do: mỗi PrismaClient tự mở một "pool" kết nối tới MySQL.
// Nếu mỗi service tự new PrismaClient() thì sẽ mở rất nhiều kết nối thừa.
// Thông tin kết nối KHÔNG viết ở đây, Prisma tự đọc DATABASE_URL trong file .env.
const prisma = new PrismaClient();

export default prisma;
