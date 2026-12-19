import { randomBytes } from 'crypto';
import { BookingPaymentStatus, BookingStatus, Prisma } from '@prisma/client';
import { env } from '../config/env';
import prisma from '../config/prisma';
import { AppError } from '../utils/AppError';
import {
  canChangePayment,
  canTransition,
  findCapacityError,
  findPaymentBlock,
  occupyingBooking,
  overlappingBooking,
} from '../utils/bookingRules';
import { addDays, countNights, formatDateOnly, getToday, parseDateOnly } from '../utils/date';
import { buildMeta, toSkipTake } from '../utils/pagination';
import { AuthUser } from '../utils/jwt';
import { getRemainingAmount } from '../utils/pricing';
import {
  AdminBookingQuery,
  BookedRoomsQuery,
  BookingQuery,
  CreateBookingInput,
  PayDepositInput,
} from '../validators/booking.validator';
import { SepayWebhookInput } from '../validators/webhook.validator';
import { getQuote } from './pricing.services';

const bookingInclude = {
  room: {
    select: {
      id: true,
      roomNumber: true,
      floor: true,
      roomType: {
        select: {
          id: true,
          name: true,
          images: { select: { url: true }, orderBy: { id: 'asc' }, take: 1 },
        },
      },
    },
  },
  user: { select: { id: true, fullName: true, email: true, phone: true } },
  payment: { select: { method: true, status: true } }, // null nếu khách chưa từng trả online
} satisfies Prisma.BookingInclude;

type BookingRecord = Prisma.BookingGetPayload<{ include: typeof bookingInclude }>;

// Đổi bản ghi DB thành dạng gọn cho frontend: ngày là chuỗi YYYY-MM-DD, tiền là number.
// Tên các trường tiền trùng với báo giá (buildQuote) để frontend dùng chung một bảng tính tiền.
const formatBooking = ({ room, ...booking }: BookingRecord) => {
  const nights = countNights(booking.checkIn, booking.checkOut);
  const pricePerNight = booking.pricePerNight.toNumber();
  const totalPrice = booking.totalPrice.toNumber();
  const depositAmount = booking.depositAmount.toNumber();

  return {
    ...booking,
    checkIn: formatDateOnly(booking.checkIn),
    checkOut: formatDateOnly(booking.checkOut),
    nights,
    pricePerNight,
    subtotal: pricePerNight * nights,
    discountAmount: booking.discountAmount.toNumber(),
    totalPrice,
    depositAmount,
    remainingAmount: getRemainingAmount({ ...booking, totalPrice, depositAmount }),
    room: { id: room.id, roomNumber: room.roomNumber, floor: room.floor },
    roomType: {
      id: room.roomType.id,
      name: room.roomType.name,
      imageUrl: room.roomType.images[0]?.url ?? null,
    },
  };
};

type FormattedBooking = ReturnType<typeof formatBooking>;

// Mã đặt phòng dạng BK261205-9F3A1C: ngày đặt + 6 ký tự ngẫu nhiên.
// Không dùng id vì khách có thể đoán được số đơn của khách sạn.
const generateCode = () => {
  const date = getToday().slice(2).replaceAll('-', '');
  return `BK${date}-${randomBytes(3).toString('hex').toUpperCase()}`;
};

// ĐẶT PHÒNG CHỐNG TRÙNG
//
// Vấn đề: còn đúng 1 phòng, A và B bấm đặt cùng lúc. Nếu chỉ "kiểm tra rồi tạo",
// cả hai cùng thấy phòng trống và cùng tạo được đơn => trùng phòng.
//
// Cách giải: gói kiểm tra + tạo trong 1 transaction và KHÓA các phòng thuộc loại đó.
// Người đến sau phải chờ người trước xong, rồi mới kiểm tra nên thấy đơn vừa tạo.
const createBooking = async (userId: number, input: CreateBookingInput) => {
  const checkIn = parseDateOnly(input.checkIn);
  const checkOut = parseDateOnly(input.checkOut);

  const booking = await prisma.$transaction(
    async (tx) => {
      const roomType = await tx.roomType.findUnique({ where: { id: input.roomTypeId } });
      if (!roomType) throw new AppError(404, 'Không tìm thấy loại phòng');

      const { adults, children } = input;
      const capacityError = findCapacityError(roomType, adults);
      if (capacityError) throw new AppError(400, 'Dữ liệu không hợp lệ', [capacityError]);

      // Bước 1: khóa mọi phòng đang hoạt động của loại này. FOR UPDATE nghĩa là transaction khác
      // muốn khóa các dòng này phải đứng chờ tới khi transaction này kết thúc.
      // Phải viết SQL tay vì Prisma chưa có cú pháp FOR UPDATE.
      // ${...} ở đây được Prisma truyền thành tham số, không bị SQL injection.
      // ORDER BY id để mọi transaction khóa theo cùng thứ tự, tránh deadlock.
      const lockedRooms = await tx.$queryRaw<{ id: number }[]>`
        SELECT id FROM Room
        WHERE roomTypeId = ${roomType.id} AND status = 'ACTIVE'
        ORDER BY id
        FOR UPDATE`;

      // Bước 2: trong các phòng đã khóa, tìm 1 phòng không có booking nào trùng lịch
      const freeRoom = await tx.room.findFirst({
        where: {
          id: { in: lockedRooms.map((room) => room.id) },
          bookings: { none: overlappingBooking(checkIn, checkOut) },
        },
        orderBy: { id: 'asc' },
      });
      if (!freeRoom) {
        throw new AppError(409, 'Loại phòng này đã hết phòng trong khoảng ngày bạn chọn');
      }

      // Bước 3: tạo đơn. Tiền giảm, tổng tiền, tiền cọc do server tự tính, không nhận từ client.
      // Tất cả được lưu lại tại thời điểm đặt, sau này admin đổi giá phòng
      // hay sửa, tắt khuyến mãi thì đơn cũ không bị ảnh hưởng.
      const quote = await getQuote(tx, roomType, checkIn, checkOut);
      return tx.booking.create({
        data: {
          code: generateCode(),
          userId,
          roomId: freeRoom.id,
          checkIn,
          checkOut,
          guests: adults, // trẻ dưới 12 tuổi không tính là khách
          adults,
          children,
          pricePerNight: roomType.pricePerNight,
          discountAmount: quote.discountAmount,
          promotionId: quote.promotionId,
          promotionName: quote.promotionName,
          totalPrice: quote.totalPrice,
          depositAmount: quote.depositAmount,
          note: input.note || null,
        },
        include: bookingInclude,
      });
      // Hết hàm => commit và mở khóa. Có lỗi ném ra => rollback và mở khóa.
    },
    {
      // ReadCommitted: sau khi chờ khóa xong, bước 2 đọc được đơn mà người trước VỪA commit.
      // (Mặc định của MySQL là RepeatableRead: có thể đọc lại ảnh chụp cũ => vẫn trùng.)
      isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
      maxWait: 10_000, // chờ lấy kết nối tối đa 10 giây khi nhiều người đặt cùng lúc
      timeout: 10_000,
    },
  );

  return formatBooking(booking);
};

const listBookings = async (
  where: Prisma.BookingWhereInput,
  page: number,
  limit: number,
  orderBy: Prisma.BookingOrderByWithRelationInput[] = [{ id: 'desc' }],
) => {
  const [bookings, total] = await Promise.all([
    prisma.booking.findMany({
      where,
      include: bookingInclude,
      orderBy,
      ...toSkipTake(page, limit),
    }),
    prisma.booking.count({ where }),
  ]);
  return { bookings: bookings.map(formatBooking), meta: buildMeta(page, limit, total) };
};

// Khách: điều kiện userId luôn lấy từ token nên chỉ thấy đơn của mình
const getMyBookings = async (userId: number, { page, limit, status }: BookingQuery) =>
  listBookings({ userId, status }, page, limit);

// Nội dung chuyển khoản là mã đơn không có dấu gạch: BK2612199F3A1C => BK261219-9F3A1C.
// Nhờ vậy admin chép thẳng từ sao kê ngân hàng vào ô tìm kiếm. Từ khóa khác thì giữ nguyên.
const restoreCodeDash = (keyword: string) =>
  keyword.replace(/^(BK\d{6})([0-9A-F]{6})$/i, '$1-$2');

// Admin: xem mọi đơn, tìm theo mã đơn / tên / email khách / số phòng
const getAllBookings = async (query: AdminBookingQuery) => {
  const { page, limit, status, paymentStatus, keyword } = query;
  const where: Prisma.BookingWhereInput = { status, paymentStatus };
  if (keyword) {
    where.OR = [
      { code: { contains: restoreCodeDash(keyword) } },
      { user: { fullName: { contains: keyword } } },
      { user: { email: { contains: keyword } } },
      { room: { roomNumber: { contains: keyword } } },
    ];
  }
  return listBookings(where, page, limit);
};

// Admin: các đơn đang giữ phòng trong khoảng ngày, xếp theo số phòng. Mặc định là hôm nay.
const getBookedRooms = async ({ from, to, page, limit }: BookedRoomsQuery) => {
  const today = getToday();
  const where = occupyingBooking(
    parseDateOnly(from ?? today),
    // Người dùng chọn "đến ngày 20" là muốn xem cả ngày 20, còn hàm nhận khoảng [from, to)
    addDays(parseDateOnly(to ?? today), 1),
    parseDateOnly(today),
  );
  return listBookings(where, page, limit, [{ room: { roomNumber: 'asc' } }, { checkIn: 'asc' }]);
};

// Lấy 1 đơn và kiểm tra quyền xem: chủ đơn hoặc admin
const getBookingById = async (id: number, viewer: AuthUser) => {
  const booking = await prisma.booking.findUnique({ where: { id }, include: bookingInclude });
  if (!booking) throw new AppError(404, 'Không tìm thấy đơn đặt phòng');
  if (viewer.role !== 'ADMIN' && booking.userId !== viewer.id) {
    throw new AppError(403, 'Bạn không có quyền với đơn đặt phòng này');
  }
  return formatBooking(booking);
};

// Ghi xuống DB với điều kiện "đơn vẫn y như lúc vừa đọc", để chống 2 người đổi cùng lúc
// (khách hủy đúng lúc admin bấm "Đã nhận cọc"): người chậm hơn sẽ không khớp dòng nào (count = 0).
const updateIfUnchanged = async (
  { id, status, paymentStatus }: FormattedBooking,
  data: Prisma.BookingUpdateManyMutationInput,
  db: Prisma.TransactionClient = prisma, // truyền tx vào khi đang ở trong một transaction
) => {
  const { count } = await db.booking.updateMany({ where: { id, status, paymentStatus }, data });
  if (count === 0) throw new AppError(409, 'Đơn vừa được cập nhật, vui lòng tải lại trang');
};

const changeStatus = async (booking: FormattedBooking, to: BookingStatus) => {
  if (!canTransition(booking.status, to)) {
    throw new AppError(409, `Không thể chuyển đơn từ ${booking.status} sang ${to}`);
  }
  // Đúng thứ tự rồi mới xét tiền: chưa cọc thì chưa xác nhận, chưa thu đủ thì chưa trả phòng
  const paymentBlock = findPaymentBlock(booking, to);
  if (paymentBlock) throw new AppError(409, paymentBlock);

  await updateIfUnchanged(booking, { status: to });
};

// Hủy đơn, trả cọc online: chỉ dành cho chủ đơn. Admin thao tác hộ khách thì dùng route /admin.
const getOwnBooking = async (id: number, user: AuthUser) => {
  const booking = await getBookingById(id, user);
  if (booking.userId !== user.id) {
    throw new AppError(403, 'Bạn không có quyền với đơn đặt phòng này');
  }
  return booking;
};

const cancelMyBooking = async (id: number, user: AuthUser) => {
  const booking = await getOwnBooking(id, user);
  await changeStatus(booking, 'CANCELLED');
  return getBookingById(id, user);
};

// KHÁCH TRẢ CỌC ONLINE (GIẢ LẬP): không có tiền thật, khách tự chọn kết quả ở trang giả lập.
// Với cổng thanh toán thật thì KHÔNG được tin kết quả do trình duyệt gửi lên như thế này,
// mà phải nhận kết quả từ cổng và kiểm tra chữ ký.
const payDeposit = async (id: number, result: PayDepositInput['result'], user: AuthUser) => {
  // Ẩn nút ở frontend là chưa đủ: khách vẫn gọi thẳng API để thành "đã cọc" mà không trả tiền
  if (!env.MOCK_PAYMENT) throw new AppError(403, 'Chức năng thanh toán giả lập đang tắt');

  const booking = await getOwnBooking(id, user);
  if (!canChangePayment(booking, 'DEPOSITED')) {
    throw new AppError(409, 'Đơn này không cần hoặc không còn trả cọc được nữa');
  }

  const success = result === 'SUCCESS';
  const now = new Date();
  const payment = {
    method: 'ONLINE',
    amount: booking.depositAmount, // số tiền lấy từ đơn trong DB, không nhận từ client
    status: success ? 'PAID' : 'FAILED',
    paidAt: success ? now : null,
  } satisfies Prisma.PaymentUncheckedUpdateInput;

  // Đơn và giao dịch phải được ghi CÙNG NHAU: lỗi ở bước nào thì cả hai đều không được lưu,
  // không bao giờ có chuyện "đã ghi nhận tiền mà đơn vẫn báo chưa cọc".
  await prisma.$transaction(async (tx) => {
    // Cập nhật đơn TRƯỚC, kể cả khi trả thất bại: dòng của đơn bị khóa tới hết transaction,
    // nên bấm trả 2 lần cùng lúc thì lần sau phải chờ, rồi thấy đơn đã đổi và nhận 409.
    await updateIfUnchanged(
      booking,
      success ? { paymentStatus: 'DEPOSITED', depositPaidAt: now } : { paymentStatus: 'UNPAID' },
      tx,
    );
    // Mỗi đơn chỉ có 1 dòng Payment (bookingId unique). Lần trước thất bại thì ghi đè dòng cũ.
    await tx.payment.upsert({
      where: { bookingId: id },
      create: { bookingId: id, ...payment },
      update: payment,
    });
  });
  return getBookingById(id, user);
};

// TỰ XÁC NHẬN KHI KHÁCH CHUYỂN KHOẢN: SePay theo dõi tài khoản và báo về mỗi khi có tiền.
// Tìm đơn theo mã nằm trong nội dung chuyển khoản, đủ điều kiện thì nhận cọc và xác nhận đơn.
// Không khớp thì KHÔNG đoán, ghi log để admin xem sao kê và xử lý bằng tay.
const receiveTransfer = async ({ id: transferId, ...transfer }: SepayWebhookInput) => {
  if (transfer.transferType !== 'in') return { matched: false, reason: 'Không phải tiền vào' };

  const skip = (reason: string) => {
    console.warn(`[SePay] Giao dịch ${transferId} cần kiểm tra tay: ${reason}`);
    return { matched: false, reason };
  };

  // Ngân hàng hay chèn thêm chữ quanh nội dung nên phải dò mã đơn ở giữa chuỗi
  const [transferCode] = transfer.content?.match(/BK\d{6}-?[0-9A-F]{6}/i) ?? [];
  if (!transferCode) return skip('nội dung không có mã đơn');

  const code = restoreCodeDash(transferCode).toUpperCase();
  const record = await prisma.booking.findUnique({ where: { code }, include: bookingInclude });
  if (!record) return skip(`không có đơn ${code}`);

  // SePay có thể báo MỘT giao dịch nhiều lần. Lần đầu đơn đã rời UNPAID và không bao giờ quay lại,
  // nên các lần sau dừng ở đây, không ghi nhận tiền 2 lần.
  const booking = formatBooking(record);
  if (!canChangePayment(booking, 'DEPOSITED')) {
    return skip(`đơn ${code} đã nhận cọc, đã hủy hoặc không cần cọc`);
  }
  if (transfer.transferAmount !== booking.depositAmount) {
    return skip(`đơn ${code} cần ${booking.depositAmount} nhưng nhận ${transfer.transferAmount}`);
  }

  const now = new Date();
  const payment = {
    method: 'BANK_TRANSFER',
    amount: transfer.transferAmount,
    status: 'PAID',
    paidAt: now,
  } satisfies Prisma.PaymentUncheckedUpdateInput;
  try {
    await prisma.$transaction(async (tx) => {
      await updateIfUnchanged(
        booking,
        { status: 'CONFIRMED', paymentStatus: 'DEPOSITED', depositPaidAt: now },
        tx,
      );
      await tx.payment.upsert({
        where: { bookingId: booking.id },
        create: { bookingId: booking.id, ...payment },
        update: payment,
      });
    });
  } catch (error) {
    // Khách hủy đơn, hoặc SePay báo trùng, đúng lúc đang ghi. Lỗi khác (mất kết nối DB...)
    // thì ném tiếp để SePay biết là chưa xong và gửi lại.
    if (error instanceof AppError) return skip(`đơn ${code} vừa được thay đổi`);
    throw error;
  }
  return { matched: true, code };
};

const updateBookingStatus = async (id: number, status: BookingStatus, admin: AuthUser) => {
  const booking = await getBookingById(id, admin);
  await changeStatus(booking, status);
  return getBookingById(id, admin);
};

// Admin xác nhận thanh toán: đã nhận cọc, đã thu đủ, đã hoàn cọc. Mỗi bước lưu lại thời điểm bấm.
const updatePaymentStatus = async (id: number, to: BookingPaymentStatus, admin: AuthUser) => {
  const booking = await getBookingById(id, admin);
  const { status, paymentStatus } = booking;
  if (!canChangePayment(booking, to)) {
    throw new AppError(
      409,
      `Không thể đổi trạng thái thanh toán từ ${paymentStatus} sang ${to} khi đơn đang ${status}`,
    );
  }

  const now = new Date();
  await prisma.$transaction(async (tx) => {
    await updateIfUnchanged(
      booking,
      {
        paymentStatus: to,
        // undefined thì Prisma bỏ qua, nên mỗi bước chỉ ghi đúng mốc thời gian của bước đó
        depositPaidAt: to === 'DEPOSITED' ? now : undefined,
        paidAt: to === 'PAID' ? now : undefined,
        refundedAt: to === 'REFUNDED' ? now : undefined,
      },
      tx,
    );
    // Cọc từng trả online thì giao dịch đó cũng phải thành "đã hoàn".
    // Cọc chuyển khoản hoặc tại quầy không có dòng Payment nào nên lệnh này không đổi gì.
    if (to === 'REFUNDED') {
      await tx.payment.updateMany({
        where: { bookingId: id, status: 'PAID' },
        data: { status: 'REFUNDED' },
      });
    }
  });
  return getBookingById(id, admin);
};

export {
  createBooking,
  getMyBookings,
  getAllBookings,
  getBookedRooms,
  getBookingById,
  cancelMyBooking,
  payDeposit,
  receiveTransfer,
  updateBookingStatus,
  updatePaymentStatus,
};
