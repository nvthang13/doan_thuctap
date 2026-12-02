# Cơ sở dữ liệu và thuật toán đặt phòng

## Sơ đồ quan hệ (ERD)

```mermaid
erDiagram
    User ||--o{ Booking : "đặt"
    RoomType ||--o{ Room : "gồm"
    RoomType ||--o{ RoomImage : "có ảnh"
    RoomType }o--o{ Amenity : "có tiện nghi"
    Room ||--o{ Booking : "được đặt"
    Booking ||--o| Payment : "thanh toán"
    Booking ||--o| Review : "được đánh giá"
    User ||--o{ Review : "viết"
    RoomType ||--o{ Review : "nhận"

    User {
        int id PK
        string email UK
        string password "đã băm bằng bcrypt"
        string fullName
        string phone
        enum role "USER, ADMIN"
    }
    RoomType {
        int id PK
        string name
        decimal pricePerNight
        int capacity
        string bedType
        int areaM2
    }
    Room {
        int id PK
        string roomNumber UK
        int floor
        enum status "ACTIVE, MAINTENANCE"
        int roomTypeId FK
    }
    Booking {
        int id PK
        string code UK
        int userId FK
        int roomId FK
        date checkIn
        date checkOut
        int guests
        decimal pricePerNight "giá lúc đặt"
        decimal totalPrice
        enum status
    }
    Amenity {
        int id PK
        string name UK
    }
    RoomImage {
        int id PK
        string url
        int roomTypeId FK
    }
    Payment {
        int id PK
        int bookingId FK
        enum method
        enum status
    }
    Review {
        int id PK
        int bookingId FK
        int rating
    }
```

Bảng `Payment` và `Review` đã tạo sẵn cho hướng phát triển sau, phiên bản hiện tại chưa dùng.

## Các quyết định thiết kế

- **Tách `RoomType` và `Room`.** Khách chọn loại phòng, hệ thống chọn phòng cụ thể.
- **`Room.status` không có giá trị "đang trống".** Một phòng có thể trống tuần này nhưng kín tuần sau, nên phòng trống luôn được tính từ bảng `Booking`.
- **`Booking` lưu lại `pricePerNight`.** Admin đổi giá không làm thay đổi đơn cũ.
- **`checkIn`, `checkOut` kiểu `DATE`.** Không có giờ nên không bị lệch múi giờ.
- **Tiền dùng `DECIMAL`.** Kiểu số thực có thể làm tròn sai.

## Điều kiện trùng lịch

Hai khoảng ngày chồng nhau khi:

```
checkIn_cũ < checkOut_mới  VÀ  checkOut_cũ > checkIn_mới
```

Ví dụ phòng đã có đơn từ ngày 10 đến 13:

| Đơn mới | Kết quả | Lý do |
| --- | --- | --- |
| 11 đến 12 | Trùng | 10 < 12 và 13 > 11 |
| 8 đến 11 | Trùng | 10 < 11 và 13 > 8 |
| 13 đến 15 | Đặt được | 13 > 13 là sai. Khách cũ trả phòng đúng ngày khách mới nhận |
| 8 đến 10 | Đặt được | 10 < 10 là sai |

Đơn `CANCELLED` không được tính. Điều kiện nằm ở `backend/src/utils/bookingRules.ts`, dùng chung cho tìm phòng và đặt phòng.

## Chống hai người đặt cùng một phòng

Nếu chỉ kiểm tra rồi tạo đơn, hai người bấm cùng lúc đều thấy phòng trống và cùng đặt được. Hàm `createBooking` giải quyết bằng transaction có khóa dòng:

```mermaid
sequenceDiagram
    participant A as Khách A
    participant DB as MySQL
    participant B as Khách B
    A->>DB: Khóa các phòng của loại (FOR UPDATE)
    B->>DB: Khóa các phòng của loại (FOR UPDATE)
    Note over B,DB: B phải chờ vì A đang giữ khóa
    A->>DB: Tìm phòng không trùng lịch, thấy phòng 601
    A->>DB: Tạo đơn, commit, mở khóa
    DB-->>B: Đến lượt B
    B->>DB: Tìm phòng không trùng lịch, không còn phòng
    DB-->>B: Rollback, trả về 409 hết phòng
```

Transaction dùng mức cô lập `READ COMMITTED` để sau khi chờ khóa, B đọc được đơn A vừa lưu.

Test tự động gửi 20 yêu cầu cùng lúc khi còn 3 phòng: đúng 3 đơn thành công ở 3 phòng khác nhau. Khi thử bỏ `FOR UPDATE`, cả 20 yêu cầu đều thành công, nghĩa là bị trùng phòng.

## Luồng trạng thái đơn

```mermaid
stateDiagram-v2
    [*] --> PENDING: khách đặt
    PENDING --> CONFIRMED: admin xác nhận
    CONFIRMED --> CHECKED_IN: khách nhận phòng
    CHECKED_IN --> COMPLETED: khách trả phòng
    PENDING --> CANCELLED: khách hoặc admin hủy
    CONFIRMED --> CANCELLED: khách hoặc admin hủy
    COMPLETED --> [*]
    CANCELLED --> [*]
```
