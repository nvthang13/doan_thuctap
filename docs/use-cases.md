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
    admin --> U7[Xem số liệu tổng quan]
    admin --> U8[Quản lý loại phòng, phòng, tiện nghi]
    admin --> U9[Quản lý đơn, đổi trạng thái]
```

## Đặc tả: Đặt phòng

| Mục | Nội dung |
| --- | --- |
| Tác nhân | Khách đã đăng nhập |
| Điều kiện trước | Loại phòng tồn tại và còn phòng trống trong khoảng ngày đã chọn |
| Kết quả | Có đơn mới trạng thái `PENDING`, gắn với một phòng cụ thể |

Luồng chính:

1. Khách chọn ngày nhận, ngày trả và số khách ở trang chi tiết.
2. Hệ thống hiện số phòng còn trống và tổng tiền.
3. Khách bấm "Đặt phòng". Nếu chưa đăng nhập, hệ thống chuyển sang trang đăng nhập rồi quay lại.
4. Khách xem lại thông tin, nhập ghi chú và xác nhận.
5. Hệ thống kiểm tra lại phòng trống, gán phòng, tính tiền và lưu đơn trong một transaction.
6. Hệ thống hiện mã đặt phòng.

Luồng ngoại lệ:

- Bước 2: hết phòng thì hiện thông báo và khóa nút đặt.
- Bước 5: người khác vừa đặt phòng cuối cùng thì báo hết phòng, không tạo đơn.
- Bước 5: ngày hoặc số khách không hợp lệ thì báo lỗi, không tạo đơn.

## Đặc tả: Hủy đơn

| Mục | Nội dung |
| --- | --- |
| Tác nhân | Chủ đơn |
| Điều kiện trước | Đơn ở trạng thái `PENDING` hoặc `CONFIRMED` |
| Kết quả | Đơn chuyển sang `CANCELLED`, phòng trống trở lại |

Luồng chính: khách mở "Đơn của tôi", bấm "Hủy đơn", xác nhận, hệ thống cập nhật trạng thái.

Luồng ngoại lệ: đơn vừa được admin cho nhận phòng thì báo lỗi và tải lại danh sách.

## Đặc tả: Đổi trạng thái đơn

| Mục | Nội dung |
| --- | --- |
| Tác nhân | Quản trị viên |
| Điều kiện trước | Đơn chưa hoàn tất và chưa hủy |
| Kết quả | Đơn chuyển sang bước kế tiếp |

Luồng chính: admin tìm đơn, bấm nút của bước kế tiếp (Xác nhận, Nhận phòng, Trả phòng), xác nhận.

Luồng ngoại lệ: chuyển sai thứ tự hoặc đơn vừa bị người khác thay đổi thì báo lỗi 409.
