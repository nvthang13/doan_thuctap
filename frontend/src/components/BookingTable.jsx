import { Descriptions, Space, Table } from 'antd';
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

// Cột nào cũng phải có width: bảng cộng lại để biết khi nào màn hình hẹp quá thì cho cuộn ngang.
// Các số được chọn để bảng vừa khít màn hình laptop 1366px, không phải cuộn.
const EXPAND_WIDTH = 40; // cột chứa dấu cộng, chỉ có khi hiện dòng chi tiết

const codeColumn = { title: 'Mã đơn', dataIndex: 'code', width: 96 };

const roomColumn = {
  title: 'Phòng',
  width: 136,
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
    width: 172,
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
    align: 'right',
    width: 156,
    render: (_, booking) => (
      <>
        {formatPrice(booking.totalPrice)}
        {booking.depositAmount > 0 && (
          <div className="muted">Cọc {formatPrice(booking.depositAmount)}</div>
        )}
        {booking.remainingAmount > 0 && (
          <div className="muted">Còn lại {formatPrice(booking.remainingAmount)}</div>
        )}
      </>
    ),
  },
  {
    title: 'Trạng thái',
    width: 138,
    render: (_, booking) => (
      <Space direction="vertical" size={4}>
        <BookingStatusTag status={booking.status} />
        <PaymentStatusTag booking={booking} />
      </Space>
    ),
  },
];

// Trả online thất bại rồi mới nộp tại quầy thì giao dịch vẫn còn, nhưng ở trạng thái FAILED
const getDepositMethod = ({ depositPaidAt, payment }) => {
  if (!depositPaidAt) return null;
  if (!payment || payment.status === 'FAILED') return 'Chuyển khoản hoặc tại quầy';
  return payment.method === 'ONLINE' ? 'Online (giả lập)' : 'Chuyển khoản, tự động xác nhận';
};

// Chi tiết hiện khi bấm dấu cộng ở đầu dòng. Mục nào chưa có thì bỏ qua.
const BookingDetails = ({ booking }) => {
  const items = [
    ['Mã đơn', booking.code],
    ['Email khách', booking.user.email],
    ['Đặt lúc', formatDateTime(booking.createdAt)],
    ['Nhận cọc lúc', formatDateTime(booking.depositPaidAt)],
    ['Hình thức cọc', getDepositMethod(booking)],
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
      width: 122,
      render: (_, booking) => <BookingActions booking={booking} onChanged={onChanged} />,
    });
  }

  const tableWidth = columns.reduce(
    (sum, column) => sum + column.width,
    onChanged ? EXPAND_WIDTH : 0,
  );

  return (
    <Table
      rowKey="id"
      size="middle"
      columns={columns}
      expandable={{
        // antd ngầm hiểu trường "children" của mỗi dòng là các dòng con (bảng dạng cây), còn ở đây
        // children là số trẻ em. Cho antd tìm dòng con ở một tên khác, nếu không bảng sẽ sập.
        childrenColumnName: 'nestedRows',
        columnWidth: EXPAND_WIDTH,
        expandedRowRender: onChanged && ((booking) => <BookingDetails booking={booking} />),
      }}
      scroll={{ x: tableWidth }}
      {...tableProps}
    />
  );
};

export default BookingTable;
