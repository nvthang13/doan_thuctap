import express from 'express';
import * as amenity from '../controllers/amenity.controller';
import * as booking from '../controllers/booking.controller';
import * as dashboard from '../controllers/dashboard.controller';
import * as promotion from '../controllers/promotion.controller';
import * as room from '../controllers/room.controller';
import * as roomType from '../controllers/roomType.controller';
import * as statistics from '../controllers/statistics.controller';
import { requireAdmin, requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { amenityBodySchema } from '../validators/amenity.validator';
import {
  adminBookingQuerySchema,
  bookedRoomsQuerySchema,
  updatePaymentStatusSchema,
  updateStatusSchema,
} from '../validators/booking.validator';
import { idParamSchema } from '../validators/common.validator';
import { promotionBodySchema, promotionQuerySchema } from '../validators/promotion.validator';
import { roomBodySchema, roomQuerySchema } from '../validators/room.validator';
import { roomTypeBodySchema } from '../validators/roomType.validator';
import { roomStatisticsQuerySchema } from '../validators/statistics.validator';

const router = express.Router();

// Chặn ở ĐẦU router: mọi route bên dưới tự động bắt buộc ADMIN,
// sau này thêm route mới cũng không thể quên kiểm tra quyền.
router.use(requireAuth, requireAdmin);

const params = idParamSchema;

router.get('/dashboard', dashboard.getDashboardStats);
router.get(
  '/statistics/rooms',
  validate({ query: roomStatisticsQuerySchema }),
  statistics.getRoomStatistics,
);

// Xem danh sách loại phòng và tiện nghi: dùng chung API công khai ở routes/client.ts
router.post('/amenities', validate({ body: amenityBodySchema }), amenity.createAmenity);
router.put('/amenities/:id', validate({ params, body: amenityBodySchema }), amenity.updateAmenity);
router.delete('/amenities/:id', validate({ params }), amenity.deleteAmenity);

router.post('/room-types', validate({ body: roomTypeBodySchema }), roomType.createRoomType);
router.put(
  '/room-types/:id',
  validate({ params, body: roomTypeBodySchema }),
  roomType.updateRoomType,
);
router.delete('/room-types/:id', validate({ params }), roomType.deleteRoomType);

router.get('/rooms', validate({ query: roomQuerySchema }), room.getRooms);
router.post('/rooms', validate({ body: roomBodySchema }), room.createRoom);
router.put('/rooms/:id', validate({ params, body: roomBodySchema }), room.updateRoom);
router.delete('/rooms/:id', validate({ params }), room.deleteRoom);

router.get('/promotions', validate({ query: promotionQuerySchema }), promotion.getPromotions);
router.post('/promotions', validate({ body: promotionBodySchema }), promotion.createPromotion);
router.put(
  '/promotions/:id',
  validate({ params, body: promotionBodySchema }),
  promotion.updatePromotion,
);
router.delete('/promotions/:id', validate({ params }), promotion.deletePromotion);

router.get('/booked-rooms', validate({ query: bookedRoomsQuerySchema }), booking.getBookedRooms);

router.get('/bookings', validate({ query: adminBookingQuerySchema }), booking.getAllBookings);
router.patch(
  '/bookings/:id/status',
  validate({ params, body: updateStatusSchema }),
  booking.updateBookingStatus,
);
router.patch(
  '/bookings/:id/payment-status',
  validate({ params, body: updatePaymentStatusSchema }),
  booking.updatePaymentStatus,
);

export default router;
