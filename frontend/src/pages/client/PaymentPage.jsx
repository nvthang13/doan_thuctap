import { useState } from 'react';
import { Alert, Button, Descriptions, Result, Space, Spin } from 'antd';
import { Link, useParams } from 'react-router-dom';
import ErrorBox from '../../components/ErrorBox';
import { useApi } from '../../hooks/useApi';
import { getBookingApi, payDepositApi } from '../../services/booking.service';
import { canPayDeposit } from '../../utils/bookingStatus';
import { formatDate, formatPrice } from '../../utils/format';

const MyBookingsLink = () => (
  <Link to="/my-bookings">
    <Button type="primary">Xem đơn của tôi</Button>
  </Link>
);

// Trang thanh toán GIẢ LẬP: không có tiền thật nên không có ô nhập số thẻ,
// khách bấm nút để chọn kết quả giao dịch. Số tiền hiện ở đây do backend gửi về.
const PaymentPage = () => {
  const { id } = useParams();
  const { data: booking, error, reload } = useApi(getBookingApi, { id });
  const [submitting, setSubmitting] = useState(null); // kết quả đang gửi: SUCCESS, FAILED hoặc null
  const [payError, setPayError] = useState(null);

  const handlePay = async (result) => {
    setSubmitting(result);
    setPayError(null);
    try {
      const { message } = await payDepositApi(id, result);
      if (result === 'FAILED') {
        setPayError({ message, errors: [{ message: 'Bạn chưa bị trừ tiền và có thể thử lại' }] });
      }
    } catch (err) {
      setPayError(err);
    } finally {
      setSubmitting(null);
    }
    // Lỗi cũng tải lại: có thể đơn vừa bị hủy, hoặc đã trả ở tab khác.
    // Trả xong thì đơn thành "đã cọc" và trang tự chuyển sang màn hình thành công bên dưới.
    reload();
  };

  if (error) {
    return (
      <div className="container page">
        <ErrorBox error={error} onRetry={reload} />
      </div>
    );
  }
  if (!booking) return <Spin className="page-spin" size="large" />;

  if (!canPayDeposit(booking)) {
    const isDeposited = booking.status !== 'CANCELLED' && booking.depositPaidAt;
    return (
      <div className="container page">
        <Result
          status={isDeposited ? 'success' : 'info'}
          title={isDeposited ? 'Đã thanh toán tiền cọc' : 'Đơn này không cần thanh toán cọc'}
          subTitle={
            isDeposited
              ? `Khách sạn đã nhận ${formatPrice(booking.depositAmount)} tiền cọc của đơn ${booking.code}.`
              : `Đơn ${booking.code} đã hủy hoặc không yêu cầu đặt cọc.`
          }
          extra={<MyBookingsLink />}
        />
      </div>
    );
  }

  return (
    <div className="container page">
      <div className="panel payment-panel">
        <h1 className="page-title">Thanh toán tiền cọc</h1>
        <Alert
          type="warning"
          showIcon
          message="Đây là cổng thanh toán giả lập, không trừ tiền thật."
        />
        <Descriptions column={1} size="small">
          <Descriptions.Item label="Mã đơn">{booking.code}</Descriptions.Item>
          <Descriptions.Item label="Loại phòng">{booking.roomType.name}</Descriptions.Item>
          <Descriptions.Item label="Thời gian ở">
            {formatDate(booking.checkIn)} đến {formatDate(booking.checkOut)}
          </Descriptions.Item>
          <Descriptions.Item label="Tổng tiền đơn">
            {formatPrice(booking.totalPrice)}
          </Descriptions.Item>
          <Descriptions.Item label="Cần thanh toán">
            <span className="price">{formatPrice(booking.depositAmount)}</span>
          </Descriptions.Item>
        </Descriptions>
        {payError && <ErrorBox error={payError} />}
        <Space wrap>
          <Button
            type="primary"
            size="large"
            loading={submitting === 'SUCCESS'}
            disabled={submitting === 'FAILED'}
            onClick={() => handlePay('SUCCESS')}
          >
            Thanh toán {formatPrice(booking.depositAmount)}
          </Button>
          <Button
            size="large"
            loading={submitting === 'FAILED'}
            disabled={submitting === 'SUCCESS'}
            onClick={() => handlePay('FAILED')}
          >
            Giả lập thất bại
          </Button>
        </Space>
        <Link to="/my-bookings">Để sau, về đơn của tôi</Link>
      </div>
    </div>
  );
};

export default PaymentPage;
