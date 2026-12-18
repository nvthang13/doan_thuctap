import { CheckOutlined } from '@ant-design/icons';
import { Alert, Button, Col, Form, Image, InputNumber, Row, Spin } from 'antd';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import ErrorBox from '../../components/ErrorBox';
import PriceSummary from '../../components/PriceSummary';
import RoomSpecs from '../../components/RoomSpecs';
import StayRangePicker from '../../components/StayRangePicker';
import { useApi } from '../../hooks/useApi';
import { getRoomTypeApi } from '../../services/roomType.service';
import { formatPrice } from '../../utils/format';
import { findCapacityError, rangeToStay, stayToRange, toQueryString } from '../../utils/stay';

// Khung bên phải: chọn ngày, xem còn phòng không, tính tiền
const BookingBox = ({ roomType, stay, guests, isLoading, onChange }) => {
  const navigate = useNavigate();
  const hasDates = Boolean(stay.checkIn && stay.checkOut);
  const isSoldOut = roomType.availableRooms === 0;
  const capacityError = findCapacityError(roomType, guests);

  // Chưa đăng nhập cũng bấm được: PrivateRoute sẽ đưa qua /login rồi quay lại đúng trang này
  const goToBooking = () =>
    navigate(`/booking?${toQueryString({ roomTypeId: roomType.id, ...stay, ...guests })}`);

  return (
    <aside className="panel sticky">
      <div style={{ marginBottom: 16 }}>
        <span className="price">{formatPrice(roomType.pricePerNight)}</span>
        <span className="muted"> / đêm</span>
      </div>

      <Form layout="vertical">
        {/* Form này không dùng name nên phải tự nối nhãn với ô nhập bằng htmlFor và id */}
        <Form.Item label="Ngày nhận và trả phòng" htmlFor="stay">
          <StayRangePicker
            id="stay"
            value={stayToRange(stay)}
            onChange={(range) => onChange(rangeToStay(range))}
          />
        </Form.Item>
        <Row gutter={12}>
          <Col span={12}>
            <Form.Item label="Người lớn" htmlFor="adults">
              <InputNumber
                id="adults"
                min={1}
                max={20}
                precision={0}
                value={guests.adults}
                onChange={(value) => onChange({ adults: value ?? 1 })}
                style={{ width: '100%' }}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item label="Trẻ em" htmlFor="children">
              <InputNumber
                id="children"
                min={0}
                max={20}
                precision={0}
                value={guests.children}
                onChange={(value) => onChange({ children: value ?? 0 })}
                style={{ width: '100%' }}
              />
            </Form.Item>
          </Col>
        </Row>
      </Form>

      {capacityError && <Alert type="error" message={capacityError} style={{ marginBottom: 12 }} />}

      {hasDates && (
        <Alert
          type={isSoldOut ? 'error' : 'success'}
          message={
            isSoldOut
              ? 'Hết phòng trong khoảng ngày này'
              : `Còn ${roomType.availableRooms ?? '...'} phòng trống`
          }
        />
      )}

      {/* quote: báo giá do backend tính, chỉ có khi đã chọn ngày */}
      {hasDates && !isSoldOut && roomType.quote && (
        <PriceSummary price={roomType.quote} pricePerNight={roomType.pricePerNight} />
      )}

      <Button
        type="primary"
        size="large"
        block
        style={{ marginTop: 12 }}
        loading={isLoading}
        disabled={!hasDates || isSoldOut || Boolean(capacityError)}
        onClick={goToBooking}
      >
        {hasDates ? 'Đặt phòng' : 'Chọn ngày để đặt phòng'}
      </Button>
    </aside>
  );
};

const RoomDetailPage = () => {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const stay = {
    checkIn: searchParams.get('checkIn') ?? undefined,
    checkOut: searchParams.get('checkOut') ?? undefined,
  };
  const guests = {
    adults: Number(searchParams.get('adults')) || 1,
    children: Number(searchParams.get('children')) || 0,
  };

  // Đổi ngày => URL đổi => tự gọi lại API để biết còn phòng không
  const { data: roomType, error, isLoading } = useApi(getRoomTypeApi, { id, ...stay });

  const updateStay = (changes) =>
    setSearchParams(toQueryString({ ...stay, ...guests, ...changes }), { replace: true });

  if (error) {
    return (
      <div className="container page stack">
        <ErrorBox error={error} />
        {/* Link cũ có ngày đã qua: bỏ ngày đi là xem lại được */}
        {error.status === 400 && stay.checkIn && (
          <Button onClick={() => setSearchParams({}, { replace: true })}>Chọn lại ngày</Button>
        )}
      </div>
    );
  }
  if (!roomType) return <Spin className="page-spin" size="large" />;

  return (
    <div className="container page">
      <h1 className="page-title">{roomType.name}</h1>
      <div className="split box-right">
        <div className="stack">
          <Image.PreviewGroup>
            <div className="gallery">
              {(roomType.images.length > 0 ? roomType.images : [{ id: 0, url: '' }]).map(
                (image) => (
                  <Image
                    key={image.id}
                    src={image.url || '/room-placeholder.svg'}
                    fallback="/room-placeholder.svg"
                    alt={roomType.name}
                    width="100%"
                  />
                ),
              )}
            </div>
          </Image.PreviewGroup>

          <section className="panel">
            <RoomSpecs roomType={roomType} />
            {roomType.description && (
              <p style={{ margin: '16px 0 0', whiteSpace: 'pre-line' }}>{roomType.description}</p>
            )}
          </section>

          {roomType.amenities.length > 0 && (
            <section className="panel">
              <h2 style={{ fontSize: 18 }}>Tiện nghi</h2>
              <Row gutter={[16, 10]}>
                {roomType.amenities.map((amenity) => (
                  <Col xs={24} sm={12} key={amenity.id}>
                    <CheckOutlined style={{ marginRight: 8, color: 'var(--brand)' }} />
                    {amenity.name}
                  </Col>
                ))}
              </Row>
            </section>
          )}
        </div>

        <BookingBox
          roomType={roomType}
          stay={stay}
          guests={guests}
          isLoading={isLoading}
          onChange={updateStay}
        />
      </div>
    </div>
  );
};

export default RoomDetailPage;
