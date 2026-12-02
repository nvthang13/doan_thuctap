import { Table } from 'antd';
import { formatDate, formatPrice } from '../utils/format';
import BookingStatusTag from './BookingStatusTag';

const BASE_COLUMNS = [
  { title: 'Mã đơn', dataIndex: 'code', width: 150 },
  {
    title: 'Khách',
    dataIndex: 'user',
    render: (user) => (
      <>
        {user.fullName}
        <div className="muted">{user.phone || user.email}</div>
      </>
    ),
  },
  {
    title: 'Phòng',
    render: (_, booking) => (
      <>
        {booking.room.roomNumber}
        <div className="muted">{booking.roomType.name}</div>
      </>
    ),
  },
  {
    title: 'Nhận và trả phòng',
    render: (_, booking) => (
      <>
        {formatDate(booking.checkIn)} đến {formatDate(booking.checkOut)}
        <div className="muted">
          {booking.nights} đêm, {booking.guests} khách
        </div>
      </>
    ),
  },
  { title: 'Tổng tiền', dataIndex: 'totalPrice', align: 'right', render: formatPrice },
  {
    title: 'Trạng thái',
    dataIndex: 'status',
    render: (status) => <BookingStatusTag status={status} />,
  },
];

// Bảng đơn dùng ở trang Tổng quan (chỉ xem) và trang Đơn đặt phòng (có thêm cột thao tác)
const BookingTable = ({ extraColumns = [], ...tableProps }) => (
  <Table
    rowKey="id"
    columns={[...BASE_COLUMNS, ...extraColumns]}
    scroll={{ x: 980 }}
    {...tableProps}
  />
);

export default BookingTable;
