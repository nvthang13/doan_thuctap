import { Tag } from 'antd';
import { Link } from 'react-router-dom';
import { formatPrice } from '../utils/format';
import RoomImage from './RoomImage';
import RoomSpecs from './RoomSpecs';

// stayQuery: chuỗi "checkIn=...&adults=..." để sang trang chi tiết vẫn giữ ngày và số khách đã chọn
const RoomTypeCard = ({ roomType, stayQuery = '', horizontal = false }) => {
  const { id, name, images, amenities, pricePerNight, availableRooms } = roomType;

  return (
    <Link
      to={{ pathname: `/rooms/${id}`, search: stayQuery }}
      className={`room-card ${horizontal ? 'horizontal' : ''}`}
    >
      <RoomImage className="room-card-image" src={images[0]?.url} alt={name} />
      <div className="room-card-body">
        <h3>{name}</h3>
        <RoomSpecs roomType={roomType} />
        {horizontal && (
          <div>
            {amenities.slice(0, 5).map((amenity) => (
              <Tag key={amenity.id}>{amenity.name}</Tag>
            ))}
          </div>
        )}
        <div className="room-card-footer">
          <span>
            <span className="price">{formatPrice(pricePerNight)}</span>
            <span className="muted"> / đêm</span>
          </span>
          {/* Chỉ có khi khách đã chọn ngày */}
          {availableRooms !== undefined && <Tag color="green">Còn {availableRooms} phòng</Tag>}
        </div>
      </div>
    </Link>
  );
};

export default RoomTypeCard;
