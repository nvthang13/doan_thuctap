import { Tag } from 'antd';
import { BOOKING_STATUS } from '../utils/bookingStatus';

const BookingStatusTag = ({ status }) => {
  const { label, color } = BOOKING_STATUS[status];
  return <Tag color={color}>{label}</Tag>;
};

export default BookingStatusTag;
