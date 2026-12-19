import { createBrowserRouter } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout';
import ClientLayout from '../components/ClientLayout';
import AmenityManagePage from '../pages/admin/AmenityManagePage';
import BookedRoomsPage from '../pages/admin/BookedRoomsPage';
import BookingManagePage from '../pages/admin/BookingManagePage';
import DashboardPage from '../pages/admin/DashboardPage';
import PromotionManagePage from '../pages/admin/PromotionManagePage';
import RoomManagePage from '../pages/admin/RoomManagePage';
import RoomTypeManagePage from '../pages/admin/RoomTypeManagePage';
import BookingPage from '../pages/client/BookingPage';
import HomePage from '../pages/client/HomePage';
import LoginPage from '../pages/client/LoginPage';
import MyBookingsPage from '../pages/client/MyBookingsPage';
import NotFoundPage from '../pages/client/NotFoundPage';
import PaymentPage from '../pages/client/PaymentPage';
import RegisterPage from '../pages/client/RegisterPage';
import RoomDetailPage from '../pages/client/RoomDetailPage';
import RoomListPage from '../pages/client/RoomListPage';
import AdminRoute from './AdminRoute';
import PrivateRoute from './PrivateRoute';

// Route lồng nhau: layout và lớp bảo vệ ở ngoài, trang con hiện vào chỗ <Outlet />
const router = createBrowserRouter([
  {
    path: '/',
    element: <ClientLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'rooms', element: <RoomListPage /> },
      { path: 'rooms/:id', element: <RoomDetailPage /> },
      { path: 'login', element: <LoginPage /> },
      { path: 'register', element: <RegisterPage /> },
      {
        element: <PrivateRoute />,
        children: [
          { path: 'booking', element: <BookingPage /> },
          { path: 'bookings/:id/payment', element: <PaymentPage /> },
          { path: 'my-bookings', element: <MyBookingsPage /> },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    path: '/admin',
    element: <PrivateRoute />,
    children: [
      {
        element: <AdminRoute />,
        children: [
          {
            element: <AdminLayout />,
            children: [
              { index: true, element: <DashboardPage /> },
              { path: 'bookings', element: <BookingManagePage /> },
              { path: 'booked-rooms', element: <BookedRoomsPage /> },
              { path: 'promotions', element: <PromotionManagePage /> },
              { path: 'room-types', element: <RoomTypeManagePage /> },
              { path: 'rooms', element: <RoomManagePage /> },
              { path: 'amenities', element: <AmenityManagePage /> },
            ],
          },
        ],
      },
    ],
  },
]);

export default router;
