import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { ROLE_LABELS } from '../utils/labels.js';

const HomePage = () => {
  const { user } = useAuth();

  if (!user) {
    return (
      <section>
        <h1>Thi trắc nghiệm trực tuyến</h1>
        <p>
          Vui lòng <Link to="/login">đăng nhập</Link> hoặc <Link to="/register">đăng ký</Link> tài khoản thí
          sinh để bắt đầu.
  ;      </p>
      </section>
    );
  }

  return (
    <section>
      <h1>Xin chào, {user.name}</h1>
      <p>Bạn đang đăng nhập với vai trò {ROLE_LABELS[user.role]}.</p>
      {user.role === 'student' && <Link to="/attempts">Xem lịch sử thi</Link>}
      {user.role !== 'student' && <Link to="/questions">Quản lý ngân hàng câu hỏi</Link>}
    </section>
  );
};

export default HomePage