import { RequestHandler } from 'express';
import * as statisticsService from '../services/statistics.services';
import { sendSuccess } from '../utils/response';

export const getRoomStatistics: RequestHandler = async (_req, res) => {
  sendSuccess(res, await statisticsService.getRoomStatistics(res.locals.query));
};
