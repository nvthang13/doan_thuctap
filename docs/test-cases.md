# Test case thủ công

Chuẩn bị: chạy backend và frontend, đã nạp dữ liệu mẫu **trong ngày kiểm thử** vì ngày của đơn mẫu tính theo ngày nạp. Cột "Kết quả" để trống, người kiểm thử tự điền **Đạt** hoặc **Không đạt** kèm ngày.

"Hôm nay + 3" nghĩa là ngày cách hôm nay 3 ngày.

## Tài khoản

| Mã | Các bước | Kết quả mong đợi | Kết quả |
| --- | --- | --- | --- |
| TK01 | Đăng ký với thông tin hợp lệ | Báo thành công, tự đăng nhập, tên hiện ở góc phải | |
| TK02 | Đăng ký, để trống hết các ô | Báo lỗi dưới từng ô bắt buộc | |
| TK03 | Đăng ký bằng email đã có | Báo "Email đã được sử dụng" dưới ô email | |
| TK04 | Đăng ký, nhập lại mật khẩu khác | Báo mật khẩu không khớp | |
| TK05 | Đăng ký, số điện thoại 9 chữ số | Báo số điện thoại sai | |
| TK06 | Đăng nhập đúng bằng tài khoản khách | Về trang chủ | |
| TK07 | Đăng nhập đúng bằng tài khoản admin | Vào trang quản trị | |
| TK08 | Đăng nhập sai mật khẩu | Báo "Email hoặc mật khẩu không đúng" | |
| TK09 | Đã đăng nhập, bấm F5 | Vẫn còn đăng nhập | |
| TK10 | Bấm Đăng xuất rồi vào "Đơn của tôi" | Chuyển sang trang đăng nhập | |

## Tìm và xem phòng

| Mã | Các bước | Kết quả mong đợi | Kết quả |
| --- | --- | --- | --- |
| TP01 | Trang chủ, chọn ngày và bấm Tìm phòng | Sang trang danh sách, ô ngày đã điền sẵn | |
| TP02 | Mở lịch chọn ngày | Không bấm được ngày trong quá khứ | |
| TP03 | Chọn 3 người lớn và 2 trẻ em rồi tìm | Chỉ hiện Phòng Gia đình, Executive Suite và Suite Tổng thống | |
| TP04 | Chọn giá 1.000.000 đến 2.000.000 | Chỉ hiện Phòng Gia đình | |
| TP05 | Chọn lại "Tất cả mức giá" rồi tìm | Hiện lại đủ các loại phòng | |
| TP06 | Sắp xếp giá thấp đến cao | Danh sách đúng thứ tự giá | |
| TP07 | Bấm sang trang 2 | Hiện các loại phòng còn lại | |
| TP08 | Lọc, mở chi tiết, bấm Back | Bộ lọc cũ còn nguyên | |
| TP09 | Chọn ngày mà Suite Tổng thống đã kín | Suite Tổng thống không có trong danh sách | |
| TP10 | Mở chi tiết phòng đã kín trong ngày đó | Báo hết phòng, nút Đặt phòng bị khóa | |
| TP11 | Vào địa chỉ /rooms/999999 | Báo không tìm thấy loại phòng | |

## Đặt phòng

| Mã | Các bước | Kết quả mong đợi | Kết quả |
| --- | --- | --- | --- |
| DP01 | Chưa đăng nhập, bấm Đặt phòng rồi đăng nhập | Quay lại đúng trang xác nhận, ngày giữ nguyên | |
| DP02 | Đặt Phòng Standard 2 đêm, nhận phòng hôm nay + 20 (ngoài dịp khuyến mãi) | Thành công, có mã đơn, tổng tiền 1.100.000, cọc 330.000 | |
| DP03 | Mở 2 trình duyệt, 2 tài khoản, cùng đến trang xác nhận Suite Tổng thống cùng ngày, lần lượt bấm xác nhận | Người thứ nhất thành công, người thứ hai bị báo hết phòng | |
| DP04 | Đặt Suite Tổng thống nhận phòng đúng ngày đơn trước trả phòng | Đặt thành công | |
| DP05 | Hủy đơn Suite Tổng thống rồi đặt lại đúng ngày đó | Đặt thành công | |
| DP06 | Postman: gửi `totalPrice: 1` khi đặt | Tổng tiền vẫn do server tính đúng | |
| DP07 | Postman: gửi ngày nhận trong quá khứ | Trả 400 | |
| DP08 | Postman: gửi số khách vượt sức chứa | Trả 400 | |

## Người lớn và trẻ em

| Mã | Các bước | Kết quả mong đợi | Kết quả |
| --- | --- | --- | --- |
| TE01 | Mở Phòng Gia đình | Chỉ có nút chọn từ 1 đến 4 người lớn, không tự gõ số được | |
| TE02 | Tìm với 6 người lớn, sửa địa chỉ sang trang Phòng Gia đình, giữ `adults=6` | Báo tối đa 4 khách từ 12 tuổi, nút Đặt phòng bị khóa | |
| TE03 | Đặt Phòng Standard (2 khách) với 2 người lớn và 2 trẻ em | Thành công, đơn ghi "2 người lớn, 2 trẻ em", giá bằng giá 2 người lớn | |
| TE04 | Postman: đặt phòng với `adults: 0` | Trả 400, báo phải có ít nhất 1 người lớn | |
| TE05 | Postman: đặt phòng với `children: 5` | Trả 400, báo mỗi phòng tối đa 4 trẻ dưới 12 tuổi | |

## Đặt cọc

| Mã | Các bước | Kết quả mong đợi | Kết quả |
| --- | --- | --- | --- |
| DC01 | Xem giá rồi đặt một phòng | Trang chi tiết, trang xác nhận và "Đơn của tôi" ghi cùng số tiền cọc, bằng 30% tổng tiền | |
| DC02 | Đặt xong, đọc hướng dẫn đặt cọc | Có số tiền cọc, số tài khoản và nội dung chuyển khoản là mã đơn | |
| DC03 | Postman: xác nhận đơn phòng 102 (chưa cọc) | Trả 409, "Khách chưa đặt cọc nên chưa thể xác nhận đơn" | |
| DC04 | Admin bấm lần lượt nút chính của một đơn mới | Đã nhận cọc, Xác nhận, Nhận phòng, Đã thu đủ, Trả phòng. Cuối cùng còn lại 0 | |
| DC05 | Postman: trả phòng cho đơn phòng 201 (chưa thu đủ) | Trả 409, "Khách chưa thanh toán đủ nên chưa thể trả phòng" | |
| DC06 | Khách hủy đơn phòng 302 | Hộp xác nhận ghi hoàn 484.500. Đơn hiện "Chờ hoàn cọc" | |
| DC07 | Admin bấm "Đã hoàn cọc" cho đơn ở DC06 | Đơn hiện "Đã hoàn cọc", không còn nút nào | |
| DC08 | Lọc đơn theo trạng thái thanh toán "Chưa đặt cọc" | Chỉ hiện đơn chưa cọc | |
| DC09 | Đặt phòng xong, bấm "Thanh toán cọc", quét mã QR bằng ứng dụng ngân hàng, không cần chuyển | Ứng dụng điền đúng tài khoản, số tiền cọc và mã đơn | |
| DC10 | Admin bấm "Đã nhận cọc" cho đơn đó, khách tải lại trang thanh toán | Báo đã thanh toán tiền cọc, không còn mã QR | |
| DC11 | Bật chế độ demo, bấm "Giả lập thất bại" rồi "Giả lập thành công" | Lần đầu báo không thành công, lần sau đơn thành "Đã đặt cọc" | |
| DC12 | Đăng nhập khách khác, mở địa chỉ trang thanh toán đó | Báo không có quyền với đơn này | |
| DC13 | Tắt chế độ demo, Postman: `POST /bookings/:id/payments` | Trả 403, đơn vẫn chưa cọc | |
| DC14 | Mở sẵn trang thanh toán, giả lập giao dịch đúng số tiền và nội dung trong Test Mode của SePay | Trang tự báo đã thanh toán, đơn thành "Đã xác nhận" | |
| DC15 | Như DC14 nhưng sai số tiền | Đơn vẫn chưa cọc, backend ghi log cần kiểm tra tay | |

## Khuyến mãi dịp lễ

| Mã | Các bước | Kết quả mong đợi | Kết quả |
| --- | --- | --- | --- |
| KM01 | Phòng Gia đình, hôm nay + 5, ở 2 đêm | "Nghỉ lễ cùng gia đình" giảm 500.000, tổng 2.200.000, cọc 660.000, còn lại 1.540.000 | |
| KM02 | Như trên nhưng ở 3 đêm | Chuyển sang "Ưu đãi mùa lễ" giảm 607.500, tổng 3.442.500, cọc 1.032.750 | |
| KM03 | Phòng Standard, hôm nay + 20, ở 2 đêm | Không có dòng giảm giá | |
| KM04 | Postman: gửi `discountAmount: 1000000` khi đặt | Tiền giảm vẫn do server tính đúng | |
| KM05 | Admin tắt "Ưu đãi mùa lễ" | Giá mới không còn giảm, đơn cũ giữ nguyên tiền giảm | |
| KM06 | Xóa "Ưu đãi mùa lễ" | Báo đã có đơn sử dụng, gợi ý tắt chương trình | |
| KM07 | Thêm chương trình, bỏ trống tên, mức giảm và thời gian | Báo lỗi dưới từng ô | |
| KM08 | Thêm chương trình giảm 20% cho riêng Phòng Deluxe, từ hôm nay + 20 đến hôm nay + 25, rồi xem giá trong khoảng đó | Phòng Deluxe giảm 20%, Phòng Standard không giảm | |
| KM09 | Xem nhãn của 5 chương trình mẫu | Có đủ Đang chạy, Sắp tới, Hết hạn và Đang tắt | |

## Phòng đang được đặt

| Mã | Các bước | Kết quả mong đợi | Kết quả |
| --- | --- | --- | --- |
| PD01 | Mở "Phòng đang được đặt" ngay sau khi nạp dữ liệu mẫu | Có 201, 202, 302. Phòng 202 ghi "Trả phòng hôm nay" | |
| PD02 | Chọn "7 ngày tới" | Thêm 102, 402, 601 | |
| PD03 | Hủy đơn phòng 402 rồi xem lại 7 ngày tới | Không còn phòng 402 | |
| PD04 | Bấm thẻ "Phòng đang được đặt" ở Tổng quan | Mở đúng trang này, số trên thẻ khớp số phòng của hôm nay | |

## Thống kê phòng

| Mã | Các bước | Kết quả mong đợi | Kết quả |
| --- | --- | --- | --- |
| TH01 | Mở Tổng quan ngay sau khi nạp dữ liệu mẫu | Nhiều nhất: 101 (3 lượt). Ít nhất: 103, 104, 203, 303, 501, 502 (0 lượt) | |
| TH02 | Bật "Tính cả đơn đã hủy" | Ít nhất còn 103, 104, 203, 303 | |
| TH03 | Chọn "Tháng này" | Số lượt chỉ tính đơn nhận phòng trong tháng, phòng 0 lượt vẫn có trong bảng | |
| TH04 | Cho đơn phòng 202 trả phòng rồi mở lại Tổng quan | Doanh thu phòng 202 và thẻ "Doanh thu tháng này" cùng tăng 1.224.000 | |

## Đơn của tôi

| Mã | Các bước | Kết quả mong đợi | Kết quả |
| --- | --- | --- | --- |
| DT01 | Mở "Đơn của tôi" | Chỉ thấy đơn của mình, mới nhất ở trên | |
| DT02 | Lọc theo "Đã hủy" | Chỉ hiện đơn đã hủy | |
| DT03 | Hủy đơn "Chờ xác nhận" | Đơn thành "Đã hủy", nút hủy biến mất | |
| DT04 | Xem đơn "Đang ở" hoặc "Hoàn tất" | Không có nút hủy | |
| DT05 | Postman: dùng token khách A hủy đơn của khách B | Trả 403 | |

## Quản trị

| Mã | Các bước | Kết quả mong đợi | Kết quả |
| --- | --- | --- | --- |
| QT01 | Đăng nhập khách, vào /admin | Báo không có quyền | |
| QT02 | Postman: gọi `/admin/rooms` bằng token khách | Trả 403 | |
| QT03 | Thêm loại phòng có 2 ảnh và 3 tiện nghi | Hiện trong bảng và ở trang khách | |
| QT04 | Sửa giá loại phòng | Trang khách hiện giá mới, đơn cũ giữ giá cũ | |
| QT05 | Nhập link ảnh sai | Báo lỗi ở ô link | |
| QT06 | Xóa loại phòng còn phòng | Báo không thể xóa, nêu số phòng | |
| QT07 | Thêm phòng trùng số | Báo trùng | |
| QT08 | Chuyển phòng sang Bảo trì | Số phòng trống ở trang khách giảm 1 | |
| QT09 | Xóa phòng đã có đơn | Báo không thể xóa | |
| QT10 | Đơn đang ở: thử tìm nút Hủy | Không có, khách đã nhận phòng thì không hủy được | |
| QT11 | Tìm đơn theo mã, theo số phòng | Ra đúng đơn | |
| QT12 | Nhận cọc và xác nhận một đơn rồi mở Tổng quan | Số đơn chờ xác nhận giảm 1 | |

## Giao diện

| Mã | Các bước | Kết quả mong đợi | Kết quả |
| --- | --- | --- | --- |
| GD01 | Mở bằng điện thoại hoặc thu nhỏ còn 390px | Không phải cuộn ngang, chữ không bị che | |
| GD02 | Tắt backend rồi mở trang danh sách | Báo không kết nối được, có nút Thử lại | |
| GD03 | Vào một địa chỉ không tồn tại | Hiện trang 404 | |
