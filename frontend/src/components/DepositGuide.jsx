import { Alert, Button } from 'antd';
import { Link } from 'react-router-dom';
import { formatPrice } from '../utils/format';
import { DEPOSIT_ACCOUNT, getTransferContent } from '../utils/hotelInfo';

// Hướng dẫn nộp cọc. Hiện ngay sau khi đặt, và ở "Đơn của tôi" khi đơn chưa cọc
// để khách lỡ đóng trang vẫn xem lại được.
const DepositGuide = ({ booking }) => (
  <Alert
    type="info"
    className="deposit-guide"
    message={
      <>
        Vui lòng đặt cọc <strong>{formatPrice(booking.depositAmount)}</strong> để khách sạn xác nhận
        đơn
      </>
    }
    description={
      <>
        <p>
          Quét mã QR để chuyển khoản tới {DEPOSIT_ACCOUNT.bank}, số{' '}
          <strong>{DEPOSIT_ACCOUNT.number}</strong>, chủ tài khoản {DEPOSIT_ACCOUNT.holder}, nội dung{' '}
          <strong>{getTransferContent(booking)}</strong>. Bạn cũng có thể nộp trực tiếp tại quầy lễ tân.
        </p>
        <Link to={`/bookings/${booking.id}/payment`}>
          <Button type="primary">Thanh toán cọc</Button>
        </Link>
      </>
    }
  />
);

export default DepositGuide;
