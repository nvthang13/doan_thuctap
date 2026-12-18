import { useEffect } from 'react';
import { Button, Col, Empty, Form, InputNumber, Pagination, Row, Select, Spin } from 'antd';
import { useSearchParams } from 'react-router-dom';
import ErrorBox from '../../components/ErrorBox';
import RoomTypeCard from '../../components/RoomTypeCard';
import StayRangePicker from '../../components/StayRangePicker';
import { useApi } from '../../hooks/useApi';
import { getRoomTypesApi } from '../../services/roomType.service';
import { priceInputProps } from '../../utils/format';
import { rangeToStay, stayToRange, toQueryString } from '../../utils/stay';

const PAGE_SIZE = 4;

const SORT_OPTIONS = [
  { value: 'newest', label: 'Mới nhất' },
  { value: 'price_asc', label: 'Giá thấp đến cao' },
  { value: 'price_desc', label: 'Giá cao đến thấp' },
  { value: 'capacity_desc', label: 'Sức chứa lớn nhất' },
];

// URL là nơi DUY NHẤT giữ bộ lọc. Luồng chạy:
// bấm Tìm -> đổi URL -> filters đổi -> useApi tự gọi lại API
const RoomListPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = Object.fromEntries(searchParams);
  const { data, meta, error, isLoading, reload } = useApi(getRoomTypesApi, {
    ...filters,
    limit: PAGE_SIZE,
  });

  // URL đổi (kể cả do bấm nút Back) thì điền lại các ô lọc cho khớp
  const [form] = Form.useForm();
  const queryString = searchParams.toString();
  useEffect(() => {
    const { adults, children, minPrice, maxPrice, ...stay } = Object.fromEntries(
      new URLSearchParams(queryString),
    );
    form.setFieldsValue({ range: stayToRange(stay), adults, children, minPrice, maxPrice });
  }, [form, queryString]);

  // Đổi điều kiện lọc thì phải về trang 1, nên không giữ lại page cũ
  const handleFilter = ({ range, ...rest }) => {
    setSearchParams(toQueryString({ ...rangeToStay(range), ...rest, sort: filters.sort }));
  };

  const updateUrl = (changes) => setSearchParams(toQueryString({ ...filters, ...changes }));

  const { checkIn, checkOut, adults, children } = filters;

  return (
    <div className="container page">
      <h1 className="page-title">Phòng nghỉ</h1>
      <div className="split filter-left">
        <Form form={form} layout="vertical" className="panel" onFinish={handleFilter}>
          <Form.Item name="range" label="Ngày nhận và trả phòng">
            <StayRangePicker />
          </Form.Item>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="adults" label="Người lớn">
                <InputNumber min={1} max={20} precision={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="children" label="Trẻ em">
                <InputNumber min={0} max={20} precision={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="minPrice" label="Giá mỗi đêm từ">
            <InputNumber {...priceInputProps} addonAfter="₫" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            name="maxPrice"
            label="Đến"
            dependencies={['minPrice']}
            rules={[
              ({ getFieldValue }) => ({
                validator: (_, value) => {
                  const minPrice = getFieldValue('minPrice');
                  const isWrong = value && minPrice && Number(value) < Number(minPrice);
                  return isWrong
                    ? Promise.reject(new Error('Phải lớn hơn giá từ'))
                    : Promise.resolve();
                },
              }),
            ]}
          >
            <InputNumber {...priceInputProps} addonAfter="₫" style={{ width: '100%' }} />
          </Form.Item>
          <Button type="primary" htmlType="submit" block>
            Tìm phòng
          </Button>
          <Button type="link" block onClick={() => setSearchParams({})}>
            Xóa bộ lọc
          </Button>
        </Form>

        <div className="stack">
          <div className="admin-toolbar" style={{ margin: 0 }}>
            <span className="muted">
              {meta && `${meta.total} loại phòng${checkIn ? ' còn trống' : ''}`}
            </span>
            <Select
              aria-label="Sắp xếp"
              value={filters.sort ?? 'newest'}
              options={SORT_OPTIONS}
              onChange={(sort) => updateUrl({ sort, page: undefined })}
              style={{ width: 190 }}
            />
          </div>

          {error && <ErrorBox error={error} onRetry={reload} />}

          {/* Đang tải trang mới thì giữ danh sách cũ và phủ vòng xoay, trang đỡ bị giật */}
          <Spin spinning={isLoading}>
            <div className="stack" style={{ minHeight: 160 }}>
              {data?.map((roomType) => (
                <RoomTypeCard
                  key={roomType.id}
                  roomType={roomType}
                  stayQuery={toQueryString({ checkIn, checkOut, adults, children })}
                  horizontal
                />
              ))}
              {data?.length === 0 && (
                <Empty description="Không có phòng phù hợp. Hãy thử đổi ngày hoặc khoảng giá." />
              )}
            </div>
          </Spin>

          {meta && (
            <Pagination
              current={meta.page}
              pageSize={PAGE_SIZE}
              total={meta.total}
              onChange={(page) => updateUrl({ page })}
              hideOnSinglePage
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default RoomListPage;
