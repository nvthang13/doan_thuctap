# Website đặt phòng khách sạn trực tuyến

Đồ án tốt nghiệp. Hệ thống đặt phòng cho một khách sạn, có 2 vai trò: khách (`USER`) và quản trị viên (`ADMIN`).

- **Backend:** Node.js, Express 5, TypeScript, Prisma, MySQL, Zod, JWT
- **Frontend:** React 18 (Vite), antd, React Router, Axios

## Cài đặt lần đầu

Cần có sẵn Node.js 22 và MySQL 8 đang chạy.

```bash
# 1. Backend
cd backend
npm install
cp .env.example .env          # rồi sửa mật khẩu MySQL và điền JWT_SECRET
npx prisma migrate dev        # tạo database và các bảng
npx prisma db seed            # nạp dữ liệu mẫu

# 2. Frontend
cd ../frontend
npm install
cp .env.example .env          # điền tài khoản ngân hàng để hiện mã QR, không bắt buộc
```

`backend/.env` đang được commit, nên bí mật riêng để ở `backend/.env.local` (không lên git, được ưu tiên hơn `.env`):

```bash
JWT_SECRET=chuỗi ngẫu nhiên từ 32 ký tự
SEPAY_API_KEY=khóa tự đặt, nhập đúng khóa này bên SePay
```

## Chạy hằng ngày

Terminal 1:

```bash
cd backend
npm run dev                   # http://localhost:8080
```

Terminal 2:

```bash
cd frontend
npm run dev                   # http://localhost:5173
```

Tài khoản mẫu:

| Vai trò | Email | Mật khẩu |
| --- | --- | --- |
| Admin | admin@hotel.com | 123456 |
| Khách | khach@hotel.com | 123456 |

## Tự xác nhận khi khách chuyển cọc (không bắt buộc)

SePay theo dõi tài khoản ngân hàng và gọi về `POST /api/v1/webhooks/sepay` khi có tiền vào. Máy cá nhân cần một địa chỉ công khai tạm thời:

```bash
cloudflared tunnel --url http://localhost:8080
```

Bên SePay tạo webhook "Có tiền vào", URL là `https://<địa chỉ vừa nhận>/api/v1/webhooks/sepay`, xác thực kiểu API Key. Chưa nối SePay thì admin bấm "Đã nhận cọc" bằng tay. Muốn demo không cần ngân hàng thì đặt `MOCK_PAYMENT=true` ở backend và `VITE_MOCK_PAYMENT=true` ở frontend.

## Nạp lại dữ liệu mẫu

Ngày của đơn mẫu tính theo ngày nạp. Trước buổi demo nên nạp lại, nếu không mục "Phòng đang được đặt" sẽ trống.

```bash
cd backend
npx prisma migrate reset      # XÓA SẠCH database, tạo lại bảng rồi nạp dữ liệu mẫu
```

Tắt backend trước khi chạy. Nạp xong thì đăng nhập lại.

## Kiểm tra

```bash
cd backend
npm test             # test tự động, dùng database riêng có đuôi _test
npm run typecheck    # kiểm tra kiểu TypeScript

cd frontend
npm run lint         # ESLint
npm run build        # đóng gói bản chạy thật vào dist/
```

## Cấu trúc

```
backend/
  prisma/            schema, migration, dữ liệu mẫu
  src/
    routes/          khai báo URL, gắn middleware
    middleware/      auth (JWT), validate (Zod), sepay (khóa webhook), errorHandler
    validators/      schema Zod
    controllers/     nhận request, trả response
    services/        nghiệp vụ, gọi Prisma
    utils/           quy tắc đặt phòng, tính tiền, ngày tháng, JWT
  tests/             Jest + Supertest
frontend/
  src/
    services/        axios và các hàm gọi API
    context/         AuthContext (người đang đăng nhập)
    hooks/           useApi (tải dữ liệu)
    routes/          router, PrivateRoute, AdminRoute
    components/      phần giao diện dùng lại
    pages/           client/ và admin/
docs/                tài liệu và ảnh chụp màn hình
```

Đường đi của một request: `routes → middleware → controllers → services → Prisma → MySQL`.

## Tài liệu

- [Danh sách API](docs/api.md)
- [Cơ sở dữ liệu và thuật toán đặt phòng](docs/database.md)
- [Use case](docs/use-cases.md)
- [Test case thủ công](docs/test-cases.md)
