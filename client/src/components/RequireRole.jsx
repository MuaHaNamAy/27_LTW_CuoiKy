import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Loading from './Loading.jsx';

// Route bảo vệ: chưa đăng nhập -> /login, sai vai trò -> về trang chủ.
// (Server vẫn kiểm tra quyền bằng middleware, đây chỉ là lớp chặn ở giao diện)
const RequireRole = ({ roles }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return <Outlet />;
};

export default RequireRole;
