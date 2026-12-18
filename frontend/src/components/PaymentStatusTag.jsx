import { Tag } from 'antd';
import { getPaymentTag } from '../utils/bookingStatus';

// Nhận cả đơn chứ không chỉ paymentStatus, vì nhãn còn phụ thuộc đơn đã hủy hay chưa
const PaymentStatusTag = ({ booking }) => {
  const { label, color } = getPaymentTag(booking);
  return <Tag color={color}>{label}</Tag>;
};

export default PaymentStatusTag;
