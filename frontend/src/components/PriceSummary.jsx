import { formatPrice } from '../utils/format';

// Bảng tiền dùng chung cho trang xem phòng, trang đặt phòng và "Đơn của tôi".
// price là báo giá (quote) hoặc một đơn đã đặt: backend đặt tên các trường tiền giống hệt nhau.
// Mọi con số do backend tính, ở đây chỉ hiện ra chứ không nhân chia gì thêm.
const PriceSummary = ({ price, pricePerNight }) => (
  <dl className="price-summary">
    <div>
      <dt>
        {formatPrice(pricePerNight)} x {price.nights} đêm
      </dt>
      <dd>{formatPrice(price.subtotal)}</dd>
    </div>
    {price.discountAmount > 0 && (
      <div>
        <dt>{price.promotionName}</dt>
        <dd className="discount">-{formatPrice(price.discountAmount)}</dd>
      </div>
    )}
    <div className="price-summary-total">
      <dt>Tổng cộng</dt>
      <dd className="price">{formatPrice(price.totalPrice)}</dd>
    </div>
    {price.depositAmount > 0 && (
      <div>
        {/* Báo giá có kèm %, đơn đã đặt thì chỉ có số tiền đã chốt */}
        <dt>Đặt cọc {price.depositPercent && `${price.depositPercent}%`}</dt>
        <dd>{formatPrice(price.depositAmount)}</dd>
      </div>
    )}
    {price.remainingAmount > 0 && (
      <div>
        <dt>Còn lại, trả tại quầy</dt>
        <dd>{formatPrice(price.remainingAmount)}</dd>
      </div>
    )}
  </dl>
);

export default PriceSummary;
