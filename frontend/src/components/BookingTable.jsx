import { Descriptions, Table } from 'antd';
import dayjs from 'dayjs';
import { formatDateRange, formatDateTime, formatGuests, formatPrice } from '../utils/format';
import { API_DATE } from '../utils/stay';
import BookingActions from './BookingActions';
import BookingStatusTag from './BookingStatusTag';
import PaymentStatusTag from './PaymentStatusTag';

// Nhắc lễ tân với khách đang ở mà đã tới hoặc quá ngày trả phòng
const getCheckOutNote = ({ status, checkOut }) => {
  if (status !== 'CHECKED_IN') return null;
  const today = dayjs().format(API_DATE);
  if (checkOut === today) return 'Trả phòng hôm nay';
  return checkOut < today ? 'Quá ngày trả phòng' : null;
};

// Cột nào cũng phải có width: bảng cộng lại để biết khi nào màn hình hẹp quá thì cho cuộn ngang
const codeColumn = { title: 'Mã đơn', dataIndex: 'code', width: 104 };

const roomColumn = {
  title: 'Phòng',
  width: 150,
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
  width: 145,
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
    width: 180,
    render: (_, booking) => {
      const note = getCheckOutNote(booking);
      return (
        <>
          {formatDateRange(booking.checkIn, booking.checkOut)}
          <div className="muted">
            {booking.nights} đêm, {formatGuests(booking)}
          </div>
          {note && <div className="warning-text">{note}</div>}
        </>
      );
    },
  },
  {
    title: 'Tổng tiền',
    dataIndex: 'totalPrice',
    align: 'right',
    width: 115,
    render: formatPrice,
  },
  {
    title: 'Đặt cọc',
    width: 165,
    render: (_, booking) => (
      <>
        {formatPrice(booking.depositAmount)}
        {booking.remainingAmount > 0 && (
          <div className="muted">Còn lại {formatPrice(booking.remainingAmount)}</div>
        )}
        <div>
          <PaymentStatusTag booking={booking} />
        </div>
      </>
    ),
  },
  {
    title: 'Trạng thái',
    dataIndex: 'status',
    width: 115,
    render: (status) => <BookingStatusTag status={status} />,
  },
];

// Chi tiết hiện khi bấm dấu cộng ở đầu dòng. Mục nào chưa có thì bỏ qua.
const BookingDetails = ({ booking }) => {
  const items = [
    ['Mã đơn', booking.code],
    ['Email khách', booking.user.email],
    ['Đặt lúc', formatDateTime(booking.createdAt)],
    ['Nhận cọc lúc', formatDateTime(booking.depositPaidAt)],
    ['Thu đủ lúc', formatDateTime(booking.paidAt)],
    ['Hoàn cọc lúc', formatDateTime(booking.refundedAt)],
    [
      'Khuyến mãi',
      booking.discountAmount > 0 &&
        `${booking.promotionName}, giảm ${formatPrice(booking.discountAmount)}`,
    ],
    ['Ghi chú', booking.note],
  ];
  return (
    <Descriptions
      size="small"
      column={{ xs: 1, lg: 3 }}
      items={items
        .filter(([, value]) => value)
        .map(([label, value]) => ({ key: label, label, children: value }))}
    />
  );
};

// Bảng đơn dùng ở 3 trang: Tổng quan, Đơn đặt phòng và Phòng đang được đặt.
//   roomFirst: danh sách xếp theo phòng nên đưa cột Phòng lên đầu, bỏ cột mã đơn cho gọn.
//   onChanged: có truyền thì hiện thêm cột Thao tác và dòng chi tiết. Trang Tổng quan chỉ xem
//              nên không truyền.
const BookingTable = ({ roomFirst = false, onChanged, ...tableProps }) => {
  const columns = [
    ...(roomFirst ? [roomColumn, guestColumn] : [codeColumn, guestColumn, roomColumn]),
    ...otherColumns,
  ];
  if (onChanged) {
    columns.push({
      title: 'Thao tác',
      fixed: 'right', // màn hình hẹp phải cuộn ngang thì các nút vẫn luôn nhìn thấy
      width: 125,
      render: (_, booking) => <BookingActions booking={booking} onChanged={onChanged} />,
    });
  }

  // Cột chứa dấu cộng của antd rộng 48px, chỉ có khi hiện dòng chi tiết
  const tableWidth = columns.reduce((sum, column) => sum + column.width, onChanged ? 48 : 0);

  return (
    <Table
      rowKey="id"
      size="middle"
      columns={columns}
      expandable={{
        // antd ngầm hiểu trường "children" của mỗi dòng là các dòng con (bảng dạng cây), còn ở đây
        // children là số trẻ em. Cho antd tìm dòng con ở một tên khác, nếu không bảng sẽ sập.
        childrenColumnName: 'nestedRows',
        expandedRowRender: onChanged && ((booking) => <BookingDetails booking={booking} />),
      }}
      scroll={{ x: tableWidth }}
      {...tableProps}
    />
  );
};

export default BookingTable;
