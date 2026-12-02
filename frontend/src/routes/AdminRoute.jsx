import { Button, Result } from 'antd';
import { Link, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Luôn nằm BÊN TRONG PrivateRoute nên chắc chắn đã có user.
// Đây chỉ là chặn ở giao diện cho dễ dùng. Bảo mật thật nằm ở middleware requireAdmin của backend,
// vì code chạy trên trình duyệt thì người dùng sửa được.
const AdminRoute = () => {
  const { user } = useAuth();

  if (user.role !== 'ADMIN') {
    return (
      <Result
        status="403"
        title="Không có quyền truy cập"
        subTitle="Trang này chỉ dành cho quản trị viên."
        extra={
          <Link to="/">
            <Button type="primary">Về trang chủ</Button>
          </Link>
        }
      />
    );
  }

  return <Outlet />;
};

export default AdminRoute;
