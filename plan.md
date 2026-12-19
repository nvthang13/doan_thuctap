# Kế hoạch bổ sung 5 tính năng theo góp ý của cô

Lập ngày 18/12/2026. **Trạng thái: đã làm xong cả 6 chặng ngày 18/12/2026**, đã merge vào `main` trên máy, chưa push.

Việc còn lại của bạn: nạp lại dữ liệu mẫu vào database dev (mục 7.3), tự chạy `docs/test-cases.md`, trả lời 5 câu hỏi ở mục 9, rồi gắn tag `v1.0` ngày 23/12.

Cách đọc: mục 1 và 2 là các quyết định. Mục 3 đến 8 là chi tiết kỹ thuật. Mục 9 là thứ tự từng chặng. Những chỗ làm khác kế hoạch ghi ở mục 14.

## 1. Quyết định nghiệp vụ

### 1.1. Bạn đã chốt

| # | Vấn đề | Quyết định |
| --- | --- | --- |
| 1 | Đặt cọc | Cọc 30% tổng tiền sau giảm giá. Chưa nhận cọc thì chưa xác nhận được đơn. Chưa thu đủ thì chưa trả phòng được. |
| 2 | Hủy đơn đã cọc | Luôn hoàn 100%. Admin bấm "Đã hoàn cọc" khi đã chuyển tiền xong. |
| 3 | Trẻ em | Miễn phí, nhưng vẫn tính vào sức chứa. |
| 4 | Trùng nhiều dịp lễ | Mỗi đơn dùng đúng 1 chương trình: cái giảm nhiều tiền nhất. Chỉ giảm trên các đêm rơi vào dịp lễ. |
| 5 | Phòng đang được đặt | Đơn chưa hủy có lịch chạm ngày đang xem (đúng điều kiện chống trùng lịch), cộng khách đã nhận phòng mà chưa trả. Mặc định là hôm nay. |

### 1.2. Mình chọn mặc định, bạn đổi được khi duyệt

| Điểm | Mặc định | Lý do |
| --- | --- | --- |
| Nhiều phòng cùng hạng nhất hoặc cùng hạng chót | Hiện tất cả phòng đồng hạng | Chọn bừa 1 phòng là sai số liệu. Database của bạn đang có 8 phòng cùng 0 lượt. |
| Phạm vi khuyến mãi | Theo **loại phòng**, không theo từng số phòng | Khách chọn loại phòng, hệ thống mới gán phòng. Gắn theo số phòng thì giá khách xem có thể khác giá bị tính. |
| Ngày của chương trình | Tính theo **đêm ở**, không theo ngày bấm đặt | Đặt từ tháng 12 cho đêm 30 Tết vẫn được giảm giá Tết. |
| Giảm số tiền cố định | Trừ 1 lần cho cả đơn | Giống "mức giảm tối đa", cũng tính theo đơn. |
| Thu phần còn lại | Chỉ khi khách đã nhận phòng | Không bao giờ có đơn "trả đủ rồi mới hủy", nên tiền phải hoàn luôn đúng bằng tiền cọc. |
| Thống kê theo khoảng ngày | Xếp đơn theo ngày nhận phòng. Doanh thu chỉ tính đơn Hoàn tất | Mỗi đơn được đếm đúng 1 lần. |
| Đơn cũ trong database | Tiền cọc = 0, không bắt cọc | Không áp luật mới lên đơn đã đặt từ trước. |
| Khách nộp cọc bằng cách nào | Chuyển khoản ghi mã đơn, hoặc nộp tại quầy. Số tài khoản là số minh họa | Thanh toán online nằm ngoài phạm vi. |

## 2. Phạm vi và deadline

Hôm nay đã qua mốc đóng băng tính năng 16/12 trong CLAUDE.md, và hạn cuối là 23/12. Mốc mới đề xuất:

| Ngày | Phải xong |
| --- | --- |
| Hết 21/12 | Chặng 1 đến 5: code và test tự động |
| 22/12 | Chặng 6: dữ liệu mẫu, test thủ công, tài liệu, ảnh chụp |
| 23/12 | Gắn tag `v1.0`, sao lưu database, quay video demo |

Mỗi chặng kết thúc ở trạng thái chạy được và được merge vào `main` ngay, nên dừng sau chặng nào thì hệ thống vẫn dùng được. Nếu trễ, cắt theo thứ tự:

1. Khuyến mãi theo từng loại phòng (chỉ còn "áp dụng tất cả").
2. Thanh ngang trong bảng thống kê (chỉ còn bảng số).
3. Cả chặng 5, khuyến mãi.

**Duyệt kế hoạch nghĩa là bạn đồng ý:**

- Làm 5 tính năng này dù đã qua mốc đóng băng, và sửa CLAUDE.md như mục 12.
- Chạy 3 migration trên database dev `booking_hotel`, sau khi đã sao lưu.

Lệnh `prisma migrate reset` ở chặng 6 xóa sạch dữ liệu dev, nên lúc đó bạn sẽ được hỏi lại.

## 3. Thay đổi Prisma schema

Cả 3 migration chỉ **thêm** cột và bảng. Mình đã sinh thử SQL: không có lệnh `DROP`, `MODIFY` hay `RENAME` nào. Nếu bản mới lỗi, quay lại code cũ vẫn chạy được trên cùng database.

```prisma
// Trạng thái TIỀN của đơn, tách khỏi trạng thái đơn (BookingStatus).
// Không dùng tên PaymentStatus vì tên đó đã thuộc về bảng Payment.
enum BookingPaymentStatus {
  UNPAID    // chưa cọc
  DEPOSITED // đã đặt cọc
  PAID      // đã thanh toán đủ
  REFUNDED  // đã hoàn cọc
}

enum DiscountType {
  PERCENT // giảm theo %
  FIXED   // giảm một số tiền cố định cho cả đơn
}

model RoomType {
  // ...các cột cũ giữ nguyên
  capacity   Int              // tổng khách tối đa (người lớn + trẻ em), giữ nghĩa cũ
  maxAdults  Int @default(2)  // số người lớn tối đa, luôn <= capacity
  promotions Promotion[]
}

model Booking {
  // ...các cột cũ giữ nguyên
  guests         Int                  // tổng khách = adults + children, server tự tính
  adults         Int     @default(1)
  children       Int     @default(0)

  discountAmount Decimal @default(0) @db.Decimal(12, 0) // tiền đã giảm, chốt lúc đặt
  promotionId    Int?
  promotionName  String? @db.VarChar(255)               // chụp lại tên lúc đặt
  totalPrice     Decimal @db.Decimal(12, 0)             // = pricePerNight x số đêm - discountAmount

  depositAmount  Decimal @default(0) @db.Decimal(12, 0) // tiền cọc phải trả, chốt lúc đặt
  paymentStatus  BookingPaymentStatus @default(UNPAID)
  depositPaidAt  DateTime?            // lúc admin xác nhận đã nhận cọc
  paidAt         DateTime?            // lúc admin xác nhận đã thu đủ
  refundedAt     DateTime?            // lúc admin xác nhận đã hoàn cọc

  promotion Promotion? @relation(fields: [promotionId], references: [id], onDelete: Restrict)

  @@index([promotionId])
}

model Promotion {
  id            Int          @id @default(autoincrement())
  name          String       @db.VarChar(255)  // tên dịp lễ
  discountType  DiscountType
  discountValue Decimal      @db.Decimal(12, 0) // PERCENT: 1-100, FIXED: số tiền VND
  maxDiscount   Decimal?     @db.Decimal(12, 0) // trần giảm mỗi đơn, chỉ dùng với PERCENT
  startDate     DateTime     @db.Date           // đêm đầu tiên được giảm
  endDate       DateTime     @db.Date           // đêm cuối cùng được giảm, tính cả đêm này
  isActive      Boolean      @default(true)
  appliesToAll  Boolean      @default(true)     // false: chỉ các loại phòng trong roomTypes
  createdAt     DateTime     @default(now())
  updatedAt     DateTime     @updatedAt

  roomTypes RoomType[]
  bookings  Booking[]
}
```

### Ba migration và phần SQL viết tay thêm

| Migration | Chặng | Thêm gì | Câu SQL thêm vào cuối file cho dữ liệu cũ |
| --- | --- | --- | --- |
| `add_adults_children` | 3 | `maxAdults`, `adults`, `children` | ``UPDATE `RoomType` SET `maxAdults` = `capacity`;`` và ``UPDATE `Booking` SET `adults` = `guests`;`` |
| `add_deposit` | 4 | 5 cột tiền cọc | ``UPDATE `Booking` SET `paymentStatus` = 'PAID' WHERE `status` = 'COMPLETED';`` |
| `add_promotion` | 5 | Bảng `Promotion`, 3 cột giảm giá | Không cần |

### Vì sao thiết kế như vậy

- **Giữ cột `guests`** dù bằng `adults + children`: migration chỉ thêm, code cũ vẫn chạy. Chỉ `createBooking` được ghi 3 cột này nên không bị lệch nhau.
- **Không lưu `remainingAmount`**: tính từ `totalPrice` và `depositAmount` khi trả response. Số nào tính lại được thì không lưu thừa.
- **Lưu `promotionName` và `discountAmount` vào đơn**: admin sửa hay tắt chương trình thì đơn cũ không đổi.
- **Cột `appliesToAll` riêng**: nếu quy ước "danh sách rỗng là áp dụng tất cả" thì khi xóa loại phòng cuối cùng của một chương trình, chương trình đó tự biến thành giảm giá cho cả khách sạn.
- **Chương trình đã có đơn dùng thì không xóa được, chỉ tắt được**: giống cách dự án đang làm với phòng đã có đơn.

## 4. Quy tắc nghiệp vụ dùng chung

Các hàm thuần ở mục này đã được kiểm tra bằng TypeScript strict và chạy thử. Hàm `overlappingBooking` và phần khóa dòng trong `createBooking` **giữ nguyên, không sửa**.

### 4.1. Sức chứa (`utils/bookingRules.ts`)

```ts
// SỨC CHỨA gồm 2 điều kiện:
//  - người lớn <= maxAdults
//  - người lớn + trẻ em <= capacity (trẻ em được dùng chỗ trống của người lớn)
// Ví dụ phòng 3 khách, tối đa 2 người lớn: nhận 2+1 và 1+2, không nhận 3+0 và 2+2.
export const findCapacityError = (
  roomType: { capacity: number; maxAdults: number },
  adults: number,
  children: number,
): FieldError | null => {
  if (adults > roomType.maxAdults) {
    return { field: 'adults', message: `Loại phòng này chỉ ở tối đa ${roomType.maxAdults} người lớn` };
  }
  if (adults + children > roomType.capacity) {
    return { field: 'children', message: `Loại phòng này chỉ ở tối đa ${roomType.capacity} khách, tính cả trẻ em` };
  }
  return null;
};
```

Zod kiểm tra được `adults >= 1` và `children >= 0`. Riêng tổng khách so với sức chứa phải kiểm tra ở service, vì Zod không biết phòng trong database chứa được bao nhiêu. Lỗi vẫn trả về cùng dạng: 400 kèm `errors[].field`.

Khi tìm phòng, cùng quy tắc này được viết thành điều kiện Prisma: `maxAdults >= adults` và `capacity >= adults + children`.

### 4.2. Tính tiền (`utils/pricing.ts`, file mới)

```ts
export const DEPOSIT_PERCENT = 30;

// Số đêm rơi vào dịp lễ = phần giao của kỳ nghỉ và chương trình.
// endDate tính cả đêm đó còn checkOut thì không, nên phải cộng 1 ngày cho endDate.
export const countDiscountedNights = (promotion: PromotionRule, checkIn: Date, checkOut: Date): number => {
  const promotionEnd = addDays(promotion.endDate, 1);
  const start = promotion.startDate > checkIn ? promotion.startDate : checkIn;
  const end = promotionEnd < checkOut ? promotionEnd : checkOut;
  return Math.max(0, countNights(start, end));
};

// Tiền giảm của MỘT chương trình. Không bao giờ vượt tiền của chính các đêm được giảm.
export const calculateDiscount = (
  promotion: PromotionRule,
  pricePerNight: number,
  checkIn: Date,
  checkOut: Date,
): number => {
  const base = pricePerNight * countDiscountedNights(promotion, checkIn, checkOut);
  const discount =
    promotion.discountType === 'PERCENT'
      ? Math.min(Math.floor((base * promotion.discountValue) / 100), promotion.maxDiscount ?? Infinity)
      : promotion.discountValue;
  return Math.min(discount, base);
};

// BÁO GIÁ: tính thử mọi chương trình, giữ lại ĐÚNG 1 cái giảm nhiều tiền nhất.
// Dấu > (không phải >=) nên hai chương trình bằng tiền nhau thì lấy cái đứng trước, kết quả luôn cố định.
export const buildQuote = (
  pricePerNight: number,
  checkIn: Date,
  checkOut: Date,
  promotions: PromotionRule[] = [],
) => {
  const nights = countNights(checkIn, checkOut);
  const subtotal = pricePerNight * nights;

  let best: PromotionRule | null = null;
  let discountAmount = 0;
  for (const promotion of promotions) {
    const discount = calculateDiscount(promotion, pricePerNight, checkIn, checkOut);
    if (discount > discountAmount) {
      best = promotion;
      discountAmount = discount;
    }
  }

  const totalPrice = subtotal - discountAmount;
  const depositAmount = Math.round((totalPrice * DEPOSIT_PERCENT) / 100); // cọc tính SAU khi giảm giá
  return {
    nights,
    subtotal,
    discountAmount,
    promotionId: best?.id ?? null,
    promotionName: best?.name ?? null,
    totalPrice,
    depositPercent: DEPOSIT_PERCENT,
    depositAmount,
    remainingAmount: totalPrice - depositAmount,
  };
};
```

`services/pricing.services.ts` có hàm `getQuote(db, roomType, checkIn, checkOut)`: lấy các chương trình đang bật, đúng loại phòng, chạm kỳ nghỉ (`startDate < checkOut` và `endDate >= checkIn`), sắp theo `id`, rồi gọi `buildQuote`. Trang xem giá gọi với `prisma`, còn `createBooking` gọi với `tx`. Vì dùng chung một hàm nên giá khách xem và giá bị tính không thể ra từ hai công thức khác nhau.

### 4.3. Luồng tiền và luồng đơn

Luồng đơn cũ giữ nguyên. Thêm 3 thao tác tiền, mỗi thao tác chỉ hợp lệ ở đúng một chỗ:

| Admin bấm | Đơn phải đang | Tiền phải đang | Kết quả |
| --- | --- | --- | --- |
| **Đã nhận cọc** | Chờ xác nhận | Chưa cọc, tiền cọc > 0 | Đã đặt cọc, lưu `depositPaidAt` |
| Xác nhận | Chờ xác nhận | Đã đặt cọc, hoặc đơn không cần cọc | Đơn thành Đã xác nhận |
| Nhận phòng | Đã xác nhận | Không xét | Đơn thành Đang ở |
| **Đã thu đủ** | Đang ở | Đã đặt cọc, hoặc đơn không cần cọc | Đã thanh toán đủ, lưu `paidAt` |
| Trả phòng | Đang ở | Đã thanh toán đủ | Đơn thành Hoàn tất |
| Hủy (khách hoặc admin) | Chờ xác nhận, Đã xác nhận | Không xét | Đơn thành Đã hủy, tiền giữ nguyên trạng thái |
| **Đã hoàn cọc** | Đã hủy | Đã đặt cọc | Đã hoàn cọc, lưu `refundedAt` |

Đơn đã hủy mà tiền còn ở "Đã đặt cọc" được hiển thị là **Chờ hoàn cọc**. Đây chỉ là cách hiện chữ, không phải trạng thái thứ 5.

```ts
// Thao tác tiền có hợp lệ không
export const canChangePayment = (booking: PaymentState, to: BookingPaymentStatus): boolean => {
  const { status, paymentStatus, depositAmount } = booking;
  switch (to) {
    case 'DEPOSITED':
      return status === 'PENDING' && paymentStatus === 'UNPAID' && depositAmount > 0;
    case 'PAID': // UNPAID chỉ gặp ở đơn không cần cọc (đơn cũ, hoặc đơn được giảm hết tiền)
      return status === 'CHECKED_IN' && (paymentStatus === 'DEPOSITED' || paymentStatus === 'UNPAID');
    case 'REFUNDED':
      return status === 'CANCELLED' && paymentStatus === 'DEPOSITED';
    default:
      return false; // không bao giờ quay về UNPAID
  }
};

// Điều kiện TIỀN để đơn được đi tiếp, kiểm tra sau canTransition
export const findPaymentBlock = (booking: PaymentState, to: BookingStatus): string | null => {
  if (to === 'CONFIRMED' && booking.depositAmount > 0 && booking.paymentStatus === 'UNPAID') {
    return 'Khách chưa đặt cọc nên chưa thể xác nhận đơn';
  }
  if (to === 'COMPLETED' && booking.paymentStatus !== 'PAID') {
    return 'Khách chưa thanh toán đủ nên chưa thể trả phòng';
  }
  return null;
};
```

Khi ghi xuống database dùng `updateMany` với `where: { id, status, paymentStatus }` là các giá trị vừa đọc, giống `changeStatus` đang có. Nhờ vậy khách hủy đúng lúc admin bấm nhận cọc thì người chậm hơn nhận 409.

### 4.4. Phòng đang được đặt (`utils/bookingRules.ts`)

```ts
// PHÒNG ĐANG ĐƯỢC ĐẶT trong khoảng [from, to): dùng lại ĐÚNG điều kiện chống trùng lịch.
// Nếu khoảng đang xem có chứa hôm nay thì cộng thêm khách đã nhận phòng mà chưa trả:
// theo lịch thì phòng trống từ đêm nay, nhưng thực tế khách vẫn còn trong phòng.
export const occupyingBooking = (from: Date, to: Date, today: Date): Prisma.BookingWhereInput => {
  const overlapping = overlappingBooking(from, to);
  const includesToday = from <= today && today < to;
  return includesToday ? { OR: [overlapping, { status: 'CHECKED_IN' }] } : overlapping;
};
```

Trên giao diện, "đến ngày" tính cả ngày đó, nên service cộng 1 ngày trước khi gọi hàm. Chạy thử trên database của bạn: hôm nay ra phòng 201, còn 18/12 đến 31/12 ra phòng 201 và 601.

### 4.5. Thống kê từng phòng (`services/statistics.services.ts`, file mới)

```ts
// Mọi điều kiện của Booking phải nằm trong ON, KHÔNG đặt ở WHERE.
// Phòng chưa có đơn thì mọi cột của b là NULL, điều kiện ở WHERE sẽ loại phòng đó,
// LEFT JOIN coi như thành INNER JOIN.
const conditions = [Prisma.sql`b.roomId = r.id`];
if (from && to) {
  conditions.push(
    Prisma.sql`b.checkIn >= ${parseDateOnly(from)} AND b.checkIn <= ${parseDateOnly(to)}`,
  );
}
if (!includeCancelled) conditions.push(Prisma.sql`b.status <> 'CANCELLED'`);

// COUNT(b.id) chứ không phải COUNT(*): phòng không có đơn vẫn có 1 dòng toàn NULL, COUNT(*) sẽ ra 1.
const rows = await prisma.$queryRaw<RoomStatisticRow[]>`
  SELECT r.id, r.roomNumber, r.status, rt.name AS roomTypeName,
         COUNT(b.id) AS bookingCount,
         COALESCE(SUM(CASE WHEN b.status = 'COMPLETED' THEN b.totalPrice END), 0) AS revenue
  FROM Room r
  JOIN RoomType rt ON rt.id = r.roomTypeId
  LEFT JOIN Booking b ON ${Prisma.join(conditions, ' AND ')}
  GROUP BY r.id, r.roomNumber, r.status, rt.name
  ORDER BY bookingCount DESC, revenue DESC, r.roomNumber ASC`;
// COUNT trả BigInt, SUM trả Decimal: phải đổi sang Number, nếu không JSON.stringify báo lỗi.
```

Mình đã chạy thử câu này trên database của bạn: điều kiện ở `ON` ra đủ 15 phòng, chuyển sang `WHERE` chỉ còn 7.

Sau đó lấy **tất cả** phòng có số lượt bằng max và bằng min. Nếu max = 0 thì danh sách "nhiều nhất" để rỗng, giao diện ghi "Chưa có lượt đặt nào".

## 5. API và Zod

### 5.1. API mới (tất cả bắt buộc `ADMIN`)

| Method | URL (sau `/api/v1`) | Input | Trả về |
| --- | --- | --- | --- |
| GET | `/admin/booked-rooms` | `from?, to?, page, limit`. Không gửi ngày thì là hôm nay | Danh sách đơn đang giữ phòng, sắp theo số phòng, có `meta` |
| GET | `/admin/statistics/rooms` | `from?, to?, includeCancelled?` | `{ rooms, mostBooked, leastBooked }` |
| PATCH | `/admin/bookings/:id/payment-status` | `{ paymentStatus }` | Đơn sau khi cập nhật. Sai luồng: 409 |
| GET | `/admin/promotions` | `page, limit` | Danh sách, kèm `roomTypes` và `bookingCount` |
| POST | `/admin/promotions` | Body ở mục 5.3 | 201 |
| PUT | `/admin/promotions/:id` | Body đầy đủ. Bật/tắt cũng dùng API này | 200 |
| DELETE | `/admin/promotions/:id` | | Đã có đơn dùng: 409 |

### 5.2. API cũ có thay đổi

| API | Thay đổi |
| --- | --- |
| `GET /room-types` | Bỏ `guests`, thay bằng `adults?` và `children?` |
| `GET /room-types/:id` | Khi có `checkIn, checkOut` thì trả thêm `quote` |
| `POST /bookings` | Bỏ `guests`, thay bằng `adults` (bắt buộc) và `children` (mặc định 0) |
| `GET /bookings`, `GET /bookings/:id`, `GET /admin/bookings` | Mỗi đơn có thêm các trường người lớn, trẻ em, giảm giá, tiền cọc. Vẫn còn `guests`. Admin lọc thêm được theo `paymentStatus` |
| `PATCH /admin/bookings/:id/status` | Trả 409 nếu chưa cọc mà xác nhận, hoặc chưa thu đủ mà trả phòng |
| `POST`, `PUT /admin/room-types` | Thêm `maxAdults`. Không gửi thì bằng `capacity` |
| `GET /admin/dashboard` | Thêm `bookedRooms` |

Ví dụ `quote` của Phòng Gia đình, 2 đêm:

```json
{
  "nights": 2, "subtotal": 2700000,
  "discountAmount": 500000, "promotionId": 2, "promotionName": "Nghỉ lễ cùng gia đình",
  "totalPrice": 2200000,
  "depositPercent": 30, "depositAmount": 660000, "remainingAmount": 1540000
}
```

Đơn đặt phòng dùng đúng các tên trường này, nên khách xem giá và xem đơn dùng chung một component. Với đơn đã thanh toán đủ hoặc đã hủy, `remainingAmount` là 0.

### 5.3. Schema Zod

```ts
// booking.validator.ts
export const createBookingSchema = z
  .object({
    roomTypeId: idSchema,
    checkIn: dateOnlySchema,
    checkOut: dateOnlySchema,
    adults: z.number().int().min(1, 'Phải có ít nhất 1 người lớn').max(20, 'Số người lớn không hợp lệ'),
    children: z.number().int().min(0, 'Số trẻ em không được âm').max(20, 'Số trẻ em không hợp lệ').default(0),
    note: z.string().trim().max(500, 'Ghi chú tối đa 500 ký tự').optional(),
  })
  .superRefine(checkStayDates);

export const updatePaymentStatusSchema = z.object({
  paymentStatus: z.nativeEnum(BookingPaymentStatus),
});

// common.validator.ts
// Khoảng ngày để XEM số liệu. Khác checkStayDates: cho chọn ngày quá khứ, và "to" tính cả ngày đó.
export const dateRangeShape = { from: dateOnlySchema.optional(), to: dateOnlySchema.optional() };
export const checkDateRange = (range: { from?: string; to?: string }, ctx: z.RefinementCtx): void => {
  const { from, to } = range;
  const addError = (field: string, message: string) =>
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: [field], message });
  if (Boolean(from) !== Boolean(to)) addError(from ? 'to' : 'from', 'Phải chọn cả từ ngày và đến ngày');
  if (from && to && to < from) addError('to', 'Đến ngày phải từ ngày bắt đầu trở đi');
};

// booking.validator.ts và statistics.validator.ts
export const bookedRoomsQuerySchema = paginationSchema.extend(dateRangeShape).superRefine(checkDateRange);
export const roomStatisticsQuerySchema = z
  .object({
    ...dateRangeShape,
    // Không dùng z.coerce.boolean(): nó biến chuỗi "false" thành true
    includeCancelled: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
  })
  .superRefine(checkDateRange);

// promotion.validator.ts
export const promotionBodySchema = z
  .object({
    name: z.string().trim().min(1, 'Vui lòng nhập tên dịp lễ').max(255, 'Tên quá dài'),
    discountType: z.nativeEnum(DiscountType),
    discountValue: z.number().int('Phải là số nguyên').positive('Mức giảm phải lớn hơn 0').max(999_999_999, 'Mức giảm quá lớn'),
    maxDiscount: z.number().int().positive('Mức giảm tối đa phải lớn hơn 0').max(999_999_999).nullish(),
    startDate: dateOnlySchema,
    endDate: dateOnlySchema,
    isActive: z.boolean().default(true),
    appliesToAll: z.boolean().default(true),
    roomTypeIds: z.array(idSchema).max(100).default([]).transform((ids) => [...new Set(ids)]),
  })
  .superRefine((promotion, ctx) => {
    const addError = (field: string, message: string) =>
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: [field], message });
    if (promotion.discountType === 'PERCENT' && promotion.discountValue > 100) {
      addError('discountValue', 'Phần trăm giảm tối đa là 100');
    }
    if (promotion.endDate < promotion.startDate) {
      addError('endDate', 'Ngày kết thúc phải từ ngày bắt đầu trở đi');
    }
    if (!promotion.appliesToAll && promotion.roomTypeIds.length === 0) {
      addError('roomTypeIds', 'Chọn ít nhất 1 loại phòng');
    }
  });
```

Các schema còn lại:

- `roomTypeQuerySchema`: `adults` là số nguyên 1 đến 20, không bắt buộc. `children` từ 0 đến 20, mặc định 0.
- `roomTypeBodySchema`: thêm `maxAdults` từ 1 đến 20, không bắt buộc, không được lớn hơn `capacity`.
- `adminBookingQuerySchema`: thêm `paymentStatus`, không bắt buộc.

Service khuyến mãi lo thêm 2 việc Zod không làm được: kiểm tra loại phòng có tồn tại không, và đưa `maxDiscount` về `null` khi kiểu là `FIXED`.

## 6. Frontend

Không thêm thư viện nào. Biểu đồ dùng `Progress` của antd làm thanh ngang. Chọn ngày nhanh dùng `presets` có sẵn của `RangePicker`.

### 6.1. File mới

| File | Nhiệm vụ |
| --- | --- |
| `pages/admin/BookedRoomsPage.jsx` | Trang "Phòng đang được đặt": chọn ngày (Hôm nay, 7 ngày tới, 30 ngày tới, tự chọn) và bảng |
| `pages/admin/PromotionManagePage.jsx` | CRUD khuyến mãi, công tắc bật/tắt, nhãn Đang chạy / Sắp tới / Hết hạn / Đang tắt |
| `components/BookingTabs.jsx` | 2 tab "Tất cả đơn" và "Đang được đặt", đặt ở cả trang Đơn đặt phòng và trang Phòng đang được đặt |
| `components/BookingActions.jsx` | Các nút thao tác của một đơn, tách ra từ `BookingManagePage` để 2 trang dùng chung |
| `components/RoomStatistics.jsx` | Khu thống kê trên trang Tổng quan: 2 thẻ, bộ lọc ngày, bảng có thanh ngang |
| `components/PriceSummary.jsx` | Bảng tiền: tạm tính, giảm giá, tổng, cọc, còn lại |
| `components/PaymentStatusTag.jsx` | Nhãn trạng thái tiền |
| `services/promotion.service.js` | 4 hàm gọi API khuyến mãi |
| `utils/hotelInfo.js` | Tài khoản nhận cọc minh họa (`0000 0000 0000`), để một chỗ cho dễ thay |

### 6.2. File sửa

| File | Thay đổi |
| --- | --- |
| `HomePage`, `RoomListPage` | Ô "Số khách" tách thành "Người lớn" và "Trẻ em" |
| `RoomDetailPage` | 2 ô khách, báo lỗi vượt sức chứa, thay phép nhân giá bằng `PriceSummary` lấy từ `quote` |
| `BookingPage` | Đọc `adults`, `children` trên URL, hiện `PriceSummary`. Sửa câu "Thanh toán tại quầy" thành chính sách cọc. Màn hình thành công có hướng dẫn chuyển cọc |
| `MyBookingsPage` | Người lớn và trẻ em, tiền giảm, tiền cọc, còn lại, nhãn tiền. Hộp xác nhận hủy ghi rõ số cọc được hoàn |
| `BookingTable` | Ghi người lớn và trẻ em dưới ngày ở. Thêm cột "Đặt cọc" gồm tiền cọc, còn lại và nhãn trạng thái tiền. Khách đang ở có ghi chú "Trả phòng hôm nay" hoặc "Quá ngày trả phòng" |
| `BookingManagePage` | Dùng `BookingTabs`, `BookingActions`, thêm ô lọc theo trạng thái tiền. Dòng mở rộng hiện chi tiết: ghi chú, tên chương trình giảm giá, thời điểm nhận cọc, thu đủ, hoàn cọc |
| `DashboardPage` | Thêm thẻ "Phòng đang được đặt hôm nay" (bấm vào mở trang) và khu `RoomStatistics` |
| `RoomTypeManagePage`, `RoomSpecs` | Thêm ô "Số người lớn tối đa". Khách thấy "Tối đa 4 khách (2 người lớn)" |
| `AdminLayout`, `router.jsx` | Thêm 2 mục menu: "Phòng đang được đặt" và "Khuyến mãi" |
| `bookingStatus.js`, `format.js`, `booking.service.js`, `index.css` | Nhãn trạng thái tiền, hàm `formatGuests`, API mới, lưới tìm kiếm 4 cột |

Dự án chưa có trang chi tiết đơn riêng, và kế hoạch này không thêm. Chi tiết đơn hiện ngay trên thẻ ở "Đơn của tôi" và ở dòng mở rộng trong bảng của admin.

Mỗi đơn chỉ hiện **một** nút chính là bước tiếp theo, admin không phải nhớ thứ tự:

```js
// Backend vẫn kiểm tra lại, ở đây chỉ để hiện đúng nút
export const getNextStep = ({ status, paymentStatus, depositAmount }) => {
  if (status === 'PENDING') {
    return depositAmount > 0 && paymentStatus === 'UNPAID'
      ? { paymentStatus: 'DEPOSITED', label: 'Đã nhận cọc' }
      : { status: 'CONFIRMED', label: 'Xác nhận' };
  }
  if (status === 'CONFIRMED') return { status: 'CHECKED_IN', label: 'Nhận phòng' };
  if (status === 'CHECKED_IN') {
    return paymentStatus === 'PAID'
      ? { status: 'COMPLETED', label: 'Trả phòng' }
      : { paymentStatus: 'PAID', label: 'Đã thu đủ' };
  }
  if (status === 'CANCELLED' && paymentStatus === 'DEPOSITED') {
    return { paymentStatus: 'REFUNDED', label: 'Đã hoàn cọc' };
  }
  return null;
};
```

### 6.3. Phác thảo giao diện

Bảng tiền ở trang chi tiết và trang xác nhận:

```
1.350.000 ₫ x 2 đêm              2.700.000 ₫
Nghỉ lễ cùng gia đình             -500.000 ₫
--------------------------------------------
Tổng cộng                        2.200.000 ₫
Đặt cọc 30%                        660.000 ₫
Còn lại, trả tại quầy            1.540.000 ₫
```

Trang Phòng đang được đặt:

```
[ Tất cả đơn ] [ Đang được đặt ]                    [ 18/12/2026 -> 18/12/2026 ]

Phòng      Khách              Nhận và trả phòng         Tổng tiền   Đặt cọc              Trạng thái
201        Nguyễn Văn Khách   17/12 đến 20/12           1.836.000   550.800              Đang ở
Superior   0900000002         3 đêm, 2 người lớn                    Còn lại 1.285.200
                                                                    [Đã đặt cọc]
202        Nguyễn Văn Khách   16/12 đến 18/12           1.224.000   367.200              Đang ở
Superior   0900000002         2 đêm, 1 lớn, 1 trẻ                   [Đã thanh toán đủ]
                              Trả phòng hôm nay
```

Khu thống kê trên Tổng quan:

```
Phòng được đặt nhiều và ít nhất        [ Toàn bộ thời gian ]  [ ] Tính cả đơn đã hủy

+-- Nhiều nhất --------+   +-- Ít nhất -------------------------+
| 101                  |   | 103, 104, 203, 303, 501, +1 phòng  |
| 3 lượt đặt           |   | 0 lượt đặt                         |
+----------------------+   +------------------------------------+

Phòng   Loại phòng       Lượt đặt                  Doanh thu
101     Standard         ##################  3     3.767.500
301     Deluxe           ######              1     2.707.500
103     Standard                             0             0

Ghi chú: tính theo ngày nhận phòng. Doanh thu chỉ gồm đơn đã hoàn tất.
```

## 7. Dữ liệu mẫu và lệnh chạy

### 7.1. Đơn mẫu

Ngày tính theo "hôm nay", nạp lúc nào demo cũng có số liệu. Tiền giảm và tiền cọc do `buildQuote` tính, không gõ tay. Mình đã kiểm tra bộ này: không trùng lịch, đúng sức chứa, hợp lệ dù nạp vào ngày nào trong 90 ngày tới.

| Phòng | Nhận (so với hôm nay) | Đêm | Lớn + trẻ | Đơn | Tiền | Dùng để demo |
| --- | --- | --- | --- | --- | --- | --- |
| 101 | -20 | 3 | 2 + 0 | Hoàn tất | Đã trả đủ | Phòng được đặt nhiều nhất |
| 101 | -9 | 2 | 2 + 0 | Hoàn tất | Đã trả đủ | như trên |
| 101 | -4 | 2 | 1 + 1 | Hoàn tất | Đã trả đủ | như trên, có trẻ em |
| 301 | -5 | 3 | 2 + 0 | Hoàn tất | Đã trả đủ | Doanh thu |
| 401 | -1 | 1 | 2 + 2 | Hoàn tất | Đã trả đủ | Doanh thu, gia đình có trẻ em |
| 201 | -1 | 3 | 2 + 0 | Đang ở | Đã đặt cọc | Đang được đặt, chưa thu đủ |
| 202 | -2 | 2 | 1 + 1 | Đang ở | Đã trả đủ | Trả phòng hôm nay nhưng khách còn ở |
| 302 | 0 | 2 | 2 + 0 | Đã xác nhận | Đã đặt cọc | Nhận phòng hôm nay |
| 102 | +2 | 2 | 1 + 1 | Chờ xác nhận | Chưa cọc | Chặn xác nhận khi chưa cọc |
| 402 | +1 | 2 | 2 + 2 | Chờ xác nhận | Đã đặt cọc | Có trẻ em, có cọc, có giảm giá |
| 601 | +3 | 4 | 4 + 2 | Đã xác nhận | Đã đặt cọc | Suite Tổng thống hết phòng |
| 501 | +4 | 1 | 2 + 1 | Đã hủy | Đã đặt cọc | Chờ hoàn cọc |
| 502 | -8 | 2 | 2 + 0 | Đã hủy | Đã hoàn cọc | Đã hoàn xong |

Sáu phòng 0 lượt: 103, 104, 203, 303, 501, 502 (hai phòng cuối chỉ có đơn đã hủy).

Số người lớn tối đa: Standard, Superior, Deluxe, Gia đình và Executive là 2, Suite Tổng thống là 4. Tổng sức chứa giữ như cũ.

### 7.2. Khuyến mãi mẫu

| Tên | Mức giảm | Thời gian | Áp dụng | Trạng thái |
| --- | --- | --- | --- | --- |
| Ưu đãi mùa lễ | 15%, tối đa 700.000 | -3 đến +14 ngày | Tất cả | Đang chạy |
| Nghỉ lễ cùng gia đình | 500.000 mỗi đơn | hôm nay đến +14 ngày | Phòng Gia đình | Đang chạy, trùng với chương trình trên |
| Tết Nguyên đán 2027 | 10%, tối đa 1.000.000 | 04/02/2027 đến 10/02/2027 | Tất cả | Sắp tới |
| Quốc khánh 2/9/2026 | 20% | 01/09/2026 đến 03/09/2026 | Tất cả | Hết hạn |
| Khai trương | 30% | -30 đến +30 ngày | Tất cả | Đang tắt |

Phòng Gia đình demo được đúng quy tắc "lợi nhất": ở 2 đêm thì giảm 500.000 (chương trình gia đình), ở 3 đêm thì giảm 607.500 (ưu đãi 15%).

### 7.3. Lệnh

Sao lưu trước chặng 3. Dùng `--result-file`, không dùng dấu `>`, vì PowerShell ghi sai bảng mã tiếng Việt:

```powershell
& "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysqldump.exe" -u root -p --result-file=D:\booking_hotel_truoc_nang_cap.sql booking_hotel
```

Với mỗi migration (tắt `npm run dev` của backend trước, nếu không Windows có thể báo lỗi `EPERM`):

```bash
cd backend
npx prisma migrate dev --create-only --name add_adults_children   # chỉ sinh file SQL, chưa chạy
# mở file SQL vừa sinh, dán 2 câu UPDATE ở mục 3 vào cuối
npx prisma migrate dev                                            # chạy migration, sinh lại Prisma Client
```

Nạp lại dữ liệu mẫu, **xóa sạch** database dev, gồm cả 2 đơn bạn tự tạo (phòng 201 ngày 16/12 và phòng 601 ngày 25/12):

```bash
npx prisma migrate reset     # xóa database, chạy lại mọi migration, tự chạy seed
```

- Muốn giữ dữ liệu cũ thì chỉ chạy `migrate dev`, rồi tự thêm khuyến mãi trên trang admin. `npx prisma db seed` không thêm đơn mẫu mới khi đã có loại phòng.
- Đơn mẫu tính theo ngày nạp, nên **sáng hôm bảo vệ phải chạy lại `migrate reset`**. Nếu không, mục "đang được đặt" sẽ trống.

## 8. Test

### 8.1. Test cũ phải sửa

45 test cũ phải tiếp tục pass. Chỉ sửa những chỗ hợp đồng API đã đổi:

| File | Sửa gì |
| --- | --- |
| `booking.test.ts` dòng 16, 17, 45; `catalog.test.ts` dòng 24, 39, 137 | `guests` đổi thành `adults` |
| `booking.test.ts`: "không hủy được đơn đã hủy hoặc đã nhận phòng", "đi hết luồng trạng thái", "lọc đơn theo trạng thái", "dashboard đếm đúng" | Thêm bước nhận cọc trước khi xác nhận, và bước thu đủ trước khi trả phòng |
| `helpers.ts` | `resetDatabase` xóa thêm `promotion` (sau `booking`). `createRoomType` nhận `maxAdults`, mặc định bằng `capacity` |

Nhóm "Chống trùng lịch" không được đổi kết quả mong đợi nào. Nếu nhóm này đỏ thì dừng lại tìm nguyên nhân.

### 8.2. Test mới

**`pricing.test.ts`** (unit, không cần database)

| Mã | Ca kiểm tra | Kết quả mong đợi |
| --- | --- | --- |
| P1 | 500.000 x 3 đêm, không khuyến mãi | Tổng 1.500.000, cọc 450.000, còn lại 1.050.000 |
| P2 | 1.000.000 x 4 đêm từ 30/12, trùng "10% đến 31/12" và "25% ngày 31/12 đến 01/01" | Chọn 25%, giảm 500.000, tổng 3.500.000, cọc 1.050.000. Đảo thứ tự danh sách vẫn ra như vậy |
| P3 | Ở 20 đến 23/12, 5 vị trí của dịp lễ | Kết thúc đêm 20: 1 đêm. Bắt đầu ngày 23: 0. Kết thúc ngày 19 (hết hạn): 0. Chỉ đêm 21: 1. Bao trùm: 3 |
| P4 | 20% của 4.000.000, trần 300.000 | Giảm 300.000 |
| P5 | Giảm cố định 1.000.000 cho 1 đêm 550.000 | Giảm 550.000, tổng 0, cọc 0, không có số âm |
| P6 | 10% của 333.333 | Giảm 33.333. Mọi số là số nguyên, cọc + còn lại = tổng |

**`rules.test.ts`** (thêm vào file cũ)

| Mã | Ca kiểm tra | Kết quả mong đợi |
| --- | --- | --- |
| R1 | `canChangePayment` với mọi tổ hợp trạng thái | Chỉ đúng các bước ở mục 4.3 |
| R2 | `findPaymentBlock` | Chặn xác nhận khi chưa cọc, không chặn khi cọc = 0, chặn trả phòng khi chưa thu đủ |
| R3 | `findCapacityError`, phòng 3 khách tối đa 2 người lớn | 2+1 và 1+2 được. 3+0 lỗi `adults`. 2+2 lỗi `children` |

**`guests.test.ts`**

| Mã | Ca kiểm tra | Kết quả mong đợi |
| --- | --- | --- |
| G1 | Đặt 2 lớn + 1 trẻ | 201, trả đủ `adults`, `children`, `guests: 3`, giá bằng giá 2 người lớn |
| G2 | Vượt sức chứa: 3+0, 2+2 | 400 đúng `field`, không tạo đơn |
| G3 | `adults` 0, 1.5 hoặc thiếu; `children` -1 | 400. Thiếu `children` thì là 0 |
| G4 | Tìm phòng `adults=2&children=1` | Ẩn phòng 2 khách, hiện phòng 3 khách. `adults=3` ẩn phòng tối đa 2 người lớn |
| G5 | Admin nhập `maxAdults` lớn hơn `capacity` | 400. Không gửi `maxAdults` thì bằng `capacity` |

**`deposit.test.ts`**

| Mã | Ca kiểm tra | Kết quả mong đợi |
| --- | --- | --- |
| C1 | Đặt đơn mới | Chưa cọc, cọc 30%, còn lại 70% |
| C2 | Xác nhận khi chưa cọc | 409. Nhận cọc xong có `depositPaidAt` và xác nhận được |
| C3 | Đi hết luồng | Trả phòng khi chưa thu đủ: 409. Thu đủ thì còn lại 0, trả phòng được |
| C4 | Nhận cọc 2 lần, thu đủ khi chưa nhận phòng, hoàn cọc khi chưa hủy | Đều 409 |
| C5 | Khách hủy đơn đã cọc | Phòng trống lại ngay, tiền vẫn là đã cọc. Admin hoàn: 200 và có `refundedAt`. Hoàn lần 2: 409 |
| C6 | Hủy đơn chưa cọc rồi bấm hoàn | 409, không có gì để hoàn |
| C7 | Đơn cũ có tiền cọc = 0 | Xác nhận được không cần cọc, vẫn phải thu đủ mới trả phòng |
| C8 | Quyền và lọc `paymentStatus` | Không đăng nhập 401, khách 403, lọc đúng |

**`promotion.test.ts`**

| Mã | Ca kiểm tra | Kết quả mong đợi |
| --- | --- | --- |
| K1 | Đặt trong dịp lễ | Lưu tiền giảm, ID, tên. Cọc tính sau giảm. Khớp `quote` ở trang chi tiết |
| K2 | Trùng 2 chương trình | Chọn cái giảm nhiều tiền hơn |
| K3 | Chương trình hết hạn, đang tắt, của loại phòng khác | Không giảm |
| K4 | Client tự gửi `discountAmount`, `promotionId`, `totalPrice` | Bị bỏ qua |
| K5 | Admin sửa mức giảm rồi tắt chương trình | Đơn cũ giữ nguyên tên và tiền giảm |
| K6 | Thêm, sửa, xóa | Đúng. Xóa chương trình đã có đơn: 409 |
| K7 | 150%, mức giảm 0, ngày kết thúc trước ngày bắt đầu, không chọn loại phòng nào, loại phòng không tồn tại | Đều 400 |
| K8 | Xóa loại phòng cuối cùng của chương trình | Chương trình không biến thành áp dụng tất cả |
| K9 | Quyền | 401, 403 |

**`statistics.test.ts`**

| Mã | Ca kiểm tra | Kết quả mong đợi |
| --- | --- | --- |
| T1 | Có phòng chưa từng được đặt | Vẫn nằm trong danh sách với 0 lượt, doanh thu 0 |
| T2 | 2 phòng cùng nhiều nhất, 2 phòng cùng ít nhất | Trả đủ cả hai nhóm |
| T3 | Chưa có đơn nào | `mostBooked` rỗng, `leastBooked` là mọi phòng |
| T4 | Có đơn đã hủy | Mặc định không đếm. `includeCancelled=true` thì đếm nhưng doanh thu không đổi |
| T5 | Lọc từ ngày đến ngày | Tính cả 2 đầu. Phòng chỉ có đơn ngoài khoảng vẫn hiện với 0 |
| T6 | Đơn chưa hoàn tất | Có lượt đặt, không có doanh thu |
| T7 | Thiếu `to`, ngày ngược, `includeCancelled=abc`, không có quyền | 400, 400, 400, 401/403 |

**`bookedRooms.test.ts`**

| Mã | Ca kiểm tra | Kết quả mong đợi |
| --- | --- | --- |
| D1 | Mặc định hôm nay | Có đơn chờ xác nhận, đã xác nhận, đang ở chạm đêm nay. Không có đơn hủy, đơn tương lai |
| D2 | Đơn có ngày trả là hôm nay | Đang ở thì hiện. Mới xác nhận mà khách không tới thì không hiện |
| D3 | Chọn khoảng ngày | Trả phòng đúng ngày `from`: không. Nhận phòng đúng ngày `to`: có. Nhận sau `to`: không |
| D4 | Cùng một khoảng ngày sau hôm nay | Số phòng trống (API tìm phòng) + số phòng đang đặt = tổng số phòng hoạt động |
| D5 | Nội dung mỗi dòng | Đủ số phòng, tên, số điện thoại, ngày, người lớn, trẻ em, tổng tiền, cọc, 2 trạng thái |
| D6 | Query sai, quyền, dashboard | 400, 401/403, `bookedRooms` khớp |

D4 là test quan trọng nhất của mục "đang được đặt": nó chứng minh danh sách này luôn khớp với luật chống đặt trùng.

### 8.3. Test thủ công trên trình duyệt

Chạy ngay sau khi nạp dữ liệu mẫu, rồi chép vào `docs/test-cases.md`:

| # | Các bước | Kết quả mong đợi |
| --- | --- | --- |
| 1 | Khách mở Phòng Gia đình, từ hôm nay + 5, 2 đêm, 2 lớn + 2 trẻ | Giảm 500.000, tổng 2.200.000, cọc 660.000, còn lại 1.540.000 |
| 2 | Đổi thành 3 đêm | Chuyển sang "Ưu đãi mùa lễ", giảm 607.500, tổng 3.442.500, cọc 1.032.750 |
| 3 | Nhập 3 người lớn | Báo tối đa 2 người lớn, nút Đặt phòng bị khóa |
| 4 | Tìm phòng cho 2 lớn + 2 trẻ, không chọn ngày | Chỉ còn Phòng Gia đình và Suite Tổng thống |
| 5 | Đặt đơn ở bước 1, admin bấm lần lượt nút chính | Đã nhận cọc, Xác nhận, Nhận phòng, Đã thu đủ, Trả phòng |
| 6 | Postman: xác nhận đơn phòng 102 (chưa cọc) | 409, "Khách chưa đặt cọc nên chưa thể xác nhận đơn" |
| 7 | Khách hủy đơn phòng 302 | Hộp xác nhận ghi hoàn 484.500. Đơn hiện "Chờ hoàn cọc", admin bấm "Đã hoàn cọc" |
| 8 | Nạp lại dữ liệu mẫu, mở "Phòng đang được đặt" | Hôm nay có 201, 202, 302. Phòng 202 ghi "Trả phòng hôm nay" |
| 9 | Chọn "7 ngày tới" | Thêm 102, 402, 601 |
| 10 | Mở Tổng quan | Nhiều nhất: 101 (3 lượt). Ít nhất: 6 phòng 0 lượt |
| 11 | Bật "Tính cả đơn đã hủy" | Ít nhất còn 4 phòng: 103, 104, 203, 303 |
| 12 | Admin tắt "Ưu đãi mùa lễ" | Đơn cũ giữ tiền giảm, khách xem giá mới không còn giảm |
| 13 | Xóa "Ưu đãi mùa lễ" | Báo đã có đơn dùng, gợi ý tắt chương trình |

Trong lúc chạy, mở Console của trình duyệt: không được có lỗi đỏ. Thử lại các trang đã sửa ở bề rộng 390px.

## 9. Thứ tự thực hiện

Mỗi chặng một nhánh, một hoặc vài commit. Hết mỗi chặng thì **dừng lại** để bạn chạy thử, trả lời câu hỏi kiểm tra, rồi mới merge và sang chặng sau.

Kiểm tra cuối mỗi chặng: backend `npm test` và `npm run typecheck`, frontend `npm run lint` và `npm run build`.

**Chặng 0. Chuẩn bị**

- Cập nhật CLAUDE.md theo mục 12.
- Chạy `npm test` để chắc 45 test cũ đang pass. Lúc lập kế hoạch chưa chạy, vì lệnh này tự gọi `prisma migrate deploy` trên database test. Typecheck và lint đã chạy, đều sạch.

**Chặng 1. Phòng đang được đặt** (nhánh `feature/booked-rooms`, không đổi database)

- Backend: `addDays`, `occupyingBooking`, schema khoảng ngày, API `/admin/booked-rooms`, `bookedRooms` ở dashboard, test D1 đến D6.
- Frontend: `BookingActions`, `BookingTabs`, `BookedRoomsPage`, mục menu, thẻ trên Tổng quan.
- Trang này dùng chung `BookingTable`, nên cột trẻ em và tiền cọc tự xuất hiện sau chặng 3 và 4. Phần test D5 về các cột đó cũng bổ sung lúc đó.
- Câu hỏi: vì sao phòng của khách trả hôm nay vẫn hiện là "đang được đặt", nhưng người khác lại đặt được cho đêm nay?

**Chặng 2. Thống kê nhiều nhất, ít nhất** (nhánh `feature/room-statistics`, không đổi database)

- Backend: API `/admin/statistics/rooms`, test T1 đến T7.
- Frontend: `RoomStatistics` trên trang Tổng quan.
- Câu hỏi: vì sao điều kiện lọc đơn phải nằm ở `ON` chứ không ở `WHERE`? Vì sao là `COUNT(b.id)`?

**Chặng 3. Người lớn và trẻ em** (nhánh `feature/children-guests`, migration 1)

- Sao lưu database. Backend: migration, `findCapacityError`, Zod, tìm phòng, đặt phòng, loại phòng, sửa test cũ, test R3 và G1 đến G5.
- Frontend: các ô nhập và chỗ hiển thị số khách.
- Câu hỏi: vì sao Zod không tự kiểm tra được tổng số khách có vượt sức chứa không?

**Chặng 4. Đặt cọc** (nhánh `feature/deposit`, migration 2)

- Backend: migration, `pricing.ts` (chưa có khuyến mãi), `quote`, API `payment-status`, 2 điều kiện chặn, sửa 4 test cũ, test P1, R1, R2, C1 đến C8.
- Frontend: `PriceSummary`, `PaymentStatusTag`, `getNextStep`, trang đặt phòng, đơn của tôi, bảng đơn.
- Câu hỏi: vì sao `updateMany` phải kèm `status` và `paymentStatus` cũ trong `where`?

**Chặng 5. Khuyến mãi dịp lễ** (nhánh `feature/promotions`, migration 3)

- Backend: migration, phần giảm giá trong `pricing.ts`, `getQuote`, CRUD, test P2 đến P6 và K1 đến K9.
- Frontend: `PromotionManagePage`, mục menu, dòng giảm giá.
- Câu hỏi: đã có `promotionId` rồi, vì sao còn lưu `promotionName` và `discountAmount` vào đơn?

**Chặng 6. Hoàn thiện** (nhánh `docs/new-features`)

- Viết lại phần đơn mẫu và khuyến mãi trong `seed.ts`. Hỏi bạn trước khi chạy `migrate reset`.
- Chạy 13 bước test thủ công, chụp ảnh màn hình mới.
- Cập nhật `docs/api.md`, `docs/database.md` (ERD, luồng tiền), `docs/use-cases.md`, `docs/test-cases.md`.

## 10. Bẫy kỹ thuật cần tránh

| Bẫy | Cách tránh |
| --- | --- |
| `formatBooking` dùng `...booking`, nên cột Decimal mới sẽ ra JSON dạng chuỗi | Gọi `.toNumber()` cho `discountAmount` và `depositAmount` |
| `COUNT` trong SQL thô trả `BigInt`, làm `JSON.stringify` báo lỗi (đã thử) | Đổi bằng `Number()` ngay trong service |
| `z.coerce.boolean()` biến `"false"` thành `true` (đã thử) | Dùng `z.enum(['true', 'false'])` |
| `migrate dev` chạy thẳng thì `maxAdults` của mọi phòng cũ thành 2 | Luôn `--create-only`, thêm câu `UPDATE`, rồi mới chạy |
| `endDate` của khuyến mãi tính cả đêm đó, còn `checkOut` thì không | `endDate >= checkIn` có dấu bằng, và cộng 1 ngày khi đếm đêm |
| Tên bảng trong SQL thô phân biệt hoa thường trên Linux | Viết đúng `Room`, `RoomType`, `Booking` như trong migration |
| Prisma trên Windows sinh tên bảng chữ thường trong file migration | Sửa tay thành đúng chữ hoa trước khi chạy |
| `Table` của antd coi trường `children` của mỗi dòng là các dòng con. Đơn có `children` là số trẻ em nên cả bảng bị sập | Đặt `expandable.childrenColumnName` thành tên khác, làm ngay trong `BookingTable` |
| `form.resetFields` đưa ô về giá trị ban đầu, không xóa trống. Sửa khuyến mãi từ 15% sang số tiền sẽ thành 15 đồng | Dùng `setFieldsValue` với `undefined` |

## 11. Không làm trong đợt này

- **Chức năng AI.** Ghi chú của cô có dòng "khóa luận thì thêm chức năng AI", nhưng không nằm trong 5 mục bạn giao. Bạn nên hỏi lại cô xem có bắt buộc không.
- Thanh toán online, mã giảm giá nhập tay, phụ thu theo tuổi.
- Tự hủy đơn quá hạn cọc. Hiện đơn chờ cọc vẫn giữ phòng cho tới khi admin hủy. Nên đưa vào phần "hướng phát triển" của báo cáo.
- Nút hoàn tác khi admin bấm nhầm "Đã nhận cọc". Hộp xác nhận trước khi bấm là lớp chặn duy nhất, giống các nút hiện có.
- Cảnh báo giá vừa đổi. Nếu admin tắt khuyến mãi đúng lúc khách đang xem giá, đơn được tính theo thời điểm khách bấm xác nhận, và màn hình thành công hiện số tiền thật.

## 12. Cập nhật CLAUDE.md

Nếu không sửa, phiên sau sẽ đọc luật cũ và làm ngược lại kế hoạch này.

| Mục | Sửa thành |
| --- | --- |
| 6, danh sách bảng | Thêm `Promotion`. `RoomType` N–N `Promotion`, `Promotion` 1–N `Booking` |
| 6, quy tắc 3 | `totalPrice = pricePerNight × số đêm − discountAmount`. Bắt buộc `checkOut > checkIn`, `checkIn ≥ hôm nay`, `adults ≥ 1`, `children ≥ 0`, `adults ≤ maxAdults`, `adults + children ≤ capacity` |
| 6, quy tắc 4 | Thêm: chỉ `CONFIRMED` khi đã nhận cọc (30%), chỉ `COMPLETED` khi đã thanh toán đủ. Hủy đơn luôn hoàn 100% cọc |
| 7, phạm vi Must | Thêm 5 tính năng: đặt cọc, trẻ em, khuyến mãi dịp lễ, thống kê phòng, phòng đang được đặt |
| 8, mốc | Đóng băng tính năng dời từ 16/12 sang 21/12 |

## 13. Tiêu chí hoàn thành

- [x] 3 migration chạy sạch trên MySQL, đơn cũ còn nguyên tiền và trạng thái.
- [x] `migrate reset` nạp đủ: phòng đang được đặt, phòng 0 lượt, đơn có trẻ em và đã cọc, khuyến mãi còn hạn và hết hạn. Mới chạy trên database test, database dev chờ bạn đồng ý.
- [x] 45 test cũ và toàn bộ test mới ở mục 8.2 đều pass (118 test).
- [x] `npm run typecheck`, `npm run lint`, `npm run build` không lỗi.
- [x] 13 bước test thủ công đạt. Console chỉ có dòng trình duyệt tự ghi khi backend từ chối thao tác sai (mã 4xx).
- [x] Mọi API mới dưới `/admin` trả 401 khi chưa đăng nhập và 403 với tài khoản khách.
- [x] Các đoạn logic ở mục 4 có comment tiếng Việt.
- [ ] Bạn trả lời được 5 câu hỏi ở mục 9.
- [x] Tài liệu trong `docs/` và ảnh chụp đã cập nhật, mỗi chặng đã commit và merge vào `main`.

## 14. Khác với kế hoạch ban đầu

| Chỗ | Kế hoạch | Đã làm | Lý do |
| --- | --- | --- | --- |
| Bảng đơn của admin | Cột "Đặt cọc" riêng | Tiền cọc và còn lại nằm dưới tổng tiền, nhãn tiền nằm dưới nhãn trạng thái | Màn hình 1366px không đủ chỗ, cột "Trạng thái" bị che |
| Thẻ "Doanh thu tháng này" | Giữ nguyên | Thêm ghi chú "Theo ngày trả phòng" | Bảng thống kê xếp theo ngày nhận phòng, hai số có thể khác nhau |
| Cách làm | Dừng sau mỗi chặng | Làm liền 6 chặng | Bạn yêu cầu làm hết |
| Thời gian | Đến hết 22/12 | Xong trong ngày 18/12 | Dư 4 ngày cho test thủ công và ôn bảo vệ |
