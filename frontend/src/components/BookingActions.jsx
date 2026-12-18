import { App, Button, Popconfirm, Space } from 'antd';
import { updateBookingStatusApi } from '../services/booking.service';
import { canCancel, NEXT_STEP } from '../utils/bookingStatus';

// Các nút thao tác của MỘT đơn: nút chính là bước kế tiếp, nút phụ là hủy đơn.
// Dùng chung cho trang "Đơn đặt phòng" và trang "Phòng đang được đặt".
const BookingActions = ({ booking, onChanged }) => {
  const { message } = App.useApp();
  const { id, code, status } = booking;
  const next = NEXT_STEP[status];

  const changeStatus = async (newStatus) => {
    try {
      const res = await updateBookingStatusApi(id, newStatus);
      message.success(res.message);
    } catch (error) {
      message.error(error.message);
    }
    onChanged(); // lỗi cũng tải lại, vì có thể khách vừa hủy đơn
  };

  return (
    <Space>
      {next && (
        <Popconfirm
          title={`${next.label} cho đơn ${code}?`}
          okText="Đồng ý"
          cancelText="Không"
          onConfirm={() => changeStatus(next.status)}
        >
          <Button size="small" type="primary">
            {next.label}
          </Button>
        </Popconfirm>
      )}
      {canCancel(status) && (
        <Popconfirm
          title={`Hủy đơn ${code}?`}
          description="Đơn đã hủy không thể khôi phục."
          okText="Hủy đơn"
          cancelText="Không"
          okButtonProps={{ danger: true }}
          onConfirm={() => changeStatus('CANCELLED')}
        >
          <Button size="small" danger>
            Hủy
          </Button>
        </Popconfirm>
      )}
    </Space>
  );
};

export default BookingActions;
