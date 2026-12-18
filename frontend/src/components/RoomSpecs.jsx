import { ExpandOutlined, HomeOutlined, TeamOutlined } from '@ant-design/icons';
import { formatCapacity } from '../utils/format';

// Dòng thông số: số khách, loại giường, diện tích
const RoomSpecs = ({ roomType }) => (
  <div className="specs">
    <span>
      <TeamOutlined />
      Tối đa {formatCapacity(roomType)}
    </span>
    {roomType.bedType && (
      <span>
        <HomeOutlined />
        {roomType.bedType}
      </span>
    )}
    {roomType.areaM2 && (
      <span>
        <ExpandOutlined />
        {roomType.areaM2} m²
      </span>
    )}
  </div>
);

export default RoomSpecs;
