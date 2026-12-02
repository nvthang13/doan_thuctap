import express from 'express';
import cors from 'cors';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import adminRoutes from './routes/admin';
import clientRoutes from './routes/client';

// File này chỉ TẠO app, không mở cổng (việc đó ở server.ts).
// Nhờ tách ra mà Supertest import được app để test, không cần chạy server thật.
const app = express();

// Trình duyệt chặn trang ở cổng 5173 gọi API ở cổng 8080, trừ khi server cho phép (CORS)
app.use(cors({ origin: env.FRONTEND_URL }));

// Đọc body JSON của request, kết quả nằm trong req.body
app.use(express.json());

app.get('/', (_req, res) => {
  res.send('Hotel Booking API is running');
});

// /admin phải đứng trước để request admin không chạy qua router của khách
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1', clientRoutes);

// Hai middleware này phải nằm CUỐI: request không khớp route nào, hoặc có lỗi, mới rơi xuống đây
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
