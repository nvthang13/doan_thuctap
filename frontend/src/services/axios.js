import axios from 'axios';

const TOKEN_KEY = 'accessToken';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const saveToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

// AuthContext đăng ký hàm này để được báo khi phiên đăng nhập hết hạn
let handleSessionExpired = () => {};
export const onSessionExpired = (handler) => {
  handleSessionExpired = handler;
};

const instance = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1',
});

// Chạy TRƯỚC mỗi request: tự gắn token, các hàm gọi API không phải lo việc này
instance.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Chạy SAU mỗi response
instance.interceptors.response.use(
  // Thành công: bỏ lớp vỏ của axios, chỉ trả về { success, message, data, meta } của backend
  (response) => response.data,
  // Lỗi: đưa mọi loại lỗi về cùng một dạng { status, message, errors } cho giao diện dễ dùng
  (error) => {
    const { response, config } = error;

    // Có gửi token mà vẫn bị 401 => token hết hạn hoặc không hợp lệ.
    // (Đăng nhập sai mật khẩu cũng là 401 nhưng lúc đó chưa có token nên không vào đây.)
    if (response?.status === 401 && config.headers.Authorization) {
      clearToken();
      handleSessionExpired();
    }

    return Promise.reject({
      status: response?.status ?? 0,
      message: response?.data?.message ?? 'Không kết nối được máy chủ, vui lòng thử lại',
      errors: response?.data?.errors ?? [],
    });
  },
);

export default instance;
