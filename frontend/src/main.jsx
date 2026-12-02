import React from 'react';
import ReactDOM from 'react-dom/client';
import { App as AntdApp, ConfigProvider } from 'antd';
import viVN from 'antd/locale/vi_VN';
import dayjs from 'dayjs';
import 'dayjs/locale/vi';
import { RouterProvider } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import router from './routes/router';
import './index.css';

dayjs.locale('vi'); // tên tháng, thứ trong lịch hiện tiếng Việt

// Đổi màu và font của antd ở MỘT chỗ, mọi component tự theo
const theme = {
  token: {
    colorPrimary: '#14506b',
    colorLink: '#14506b',
    colorText: '#1c2b33',
    colorBgLayout: '#f3f6f7',
    borderRadius: 8,
    fontFamily: "'Be Vietnam Pro', system-ui, sans-serif",
  },
};

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ConfigProvider locale={viVN} theme={theme}>
      {/* AntdApp để dùng được App.useApp() (message thông báo) ở mọi trang */}
      <AntdApp>
        <AuthProvider>
          <RouterProvider router={router} />
        </AuthProvider>
      </AntdApp>
    </ConfigProvider>
  </React.StrictMode>,
);
