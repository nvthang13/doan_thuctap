// Nạp dữ liệu mẫu: npx prisma db seed
// Chạy lại nhiều lần vẫn an toàn: tài khoản đã có thì giữ nguyên,
// đã có loại phòng thì bỏ qua phần phòng, khuyến mãi và đơn mẫu. Script này không xóa gì cả.
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { BookingPaymentStatus, BookingStatus, Prisma, PrismaClient } from '@prisma/client';
import { getQuote } from '../src/services/pricing.services';
import { addDays, getToday, parseDateOnly } from '../src/utils/date';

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

// ĐƠN MẪU, ngày tính theo "hôm nay" để nạp lúc nào demo cũng có số liệu.
// Tiền giảm, tổng tiền, tiền cọc không gõ tay mà để getQuote tính, giống hệt lúc khách đặt thật.
// Phòng 103, 104, 203, 303 cố ý không có đơn nào để demo thống kê "0 lượt đặt".
//
// Cột: phòng | nhận phòng sau mấy ngày (âm là đã qua) | số đêm | người lớn | trẻ em | đơn | tiền
type SampleBooking = [
  roomNumber: string,
  offset: number,
  nights: number,
  adults: number,
  children: number,
  status: BookingStatus,
  paymentStatus: BookingPaymentStatus,
];
const BOOKINGS: SampleBooking[] = [
  // Phòng 101 được đặt nhiều nhất (3 lượt)
  ['101', -20, 3, 2, 0, 'COMPLETED', 'PAID'],
  ['101', -9, 2, 2, 0, 'COMPLETED', 'PAID'],
  ['101', -4, 2, 1, 1, 'COMPLETED', 'PAID'],
  ['301', -5, 3, 2, 0, 'COMPLETED', 'PAID'],
  ['401', -1, 1, 2, 2, 'COMPLETED', 'PAID'],
  // Đang ở, mới đặt cọc, chưa thu đủ
  ['201', -1, 3, 2, 0, 'CHECKED_IN', 'DEPOSITED'],
  // Trả phòng hôm nay nhưng khách còn ở: vẫn phải hiện ở mục "đang được đặt"
  ['202', -2, 2, 1, 1, 'CHECKED_IN', 'PAID'],
  // Nhận phòng hôm nay
  ['302', 0, 2, 2, 0, 'CONFIRMED', 'DEPOSITED'],
  // Chưa cọc: demo "chưa đặt cọc thì không xác nhận được đơn"
  ['102', 2, 2, 1, 1, 'PENDING', 'UNPAID'],
  ['402', 1, 2, 2, 2, 'PENDING', 'DEPOSITED'],
  // Suite Tổng thống chỉ có 1 phòng: demo tình huống "hết phòng"
  ['601', 3, 4, 4, 2, 'CONFIRMED', 'DEPOSITED'],
  // Khách hủy sau khi đã cọc: một đơn đang chờ hoàn tiền, một đơn đã hoàn xong
  ['501', 4, 1, 2, 1, 'CANCELLED', 'DEPOSITED'],
  ['502', -8, 2, 2, 0, 'CANCELLED', 'REFUNDED'],
];

const dayFromToday = (offset: number) => addDays(parseDateOnly(getToday()), offset);

// KHUYẾN MÃI MẪU, đủ các tình huống: đang chạy, trùng nhau, sắp tới, hết hạn, đang tắt.
// onlyRoomType: chỉ áp dụng cho loại phòng này, không ghi thì áp dụng cho tất cả.
type SamplePromotion = Prisma.PromotionCreateInput & { onlyRoomType?: string };
const PROMOTIONS: SamplePromotion[] = [
  {
    name: 'Ưu đãi mùa lễ',
    discountType: 'PERCENT',
    discountValue: 15,
    maxDiscount: 700000,
    startDate: dayFromToday(-3),
    endDate: dayFromToday(14),
  },
  // Trùng ngày với chương trình trên: demo quy tắc chỉ lấy 1 cái giảm nhiều tiền nhất.
  // Phòng Gia đình ở 2 đêm thì cái này lợi hơn, ở 3 đêm thì giảm 15% lợi hơn.
  {
    name: 'Nghỉ lễ cùng gia đình',
    discountType: 'FIXED',
    discountValue: 500000,
    startDate: dayFromToday(0),
    endDate: dayFromToday(14),
    onlyRoomType: 'Phòng Gia đình',
  },
  {
    name: 'Tết Nguyên đán 2027',
    discountType: 'PERCENT',
    discountValue: 10,
    maxDiscount: 1000000,
    startDate: parseDateOnly('2027-02-04'),
    endDate: parseDateOnly('2027-02-10'),
  },
  {
    name: 'Quốc khánh 2/9/2026',
    discountType: 'PERCENT',
    discountValue: 20,
    startDate: parseDateOnly('2026-09-01'),
    endDate: parseDateOnly('2026-09-03'),
  },
  // Giảm nhiều nhất nhưng đang tắt nên không được áp dụng
  {
    name: 'Khai trương',
    discountType: 'PERCENT',
    discountValue: 30,
    startDate: dayFromToday(-30),
    endDate: dayFromToday(30),
    isActive: false,
  },
];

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
    console.log('Đã có loại phòng trong database, bỏ qua phòng, khuyến mãi và đơn mẫu.');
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
        rooms: {
          create: rooms.map((roomNumber) => ({ roomNumber, floor: Number(roomNumber[0]) })),
        },
      },
    });
  }

  // Tạo trước đơn, vì tiền giảm của đơn mẫu được tính từ chính các chương trình này
  for (const { onlyRoomType, ...promotion } of PROMOTIONS) {
    const roomType =
      onlyRoomType && (await prisma.roomType.findFirstOrThrow({ where: { name: onlyRoomType } }));
    await prisma.promotion.create({
      data: {
        ...promotion,
        appliesToAll: !roomType,
        roomTypes: roomType ? { connect: { id: roomType.id } } : undefined,
      },
    });
  }

  for (const [index, sample] of BOOKINGS.entries()) {
    const [roomNumber, offset, nights, adults, children, status, paymentStatus] = sample;
    const room = await prisma.room.findUniqueOrThrow({
      where: { roomNumber },
      include: { roomType: true },
    });
    const checkIn = dayFromToday(offset);
    const checkOut = dayFromToday(offset + nights);
    const quote = await getQuote(prisma, room.roomType, checkIn, checkOut);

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
        discountAmount: quote.discountAmount,
        promotionId: quote.promotionId,
        promotionName: quote.promotionName,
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
