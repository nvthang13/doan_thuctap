import { Table } from 'antd';
import dayjs from 'dayjs';
import { formatDate, formatGuests, formatPrice } from '../utils/format';
import { API_DATE } from '../utils/stay';
import BookingStatusTag from './BookingStatusTag';

// Nhắc lễ tân với khách đang ở mà đã tới hoặc quá ngày trả phòng
const getCheckOutNote = ({ status, checkOut }) => {
  if (status !== 'CHECKED_IN') return null;
  const today = dayjs().format(API_DATE);
  if (checkOut === today) return 'Trả phòng hôm nay';
  return checkOut < today ? 'Quá ngày trả phòng' : null;
};

const codeColumn = { title: 'Mã đơn', dataIndex: 'code', width: 150 };

const roomColumn = {
  title: 'Phòng',
  render: (_, booking) => (
    <>
      {booking.room.roomNumber}
      <div className="muted">{booking.roomType.name}</div>
    </>
  ),
};

const guestColumn = {
  title: 'Khách',
  dataIndex: 'user',
  render: (user) => (
    <>
      {user.fullName}
      <div className="muted">{user.phone || user.email}</div>
    </>
  ),
};

const otherColumns = [
  {
    title: 'Nhận và trả phòng',
    render: (_, booking) => {
      const note = getCheckOutNote(booking);
      return (
        <>
          {formatDate(booking.checkIn)} đến {formatDate(booking.checkOut)}
          <div className="muted">
            {booking.nights} đêm, {formatGuests(booking)}
          </div>
          {note && <div className="warning-text">{note}</div>}
        </>
      );
    },
  },
  { title: 'Tổng tiền', dataIndex: 'totalPrice', align: 'right', render: formatPrice },
  {
    title: 'Trạng thái',
    dataIndex: 'status',
    render: (status) => <BookingStatusTag status={status} />,
  },
];

// Bảng đơn dùng ở 3 trang: Tổng quan (chỉ xem), Đơn đặt phòng và Phòng đang được đặt.
// roomFirst: danh sách xếp theo phòng nên đưa cột Phòng lên đầu, bỏ cột mã đơn cho gọn.
const BookingTable = ({ roomFirst = false, extraColumns = [], expandable, ...tableProps }) => {
  const firstColumns = roomFirst
    ? [roomColumn, guestColumn]
    : [codeColumn, guestColumn, roomColumn];

  return (
    <Table
      rowKey="id"
      columns={[...firstColumns, ...otherColumns, ...extraColumns]}
      // antd ngầm hiểu trường "children" của mỗi dòng là các dòng con (bảng dạng cây), còn ở đây
      // children là số trẻ em. Cho antd tìm dòng con ở một tên khác, nếu không bảng sẽ sập.
      expandable={{ ...expandable, childrenColumnName: 'nestedRows' }}
      scroll={{ x: 980 }}
      {...tableProps}
    />
  );
};

export default BookingTable;
