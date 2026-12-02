// Dùng lại PrismaClient dùng chung từ config, không tự tạo cái mới
import prisma from '../config/prisma';

// Các trường được phép trả ra ngoài.
// KHÔNG có "password" vì không bao giờ được để lộ mật khẩu (kể cả đã hash) ra response.
const publicUserSelect = {
  id: true,
  fullName: true,
  email: true,
  phone: true,
  address: true,
  role: true,
  createdAt: true,
};

// Lấy danh sách user có phân trang (dùng cho trang admin sau này)
// page bắt đầu từ 1, limit là số bản ghi mỗi trang
const getAllUsers = async (page: number, limit: number) => {
  // Bỏ qua (page - 1) * limit bản ghi đầu để tới đúng trang cần lấy
  const skip = (page - 1) * limit;

  // Chạy 2 truy vấn song song: lấy dữ liệu của trang và đếm tổng số user
  const [users, total] = await Promise.all([
    prisma.user.findMany({
      select: publicUserSelect,
      skip,
      take: limit,
      orderBy: { id: 'asc' },
    }),
    prisma.user.count(),
  ]);

  // Trả đủ thông tin để controller dựng "meta" phân trang
  return {
    users,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

// Lấy 1 user theo id. Không thấy thì trả về null, controller sẽ quyết định trả 404
const getUserById = async (id: number) => {
  return prisma.user.findUnique({
    where: { id },
    select: publicUserSelect,
  });
};

export { publicUserSelect, getAllUsers, getUserById };
