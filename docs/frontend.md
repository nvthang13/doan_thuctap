# Frontend dùng những gì và học ở đâu

Ngôn ngữ là **JavaScript** (frontend không dùng TypeScript), chạy trên **Node.js**. Version ghi trong [frontend/package.json](../frontend/package.json).

## Công nghệ

| Công nghệ | Version | Dùng để làm gì | Xem ở file nào |
| --- | --- | --- | --- |
| **React** | 18.3.1 | Dựng giao diện bằng component | Toàn bộ thư mục `frontend/src/` |
| **Vite** | 5.4.21 | Chạy thử và đóng gói project | [vite.config.js](../frontend/vite.config.js) |
| **Ant Design (antd)** | 5.18.1 | Thư viện giao diện: nút, bảng, form, lịch, popup | Các file trong `pages/` và `components/` |
| **@ant-design/icons** | 5.3.7 | Biểu tượng | [RoomSpecs.jsx](../frontend/src/components/RoomSpecs.jsx) |
| **React Router** | 6.23.1 | Chuyển trang không tải lại, chặn trang cần đăng nhập | [router.jsx](../frontend/src/routes/router.jsx) |
| **Axios** | 1.21.1 | Gọi API backend, tự gắn token | [axios.js](../frontend/src/services/axios.js) |
| **Day.js** | 1.11.23 | Xử lý ngày tháng | [stay.js](../frontend/src/utils/stay.js) |
| **ESLint** | 8.57.1 | Bắt lỗi code, chạy bằng `npm run lint` | [.eslintrc.cjs](../frontend/.eslintrc.cjs) |

Không dùng Redux, Tailwind, Next.js hay TypeScript. Trạng thái dùng chung cho cả app (người đang đăng nhập) chỉ dùng React Context, xem [AuthContext.jsx](../frontend/src/context/AuthContext.jsx).

## Tài liệu học

Học theo thứ tự, đừng nhảy cóc:

| Bước | Học gì | Tài liệu |
| --- | --- | --- |
| 1 | JavaScript hiện đại: `let/const`, arrow function, destructuring, `async/await`, `map/filter` | https://javascript.info (có tiếng Việt, đọc mục "The JavaScript language") |
| 2 | React cơ bản: component, props, `useState`, `useEffect`, render danh sách | https://react.dev/learn |
| 3 | Context và hook tự viết | https://react.dev/learn/passing-data-deeply-with-context và https://react.dev/learn/reusing-logic-with-custom-hooks |
| 4 | React Router | https://v6.reactrouter.com (phải vào bản v6) |
| 5 | Axios và interceptor | https://axios-http.com/docs/intro |
| 6 | Ant Design | https://ant.design/docs/react/introduce (chọn bản 5.x) |
| 7 | Day.js | https://day.js.org/docs/en/display/format |
| 8 | Vite | https://vite.dev/guide |

Lưu ý khi học:

- Trang React Router và Ant Design mặc định hiện **bản mới nhất**, trong khi dự án dùng bản cũ hơn (React Router **6**, antd **5**). Nhớ chọn đúng bản ở ô chọn version, nếu không code trong tài liệu sẽ không chạy giống project.
- Bạn nào chỉ học backend thì cần hiểu bước 1 và cách gọi API ở bước 5 là đọc được frontend.

## Đọc 4 file này để hiểu frontend gọi backend thế nào

1. [axios.js](../frontend/src/services/axios.js): cấu hình gọi API, tự gắn token, gom lỗi về một dạng.
2. [booking.service.js](../frontend/src/services/booking.service.js): các hàm gọi API đặt phòng.
3. [useApi.js](../frontend/src/hooks/useApi.js): hook tải dữ liệu, có xử lý đang tải và lỗi.
4. [BookingPage.jsx](../frontend/src/pages/client/BookingPage.jsx): màn hình đặt phòng gọi `createBookingApi`.

## Chạy frontend

Cần chạy backend trước, xem [README](../README.md).

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
```
