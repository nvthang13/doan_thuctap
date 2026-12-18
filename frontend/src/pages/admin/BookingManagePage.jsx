import { useState } from 'react';
import { Input, Select, Space } from 'antd';
import BookingTable from '../../components/BookingTable';
import BookingTabs from '../../components/BookingTabs';
import ErrorBox from '../../components/ErrorBox';
import { useApi } from '../../hooks/useApi';
import { getAllBookingsApi } from '../../services/booking.service';
import { PAYMENT_OPTIONS, STATUS_OPTIONS } from '../../utils/bookingStatus';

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
          <Select
            allowClear
            placeholder="Trạng thái thanh toán"
            options={PAYMENT_OPTIONS}
            onChange={(paymentStatus) => setQuery({ ...query, page: 1, paymentStatus })}
            style={{ width: 190 }}
          />
        </Space>
      </div>
      <BookingTabs />

      {error && <ErrorBox error={error} onRetry={reload} />}
      <BookingTable
        dataSource={data}
        loading={isLoading}
        onChanged={reload}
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
