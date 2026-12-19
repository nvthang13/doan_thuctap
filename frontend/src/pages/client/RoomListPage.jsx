import { useEffect } from 'react';
import { Button, Empty, Form, Pagination, Radio, Select, Spin } from 'antd';
import { useSearchParams } from 'react-router-dom';
import ErrorBox from '../../components/ErrorBox';
import RoomTypeCard from '../../components/RoomTypeCard';
import StayRangePicker from '../../components/StayRangePicker';
import { useApi } from '../../hooks/useApi';
import { getRoomTypesApi } from '../../services/roomType.service';
import {
  ADULT_OPTIONS,
  CHILD_OPTIONS,
  rangeToStay,
  stayToRange,
  toQueryString,
} from '../../utils/stay';

const PAGE_SIZE = 4;

const SORT_OPTIONS = [
  { value: 'newest', label: 'Mới nhất' },
  { value: 'price_asc', label: 'Giá thấp đến cao' },
  { value: 'price_desc', label: 'Giá cao đến thấp' },
  { value: 'capacity_desc', label: 'Sức chứa lớn nhất' },
];

// Giá trị dạng "giá từ-giá đến", để trống một đầu nghĩa là không giới hạn đầu đó
const PRICE_OPTIONS = [
  { value: '-', label: 'Tất cả mức giá' },
  { value: '-700000', label: 'Đến 700.000 ₫' },
  { value: '700000-1000000', label: '700.000 đến 1.000.000 ₫' },
  { value: '1000000-2000000', label: '1.000.000 đến 2.000.000 ₫' },
  { value: '2000000-', label: 'Từ 2.000.000 ₫' },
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
    const { adults, children, minPrice = '', maxPrice = '', ...stay } = Object.fromEntries(
      new URLSearchParams(queryString),
    );
    form.setFieldsValue({
      range: stayToRange(stay),
      adults: Number(adults) || 1, // trên URL là chuỗi, các nút chọn dùng số
      children: Number(children) || 0,
      price: `${minPrice}-${maxPrice}`,
    });
  }, [form, queryString]);

  // Đổi điều kiện lọc thì phải về trang 1, nên không giữ lại page cũ
  const handleFilter = ({ range, price, adults: adultCount, children: childCount }) => {
    const [minPrice, maxPrice] = price.split('-');
    setSearchParams(
      toQueryString({
        ...rangeToStay(range),
        adults: adultCount,
        children: childCount,
        minPrice,
        maxPrice,
        sort: filters.sort,
      }),
    );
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
          <Form.Item name="adults" label="Người lớn (từ 12 tuổi)">
            <Radio.Group
              className="choices"
              optionType="button"
              buttonStyle="solid"
              options={ADULT_OPTIONS}
            />
          </Form.Item>
          <Form.Item
            name="children"
            label="Trẻ em (dưới 12 tuổi)"
            extra="Không tính vào số khách của phòng"
          >
            <Radio.Group
              className="choices"
              optionType="button"
              buttonStyle="solid"
              options={CHILD_OPTIONS}
            />
          </Form.Item>
          <Form.Item name="price" label="Giá mỗi đêm">
            <Radio.Group className="choices-vertical" options={PRICE_OPTIONS} />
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
