import { RightOutlined } from '@ant-design/icons';
import { Spin, Statistic } from 'antd';
import { Link } from 'react-router-dom';
import BookingTable from '../../components/BookingTable';
import ErrorBox from '../../components/ErrorBox';
import RoomStatistics from '../../components/RoomStatistics';
import { useApi } from '../../hooks/useApi';
import { getDashboardApi } from '../../services/booking.service';
import { formatPrice } from '../../utils/format';

const DashboardPage = () => {
  const { data, error, reload } = useApi(getDashboardApi);

  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!data) return <Spin className="page-spin" size="large" />;

  const stats = [
    { title: 'Đơn chờ xác nhận', value: data.pendingBookings },
    { title: 'Khách nhận phòng hôm nay', value: data.todayCheckIns },
    { title: 'Khách trả phòng hôm nay', value: data.todayCheckOuts },
    { title: 'Phòng đang có khách', value: data.occupiedRooms, suffix: `/ ${data.totalRooms}` },
    // to: bấm vào thẻ để mở trang chi tiết
    {
      title: 'Phòng đang được đặt',
      value: data.bookedRooms,
      suffix: `/ ${data.totalRooms}`,
      to: '/admin/booked-rooms',
    },
    { title: 'Phòng bảo trì', value: data.maintenanceRooms },
    // Ghi rõ mốc tính vì bảng thống kê bên dưới xếp đơn theo ngày NHẬN phòng, hai số có thể khác nhau
    {
      title: 'Doanh thu tháng này',
      value: data.monthRevenue,
      formatter: formatPrice,
      note: 'Theo ngày trả phòng',
    },
  ];

  return (
    <>
      <div className="admin-toolbar">
        <h1>Tổng quan</h1>
      </div>
      <div className="stat-grid">
        {stats.map(({ to, note, ...stat }) =>
          to ? (
            <Link className="panel stat-link" key={stat.title} to={to}>
              <Statistic {...stat} />
              <RightOutlined />
            </Link>
          ) : (
            <div className="panel" key={stat.title}>
              <Statistic {...stat} />
              {note && <span className="muted">{note}</span>}
            </div>
          ),
        )}
      </div>

      <RoomStatistics />

      <div className="section-head">
        <h2>Đơn mới nhất</h2>
        <Link to="/admin/bookings">Xem tất cả</Link>
      </div>
      <BookingTable dataSource={data.recentBookings} pagination={false} />
    </>
  );
};

export default DashboardPage;
