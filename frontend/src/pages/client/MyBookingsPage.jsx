import { useState } from 'react';
import { App, Button, Empty, Pagination, Popconfirm, Select, Spin } from 'antd';
import { Link } from 'react-router-dom';
import BookingStatusTag from '../../components/BookingStatusTag';
import ErrorBox from '../../components/ErrorBox';
import RoomImage from '../../components/RoomImage';
import { useApi } from '../../hooks/useApi';
import { cancelBookingApi, getMyBookingsApi } from '../../services/booking.service';
import { canCancel, STATUS_OPTIONS } from '../../utils/bookingStatus';
import { formatDate, formatGuests, formatPrice } from '../../utils/format';

const PAGE_SIZE = 5;

const BookingItem = ({ booking, onCancel }) => (
  <article className="panel booking-item">
    <RoomImage src={booking.roomType.imageUrl} alt={booking.roomType.name} />
    <div>
      <span className="muted">{booking.code}</span>
      <h3>
        <Link to={`/rooms/${booking.roomType.id}`}>{booking.roomType.name}</Link>
      </h3>
      <p>
        {formatDate(booking.checkIn)} đến {formatDate(booking.checkOut)} ({booking.nights} đêm)
      </p>
      <p>
        Phòng {booking.room.roomNumber}, {formatGuests(booking)}
      </p>
      {booking.note && <p className="muted">Ghi chú: {booking.note}</p>}
    </div>
    <div className="booking-item-side">
      <BookingStatusTag status={booking.status} />
      <span className="price">{formatPrice(booking.totalPrice)}</span>
      {canCancel(booking.status) && (
        <Popconfirm
          title="Hủy đơn đặt phòng này?"
          description="Đơn đã hủy không thể khôi phục."
          okText="Hủy đơn"
          cancelText="Giữ lại"
          okButtonProps={{ danger: true }}
          // Trả về Promise thì antd tự hiện vòng xoay và khóa nút tới khi xong
          onConfirm={() => onCancel(booking.id)}
        >
          <Button danger>Hủy đơn</Button>
        </Popconfirm>
      )}
    </div>
  </article>
);

const MyBookingsPage = () => {
  const { message } = App.useApp();
  const [query, setQuery] = useState({ page: 1 });
  const { data, meta, error, isLoading, reload } = useApi(getMyBookingsApi, {
    ...query,
    limit: PAGE_SIZE,
  });

  const handleCancel = async (id) => {
    try {
      const res = await cancelBookingApi(id);
      message.success(res.message);
    } catch (err) {
      message.error(err.message);
    }
    reload(); // lỗi cũng tải lại, vì có thể admin vừa đổi trạng thái đơn
  };

  return (
    <div className="container page">
      <div className="admin-toolbar">
        <h1 className="page-title" style={{ margin: 0 }}>
          Đơn của tôi
        </h1>
        <Select
          allowClear
          placeholder="Tất cả trạng thái"
          options={STATUS_OPTIONS}
          value={query.status}
          onChange={(status) => setQuery({ page: 1, status })}
          style={{ width: 180 }}
        />
      </div>

      {error && <ErrorBox error={error} onRetry={reload} />}
      <Spin spinning={isLoading}>
        <div className="stack" style={{ minHeight: 160 }}>
          {data?.map((booking) => (
            <BookingItem key={booking.id} booking={booking} onCancel={handleCancel} />
          ))}
          {data?.length === 0 && (
            <Empty description="Chưa có đơn đặt phòng nào">
              <Link to="/rooms">
                <Button type="primary">Tìm phòng</Button>
              </Link>
            </Empty>
          )}
          {meta && (
            <Pagination
              current={meta.page}
              pageSize={PAGE_SIZE}
              total={meta.total}
              onChange={(page) => setQuery({ ...query, page })}
              hideOnSinglePage
            />
          )}
        </div>
      </Spin>
    </div>
  );
};

export default MyBookingsPage;
