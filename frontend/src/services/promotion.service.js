import axios from './axios';

// Admin
export const getPromotionsApi = (params) => axios.get('/admin/promotions', { params });
export const createPromotionApi = (values) => axios.post('/admin/promotions', values);
export const updatePromotionApi = (id, values) => axios.put(`/admin/promotions/${id}`, values);
export const deletePromotionApi = (id) => axios.delete(`/admin/promotions/${id}`);
