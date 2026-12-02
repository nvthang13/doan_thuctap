import { RequestHandler } from 'express';
import * as roomTypeService from '../services/roomType.services';
import { sendSuccess } from '../utils/response';

export const searchRoomTypes: RequestHandler = async (_req, res) => {
  const { roomTypes, meta } = await roomTypeService.searchRoomTypes(res.locals.query);
  sendSuccess(res, roomTypes, { meta });
};

export const getRoomType: RequestHandler = async (_req, res) => {
  const { params, query } = res.locals;
  sendSuccess(res, await roomTypeService.getRoomTypeById(params.id, query));
};

export const createRoomType: RequestHandler = async (_req, res) => {
  const roomType = await roomTypeService.createRoomType(res.locals.body);
  sendSuccess(res, roomType, { message: 'Đã thêm loại phòng', status: 201 });
};

export const updateRoomType: RequestHandler = async (_req, res) => {
  const roomType = await roomTypeService.updateRoomType(res.locals.params.id, res.locals.body);
  sendSuccess(res, roomType, { message: 'Đã cập nhật loại phòng' });
};

export const deleteRoomType: RequestHandler = async (_req, res) => {
  await roomTypeService.deleteRoomType(res.locals.params.id);
  sendSuccess(res, null, { message: 'Đã xóa loại phòng' });
};
