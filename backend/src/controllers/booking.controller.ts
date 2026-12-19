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

export const payDeposit: RequestHandler = async (_req, res) => {
  const { user, params, body } = res.locals;
  const booking = await bookingService.payDeposit(params.id, body.result, user);
  // Giao dịch thất bại vẫn trả 200 vì server đã ghi nhận đúng; frontend xem paymentStatus để biết
  const message =
    body.result === 'SUCCESS' ? 'Đã thanh toán tiền cọc' : 'Thanh toán không thành công';
  sendSuccess(res, booking, { message });
};

// ----- SePay -----

export const receiveTransfer: RequestHandler = async (_req, res) => {
  // Giao dịch không khớp đơn nào vẫn trả 200 { success: true }: SePay chỉ cần biết mình đã nhận,
  // báo lỗi thì họ gửi lại mãi mà kết quả vẫn vậy.
  const result = await bookingService.receiveTransfer(res.locals.body);
  sendSuccess(res, result);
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
