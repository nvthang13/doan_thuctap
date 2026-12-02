import { DatePicker } from 'antd';
import dayjs from 'dayjs';

const MAX_NIGHTS = 30; // giống MAX_NIGHTS ở backend

// Không cho chọn ngày quá khứ. Khi đã chọn ngày nhận (from) thì ngày trả
// phải khác ngày nhận và cách không quá 30 đêm.
const isDateDisabled = (date, { from }) => {
  if (date.isBefore(dayjs(), 'day')) return true;
  if (!from) return false;
  return date.isSame(from, 'day') || Math.abs(date.diff(from, 'day')) > MAX_NIGHTS;
};

// Ô chọn ngày nhận - trả phòng, dùng ở trang chủ, trang danh sách và trang chi tiết.
// ...props nhận value/onChange do Form.Item của antd truyền vào.
const StayRangePicker = (props) => (
  <DatePicker.RangePicker
    format="DD/MM/YYYY"
    placeholder={['Nhận phòng', 'Trả phòng']}
    disabledDate={isDateDisabled}
    inputReadOnly
    style={{ width: '100%' }}
    {...props}
  />
);

export default StayRangePicker;
