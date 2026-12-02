import { RequestHandler } from 'express';
import * as amenityService from '../services/amenity.services';
import { sendSuccess } from '../utils/response';

export const getAmenities: RequestHandler = async (_req, res) => {
  sendSuccess(res, await amenityService.getAllAmenities());
};

export const createAmenity: RequestHandler = async (_req, res) => {
  const amenity = await amenityService.createAmenity(res.locals.body);
  sendSuccess(res, amenity, { message: 'Đã thêm tiện nghi', status: 201 });
};

export const updateAmenity: RequestHandler = async (_req, res) => {
  const amenity = await amenityService.updateAmenity(res.locals.params.id, res.locals.body);
  sendSuccess(res, amenity, { message: 'Đã cập nhật tiện nghi' });
};

export const deleteAmenity: RequestHandler = async (_req, res) => {
  await amenityService.deleteAmenity(res.locals.params.id);
  sendSuccess(res, null, { message: 'Đã xóa tiện nghi' });
};
