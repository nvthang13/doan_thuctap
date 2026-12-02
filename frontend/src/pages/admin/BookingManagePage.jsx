import { useState } from 'react';
import { App, Button, Input, Popconfirm, Select, Space } from 'antd';
import BookingTable from '../../components/BookingTable';
import ErrorBox from '../../components/ErrorBox';
import { useApi } from '../../hooks/useApi';
import { getAllBookingsApi, updateBookingStatusApi } from '../../services/booking.service';
import { canCancel, NEXT_STEP, STATUS_OPTIONS } from '../../utils/bookingStatus';

const BookingManagePage = () => {
  const { message } = App.useApp();
  const [query, setQuery] = useState({ page: 1, limit: 10 });
  const { data, meta, error, isLoading, reload } = useApi(getAllBookingsApi, query);

  const changeStatus = async (id, status) => {
    try {
      const res = await updateBookingStatusApi(id, status);
      message.success(res.message);
    } catch (err) {
      message.error(err.message);
    }
    reload();
  };

  const actionColumn = {
    title: 'Thao tác',
    width: 190,
    render: (_, { id, code, status }) => {
      const next = NEXT_STEP[status];
      return (
        <Space>
          {next && (
            <Popconfirm
              title={`${next.label} cho đơn ${code}?`}
              okText="Đồng ý"
              cancelText="Không"
              onConfirm={() => changeStatus(id, next.status)}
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
              onConfirm={() => changeStatus(id, 'CANCELLED')}
            >
              <Button size="small" danger>
                Hủy
              </Button>
            </Popconfirm>
          )}
        </Space>
      );
    },
  };

  return (
    <>
      <div className="admin-toolbar">
        <h1>Đơn đặt phòng</h1>
        <Space wrap>
          <Input.Search
            allowClear
            placeholder="Mã đơn, tên, email, số phòng"
            onSearch={(keyword) =>
              setQuery({ ...query, page: 1, keyword: keyword.trim() || undefined })
            }
            style={{ width: 270 }}
          />
          <Select
            allowClear
            placeholder="Tất cả trạng thái"
            options={STATUS_OPTIONS}
            onChange={(status) => setQuery({ ...query, page: 1, status })}
            style={{ width: 170 }}
          />
        </Space>
      </div>

      {error && <ErrorBox error={error} onRetry={reload} />}
      <BookingTable
        dataSource={data}
        loading={isLoading}
        extraColumns={[actionColumn]}
        // Bấm mũi tên đầu dòng để xem ghi chú, chỉ hiện với đơn có ghi chú
        expandable={{
          expandedRowRender: (booking) => `Ghi chú: ${booking.note}`,
          rowExpandable: (booking) => Boolean(booking.note),
        }}
        pagination={{
          current: query.page,
          pageSize: query.limit,
          total: meta?.total,
          showSizeChanger: false,
          onChange: (page) => setQuery({ ...query, page }),
        }}
      />
    </>
  );
};

export default BookingManagePage;
