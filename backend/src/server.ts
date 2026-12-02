import app from './app';
import { env } from './config/env';

// Lắng nghe các request trên cổng PORT
app.listen(env.PORT, (error) => {
  // Express 5 báo lỗi mở cổng (ví dụ cổng đang bị chương trình khác dùng) qua tham số này
  if (error) throw error;
  console.log(`Server is running on http://localhost:${env.PORT}`);
});
