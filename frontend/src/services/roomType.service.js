import axios from './axios';

// params: { checkIn, checkOut, adults, children, minPrice, maxPrice, sort, page, limit }
export const getRoomTypesApi = (params) => axios.get('/room-types', { params });

// Truyền thêm checkIn, checkOut thì backend trả kèm số phòng còn trống
export const getRoomTypeApi = ({ id, ...params }) => axios.get(`/room-types/${id}`, { params });

export const createRoomTypeApi = (values) => axios.post('/admin/room-types', values);
export const updateRoomTypeApi = (id, values) => axios.put(`/admin/room-types/${id}`, values);
export const deleteRoomTypeApi = (id) => axios.delete(`/admin/room-types/${id}`);
