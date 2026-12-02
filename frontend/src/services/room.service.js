import axios from './axios';

export const getRoomsApi = (params) => axios.get('/admin/rooms', { params });
export const createRoomApi = (values) => axios.post('/admin/rooms', values);
export const updateRoomApi = (id, values) => axios.put(`/admin/rooms/${id}`, values);
export const deleteRoomApi = (id) => axios.delete(`/admin/rooms/${id}`);
