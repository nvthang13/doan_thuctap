import axios from './axios';

export const loginApi = (values) => axios.post('/auth/login', values);
export const registerApi = (values) => axios.post('/auth/register', values);
export const getMeApi = () => axios.get('/auth/me');
