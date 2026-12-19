import express from 'express';
import * as amenity from '../controllers/amenity.controller';
import * as auth from '../controllers/auth.controller';
import * as booking from '../controllers/booking.controller';
import * as roomType from '../controllers/roomType.controller';
import { requireAuth } from '../middleware/auth';
import { requireSepayKey } from '../middleware/sepay';
import { validate } from '../middleware/validate';
import { loginSchema, registerSchema } from '../validators/auth.validator';
import {
  bookingQuerySchema,
  createBookingSchema,
  payDepositSchema,
} from '../validators/booking.validator';
import { idParamSchema } from '../validators/common.validator';
import { roomTypeDetailQuerySchema, roomTypeQuerySchema } from '../validators/roomType.validator';
import { sepayWebhookSchema } from '../validators/webhook.validator';

// Các API cho khách. Đọc từ trái sang phải: URL -> kiểm tra đăng nhập -> validate -> controller
const router = express.Router();

// Tài khoản
router.post('/auth/register', validate({ body: registerSchema }), auth.register);
router.post('/auth/login', validate({ body: loginSchema }), auth.login);
router.get('/auth/me', requireAuth, auth.getMe);

// Xem phòng: không cần đăng nhập
router.get('/amenities', amenity.getAmenities);
router.get('/room-types', validate({ query: roomTypeQuerySchema }), roomType.searchRoomTypes);
router.get(
  '/room-types/:id',
  validate({ params: idParamSchema, query: roomTypeDetailQuerySchema }),
  roomType.getRoomType,
);

// Đặt phòng: phải đăng nhập
router.post(
  '/bookings',
  requireAuth,
  validate({ body: createBookingSchema }),
  booking.createBooking,
);
router.get(
  '/bookings',
  requireAuth,
  validate({ query: bookingQuerySchema }),
  booking.getMyBookings,
);
router.get('/bookings/:id', requireAuth, validate({ params: idParamSchema }), booking.getBooking);
router.patch(
  '/bookings/:id/cancel',
  requireAuth,
  validate({ params: idParamSchema }),
  booking.cancelMyBooking,
);
router.post(
  '/bookings/:id/payments',
  requireAuth,
  validate({ params: idParamSchema, body: payDepositSchema }),
  booking.payDeposit,
);

// SePay gọi vào đây khi tài khoản khách sạn có tiền vào (webhook)
router.post(
  '/webhooks/sepay',
  requireSepayKey,
  validate({ body: sepayWebhookSchema }),
  booking.receiveTransfer,
);

export default router;
