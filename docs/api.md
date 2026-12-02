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
| 409 | Xung đột: hết phòng, trùng dữ liệu, sai luồng trạng thái |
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
| GET | `/room-types/:id` | Công khai | Nhận thêm `checkIn, checkOut` |

Query của `GET /room-types` (đều không bắt buộc):

| Tên | Ý nghĩa |
| --- | --- |
| `checkIn`, `checkOut` | Phải gửi cả hai. Chỉ trả loại còn phòng trống, kèm `availableRooms` |
| `guests` | Loại phòng chứa được ít nhất số khách này |
| `minPrice`, `maxPrice` | Khoảng giá mỗi đêm |
| `sort` | `newest` (mặc định), `price_asc`, `price_desc`, `capacity_desc` |
| `page`, `limit` | Mặc định 1 và 10, `limit` tối đa 100 |

Ví dụ: `GET /room-types?checkIn=2026-12-20&checkOut=2026-12-22&guests=2&sort=price_asc`

## Đặt phòng (cần đăng nhập)

| Method | URL | Ghi chú |
| --- | --- | --- |
| POST | `/bookings` | Đặt phòng |
| GET | `/bookings` | Đơn của chính mình. Query: `status, page, limit` |
| GET | `/bookings/:id` | Chủ đơn hoặc admin |
| PATCH | `/bookings/:id/cancel` | Chủ đơn hủy, chỉ khi `PENDING` hoặc `CONFIRMED` |

Body của `POST /bookings`:

```json
{ "roomTypeId": 1, "checkIn": "2026-12-20", "checkOut": "2026-12-22", "guests": 2, "note": "Nhận phòng muộn" }
```

Phòng cụ thể, giá và tổng tiền do server tự quyết định. Hết phòng thì trả 409.

## Quản trị (bắt buộc `ADMIN`)

| Method | URL | Ghi chú |
| --- | --- | --- |
| GET | `/admin/dashboard` | Số liệu tổng quan và 5 đơn mới nhất |
| POST | `/admin/amenities` | Body: `name` |
| PUT / DELETE | `/admin/amenities/:id` | |
| POST | `/admin/room-types` | `name, pricePerNight, capacity, description?, bedType?, areaM2?, amenityIds?, imageUrls?` |
| PUT / DELETE | `/admin/room-types/:id` | Không xóa được khi còn phòng |
| GET | `/admin/rooms` | Query: `roomTypeId, status, page, limit` |
| POST | `/admin/rooms` | `roomNumber, roomTypeId, floor?, status?` |
| PUT / DELETE | `/admin/rooms/:id` | Phòng đã có đơn thì không xóa và không đổi loại được |
| GET | `/admin/bookings` | Query: `status, keyword, page, limit` |
| PATCH | `/admin/bookings/:id/status` | Body: `status` |

`PUT` thay toàn bộ dữ liệu, nên phải gửi đủ các trường chứ không chỉ trường cần sửa.
