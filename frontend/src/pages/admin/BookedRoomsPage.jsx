import { useState } from 'react';
import { DatePicker } from 'antd';
import dayjs from 'dayjs';
import BookingActions from '../../components/BookingActions';
import BookingTable from '../../components/BookingTable';
import BookingTabs from '../../components/BookingTabs';
import ErrorBox from '../../components/ErrorBox';
import { useApi } from '../../hooks/useApi';
import { getBookedRoomsApi } from '../../services/booking.service';
import { API_DATE } from '../../utils/stay';

const PAGE_SIZE = 10;

// Khoảng gồm N ngày tính từ hôm nay: 1 là chỉ hôm nay
const nextDays = (count) => [dayjs(), dayjs().add(count - 1, 'day')];

// Đơn nào đang giữ phòng thì backend quyết định (cùng điều kiện với chống trùng lịch),
// trang này chỉ gửi khoảng ngày và hiện kết quả.
const BookedRoomsPage = () => {
  const [range, setRange] = useState(() => nextDays(1));
  const [page, setPage] = useState(1);
  const { data, meta, error, isLoading, reload } = useApi(getBookedRoomsApi, {
    from: range[0].format(API_DATE),
    to: range[1].format(API_DATE),
    page,
    limit: PAGE_SIZE,
  });

  return (
    <>
      <div className="admin-toolbar">
        <h1>Phòng đang được đặt</h1>
        <DatePicker.RangePicker
          format="DD/MM/YYYY"
          allowClear={false}
          value={range}
          presets={[
            { label: 'Hôm nay', value: nextDays(1) },
            { label: '7 ngày tới', value: nextDays(7) },
            { label: '30 ngày tới', value: nextDays(30) },
          ]}
          onChange={(newRange) => {
            setRange(newRange);
            setPage(1);
          }}
        />
      </div>
      <BookingTabs />

      {error && <ErrorBox error={error} onRetry={reload} />}
      <BookingTable
        roomFirst
        dataSource={data}
        loading={isLoading}
        extraColumns={[
          {
            title: 'Thao tác',
            width: 190,
            render: (_, booking) => <BookingActions booking={booking} onChanged={reload} />,
          },
        ]}
        locale={{ emptyText: 'Không có phòng nào đang được đặt trong khoảng ngày này' }}
        pagination={{
          current: page,
          pageSize: PAGE_SIZE,
          total: meta?.total,
          showTotal: (total) => `${total} đơn đang giữ phòng`,
          showSizeChanger: false,
          onChange: setPage,
        }}
      />
    </>
  );
};

export default BookedRoomsPage;
