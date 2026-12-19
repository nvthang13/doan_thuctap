import axios from './axios';

// Khách
export const createBookingApi = (values) => axios.post('/bookings', values);
export const getMyBookingsApi = (params) => axios.get('/bookings', { params });
export const getBookingApi = ({ id }) => axios.get(`/bookings/${id}`);
// Trả cọc giả lập. result: SUCCESS hoặc FAILED
export const payDepositApi = (id, result) => axios.post(`/bookings/${id}/payments`, { result });
export const cancelBookingApi = (id) => axios.patch(`/bookings/${id}/cancel`);

// Admin
export const getAllBookingsApi = (params) => axios.get('/admin/bookings', { params });
// params: { from, to, page, limit }
export const getBookedRoomsApi = (params) => axios.get('/admin/booked-rooms', { params });
export const updateBookingStatusApi = (id, status) =>
  axios.patch(`/admin/bookings/${id}/status`, { status });
// paymentStatus: DEPOSITED (đã nhận cọc), PAID (đã thu đủ), REFUNDED (đã hoàn cọc)
export const updatePaymentStatusApi = (id, paymentStatus) =>
  axios.patch(`/admin/bookings/${id}/payment-status`, { paymentStatus });
export const getDashboardApi = () => axios.get('/admin/dashboard');
// params: { from, to, includeCancelled }
export const getRoomStatisticsApi = (params) => axios.get('/admin/statistics/rooms', { params });
