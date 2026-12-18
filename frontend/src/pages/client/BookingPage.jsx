import { useState } from 'react';
import { Alert, Button, Descriptions, Form, Input, Result, Space, Spin } from 'antd';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import DepositGuide from '../../components/DepositGuide';
import ErrorBox from '../../components/ErrorBox';
import PriceSummary from '../../components/PriceSummary';
import RoomImage from '../../components/RoomImage';
import { useAuth } from '../../context/AuthContext';
import { useApi } from '../../hooks/useApi';
import { createBookingApi } from '../../services/booking.service';
import { getRoomTypeApi } from '../../services/roomType.service';
import { formatDate, formatGuests, formatPrice } from '../../utils/format';
import { toQueryString } from '../../utils/stay';

// Màn hình sau khi đặt xong. Số tiền ở đây lấy từ đơn vừa tạo, không phải từ báo giá lúc trước.
const BookingSuccess = ({ booking }) => (
  <div className="booking-success">
    <Result
      status="success"
      title="Đặt phòng thành công"
      subTitle={`Mã đặt phòng của bạn là ${booking.code}.`}
      style={{ paddingBottom: 0 }}
    />
    {booking.depositAmount > 0 && <DepositGuide booking={booking} />}
    <Space>
      <Link to="/my-bookings">
        <Button type="primary">Xem đơn của tôi</Button>
      </Link>
      <Link to="/">
        <Button>Về trang chủ</Button>
      </Link>
    </Space>
  </div>
);

const BookingForm = ({ roomTypeId, stay, guests }) => {
  const { user } = useAuth();
  const [booking, setBooking] = useState(null);
  const [submitError, setSubmitError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data: roomType, error } = useApi(getRoomTypeApi, { id: roomTypeId, ...stay });

  const handleSubmit = async ({ note }) => {
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const { data } = await createBookingApi({
        ...stay,
        roomTypeId: Number(roomTypeId),
        ...guests,
        note,
      });
      setBooking(data);
    } catch (err) {
      // Hay gặp nhất: 409, người khác vừa đặt mất phòng cuối cùng
      setSubmitError(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (booking) return <BookingSuccess booking={booking} />;
  if (error) return <ErrorBox error={error} />;
  if (!roomType) return <Spin className="page-spin" size="large" />;

  const { quote } = roomType; // báo giá do backend tính
  const depositPolicy =
    quote.depositAmount > 0
      ? `Khách sạn xác nhận đơn sau khi nhận được ${formatPrice(quote.depositAmount)} tiền cọc. Phần còn lại trả tại quầy khi nhận phòng.`
      : 'Đơn này không cần đặt cọc.';

  return (
    <>
      <h1 className="page-title">Xác nhận đặt phòng</h1>
      <div className="split box-right">
        <Form layout="vertical" className="panel" onFinish={handleSubmit}>
          <Descriptions title="Người đặt" column={1} style={{ marginBottom: 16 }}>
            <Descriptions.Item label="Họ tên">{user.fullName}</Descriptions.Item>
            <Descriptions.Item label="Email">{user.email}</Descriptions.Item>
            <Descriptions.Item label="Điện thoại">{user.phone || 'Chưa có'}</Descriptions.Item>
          </Descriptions>
          <Form.Item name="note" label="Ghi chú cho khách sạn (không bắt buộc)">
            <Input.TextArea
              rows={4}
              maxLength={500}
              showCount
              placeholder="Ví dụ: nhận phòng muộn, cần nôi em bé"
            />
          </Form.Item>
          <Alert
            type="info"
            message={depositPolicy}
            description="Bạn có thể hủy đơn trước khi nhận phòng và được hoàn lại toàn bộ tiền cọc."
            style={{ margin: '32px 0 16px' }}
          />
          {submitError && (
            <div style={{ marginBottom: 16 }}>
              <ErrorBox error={submitError} />
            </div>
          )}
          <Button type="primary" size="large" htmlType="submit" loading={isSubmitting}>
            Xác nhận đặt phòng
          </Button>
        </Form>

        <aside className="panel">
          <RoomImage
            className="room-card-image"
            src={roomType.images[0]?.url}
            alt={roomType.name}
          />
          <h2 style={{ margin: '16px 0 8px', fontSize: 18 }}>{roomType.name}</h2>
          <Descriptions column={1} size="small">
            <Descriptions.Item label="Nhận phòng">{formatDate(stay.checkIn)}</Descriptions.Item>
            <Descriptions.Item label="Trả phòng">{formatDate(stay.checkOut)}</Descriptions.Item>
            <Descriptions.Item label="Số khách">{formatGuests(guests)}</Descriptions.Item>
          </Descriptions>
          <PriceSummary price={quote} pricePerNight={roomType.pricePerNight} />
          <Link to={`/rooms/${roomTypeId}?${toQueryString({ ...stay, ...guests })}`}>
            Đổi ngày hoặc số khách
          </Link>
        </aside>
      </div>
    </>
  );
};

const BookingPage = () => {
  const [searchParams] = useSearchParams();
  const { roomTypeId, checkIn, checkOut, adults, children } = Object.fromEntries(searchParams);

  // Ai đó gõ thẳng /booking mà không chọn phòng
  if (!roomTypeId || !checkIn || !checkOut) return <Navigate to="/rooms" replace />;

  return (
    <div className="container page">
      <BookingForm
        roomTypeId={roomTypeId}
        stay={{ checkIn, checkOut }}
        guests={{ adults: Number(adults) || 1, children: Number(children) || 0 }}
      />
    </div>
  );
};

export default BookingPage;
