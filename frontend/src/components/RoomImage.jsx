const PLACEHOLDER = '/room-placeholder.svg';

// Ảnh phòng nhập bằng link ngoài nên có thể hỏng hoặc chưa có, khi đó hiện ảnh thay thế
const RoomImage = ({ src, alt, className }) => (
  <img
    className={className}
    src={src || PLACEHOLDER}
    alt={alt}
    loading="lazy"
    onError={(event) => {
      event.currentTarget.onerror = null; // tránh lặp vô hạn nếu ảnh thay thế cũng lỗi
      event.currentTarget.src = PLACEHOLDER;
    }}
  />
);

export default RoomImage;
