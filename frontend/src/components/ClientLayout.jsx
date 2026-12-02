import { DownOutlined } from '@ant-design/icons';
import { Button, Dropdown, Space } from 'antd';
import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const AccountMenu = () => {
  const { user, isLoading, logout } = useAuth();

  // Chưa biết đã đăng nhập hay chưa thì để trống, tránh nháy nút "Đăng nhập" rồi đổi thành tên
  if (isLoading) return null;

  if (!user) {
    return (
      <Space>
        <Link to="/login">
          <Button type="text">Đăng nhập</Button>
        </Link>
        <Link to="/register">
          <Button type="primary">Đăng ký</Button>
        </Link>
      </Space>
    );
  }

  const items = [
    { key: 'bookings', label: <Link to="/my-bookings">Đơn của tôi</Link> },
    user.role === 'ADMIN' && { key: 'admin', label: <Link to="/admin">Trang quản trị</Link> },
    { type: 'divider' },
    { key: 'logout', label: 'Đăng xuất', onClick: logout },
  ].filter(Boolean);

  return (
    <Dropdown menu={{ items }} trigger={['click']}>
      <Button type="text">
        {user.fullName} <DownOutlined />
      </Button>
    </Dropdown>
  );
};

const ClientLayout = () => (
  <div className="client-layout">
    <header className="site-header">
      <div className="container">
        <Link to="/" className="brand">
          <img src="/favicon.svg" alt="" />
          Bến Sông
        </Link>
        <nav className="site-nav">
          <NavLink to="/" end>
            Trang chủ
          </NavLink>
          <NavLink to="/rooms">Phòng nghỉ</NavLink>
          <NavLink to="/my-bookings">Đơn của tôi</NavLink>
        </nav>
        <AccountMenu />
      </div>
    </header>

    <main>
      <Outlet />
    </main>

    <footer className="site-footer">
      <div className="container">
        <span>
          <strong>Khách sạn Bến Sông</strong>
        </span>
        <span>Nhận phòng từ 14:00, trả phòng trước 12:00</span>
        <span>Đồ án tốt nghiệp ngành Công nghệ thông tin</span>
      </div>
    </footer>

    {/* Chuyển trang thì cuộn lên đầu, bấm Back thì về đúng chỗ cũ */}
    <ScrollRestoration />
  </div>
);

export default ClientLayout;
