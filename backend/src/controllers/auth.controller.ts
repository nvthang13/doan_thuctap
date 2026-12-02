import { RequestHandler } from 'express';
import * as authService from '../services/auth.services';
import { sendSuccess } from '../utils/response';

// Controller chỉ làm 3 việc: lấy dữ liệu đã validate, gọi service, trả response.
// res.locals.body / query / params do middleware validate đặt vào, res.locals.user do requireAuth đặt vào.

export const register: RequestHandler = async (_req, res) => {
  const data = await authService.register(res.locals.body);
  sendSuccess(res, data, { message: 'Đăng ký thành công', status: 201 });
};

export const login: RequestHandler = async (_req, res) => {
  const data = await authService.login(res.locals.body);
  sendSuccess(res, data, { message: 'Đăng nhập thành công' });
};

export const getMe: RequestHandler = async (_req, res) => {
  sendSuccess(res, await authService.getMe(res.locals.user.id));
};
