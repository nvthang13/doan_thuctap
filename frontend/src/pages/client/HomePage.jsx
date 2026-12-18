import { SearchOutlined } from '@ant-design/icons';
import { Button, Form, InputNumber, Spin } from 'antd';
import { Link, useNavigate } from 'react-router-dom';
import ErrorBox from '../../components/ErrorBox';
import RoomTypeCard from '../../components/RoomTypeCard';
import StayRangePicker from '../../components/StayRangePicker';
import { useApi } from '../../hooks/useApi';
import { getRoomTypesApi } from '../../services/roomType.service';
import { rangeToStay, toQueryString } from '../../utils/stay';

const HomePage = () => {
  const navigate = useNavigate();
  const { data, error, isLoading, reload } = useApi(getRoomTypesApi, {
    limit: 3,
    sort: 'price_asc',
  });

  // Trang chủ không tự tìm, chỉ chuyển điều kiện sang trang danh sách qua URL
  const handleSearch = ({ range, adults, children }) => {
    navigate(`/rooms?${toQueryString({ ...rangeToStay(range), adults, children })}`);
  };

  return (
    <>
      <section className="hero">
        <div className="container">
          <h1>Nghỉ ngơi bên sông, đặt phòng trong một phút</h1>
          <p>Chọn ngày, xem phòng còn trống và giá thật. Hủy đơn dễ dàng trước khi nhận phòng.</p>

          <Form
            className="panel hero-search"
            layout="vertical"
            requiredMark={false}
            initialValues={{ adults: 2, children: 0 }}
            onFinish={handleSearch}
          >
            <Form.Item
              name="range"
              label="Ngày nhận và trả phòng"
              rules={[{ required: true, message: 'Vui lòng chọn ngày' }]}
            >
              <StayRangePicker size="large" />
            </Form.Item>
            <Form.Item
              name="adults"
              label="Người lớn"
              rules={[{ required: true, message: 'Nhập số người lớn' }]}
            >
              <InputNumber size="large" min={1} max={20} precision={0} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="children" label="Trẻ em">
              <InputNumber size="large" min={0} max={20} precision={0} style={{ width: '100%' }} />
            </Form.Item>
            <Button type="primary" size="large" htmlType="submit" icon={<SearchOutlined />}>
              Tìm phòng
            </Button>
          </Form>
        </div>
      </section>

      <section className="container page">
        <div className="section-head">
          <h2>Phòng giá tốt</h2>
          <Link to="/rooms">Xem tất cả phòng</Link>
        </div>
        {error && <ErrorBox error={error} onRetry={reload} />}
        {isLoading && !data && <Spin className="page-spin" />}
        <div className="room-grid">
          {data?.map((roomType) => (
            <RoomTypeCard key={roomType.id} roomType={roomType} />
          ))}
        </div>
      </section>
    </>
  );
};

export default HomePage;
