# Cơ sở dữ liệu và thuật toán đặt phòng

## Sơ đồ quan hệ (ERD)

```mermaid
erDiagram
    User ||--o{ Booking : "đặt"
    RoomType ||--o{ Room : "gồm"
    RoomType ||--o{ RoomImage : "có ảnh"
    RoomType }o--o{ Amenity : "có tiện nghi"
    RoomType }o--o{ Promotion : "được giảm giá"
    Room ||--o{ Booking : "được đặt"
    Promotion |o--o{ Booking : "áp dụng cho"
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
        int capacity "số khách từ 12 tuổi"
        int maxAdults "không còn dùng"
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
        int guests "số khách tính vào sức chứa"
        int adults
        int children
        decimal pricePerNight "giá lúc đặt"
        decimal discountAmount "tiền giảm lúc đặt"
        int promotionId FK "có thể trống"
        string promotionName "tên lúc đặt"
        decimal totalPrice
        decimal depositAmount "30% tổng tiền"
        enum status "trạng thái đơn"
        enum paymentStatus "trạng thái tiền"
        datetime depositPaidAt
        datetime paidAt
        datetime refundedAt
    }
    Promotion {
        int id PK
        string name
        enum discountType "PERCENT, FIXED"
        decimal discountValue
        decimal maxDiscount "có thể trống"
        date startDate
        date endDate "tính cả đêm này"
        boolean isActive
        boolean appliesToAll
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

Bảng `Payment` lưu giao dịch trả cọc được ghi nhận tự động (chuyển khoản qua SePay, hoặc giả lập), mỗi đơn một dòng, trả lại sau khi thất bại thì ghi đè. Cọc do admin bấm xác nhận thì không có dòng `Payment`. Trạng thái tiền của đơn luôn xem ở `Booking.paymentStatus`. Bảng `Review` tạo sẵn cho hướng phát triển sau, phiên bản hiện tại chưa dùng.

## Các quyết định thiết kế

- **Tách `RoomType` và `Room`.** Khách chọn loại phòng, hệ thống chọn phòng cụ thể.
- **`Room.status` không có giá trị "đang trống".** Một phòng có thể trống tuần này nhưng kín tuần sau, nên phòng trống luôn được tính từ bảng `Booking`.
- **`Booking` lưu lại `pricePerNight`, `discountAmount` và `promotionName`.** Admin đổi giá, sửa hoặc tắt khuyến mãi không làm thay đổi đơn cũ.
- **Trạng thái tiền tách khỏi trạng thái đơn.** Đơn "Đã hủy" vẫn có thể đang chờ hoàn cọc, một cột không diễn tả được cả hai.
- **Không lưu số tiền còn lại.** Số này tính được từ `totalPrice`, `depositAmount` và `paymentStatus`, lưu thêm thì có ngày bị lệch.
- **Khuyến mãi gắn với loại phòng, không gắn với số phòng.** Khách chọn loại phòng, hệ thống mới gán phòng, nên gắn theo số phòng thì giá khách xem có thể khác giá bị tính.
- **Cột `appliesToAll` riêng.** Nếu quy ước "danh sách rỗng là áp dụng tất cả" thì khi xóa loại phòng cuối cùng của một chương trình, chương trình đó tự biến thành giảm giá cho cả khách sạn.
- **Trẻ dưới 12 tuổi không tính là khách.** Đơn mới có `guests` bằng `adults`, còn `children` lưu riêng để khách sạn chuẩn bị. Cột `RoomType.maxAdults` không còn dùng nhưng giữ lại để không mất dữ liệu cũ.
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

Đơn `CANCELLED` không được tính. Điều kiện nằm ở `backend/src/utils/bookingRules.ts`, dùng chung cho tìm phòng, đặt phòng và danh sách phòng đang được đặt.

## Phòng đang được đặt

Danh sách này dùng lại đúng điều kiện trùng lịch ở trên, nên luôn khớp với số phòng trống khách nhìn thấy. Khi xem hôm nay thì cộng thêm khách đã nhận phòng mà chưa trả:

| Đơn, xem vào ngày 18 | Có trong danh sách | Lý do |
| --- | --- | --- |
| 17 đến 20, đã xác nhận | Có | Đêm 18 nằm trong kỳ nghỉ |
| 18 đến 20, chờ xác nhận | Có | Đơn chưa hủy nào cũng giữ phòng |
| 16 đến 18, đang ở | Có | Theo lịch là trống từ đêm 18, nhưng khách vẫn còn trong phòng |
| 16 đến 18, đã xác nhận | Không | Khách không tới nhận phòng, đêm 18 người khác đặt được |
| 17 đến 20, đã hủy | Không | Đơn hủy không giữ phòng |

## Sức chứa

Khách là người từ 12 tuổi (`adults`). Trẻ dưới 12 tuổi (`children`) ở miễn phí, được ghi vào đơn nhưng không tính vào sức chứa. Mỗi phòng nhận tối đa 4 trẻ.

Ví dụ phòng 2 khách:

| Từ 12 tuổi + dưới 12 tuổi | Kết quả | Lý do |
| --- | --- | --- |
| 2 + 0 | Đặt được | 2 ≤ 2 |
| 2 + 2 | Đặt được | Trẻ em không tính |
| 3 + 0 | Không | 3 khách, quá 2 |
| 2 + 5 | Không | Quá 4 trẻ |

Zod kiểm tra từng con số (số nguyên, không âm, tối đa 4 trẻ). Giới hạn phụ thuộc loại phòng khách chọn nên phải kiểm tra trong service.

## Tính tiền

Toàn bộ nằm ở `backend/src/utils/pricing.ts`. Trang xem giá và lúc tạo đơn gọi chung một hàm, nên giá khách thấy và giá bị tính không thể ra từ hai công thức khác nhau.

```
tạm tính  = giá mỗi đêm x số đêm
tiền giảm = chương trình có lợi nhất cho khách, tính trên các đêm rơi vào dịp lễ
tổng tiền = tạm tính - tiền giảm
tiền cọc  = 30% tổng tiền
còn lại   = tổng tiền - tiền cọc
```

Trùng nhiều chương trình thì không cộng dồn. Hệ thống tính thử từng chương trình và chỉ giữ chương trình giảm nhiều tiền nhất.

Ví dụ phòng 1.000.000 mỗi đêm, ở 4 đêm từ 30/12 đến sáng 03/01:

| Chương trình | Số đêm được giảm | Tiền giảm |
| --- | --- | --- |
| A: 10%, đến hết đêm 31/12 | 2 (đêm 30 và 31) | 2.000.000 x 10% = 200.000 |
| B: 25%, đêm 31/12 và 01/01 | 2 (đêm 31 và 01) | 2.000.000 x 25% = 500.000 |

Hệ thống chọn B. Tổng tiền 3.500.000, cọc 1.050.000, còn lại 2.450.000.

Tiền giảm không bao giờ vượt quá tiền của chính các đêm được giảm, nên tổng tiền không thể âm. Tiền VND là số nguyên nên mọi kết quả đều được làm tròn.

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
    PENDING --> CONFIRMED: đã nhận cọc, admin xác nhận hoặc SePay tự xác nhận
    CONFIRMED --> CHECKED_IN: khách nhận phòng
    CHECKED_IN --> COMPLETED: khách trả phòng, đã thu đủ
    PENDING --> CANCELLED: khách hoặc admin hủy
    CONFIRMED --> CANCELLED: khách hoặc admin hủy
    COMPLETED --> [*]
    CANCELLED --> [*]
```

## Luồng thanh toán

```mermaid
stateDiagram-v2
    [*] --> UNPAID: khách đặt
    UNPAID --> DEPOSITED: nhận cọc, khi đơn PENDING
    DEPOSITED --> PAID: thu đủ, khi đơn CHECKED_IN
    DEPOSITED --> REFUNDED: hoàn cọc, khi đơn CANCELLED
    UNPAID --> PAID: thu đủ đơn không cần cọc, khi đơn CHECKED_IN
    PAID --> [*]
    REFUNDED --> [*]
```

Hai luồng ghép lại, admin bấm lần lượt 5 nút cho một đơn:

| Bước | Nút | Trạng thái đơn | Trạng thái tiền |
| --- | --- | --- | --- |
| 0 | (khách đặt) | Chờ xác nhận | Chưa đặt cọc |
| 1 | Đã nhận cọc (SePay báo có tiền thì tự qua bước 1 và 2) | Chờ xác nhận | Đã đặt cọc |
| 2 | Xác nhận | Đã xác nhận | Đã đặt cọc |
| 3 | Nhận phòng | Đang ở | Đã đặt cọc |
| 4 | Đã thu đủ | Đang ở | Đã thanh toán đủ |
| 5 | Trả phòng | Hoàn tất | Đã thanh toán đủ |

Hủy đơn chỉ làm được ở bước 0 đến 2. Đơn đã cọc mà hủy thì phòng trống lại ngay, còn tiền hiện "Chờ hoàn cọc" cho tới khi admin bấm "Đã hoàn cọc". Luôn hoàn 100% tiền cọc.

Phần tiền còn lại chỉ thu khi khách đã nhận phòng, nên không có đơn nào trả đủ rồi mới hủy. Đơn tạo trước khi có tính năng này có tiền cọc bằng 0, không bị bắt cọc.

### Trả cọc bằng mã QR

Trang thanh toán hiện mã QR theo chuẩn VietQR, điền sẵn số tiền cọc và mã đơn (bỏ dấu gạch ngang vì ngân hàng thường xóa ký tự này, ô tìm đơn của admin nhận cả hai cách viết). Khách chuyển khoản thật vào tài khoản khách sạn. Có hai cách ghi nhận:

- **Tự động:** SePay theo dõi tài khoản và gọi webhook về server. Đúng mã đơn và đúng số tiền cọc thì một transaction vừa ghi `Payment` (`BANK_TRANSFER`), vừa chuyển đơn sang `CONFIRMED` và `DEPOSITED`. SePay gửi trùng một giao dịch thì lần sau bị bỏ qua, vì đơn không còn ở `UNPAID`.
- **Bằng tay:** khi chưa nối SePay hoặc giao dịch không khớp (sai số tiền, thiếu mã đơn), admin xem sao kê rồi bấm "Đã nhận cọc".

### Trả cọc online (giả lập)

Chỉ bật khi demo bằng `MOCK_PAYMENT`, mặc định tắt.

Một transaction gồm hai việc: đổi `Booking.paymentStatus` sang `DEPOSITED`, rồi ghi `Payment` với `method = ONLINE`, `status = PAID`. Một việc lỗi thì cả hai đều không được lưu. Đơn được cập nhật trước nên bị khóa, khách bấm trả nhiều lần cùng lúc thì chỉ một lần thành công.

Kết quả giao dịch do khách tự chọn ở trang giả lập. Khi dùng cổng thanh toán thật, server phải nhận kết quả từ cổng và kiểm tra chữ ký, không tin kết quả do trình duyệt gửi lên.

### Hai người cùng sửa một đơn

Khách bấm hủy đúng lúc admin bấm "Đã nhận cọc" thì chỉ một người được thắng. Câu lệnh cập nhật luôn kèm trạng thái cũ:

```sql
UPDATE Booking SET paymentStatus = 'DEPOSITED', ...
WHERE id = ? AND status = 'PENDING' AND paymentStatus = 'UNPAID'
```

Người chậm hơn không khớp dòng nào, hệ thống trả 409 "Đơn vừa được cập nhật, vui lòng tải lại trang".

## Thống kê lượt đặt từng phòng

Mã nguồn ở `backend/src/services/statistics.services.ts`, rút gọn:

```sql
SELECT r.roomNumber,
       COUNT(b.id) AS bookingCount,
       COALESCE(SUM(CASE WHEN b.status = 'COMPLETED' THEN b.totalPrice END), 0) AS revenue
FROM Room r
LEFT JOIN Booking b ON b.roomId = r.id AND b.status <> 'CANCELLED'
GROUP BY r.id
ORDER BY bookingCount DESC
```

Ba điểm quyết định phòng 0 lượt có hiện ra hay không:

- **`LEFT JOIN` thay cho `INNER JOIN`.** `INNER JOIN` chỉ giữ phòng có đơn, phòng chưa ai đặt biến mất khỏi kết quả.
- **Điều kiện của đơn nằm ở `ON`, không nằm ở `WHERE`.** Phòng chưa có đơn có `b.status` là `NULL`. Đặt điều kiện ở `WHERE` thì dòng đó bị loại.
- **`COUNT(b.id)` thay cho `COUNT(*)`.** Phòng chưa có đơn vẫn có một dòng toàn `NULL`. `COUNT(*)` đếm ra 1, `COUNT(b.id)` đếm đúng 0.

Nhiều phòng có thể cùng đứng đầu hoặc cùng đứng cuối, nên hệ thống trả về cả nhóm chứ không chọn bừa một phòng.

Khi lọc theo khoảng ngày, bảng này xếp đơn theo **ngày nhận phòng**, nên mỗi đơn chỉ được đếm một lần. Thẻ "Doanh thu tháng này" ở đầu trang lại xếp theo **ngày trả phòng**, lúc khách sạn đã thu đủ tiền. Vì vậy đơn nhận phòng 28/11 và trả phòng 01/12 có trong thẻ doanh thu tháng 12, nhưng không có trong bảng khi chọn "Tháng này".
