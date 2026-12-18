import prisma from '../config/prisma';
import { occupyingBooking } from '../utils/bookingRules';
import { addDays, getToday, parseDateOnly } from '../utils/date';
import { getAllBookings } from './booking.services';

const getDashboard = async () => {
  const todayText = getToday();
  const today = parseDateOnly(todayText);

  // Ngày đầu tháng này và đầu tháng sau (setUTCMonth tự nhảy sang năm mới nếu là tháng 12)
  const monthStart = parseDateOnly(`${todayText.slice(0, 7)}-01`);
  const nextMonthStart = new Date(monthStart);
  nextMonthStart.setUTCMonth(nextMonthStart.getUTCMonth() + 1);

  // Các truy vấn không phụ thuộc nhau nên chạy song song cho nhanh
  const [
    totalRoomTypes,
    totalRooms,
    maintenanceRooms,
    occupiedRooms,
    bookedRooms,
    pendingBookings,
    todayCheckIns,
    todayCheckOuts,
    monthRevenue,
    recent,
  ] = await Promise.all([
    prisma.roomType.count(),
    prisma.room.count(),
    prisma.room.count({ where: { status: 'MAINTENANCE' } }),
    // Phòng đang có khách ở = đã check-in và chưa trả phòng
    prisma.room.count({ where: { bookings: { some: { status: 'CHECKED_IN' } } } }),
    // Phòng đang được đặt hôm nay: cùng điều kiện với API /admin/booked-rooms
    prisma.room.count({
      where: { bookings: { some: occupyingBooking(today, addDays(today, 1), today) } },
    }),
    prisma.booking.count({ where: { status: 'PENDING' } }),
    prisma.booking.count({ where: { checkIn: today, status: { in: ['PENDING', 'CONFIRMED'] } } }),
    prisma.booking.count({ where: { checkOut: today, status: 'CHECKED_IN' } }),
    // Doanh thu chỉ tính đơn đã hoàn tất, xếp vào tháng theo ngày trả phòng
    prisma.booking.aggregate({
      _sum: { totalPrice: true },
      where: { status: 'COMPLETED', checkOut: { gte: monthStart, lt: nextMonthStart } },
    }),
    getAllBookings({ page: 1, limit: 5 }),
  ]);

  return {
    totalRoomTypes,
    totalRooms,
    maintenanceRooms,
    occupiedRooms,
    bookedRooms,
    pendingBookings,
    todayCheckIns,
    todayCheckOuts,
    // _sum là null khi chưa có đơn nào
    monthRevenue: monthRevenue._sum.totalPrice?.toNumber() ?? 0,
    recentBookings: recent.bookings,
  };
};

export { getDashboard };
