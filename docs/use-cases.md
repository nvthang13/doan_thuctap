# Use case

```mermaid
flowchart LR
    guest([Khách vãng lai])
    user([Khách đã đăng nhập])
    admin([Quản trị viên])

    guest --> U1[Đăng ký, đăng nhập]
    guest --> U2[Tìm phòng theo ngày, số khách, giá]
    guest --> U3[Xem chi tiết loại phòng]
    user --> U2
    user --> U3
    user --> U4[Đặt phòng]
    user --> U5[Xem lịch sử đơn]
    user --> U6[Hủy đơn]
    user --> U14[Trả cọc bằng mã QR]
    admin --> U7[Xem số liệu tổng quan]
    admin --> U8[Quản lý loại phòng, phòng, tiện nghi]
    admin --> U9[Quản lý đơn, đổi trạng thái]
    admin --> U10[Xác nhận cọc, thu đủ, hoàn cọc]
    admin --> U11[Quản lý khuyến mãi dịp lễ]
    admin --> U12[Xem phòng đang được đặt]
    admin --> U13[Xem phòng được đặt nhiều và ít nhất]
```

## Đặc tả: Đặt phòng

| Mục | Nội dung |
| --- | --- |
| Tác nhân | Khách đã đăng nhập |
| Điều kiện trước | Loại phòng tồn tại và còn phòng trống trong khoảng ngày đã chọn |
| Kết quả | Có đơn mới trạng thái `PENDING`, chưa đặt cọc, gắn với một phòng cụ thể |

Luồng chính:

1. Khách chọn ngày nhận, ngày trả, số người lớn (từ 12 tuổi) và số trẻ em (dưới 12 tuổi) ở trang chi tiết.
2. Hệ thống hiện số phòng còn trống, tiền giảm nếu trúng dịp lễ, tổng tiền và tiền cọc.
3. Khách bấm "Đặt phòng". Nếu chưa đăng nhập, hệ thống chuyển sang trang đăng nhập rồi quay lại.
4. Khách xem lại thông tin, nhập ghi chú và xác nhận.
5. Hệ thống kiểm tra lại phòng trống, gán phòng, tính tiền và lưu đơn trong một transaction.
6. Hệ thống hiện mã đặt phòng và hướng dẫn trả tiền cọc.

Luồng ngoại lệ:

- Bước 1: số khách từ 12 tuổi vượt sức chứa thì báo giới hạn của loại phòng và khóa nút đặt.
- Bước 2: hết phòng thì hiện thông báo và khóa nút đặt.
- Bước 5: người khác vừa đặt phòng cuối cùng thì báo hết phòng, không tạo đơn.
- Bước 5: ngày hoặc số khách không hợp lệ thì báo lỗi, không tạo đơn.

## Đặc tả: Trả cọc bằng mã QR

| Mục | Nội dung |
| --- | --- |
| Tác nhân | Chủ đơn, SePay (hệ thống báo có tiền), quản trị viên |
| Điều kiện trước | Đơn ở trạng thái `PENDING`, chưa đặt cọc và có tiền cọc |
| Kết quả | Trạng thái tiền chuyển sang `DEPOSITED`, đơn sang `CONFIRMED` |

Luồng chính:

1. Khách bấm "Thanh toán cọc" sau khi đặt hoặc ở "Đơn của tôi".
2. Hệ thống hiện mã QR có sẵn số tiền cọc và mã đơn.
3. Khách quét mã và chuyển khoản bằng ứng dụng ngân hàng.
4. SePay báo có tiền vào. Hệ thống khớp mã đơn và số tiền, nhận cọc, xác nhận đơn.
5. Trang thanh toán của khách tự chuyển sang thông báo thành công.

Luồng ngoại lệ:

- Sai số tiền, thiếu mã đơn hoặc chưa nối SePay thì đơn giữ nguyên, admin xem sao kê, bấm "Đã nhận cọc" rồi "Xác nhận".
- Không tải được mã QR thì khách chuyển khoản theo thông tin ghi trên trang.
- Đơn đã hủy hoặc đã đặt cọc thì không hiện mã QR nữa.

## Đặc tả: Hủy đơn

| Mục | Nội dung |
| --- | --- |
| Tác nhân | Chủ đơn |
| Điều kiện trước | Đơn ở trạng thái `PENDING` hoặc `CONFIRMED` |
| Kết quả | Đơn chuyển sang `CANCELLED`, phòng trống trở lại. Đơn đã cọc thì chờ khách sạn hoàn 100% tiền cọc |

Luồng chính: khách mở "Đơn của tôi", bấm "Hủy đơn", đọc số tiền cọc sẽ được hoàn, xác nhận, hệ thống cập nhật trạng thái.

Luồng ngoại lệ: đơn vừa được admin cho nhận phòng thì báo lỗi và tải lại danh sách.

## Đặc tả: Đổi trạng thái đơn

| Mục | Nội dung |
| --- | --- |
| Tác nhân | Quản trị viên |
| Điều kiện trước | Đơn chưa hoàn tất và chưa hủy |
| Kết quả | Đơn chuyển sang bước kế tiếp |

Luồng chính: admin tìm đơn, bấm nút của bước kế tiếp (Xác nhận, Nhận phòng, Trả phòng), xác nhận.

Luồng ngoại lệ:

- Khách chưa đặt cọc thì không xác nhận được đơn, chưa thanh toán đủ thì không trả phòng được.
- Chuyển sai thứ tự hoặc đơn vừa bị người khác thay đổi thì báo lỗi 409.

## Đặc tả: Xác nhận thanh toán

| Mục | Nội dung |
| --- | --- |
| Tác nhân | Quản trị viên |
| Điều kiện trước | Khách đã chuyển khoản hoặc nộp tiền tại quầy, hoặc khách sạn đã chuyển trả tiền cọc |
| Kết quả | Trạng thái tiền của đơn đổi sang bước kế tiếp, hệ thống lưu thời điểm xác nhận |

Luồng chính:

1. Admin mở đơn. Hệ thống chỉ hiện một nút là bước kế tiếp: "Đã nhận cọc", "Đã thu đủ" hoặc "Đã hoàn cọc".
2. Admin bấm nút, hệ thống hỏi lại kèm số tiền.
3. Admin đồng ý, hệ thống cập nhật trạng thái tiền.

Luồng ngoại lệ: khách vừa hủy đơn đúng lúc admin bấm "Đã nhận cọc" thì báo lỗi 409 và tải lại danh sách.

## Đặc tả: Quản lý khuyến mãi dịp lễ

| Mục | Nội dung |
| --- | --- |
| Tác nhân | Quản trị viên |
| Điều kiện trước | Đã đăng nhập bằng tài khoản quản trị |
| Kết quả | Khách xem giá và đặt phòng trong dịp lễ được giảm tự động |

Luồng chính:

1. Admin nhập tên dịp lễ, cách giảm (theo phần trăm hoặc số tiền cố định), các đêm được giảm và loại phòng áp dụng.
2. Hệ thống kiểm tra và lưu chương trình.
3. Khi khách chọn ngày ở chạm dịp lễ, hệ thống chọn một chương trình giảm nhiều tiền nhất và trừ vào tổng tiền.

Luồng ngoại lệ:

- Phần trăm quá 100, ngày kết thúc trước ngày bắt đầu hoặc chưa chọn loại phòng thì báo lỗi ở đúng ô.
- Chương trình đã có đơn sử dụng thì không xóa được, admin tắt chương trình. Đơn cũ vẫn giữ tiền giảm.

## Đặc tả: Xem phòng đang được đặt

| Mục | Nội dung |
| --- | --- |
| Tác nhân | Quản trị viên |
| Điều kiện trước | Đã đăng nhập bằng tài khoản quản trị |
| Kết quả | Danh sách phòng đang bị giữ kèm khách, ngày ở, số khách, tiền cọc và trạng thái |

Luồng chính: admin mở "Phòng đang được đặt", hệ thống hiện các phòng của hôm nay. Admin có thể chọn khoảng ngày khác hoặc bấm nhanh "7 ngày tới", "30 ngày tới", và thao tác với đơn ngay tại đây.

Luồng ngoại lệ: không có phòng nào thì báo danh sách trống.

## Đặc tả: Xem phòng được đặt nhiều và ít nhất

| Mục | Nội dung |
| --- | --- |
| Tác nhân | Quản trị viên |
| Điều kiện trước | Đã đăng nhập bằng tài khoản quản trị |
| Kết quả | Số lượt đặt và doanh thu của mọi phòng, kể cả phòng chưa ai đặt |

Luồng chính: admin mở "Tổng quan", hệ thống hiện nhóm phòng nhiều lượt nhất, nhóm phòng ít lượt nhất và bảng đầy đủ. Admin có thể lọc theo khoảng ngày hoặc tính cả đơn đã hủy.

Luồng ngoại lệ: chưa có đơn nào thì mục "Nhiều nhất" ghi "Chưa có lượt đặt nào".
