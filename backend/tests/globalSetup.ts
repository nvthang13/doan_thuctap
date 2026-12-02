import { execSync } from 'child_process';
import { getTestDatabaseUrl } from './testDatabase';

// Chạy đúng 1 lần trước toàn bộ test: tạo database test (nếu chưa có) và áp dụng mọi migration
export default () => {
  execSync('npx prisma migrate deploy', {
    env: { ...process.env, DATABASE_URL: getTestDatabaseUrl() },
    stdio: 'pipe',
  });
};
