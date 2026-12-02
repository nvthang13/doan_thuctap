import { Button, Result } from 'antd';
import { Link } from 'react-router-dom';

const NotFoundPage = () => (
  <Result
    status="404"
    title="Không tìm thấy trang"
    subTitle="Đường dẫn bị sai hoặc trang đã bị xóa."
    extra={
      <Link to="/">
        <Button type="primary">Về trang chủ</Button>
      </Link>
    }
  />
);

export default NotFoundPage;
