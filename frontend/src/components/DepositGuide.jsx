import { Alert } from 'antd';
import { formatPrice } from '../utils/format';
import { DEPOSIT_ACCOUNT } from '../utils/hotelInfo';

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
        Chuyển khoản tới số <strong>{DEPOSIT_ACCOUNT.number}</strong>, {DEPOSIT_ACCOUNT.bank}, chủ
        tài khoản {DEPOSIT_ACCOUNT.holder}, nội dung <strong>{booking.code}</strong>. Bạn cũng có
        thể nộp trực tiếp tại quầy lễ tân.
      </>
    }
  />
);

export default DepositGuide;
