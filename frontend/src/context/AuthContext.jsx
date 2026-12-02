import { createContext, useContext, useEffect, useState } from 'react';
import { getMeApi, loginApi, registerApi } from '../services/auth.service';
import { clearToken, getToken, onSessionExpired, saveToken } from '../services/axios';

const AuthContext = createContext(null);

// Giữ thông tin người đang đăng nhập cho TOÀN BỘ app, component nào cần thì gọi useAuth()
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  // Vừa mở trang mà có token thì phải hỏi backend xem token còn dùng được không
  const [isLoading, setIsLoading] = useState(() => Boolean(getToken()));

  useEffect(() => {
    onSessionExpired(() => setUser(null));

    if (!getToken()) return;
    getMeApi()
      .then(({ data }) => setUser(data))
      .catch(() => setUser(null)) // token hỏng: axios đã tự xóa, coi như chưa đăng nhập
      .finally(() => setIsLoading(false));
  }, []);

  const startSession = ({ data }) => {
    saveToken(data.token);
    setUser(data.user);
  };

  // Lỗi (sai mật khẩu, trùng email...) được ném tiếp ra để trang đăng nhập/đăng ký hiển thị
  const login = async (values) => startSession(await loginApi(values));
  const register = async (values) => startSession(await registerApi(values));

  const logout = () => {
    clearToken();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
