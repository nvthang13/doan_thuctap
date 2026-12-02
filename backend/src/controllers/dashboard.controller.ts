import { RequestHandler } from 'express';
import { getDashboard } from '../services/dashboard.services';
import { sendSuccess } from '../utils/response';

export const getDashboardStats: RequestHandler = async (_req, res) => {
  sendSuccess(res, await getDashboard());
};
