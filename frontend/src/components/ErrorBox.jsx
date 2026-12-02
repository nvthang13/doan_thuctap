import { Alert, Button } from 'antd';

// Hiện khi tải dữ liệu thất bại, kèm chi tiết từng trường nếu backend có gửi
const ErrorBox = ({ error, onRetry }) => (
  <Alert
    type="error"
    showIcon
    message={error.message}
    description={error.errors.map((item) => item.message).join('. ') || undefined}
    action={
      onRetry && (
        <Button size="small" onClick={onRetry}>
          Thử lại
        </Button>
      )
    }
  />
);

export default ErrorBox;
