import { useState } from 'react';
import { Alert, Button, Form, Input } from 'antd';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const LoginPage = () => {
  const { user, login } = useAuth();
  const location = useLocation();
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Vừa đăng nhập xong (hoặc đã đăng nhập mà gõ /login): về trang định vào lúc trước,
  // không có thì admin về trang quản trị, khách về trang chủ.
  if (user) {
    const home = user.role === 'ADMIN' ? '/admin' : '/';
    return <Navigate to={location.state?.from ?? home} replace />;
  }

  const handleSubmit = async (values) => {
    setIsSubmitting(true);
    setError(null);
    try {
      await login(values); // thành công thì user đổi, đoạn if phía trên tự chuyển trang
    } catch (err) {
      setError(err);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="container page">
      <div className="panel auth-card">
        <h1 className="page-title">Đăng nhập</h1>
        {error && (
          <Alert type="error" showIcon message={error.message} style={{ marginBottom: 16 }} />
        )}
        <Form layout="vertical" requiredMark={false} onFinish={handleSubmit}>
          <Form.Item
            name="email"
            label="Email"
            rules={[
              { required: true, message: 'Vui lòng nhập email' },
              { type: 'email', message: 'Email không hợp lệ' },
            ]}
          >
            <Input size="large" autoComplete="email" />
          </Form.Item>
          <Form.Item
            name="password"
            label="Mật khẩu"
            rules={[{ required: true, message: 'Vui lòng nhập mật khẩu' }]}
          >
            <Input.Password size="large" autoComplete="current-password" />
          </Form.Item>
          <Button type="primary" size="large" htmlType="submit" block loading={isSubmitting}>
            Đăng nhập
          </Button>
        </Form>
        <p style={{ margin: '20px 0 0' }}>
          Chưa có tài khoản?{' '}
          <Link to="/register" state={location.state}>
            Đăng ký
          </Link>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
