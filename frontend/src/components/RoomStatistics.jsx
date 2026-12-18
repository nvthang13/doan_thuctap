import { useState } from 'react';
import { Checkbox, DatePicker, Progress, Space, Statistic, Table, Tag } from 'antd';
import dayjs from 'dayjs';
import { useApi } from '../hooks/useApi';
import { getRoomStatisticsApi } from '../services/booking.service';
import { formatPrice } from '../utils/format';
import { API_DATE } from '../utils/stay';
import ErrorBox from './ErrorBox';

const PAGE_SIZE = 15;
const MAX_NAMES = 8;

// Nhiều phòng cùng hạng thì chỉ ghi vài phòng đầu cho gọn, bảng bên dưới có đủ
const joinRoomNumbers = (rooms) => {
  const names = rooms
    .slice(0, MAX_NAMES)
    .map((room) => room.roomNumber)
    .join(', ');
  const rest = rooms.length - MAX_NAMES;
  return rest > 0 ? `${names}, +${rest} phòng` : names;
};

const RankCard = ({ title, rooms }) => (
  <div className="panel">
    <Statistic
      title={title}
      value={rooms.length > 0 ? joinRoomNumbers(rooms) : 'Chưa có lượt đặt nào'}
      // Số phòng là tên gọi, không phải số lượng: để nguyên, không cho antd chèn dấu ngăn hàng nghìn
      formatter={(value) => value}
    />
    {rooms.length > 0 && <span className="muted">{rooms[0].bookingCount} lượt đặt</span>}
  </div>
);

// Phòng nhiều lượt nhất có thanh dài 100%, các phòng khác dài theo tỉ lệ
const getColumns = (maxCount) => [
  {
    title: 'Phòng',
    dataIndex: 'roomNumber',
    width: 150,
    render: (roomNumber, { status }) => (
      <Space>
        {roomNumber}
        {status === 'MAINTENANCE' && <Tag color="orange">Bảo trì</Tag>}
      </Space>
    ),
  },
  { title: 'Loại phòng', dataIndex: 'roomTypeName', width: 200 },
  {
    title: 'Lượt đặt',
    dataIndex: 'bookingCount',
    sorter: (a, b) => a.bookingCount - b.bookingCount,
    render: (count) => (
      <div className="count-bar">
        <span>{count}</span>
        {count > 0 && (
          <Progress
            aria-hidden // trình đọc màn hình đã đọc con số bên cạnh
            percent={(count / maxCount) * 100}
            showInfo={false}
            size={['100%', 10]}
            strokeColor="var(--brand)" // không đặt màu thì antd tự đổi thanh 100% sang xanh lá
            trailColor="transparent"
          />
        )}
      </div>
    ),
  },
  {
    title: 'Doanh thu',
    dataIndex: 'revenue',
    width: 170,
    align: 'right',
    sorter: (a, b) => a.revenue - b.revenue,
    render: formatPrice,
  },
];

// Khu "Phòng được đặt nhiều và ít nhất" trên trang Tổng quan.
// Đếm và xếp hạng đều do backend làm, ở đây chỉ gửi bộ lọc và hiện kết quả.
const RoomStatistics = () => {
  const [range, setRange] = useState(null); // null: toàn bộ thời gian
  const [includeCancelled, setIncludeCancelled] = useState(false);
  const { data, error, isLoading, reload } = useApi(getRoomStatisticsApi, {
    from: range?.[0].format(API_DATE),
    to: range?.[1].format(API_DATE),
    includeCancelled,
  });

  return (
    <section className="dashboard-section">
      <div className="admin-toolbar">
        <h2>Phòng được đặt nhiều và ít nhất</h2>
        <Space wrap>
          <Checkbox
            checked={includeCancelled}
            onChange={(event) => setIncludeCancelled(event.target.checked)}
          >
            Tính cả đơn đã hủy
          </Checkbox>
          <DatePicker.RangePicker
            format="DD/MM/YYYY"
            placeholder={['Từ ngày', 'Đến ngày']}
            value={range}
            presets={[
              { label: 'Tháng này', value: [dayjs().startOf('month'), dayjs().endOf('month')] },
              { label: '30 ngày qua', value: [dayjs().subtract(29, 'day'), dayjs()] },
              { label: 'Năm nay', value: [dayjs().startOf('year'), dayjs().endOf('year')] },
            ]}
            onChange={setRange}
          />
        </Space>
      </div>
      <p className="muted">
        {range ? 'Đơn nhận phòng trong khoảng ngày đã chọn. ' : 'Toàn bộ thời gian. '}
        Doanh thu chỉ tính đơn đã hoàn tất.
      </p>

      {error && <ErrorBox error={error} onRetry={reload} />}
      {data && (
        <div className="stat-grid">
          <RankCard title="Nhiều nhất" rooms={data.mostBooked} />
          <RankCard title="Ít nhất" rooms={data.leastBooked} />
        </div>
      )}
      <Table
        rowKey="id"
        size="small"
        columns={getColumns(data?.mostBooked[0]?.bookingCount)}
        dataSource={data?.rooms}
        loading={isLoading}
        scroll={{ x: 720 }}
        pagination={{ pageSize: PAGE_SIZE, hideOnSinglePage: true, showSizeChanger: false }}
      />
    </section>
  );
};

export default RoomStatistics;
