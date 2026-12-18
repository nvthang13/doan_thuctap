import { useState } from 'react';
import { Input, Select, Space } from 'antd';
import BookingActions from '../../components/BookingActions';
import BookingTable from '../../components/BookingTable';
import BookingTabs from '../../components/BookingTabs';
import ErrorBox from '../../components/ErrorBox';
import { useApi } from '../../hooks/useApi';
import { getAllBookingsApi } from '../../services/booking.service';
import { STATUS_OPTIONS } from '../../utils/bookingStatus';

const BookingManagePage = () => {
  const [query, setQuery] = useState({ page: 1, limit: 10 });
  const { data, meta, error, isLoading, reload } = useApi(getAllBookingsApi, query);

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
      <BookingTabs />

      {error && <ErrorBox error={error} onRetry={reload} />}
      <BookingTable
        dataSource={data}
        loading={isLoading}
        extraColumns={[
          {
            title: 'Thao tác',
            width: 190,
            render: (_, booking) => <BookingActions booking={booking} onChanged={reload} />,
          },
        ]}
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
