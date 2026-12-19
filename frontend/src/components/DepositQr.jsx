import { useState } from 'react';
import { Alert, Descriptions, Typography } from 'antd';
import { formatPrice } from '../utils/format';
import { DEPOSIT_ACCOUNT, getDepositQrUrl, getTransferContent } from '../utils/hotelInfo';

// Mã QR chuyển khoản tiền cọc, điền sẵn số tiền và mã đơn. Nhờ đúng 2 thông tin đó mà backend
// khớp được tiền với đơn khi SePay báo có tiền vào. Chưa nối SePay thì admin bấm "Đã nhận cọc".
const DepositQr = ({ booking }) => {
  const [isBroken, setIsBroken] = useState(false); // mất mạng hoặc VietQR lỗi
  const qrUrl = getDepositQrUrl(booking);

  return (
    <>
      {qrUrl && !isBroken && (
        <img
          className="deposit-qr"
          src={qrUrl}
          alt={`Mã QR chuyển khoản tiền cọc đơn ${booking.code}`}
          onError={() => setIsBroken(true)}
        />
      )}
      {isBroken && (
        <Alert
          type="warning"
          message="Không tải được mã QR, bạn vui lòng chuyển khoản theo thông tin bên dưới."
        />
      )}
      <Descriptions column={1} size="small">
        <Descriptions.Item label="Ngân hàng">{DEPOSIT_ACCOUNT.bank}</Descriptions.Item>
        <Descriptions.Item label="Số tài khoản">
          <Typography.Text copyable>{DEPOSIT_ACCOUNT.number}</Typography.Text>
        </Descriptions.Item>
        <Descriptions.Item label="Chủ tài khoản">{DEPOSIT_ACCOUNT.holder}</Descriptions.Item>
        <Descriptions.Item label="Số tiền">
          <span className="price">{formatPrice(booking.depositAmount)}</span>
        </Descriptions.Item>
        <Descriptions.Item label="Nội dung">
          <Typography.Text copyable>{getTransferContent(booking)}</Typography.Text>
        </Descriptions.Item>
      </Descriptions>
    </>
  );
};

export default DepositQr;
