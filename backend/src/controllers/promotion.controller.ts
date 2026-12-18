import { RequestHandler } from 'express';
import * as promotionService from '../services/promotion.services';
import { sendSuccess } from '../utils/response';

export const getPromotions: RequestHandler = async (_req, res) => {
  const { promotions, meta } = await promotionService.getPromotions(res.locals.query);
  sendSuccess(res, promotions, { meta });
};

export const createPromotion: RequestHandler = async (_req, res) => {
  const promotion = await promotionService.createPromotion(res.locals.body);
  sendSuccess(res, promotion, { message: 'Đã thêm chương trình khuyến mãi', status: 201 });
};

export const updatePromotion: RequestHandler = async (_req, res) => {
  const promotion = await promotionService.updatePromotion(res.locals.params.id, res.locals.body);
  sendSuccess(res, promotion, { message: 'Đã cập nhật chương trình khuyến mãi' });
};

export const deletePromotion: RequestHandler = async (_req, res) => {
  await promotionService.deletePromotion(res.locals.params.id);
  sendSuccess(res, null, { message: 'Đã xóa chương trình khuyến mãi' });
};
