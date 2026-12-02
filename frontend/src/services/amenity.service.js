import axios from './axios';

export const getAmenitiesApi = () => axios.get('/amenities');
export const createAmenityApi = (values) => axios.post('/admin/amenities', values);
export const updateAmenityApi = (id, values) => axios.put(`/admin/amenities/${id}`, values);
export const deleteAmenityApi = (id) => axios.delete(`/admin/amenities/${id}`);
