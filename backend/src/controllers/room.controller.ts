import { RequestHandler } from 'express';
import * as roomService from '../services/room.services';
import { sendSuccess } from '../utils/response';

export const getRooms: RequestHandler = async (_req, res) => {
  const { rooms, meta } = await roomService.getRooms(res.locals.query);
  sendSuccess(res, rooms, { meta });
};

export const createRoom: RequestHandler = async (_req, res) => {
  const room = await roomService.createRoom(res.locals.body);
  sendSuccess(res, room, { message: 'Đã thêm phòng', status: 201 });
};

export const updateRoom: RequestHandler = async (_req, res) => {
  const room = await roomService.updateRoom(res.locals.params.id, res.locals.body);
  sendSuccess(res, room, { message: 'Đã cập nhật phòng' });
};

export const deleteRoom: RequestHandler = async (_req, res) => {
  await roomService.deleteRoom(res.locals.params.id);
  sendSuccess(res, null, { message: 'Đã xóa phòng' });
};
