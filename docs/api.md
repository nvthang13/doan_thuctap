# Danh sách API

Địa chỉ gốc: `http://localhost:8080/api/v1`. Dữ liệu gửi và nhận đều là JSON.

## Quy ước chung

```json
{ "success": true, "message": "Thành công", "data": [], "meta": { "page": 1, "limit": 10, "total": 25, "totalPages": 3 } }
```

```json
{ "success": false, "message": "Dữ liệu không hợp lệ", "errors": [{ "field": "email", "message": "Email không hợp lệ" }] }
```

- `meta` chỉ có ở API danh sách có phân trang.
- API cần đăng nhập phải gửi header `Authorization: Bearer <token>`.
- Ngày có dạng `YYYY-MM-DD`, tiền là số nguyên VND.

| Mã | Ý nghĩa |
| --- | --- |
| 200 / 201 | Thành công / đã tạo mới |
| 400 | Dữ liệu gửi lên sai |
| 401 | Chưa đăng nhập, token sai hoặc hết hạn |
| 403 | Đã đăng nhập nhưng không có quyền |
| 404 | Không tìm thấy |
| 409 | Xung đột: hết phòng, trùng dữ liệu, sai luồng trạng thái, chưa nhận đủ tiền |
| 500 | Lỗi hệ thống |

## Tài khoản

| Method | URL | Quyền | Body |
| --- | --- | --- | --- |
| POST | `/auth/register` | Công khai | `fullName, email, password, phone?` |
| POST | `/auth/login` | Công khai | `email, password` |
| GET | `/auth/me` | Đăng nhập | |

Đăng ký và đăng nhập trả về `data: { token, user }`.

## Xem phòng

| Method | URL | Quyền | Ghi chú |
| --- | --- | --- | --- |
| GET | `/amenities` | Công khai | Danh sách tiện nghi |
| GET | `/room-types` | Công khai | Tìm kiếm, phân trang |
| GET | `/room-types/:id` | Công khai | Gửi `checkIn, checkOut` thì có thêm `availableRooms` và báo giá `quote` |

Query của `GET /room-types` (đều không bắt buộc):

| Tên | Ý nghĩa |
| --- | --- |
| `checkIn`, `checkOut` | Phải gửi cả hai. Chỉ trả loại còn phòng trống, kèm `availableRooms` |
| `adults` | Số người từ 12 tuổi, mặc định 1. Chỉ trả loại phòng có `capacity` từ số này trở lên |
| `children` | Số trẻ dưới 12 tuổi, từ 0 đến 4, mặc định 0. Không tính vào sức chứa nên không ảnh hưởng kết quả |
| `minPrice`, `maxPrice` | Khoảng giá mỗi đêm |
| `sort` | `newest` (mặc định), `price_asc`, `price_desc`, `capacity_desc` |
| `page`, `limit` | Mặc định 1 và 10, `limit` tối đa 100 |

Ví dụ: `GET /room-types?checkIn=2026-12-20&checkOut=2026-12-22&adults=2&children=1&sort=price_asc`

`quote` là báo giá do server tính, đã trừ khuyến mãi. Lúc đặt phòng server tính lại bằng cùng một hàm.

```json
{
  "nights": 2,
  "subtotal": 2700000,
  "discountAmount": 500000,
  "promotionId": 2,
  "promotionName": "Nghỉ lễ cùng gia đình",
  "totalPrice": 2200000,
  "depositPercent": 30,
  "depositAmount": 660000,
  "remainingAmount": 1540000
}
```

## Đặt phòng (cần đăng nhập)

| Method | URL | Ghi chú |
| --- | --- | --- |
| POST | `/bookings` | Đặt phòng |
| GET | `/bookings` | Đơn của chính mình. Query: `status, page, limit` |
| GET | `/bookings/:id` | Chủ đơn hoặc admin |
| PATCH | `/bookings/:id/cancel` | Chủ đơn hủy, chỉ khi `PENDING` hoặc `CONFIRMED` |
| POST | `/bookings/:id/payments` | Chủ đơn trả cọc online (giả lập). Body: `result` là `SUCCESS` hoặc `FAILED` |

Body của `POST /bookings`:

```json
{ "roomTypeId": 4, "checkIn": "2026-12-20", "checkOut": "2026-12-22", "adults": 2, "children": 1, "note": "Nhận phòng muộn" }
```

- `children` và `note` không bắt buộc.
- Phòng cụ thể, tiền giảm, tổng tiền và tiền cọc do server tự quyết định. Client có gửi `totalPrice` hay `discountAmount` cũng bị bỏ qua.
- Trẻ dưới 12 tuổi không tính vào sức chứa. Số người từ 12 tuổi vượt `capacity`, hoặc quá 4 trẻ, thì trả 400 kèm ô sai. Hết phòng thì trả 409.

`POST /bookings/:id/payments` là thanh toán **giả lập**, không có tiền thật:

- Chỉ dùng được khi backend bật `MOCK_PAYMENT=true` để demo. Mặc định tắt và trả 403.
- Trả về đơn sau khi cập nhật. `SUCCESS` thì `paymentStatus` thành `DEPOSITED`; `FAILED` thì vẫn là `UNPAID` và được trả lại.
- Số tiền do server lấy từ `depositAmount` của đơn.
- Đơn đã cọc, đã hủy hoặc không cần cọc thì trả 409. Đơn của người khác thì trả 403.

### `POST /webhooks/sepay`

SePay gọi khi tài khoản khách sạn có tiền vào. Không dùng JWT mà dùng header `Authorization: Apikey <SEPAY_API_KEY>`, sai khóa thì trả 401.

- Nội dung chuyển khoản có mã đơn, đúng số tiền cọc và đơn đang chờ cọc: đơn thành `CONFIRMED`, `paymentStatus` thành `DEPOSITED`.
- Không khớp (sai số tiền, không có mã đơn, đơn đã hủy...): vẫn trả 200 với `matched: false`, không đổi đơn, ghi log để admin kiểm tra.

Các trường tiền của một đơn:

| Trường | Ý nghĩa |
| --- | --- |
| `subtotal` | Giá mỗi đêm nhân số đêm |
| `discountAmount`, `promotionName` | Tiền giảm và tên chương trình, chốt lúc đặt |
| `totalPrice` | `subtotal - discountAmount` |
| `depositAmount` | Tiền cọc, 30% của `totalPrice` |
| `remainingAmount` | Số còn phải trả tại quầy, bằng 0 khi đã trả đủ hoặc đơn đã hủy |
| `paymentStatus` | `UNPAID`, `DEPOSITED`, `PAID`, `REFUNDED` |
| `depositPaidAt`, `paidAt`, `refundedAt` | Thời điểm ghi nhận từng bước (admin xác nhận, hoặc khách trả cọc online), chưa tới bước đó thì là `null` |

## Quản trị (bắt buộc `ADMIN`)

| Method | URL | Ghi chú |
| --- | --- | --- |
| GET | `/admin/dashboard` | Số liệu tổng quan và 5 đơn mới nhất |
| GET | `/admin/statistics/rooms` | Số lượt đặt và doanh thu từng phòng. Query: `from, to, includeCancelled` |
| GET | `/admin/booked-rooms` | Các đơn đang giữ phòng, xếp theo số phòng. Query: `from, to, page, limit` |
| POST | `/admin/amenities` | Body: `name` |
| PUT / DELETE | `/admin/amenities/:id` | |
| POST | `/admin/room-types` | `name, pricePerNight, capacity, description?, bedType?, areaM2?, amenityIds?, imageUrls?` |
| PUT / DELETE | `/admin/room-types/:id` | Không xóa được khi còn phòng |
| GET | `/admin/rooms` | Query: `roomTypeId, status, page, limit` |
| POST | `/admin/rooms` | `roomNumber, roomTypeId, floor?, status?` |
| PUT / DELETE | `/admin/rooms/:id` | Phòng đã có đơn thì không xóa và không đổi loại được |
| GET | `/admin/promotions` | Query: `page, limit`. Mỗi chương trình có `bookingCount` là số đơn đã dùng |
| POST | `/admin/promotions` | Xem body bên dưới |
| PUT / DELETE | `/admin/promotions/:id` | Đã có đơn dùng thì không xóa được, chỉ tắt được (`isActive: false`) |
| GET | `/admin/bookings` | Query: `status, paymentStatus, keyword, page, limit` |
| PATCH | `/admin/bookings/:id/status` | Body: `status`. Chưa nhận cọc thì không xác nhận được, chưa thu đủ thì không trả phòng được |
| PATCH | `/admin/bookings/:id/payment-status` | Body: `paymentStatus` là `DEPOSITED`, `PAID` hoặc `REFUNDED` |

`PUT` thay toàn bộ dữ liệu, nên phải gửi đủ các trường chứ không chỉ trường cần sửa.

### Khoảng ngày `from`, `to`

Phải gửi cả hai, `to` tính cả ngày đó.

- `/admin/booked-rooms`: không gửi thì xem hôm nay. Trả các đơn chưa hủy có đêm ở trong khoảng ngày. Nếu khoảng ngày có hôm nay thì cộng thêm khách đã nhận phòng mà chưa trả.
- `/admin/statistics/rooms`: không gửi thì tính toàn bộ thời gian. Đơn được xếp theo ngày nhận phòng.

### Thống kê phòng

`data` có 3 danh sách: `rooms` là mọi phòng kể cả phòng 0 lượt, `mostBooked` và `leastBooked` là các phòng đồng hạng nhất và đồng hạng chót.

```json
{ "id": 1, "roomNumber": "101", "status": "ACTIVE", "roomTypeName": "Phòng Standard", "bookingCount": 3, "revenue": 3767500 }
```

Mặc định không đếm đơn đã hủy, gửi `includeCancelled=true` để đếm cả đơn hủy. Doanh thu chỉ cộng đơn đã hoàn tất.

### Body của khuyến mãi

```json
{
  "name": "Tết Nguyên đán 2027",
  "discountType": "PERCENT",
  "discountValue": 10,
  "maxDiscount": 1000000,
  "startDate": "2027-02-04",
  "endDate": "2027-02-10",
  "isActive": true,
  "appliesToAll": false,
  "roomTypeIds": [1, 4]
}
```

- `discountType` là `PERCENT` thì `discountValue` từ 1 đến 100 và có thể kèm `maxDiscount`. Là `FIXED` thì `discountValue` là số tiền giảm cho cả đơn.
- `startDate`, `endDate` là đêm đầu tiên và đêm cuối cùng được giảm.
- `appliesToAll` là `false` thì phải chọn ít nhất 1 loại phòng trong `roomTypeIds`.
