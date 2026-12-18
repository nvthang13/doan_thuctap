import { Tabs } from 'antd';
import { useLocation, useNavigate } from 'react-router-dom';

// key trùng với đường dẫn: mỗi tab là một trang riêng nên F5 hay gửi link vẫn đúng tab
const ITEMS = [
  { key: '/admin/bookings', label: 'Tất cả đơn' },
  { key: '/admin/booked-rooms', label: 'Đang được đặt' },
];

const BookingTabs = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  return <Tabs activeKey={pathname} items={ITEMS} onChange={(key) => navigate(key)} />;
};

export default BookingTabs;
