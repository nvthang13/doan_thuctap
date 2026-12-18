import {
  AppstoreOutlined,
  CalendarOutlined,
  DashboardOutlined,
  GiftOutlined,
  HomeOutlined,
  LockOutlined,
  TagsOutlined,
} from '@ant-design/icons';
import { Button, Layout, Menu } from 'antd';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// key trùng với đường dẫn để biết đang ở mục nào
const MENU_ITEMS = [
  { key: '/admin', icon: <DashboardOutlined />, label: <Link to="/admin">Tổng quan</Link> },
  {
    key: '/admin/bookings',
    icon: <CalendarOutlined />,
    label: <Link to="/admin/bookings">Đơn đặt phòng</Link>,
  },
  {
    key: '/admin/booked-rooms',
    icon: <LockOutlined />,
    label: <Link to="/admin/booked-rooms">Phòng đang được đặt</Link>,
  },
  {
    key: '/admin/promotions',
    icon: <GiftOutlined />,
    label: <Link to="/admin/promotions">Khuyến mãi</Link>,
  },
  {
    key: '/admin/room-types',
    icon: <AppstoreOutlined />,
    label: <Link to="/admin/room-types">Loại phòng</Link>,
  },
  { key: '/admin/rooms', icon: <HomeOutlined />, label: <Link to="/admin/rooms">Phòng</Link> },
  {
    key: '/admin/amenities',
    icon: <TagsOutlined />,
    label: <Link to="/admin/amenities">Tiện nghi</Link>,
  },
];

const AdminLayout = () => {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();

  return (
    <Layout style={{ minHeight: '100vh' }}>
      {/* Màn hình nhỏ hơn 992px thì thanh bên tự thu gọn */}
      <Layout.Sider breakpoint="lg" width={230} collapsedWidth={56}>
        <div className="admin-brand">
          <img src="/favicon.svg" alt="" width={24} height={24} />
        </div>
        <Menu theme="dark" mode="inline" selectedKeys={[pathname]} items={MENU_ITEMS} />
      </Layout.Sider>
      <Layout>
        <Layout.Header className="admin-header">
          <Link to="/">Xem trang khách</Link>
          <span className="admin-name">{user.fullName}</span>
          <Button onClick={logout}>Đăng xuất</Button>
        </Layout.Header>
        <Layout.Content className="admin-content">
          <Outlet />
        </Layout.Content>
      </Layout>
    </Layout>
  );
};

export default AdminLayout;
