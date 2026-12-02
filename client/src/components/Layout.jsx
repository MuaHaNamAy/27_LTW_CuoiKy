import { Outlet } from 'react-router-dom';
import Navbar from './Navbar.jsx';

const Layout = () => (
  <>
    <Navbar />
    <main className="container">
      <Outlet />
    </main>
    <footer className="footer">Bài tập nhóm Lập trình Web - Thi trắc nghiệm trực tuyến</footer>
  </>
);

export default Layout;