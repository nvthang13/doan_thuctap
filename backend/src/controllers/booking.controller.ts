import { RequestHandler } from 'express';
import * as bookingService from '../services/booking.services';
import { sendSuccess } from '../utils/response';

// ----- Khách -----

export const createBooking: RequestHandler = async (_req, res) => {
  // Người đặt lấy từ token, không lấy từ body, nên không thể đặt thay tài khoản người khác
  const booking = await bookingService.createBooking(res.locals.user.id, res.locals.body);
  sendSuccess(res, booking, { message: 'Đặt phòng thành công', status: 201 });
};

export const getMyBookings: RequestHandler = async (_req, res) => {
  const { user, query } = res.locals;
  const { bookings, meta } = await bookingService.getMyBookings(user.id, query);
  sendSuccess(res, bookings, { meta });
};

export const getBooking: RequestHandler = async (_req, res) => {
  const { user, params } = res.locals;
  sendSuccess(res, await bookingService.getBookingById(params.id, user));
};

export const cancelMyBooking: RequestHandler = async (_req, res) => {
  const { user, params } = res.locals;
  const booking = await bookingService.cancelMyBooking(params.id, user);
  sendSuccess(res, booking, { message: 'Đã hủy đơn đặt phòng' });
};

// ----- Admin -----

export const getAllBookings: RequestHandler = async (_req, res) => {
  const { bookings, meta } = await bookingService.getAllBookings(res.locals.query);
  sendSuccess(res, bookings, { meta });
};

export const getBookedRooms: RequestHandler = async (_req, res) => {
  const { bookings, meta } = await bookingService.getBookedRooms(res.locals.query);
  sendSuccess(res, bookings, { meta });
};

export const updateBookingStatus: RequestHandler = async (_req, res) => {
  const { user, params, body } = res.locals;
  const booking = await bookingService.updateBookingStatus(params.id, body.status, user);
  sendSuccess(res, booking, { message: 'Đã cập nhật trạng thái đơn' });
};

export const updatePaymentStatus: RequestHandler = async (_req, res) => {
  const { user, params, body } = res.locals;
  const booking = await bookingService.updatePaymentStatus(params.id, body.paymentStatus, user);
  sendSuccess(res, booking, { message: 'Đã cập nhật trạng thái thanh toán' });
};
