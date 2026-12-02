import { useState } from 'react';
import { App, Button, Form, Input } from 'antd';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { showFormErrors } from '../../utils/formErrors';

const RegisterPage = () => {
  const { user, register } = useAuth();
  const { message } = App.useApp();
  const location = useLocation();
  const [form] = Form.useForm();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Đăng ký xong backend trả token luôn nên coi như đã đăng nhập
  if (user) return <Navigate to={location.state?.from ?? '/'} replace />;

  const handleSubmit = async ({ fullName, email, phone, password }) => {
    setIsSubmitting(true);
    try {
      // Ô điện thoại để trống là "" => gửi undefined để backend hiểu là không nhập
      await register({ fullName, email, password, phone: phone || undefined });
      message.success('Đăng ký thành công');
    } catch (error) {
      showFormErrors(form, error);
      message.error(error.message);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="container page">
      <div className="panel auth-card">
        <h1 className="page-title">Đăng ký</h1>
        <Form form={form} layout="vertical" requiredMark="optional" onFinish={handleSubmit}>
          <Form.Item
            name="fullName"
            label="Họ tên"
            rules={[
              { required: true, whitespace: true, message: 'Vui lòng nhập họ tên' },
              { min: 2, message: 'Họ tên phải có ít nhất 2 ký tự' },
            ]}
          >
            <Input size="large" autoComplete="name" />
          </Form.Item>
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
            name="phone"
            label="Số điện thoại"
            rules={[{ pattern: /^0\d{9}$/, message: 'Gồm 10 chữ số và bắt đầu bằng 0' }]}
          >
            <Input size="large" autoComplete="tel" />
          </Form.Item>
          <Form.Item
            name="password"
            label="Mật khẩu"
            rules={[
              { required: true, message: 'Vui lòng nhập mật khẩu' },
              { min: 6, message: 'Mật khẩu phải có ít nhất 6 ký tự' },
            ]}
          >
            <Input.Password size="large" autoComplete="new-password" />
          </Form.Item>
          <Form.Item
            name="confirmPassword"
            label="Nhập lại mật khẩu"
            dependencies={['password']}
            rules={[
              { required: true, message: 'Vui lòng nhập lại mật khẩu' },
              ({ getFieldValue }) => ({
                validator: (_, value) =>
                  !value || value === getFieldValue('password')
                    ? Promise.resolve()
                    : Promise.reject(new Error('Mật khẩu nhập lại không khớp')),
              }),
            ]}
          >
            <Input.Password size="large" autoComplete="new-password" />
          </Form.Item>
          <Button type="primary" size="large" htmlType="submit" block loading={isSubmitting}>
            Đăng ký
          </Button>
        </Form>
        <p style={{ margin: '20px 0 0' }}>
          Đã có tài khoản?{' '}
          <Link to="/login" state={location.state}>
            Đăng nhập
          </Link>
        </p>
      </div>
    </div>
  );
};

export default RegisterPage;
