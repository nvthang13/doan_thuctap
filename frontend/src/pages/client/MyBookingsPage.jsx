import { useState } from 'react';
import { App, Button, Empty, Pagination, Popconfirm, Select, Spin } from 'antd';
import { Link } from 'react-router-dom';
import BookingStatusTag from '../../components/BookingStatusTag';
import DepositGuide from '../../components/DepositGuide';
import ErrorBox from '../../components/ErrorBox';
import PaymentStatusTag from '../../components/PaymentStatusTag';
import PriceSummary from '../../components/PriceSummary';
import RoomImage from '../../components/RoomImage';
import { useApi } from '../../hooks/useApi';
import { cancelBookingApi, getMyBookingsApi } from '../../services/booking.service';
import { canCancel, STATUS_OPTIONS } from '../../utils/bookingStatus';
import { formatDate, formatGuests, formatPrice } from '../../utils/format';

const PAGE_SIZE = 5;

// Đơn đã hủy thì điều khách cần biết là tiền cọc, không phải "còn phải trả bao nhiêu"
const getRefundNote = ({ paymentStatus, depositAmount }) => {
  if (paymentStatus === 'DEPOSITED') {
    return `Khách sạn sẽ hoàn lại ${formatPrice(depositAmount)} tiền cọc cho bạn.`;
  }
  if (paymentStatus === 'REFUNDED') {
    return `Khách sạn đã hoàn lại ${formatPrice(depositAmount)} tiền cọc cho bạn.`;
  }
  return 'Đơn bị hủy khi chưa đặt cọc.';
};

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
      <div>
        <BookingStatusTag status={booking.status} />
        <PaymentStatusTag booking={booking} />
      </div>
      {booking.status === 'CANCELLED' ? (
        <p>{getRefundNote(booking)}</p>
      ) : (
        <PriceSummary price={booking} pricePerNight={booking.pricePerNight} />
      )}
      {canCancel(booking.status) && (
        <Popconfirm
          title="Hủy đơn đặt phòng này?"
          description={
            booking.paymentStatus === 'DEPOSITED'
              ? `Đơn đã hủy không thể khôi phục. Bạn được hoàn lại ${formatPrice(booking.depositAmount)} tiền cọc.`
              : 'Đơn đã hủy không thể khôi phục.'
          }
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
    {booking.status === 'PENDING' &&
      booking.paymentStatus === 'UNPAID' &&
      booking.depositAmount > 0 && <DepositGuide booking={booking} />}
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
