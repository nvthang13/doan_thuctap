// Nạp dữ liệu mẫu: npx prisma db seed
// Chạy lại nhiều lần vẫn an toàn: tài khoản đã có thì giữ nguyên,
// đã có loại phòng thì bỏ qua phần phòng và đơn mẫu. Script này không xóa gì cả.
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { BookingPaymentStatus, BookingStatus, PrismaClient } from '@prisma/client';
import { addDays, getToday, parseDateOnly } from '../src/utils/date';
import { buildQuote } from '../src/utils/pricing';

const prisma = new PrismaClient();

const photo = (id: string) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&q=75`;

const AMENITIES = [
  'Wi-Fi miễn phí',
  'Điều hòa',
  'TV màn hình phẳng',
  'Tủ lạnh mini',
  'Máy sấy tóc',
  'Két an toàn',
  'Bồn tắm',
  'Ban công',
  'Bàn làm việc',
  'Máy pha cà phê',
];

const BASIC = ['Wi-Fi miễn phí', 'Điều hòa', 'TV màn hình phẳng', 'Máy sấy tóc'];
const COMFORT = [...BASIC, 'Tủ lạnh mini', 'Két an toàn', 'Bàn làm việc'];

const ROOM_TYPES = [
  {
    name: 'Phòng Standard',
    description:
      'Phòng gọn gàng, đủ tiện nghi cho chuyến công tác ngắn ngày hoặc cặp đôi thích khám phá thành phố. Cửa sổ lớn đón ánh sáng tự nhiên.',
    pricePerNight: 550000,
    capacity: 2,
    maxAdults: 2,
    bedType: '1 giường đôi',
    areaM2: 22,
    amenities: BASIC,
    images: ['1566665797739-1674de7a421a', '1595576508898-0ad5c879a061'],
    rooms: ['101', '102', '103', '104'],
  },
  {
    name: 'Phòng Superior Twin',
    description:
      'Hai giường đơn thoải mái, phù hợp cho bạn bè hoặc đồng nghiệp đi cùng nhau. Có bàn làm việc riêng.',
    pricePerNight: 720000,
    capacity: 2,
    maxAdults: 2,
    bedType: '2 giường đơn',
    areaM2: 26,
    amenities: [...BASIC, 'Tủ lạnh mini', 'Bàn làm việc'],
    images: ['1590490360182-c33d57733427', '1540518614846-7eded433c457'],
    rooms: ['201', '202', '203'],
  },
  {
    name: 'Phòng Deluxe',
    description:
      'Không gian rộng rãi với giường lớn, góc ngồi thư giãn và phòng tắm hiện đại. Lựa chọn được đặt nhiều nhất của khách sạn.',
    pricePerNight: 950000,
    capacity: 2,
    maxAdults: 2,
    bedType: '1 giường king',
    areaM2: 32,
    amenities: [...COMFORT, 'Ban công'],
    images: ['1611892440504-42a792e24d32', '1618773928121-c32242e63f39'],
    rooms: ['301', '302', '303'],
  },
  {
    name: 'Phòng Gia đình',
    description:
      'Phòng lớn cho gia đình có trẻ nhỏ, kê được hai giường và vẫn còn chỗ cho bé vui chơi.',
    pricePerNight: 1350000,
    capacity: 4,
    maxAdults: 2,
    bedType: '2 giường đôi',
    areaM2: 42,
    amenities: [...COMFORT, 'Bồn tắm'],
    images: ['1631049307264-da0ec9d70304', '1584132967334-10e028bd69f7'],
    rooms: ['401', '402'],
  },
  {
    name: 'Executive Suite',
    description:
      'Phòng ngủ và phòng khách tách biệt, có máy pha cà phê và bồn tắm. Phù hợp cho kỳ nghỉ dài hoặc tiếp khách.',
    pricePerNight: 2200000,
    capacity: 3,
    maxAdults: 2,
    bedType: '1 giường king + 1 sofa giường',
    areaM2: 55,
    amenities: [...COMFORT, 'Bồn tắm', 'Ban công', 'Máy pha cà phê'],
    images: ['1582719478250-c89cae4dc85b', '1591088398332-8a7791972843'],
    rooms: ['501', '502'],
  },
  {
    name: 'Suite Tổng thống',
    description:
      'Căn suite duy nhất ở tầng cao nhất với tầm nhìn toàn thành phố, phòng khách, phòng ăn và phòng tắm lớn.',
    pricePerNight: 5500000,
    capacity: 6,
    maxAdults: 4,
    bedType: '2 giường king',
    areaM2: 110,
    amenities: AMENITIES,
    images: ['1578683010236-d716f9a3f461', '1560185893-a55cbc8c57e8'],
    rooms: ['601'],
  },
];

// Đơn mẫu tính theo "hôm nay" để lúc nào demo cũng có số liệu.
// offset là số ngày so với hôm nay: -3 là 3 ngày trước, 2 là 2 ngày sau.
// Tổng tiền và tiền cọc không gõ tay mà để buildQuote tính, giống hệt lúc khách đặt thật.
// Phòng 103, 104, 203, 303 cố ý không có đơn nào để demo thống kê "0 lượt đặt".
type SampleBooking = {
  room: string;
  offset: number;
  nights: number;
  adults: number;
  children: number;
  status: BookingStatus;
  paymentStatus: BookingPaymentStatus;
};
const BOOKINGS: SampleBooking[] = [
  // Phòng 101 được đặt nhiều nhất (3 lượt)
  { room: '101', offset: -20, nights: 3, adults: 2, children: 0, status: 'COMPLETED', paymentStatus: 'PAID' },
  { room: '101', offset: -9, nights: 2, adults: 2, children: 0, status: 'COMPLETED', paymentStatus: 'PAID' },
  { room: '101', offset: -4, nights: 2, adults: 1, children: 1, status: 'COMPLETED', paymentStatus: 'PAID' },
  { room: '301', offset: -5, nights: 3, adults: 2, children: 0, status: 'COMPLETED', paymentStatus: 'PAID' },
  { room: '401', offset: -1, nights: 1, adults: 2, children: 2, status: 'COMPLETED', paymentStatus: 'PAID' },
  { room: '201', offset: -1, nights: 3, adults: 2, children: 0, status: 'CHECKED_IN', paymentStatus: 'DEPOSITED' },
  // Trả phòng hôm nay nhưng khách còn ở: vẫn phải hiện ở mục "đang được đặt"
  { room: '202', offset: -2, nights: 2, adults: 1, children: 1, status: 'CHECKED_IN', paymentStatus: 'PAID' },
  { room: '302', offset: 0, nights: 2, adults: 2, children: 0, status: 'CONFIRMED', paymentStatus: 'DEPOSITED' },
  // Chưa cọc: dùng để demo "chưa đặt cọc thì không xác nhận được đơn"
  { room: '102', offset: 2, nights: 2, adults: 1, children: 1, status: 'PENDING', paymentStatus: 'UNPAID' },
  { room: '402', offset: 1, nights: 2, adults: 2, children: 2, status: 'PENDING', paymentStatus: 'DEPOSITED' },
  // Suite Tổng thống chỉ có 1 phòng: dùng để demo tình huống "hết phòng"
  { room: '601', offset: 3, nights: 4, adults: 4, children: 2, status: 'CONFIRMED', paymentStatus: 'DEPOSITED' },
  // Khách hủy sau khi đã cọc: một đơn đang chờ hoàn tiền, một đơn đã hoàn xong
  { room: '501', offset: 4, nights: 1, adults: 2, children: 1, status: 'CANCELLED', paymentStatus: 'DEPOSITED' },
  { room: '502', offset: -8, nights: 2, adults: 2, children: 0, status: 'CANCELLED', paymentStatus: 'REFUNDED' },
];

const dayFromToday = (offset: number) => addDays(parseDateOnly(getToday()), offset);

// Thời điểm admin bấm nút (9 giờ sáng của ngày đó), nhưng không bao giờ muộn hơn lúc nạp dữ liệu
const pressedAt = (offset: number) => {
  const nineAmInVietnam = new Date(dayFromToday(offset).getTime() + 2 * 60 * 60 * 1000);
  return nineAmInVietnam < new Date() ? nineAmInVietnam : new Date();
};

const seedUser = async (
  role: 'ADMIN' | 'USER',
  fullName: string,
  phone: string,
  email: string,
  password: string,
) =>
  prisma.user.upsert({
    where: { email },
    update: {}, // đã có thì giữ nguyên
    create: { role, fullName, phone, email, password: await bcrypt.hash(password, 10) },
  });

const main = async () => {
  await seedUser(
    'ADMIN',
    'Quản trị viên',
    '0900000001',
    process.env.SEED_ADMIN_EMAIL || 'admin@hotel.com',
    process.env.SEED_ADMIN_PASSWORD || '123456',
  );
  const customer = await seedUser(
    'USER',
    'Nguyễn Văn Khách',
    '0900000002',
    process.env.SEED_USER_EMAIL || 'khach@hotel.com',
    process.env.SEED_USER_PASSWORD || '123456',
  );

  if ((await prisma.roomType.count()) > 0) {
    console.log('Đã có loại phòng trong database, bỏ qua phần dữ liệu phòng và đơn mẫu.');
    return;
  }

  await prisma.amenity.createMany({
    data: AMENITIES.map((name) => ({ name })),
    skipDuplicates: true,
  });

  for (const { amenities, images, rooms, ...fields } of ROOM_TYPES) {
    await prisma.roomType.create({
      data: {
        ...fields,
        amenities: { connect: amenities.map((name) => ({ name })) },
        images: { create: images.map((id) => ({ url: photo(id) })) },
        // Chữ số đầu của số phòng là số tầng
        rooms: { create: rooms.map((roomNumber) => ({ roomNumber, floor: Number(roomNumber[0]) })) },
      },
    });
  }

  for (const [index, sample] of BOOKINGS.entries()) {
    const { room: roomNumber, offset, nights, adults, children, status, paymentStatus } = sample;
    const room = await prisma.room.findUniqueOrThrow({
      where: { roomNumber },
      include: { roomType: true },
    });
    const checkIn = dayFromToday(offset);
    const checkOut = dayFromToday(offset + nights);
    const quote = buildQuote(room.roomType.pricePerNight.toNumber(), checkIn, checkOut);

    await prisma.booking.create({
      data: {
        code: `BKMAU-${String(index + 1).padStart(3, '0')}`,
        userId: customer.id,
        roomId: room.id,
        checkIn,
        checkOut,
        guests: adults + children,
        adults,
        children,
        pricePerNight: room.roomType.pricePerNight,
        totalPrice: quote.totalPrice,
        depositAmount: quote.depositAmount,
        status,
        paymentStatus,
        // Giả định: đặt trước 2 ngày, cọc trước 1 ngày, trả đủ trong ngày nhận phòng
        createdAt: pressedAt(offset - 2),
        depositPaidAt: paymentStatus === 'UNPAID' ? null : pressedAt(offset - 1),
        paidAt: paymentStatus === 'PAID' ? pressedAt(offset) : null,
        refundedAt: paymentStatus === 'REFUNDED' ? pressedAt(offset) : null,
      },
    });
  }

  console.log('Đã nạp xong dữ liệu mẫu.');
};

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
