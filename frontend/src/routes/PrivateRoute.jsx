import { Spin } from 'antd';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Bọc ngoài các trang cần đăng nhập
const PrivateRoute = () => {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  // Đang hỏi backend: chưa biết có đăng nhập hay không, nếu đá về /login ngay thì
  // người đã đăng nhập cứ F5 là bị văng ra.
  if (isLoading) return <Spin className="page-spin" size="large" />;

  // Nhớ lại trang đang muốn vào (from) để đăng nhập xong quay lại đúng chỗ
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;

  return <Outlet />;
};

export default PrivateRoute;
