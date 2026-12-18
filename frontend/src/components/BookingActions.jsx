import { App, Button, Popconfirm, Space } from 'antd';
import { updateBookingStatusApi, updatePaymentStatusApi } from '../services/booking.service';
import { canCancel, getNextStep } from '../utils/bookingStatus';
import { formatPrice } from '../utils/format';

// Các nút thao tác của MỘT đơn: nút chính là bước kế tiếp, nút phụ là hủy đơn.
// Dùng chung cho trang "Đơn đặt phòng" và trang "Phòng đang được đặt".
const BookingActions = ({ booking, onChanged }) => {
  const { message } = App.useApp();
  const { id, code, status, paymentStatus, depositAmount } = booking;
  const next = getNextStep(booking);

  const callApi = async (request) => {
    try {
      const res = await request;
      message.success(res.message);
    } catch (error) {
      message.error(error.message);
    }
    onChanged(); // lỗi cũng tải lại, vì có thể khách vừa hủy đơn
  };

  // Bước kế tiếp là đổi trạng thái tiền hoặc đổi trạng thái đơn, mỗi loại một API
  const goNext = () =>
    callApi(
      next.paymentStatus
        ? updatePaymentStatusApi(id, next.paymentStatus)
        : updateBookingStatusApi(id, next.status),
    );

  return (
    <Space direction="vertical" size={6}>
      {next && (
        <Popconfirm
          // Bước liên quan tới tiền thì ghi rõ số tiền, vì bấm nhầm là không hoàn tác được
          title={`${next.label}${next.amount ? ` ${formatPrice(next.amount)}` : ''} cho đơn ${code}?`}
          okText="Đồng ý"
          cancelText="Không"
          onConfirm={goNext}
        >
          <Button size="small" type="primary">
            {next.label}
          </Button>
        </Popconfirm>
      )}
      {canCancel(status) && (
        <Popconfirm
          title={`Hủy đơn ${code}?`}
          description={
            paymentStatus === 'DEPOSITED'
              ? `Đơn đã hủy không thể khôi phục. Cần hoàn ${formatPrice(depositAmount)} tiền cọc cho khách.`
              : 'Đơn đã hủy không thể khôi phục.'
          }
          okText="Hủy đơn"
          cancelText="Không"
          okButtonProps={{ danger: true }}
          onConfirm={() => callApi(updateBookingStatusApi(id, 'CANCELLED'))}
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
