// Nạp thư viện express đã cài trong node_modules
import express from 'express';
import webRoutes from './routes/web';
// Nạp thư viện dotenv để đọc các biến môi trường trong file .env
import 'dotenv/config';
// Tạo ứng dụng (server) express
const app = express();
const PORT = process.env.PORT || 8080;

// Khi ai đó truy cập địa chỉ "/" thì trả về chuỗi này

//config route
webRoutes(app);

// Lắng nghe các request trên cổng PORT
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
