import { useEffect, useState } from 'react';
import { Alert, Button, Descriptions, Result, Space, Spin } from 'antd';
import { Link, useParams } from 'react-router-dom';
import DepositQr from '../../components/DepositQr';
import ErrorBox from '../../components/ErrorBox';
import { useApi } from '../../hooks/useApi';
import { getBookingApi, payDepositApi } from '../../services/booking.service';
import { canPayDeposit } from '../../utils/bookingStatus';
import { formatDate, formatPrice } from '../../utils/format';
import { IS_MOCK_PAYMENT } from '../../utils/hotelInfo';

const CHECK_INTERVAL = 5000; // ms

const MyBookingsLink = () => (
  <Link to="/my-bookings">
    <Button type="primary">Xem đơn của tôi</Button>
  </Link>
);

// Trang trả cọc: khách quét QR để chuyển khoản thật, trang tự cập nhật khi tiền vào.
// Khi bật VITE_MOCK_PAYMENT (chỉ để demo) thì có thêm 2 nút giả lập kết quả giao dịch.
const PaymentPage = () => {
  const { id } = useParams();
  const { data: booking, error, reload } = useApi(getBookingApi, { id });
  const [submitting, setSubmitting] = useState(null); // kết quả đang gửi: SUCCESS, FAILED hoặc null
  const [payError, setPayError] = useState(null);

  // Tiền vào thì backend biết trước, trang này phải hỏi lại đều đặn mới biết theo.
  // Nhận cọc xong (hoặc rời trang) thì isWaiting đổi, useEffect tự dọn và ngừng hỏi.
  const isWaiting = Boolean(booking) && canPayDeposit(booking);
  useEffect(() => {
    if (!isWaiting) return undefined;
    const timer = setInterval(reload, CHECK_INTERVAL);
    return () => clearInterval(timer);
  }, [isWaiting, reload]);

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

  if (!isWaiting) {
    const isDeposited = booking.status !== 'CANCELLED' && booking.depositPaidAt;
    return (
      <div className="container page">
        <Result
          status={isDeposited ? 'success' : 'info'}
          title={isDeposited ? 'Đã thanh toán tiền cọc' : 'Đơn này không cần thanh toán cọc'}
          subTitle={
            isDeposited
              ? `Khách sạn đã nhận ${formatPrice(booking.depositAmount)} tiền cọc của đơn ${booking.code}.${booking.status === 'CONFIRMED' ? ' Đơn đã được xác nhận.' : ''}`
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
        <Descriptions column={1} size="small">
          <Descriptions.Item label="Loại phòng">{booking.roomType.name}</Descriptions.Item>
          <Descriptions.Item label="Thời gian ở">
            {formatDate(booking.checkIn)} đến {formatDate(booking.checkOut)}
          </Descriptions.Item>
          <Descriptions.Item label="Tổng tiền đơn">
            {formatPrice(booking.totalPrice)}
          </Descriptions.Item>
        </Descriptions>
        <DepositQr booking={booking} />
        <Alert
          type="info"
          showIcon
          message="Quét mã bằng ứng dụng ngân hàng và giữ nguyên số tiền, nội dung chuyển khoản. Trang này tự cập nhật khi khách sạn nhận được tiền."
        />
        {IS_MOCK_PAYMENT && (
          <Alert
            type="warning"
            message="Chế độ demo: giả lập kết quả, không trừ tiền thật"
            description={
              <Space wrap>
                <Button
                  loading={submitting === 'SUCCESS'}
                  disabled={submitting === 'FAILED'}
                  onClick={() => handlePay('SUCCESS')}
                >
                  Giả lập thành công
                </Button>
                <Button
                  loading={submitting === 'FAILED'}
                  disabled={submitting === 'SUCCESS'}
                  onClick={() => handlePay('FAILED')}
                >
                  Giả lập thất bại
                </Button>
              </Space>
            }
          />
        )}
        {payError && <ErrorBox error={payError} />}
        <Link to="/my-bookings">Về đơn của tôi</Link>
      </div>
    </div>
  );
};

export default PaymentPage;
