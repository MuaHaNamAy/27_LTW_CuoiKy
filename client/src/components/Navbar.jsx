import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { ROLE_LABELS } from '../utils/labels.js';

const navClass = ({ isActive }) => (isActive ? 'nav-link active' : 'nav-link');

const Navbar = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const isStaff = user && ['lecturer', 'admin'].includes(user.role);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="header">
      <nav className="nav" aria-label="Điều hướng chính">
        <NavLink to="/" end className={navClass}>
          Trang chủ
        </NavLink>
        {isStaff && (
          <NavLink to="/questions" className={navClass}>
            Ngân hàng câu hỏi
          </NavLink>
        )}
        {user?.role === 'lecturer' && (
          <NavLink to="/exams" className={navClass}>
            Đề thi
          </NavLink>
        )}
        {user?.role === 'student' && (
          <NavLink to="/open-exams" className={navClass}>
            Kỳ thi đang mở
          </NavLink>
        )}
        {user?.role === 'student' && (
          <NavLink to="/attempts" className={navClass}>
            Lịch sử thi
          </NavLink>
        )}
        {user?.role === 'admin' && (
          <NavLink to="/admin/subjects" className={navClass}>
            Môn học
          </NavLink>
        )}
        {user?.role === 'admin' && (
          <NavLink to="/admin/users" className={navClass}>
            Tài khoản
          </NavLink>
        )}

        <span className="spacer" />

        <button type="button" onClick={toggleTheme}>
          {theme === 'light' ? 'Giao diện tối' : 'Giao diện sáng'}
        </button>
        {user ? (
          <>
            <span>
              {user.name} ({ROLE_LABELS[user.role]})
            </span>
            <button type="button" onClick={handleLogout}>
              Đăng xuất
            </button>
          </>
        ) : (
          <>
            <NavLink to="/login" className={navClass}>
              Đăng nhập
            </NavLink>
            <NavLink to="/register" className={navClass}>
              Đăng ký
            </NavLink>
          </>
        )}
      </nav>
    </header>
  );
};

export default Navbar;