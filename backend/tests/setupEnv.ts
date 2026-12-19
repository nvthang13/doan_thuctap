import { getTestDatabaseUrl } from './testDatabase';

// Đặt biến môi trường TRƯỚC khi app được import.
// dotenv và Prisma không ghi đè biến đã có sẵn nên app sẽ dùng database test.
process.env.DATABASE_URL = getTestDatabaseUrl();
process.env.JWT_SECRET = 'khoa-bi-mat-chi-dung-khi-chay-test-tu-dong';
process.env.MOCK_PAYMENT = 'true';
process.env.SEPAY_API_KEY = 'khoa-sepay-chi-dung-khi-test';
