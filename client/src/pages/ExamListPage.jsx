import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/api.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import FormField from '../components/FormField.jsx';
import Loading from '../components/Loading.jsx';
import Pagination from '../components/Pagination.jsx';
import SearchBox from '../components/SearchBox.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useDebounce } from '../hooks/useDebounce.js';
import { useFetch } from '../hooks/useFetch.js';
import { EXAM_STATUS_LABELS, EXAM_STATUS_OPTIONS } from '../utils/labels.js';

const PAGE_SIZE = 10;
const formatDate = (value) => new Date(value).toLocaleString('vi-VN');

const ExamListPage = () => {
  const { token } = useAuth();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [actionError, setActionError] = useState(null);
  const debouncedSearch = useDebounce(search, 400); // chỉ gọi API khi ngừng gõ 400ms

  // Ghép đường dẫn API từ các bộ lọc, ví dụ /api/exams?page=1&limit=10&status=open
  const url = useMemo(() => {
    const params = new URLSearchParams({ page, limit: PAGE_SIZE });
    if (debouncedSearch.trim()) params.set('q', debouncedSearch.trim());
    if (status) params.set('status', status);
    return `/api/exams?${params}`;
  }, [page, debouncedSearch, status]);

  const { data, loading, error, refetch } = useFetch(url);

  const handleSearch = (value) => {
    setSearch(value);
    setPage(1); // đổi bộ lọc thì quay về trang 1
  };

  const handleStatus = (event) => {
    setStatus(event.target.value);
    setPage(1);
  };

  const handleDelete = async (exam) => {
    if (!window.confirm(`Xóa đề "${exam.title}" (${exam.code})?`)) return;
    setActionError(null);
    try {
      await apiRequest(`/api/exams/${exam._id}`, { method: 'DELETE', token });
      if (data.items.length === 1 && page > 1) setPage(page - 1);
      else refetch();
    } catch (err) {
      setActionError(err); // ví dụ 409: đề đã có người làm thì không xóa được
    }
  };

  return (
    <section>
      <div className="page-head">
        <h1>Đề thi của tôi</h1>
        <div className="actions">
          <Link className="btn" to="/exams/new">
            Tạo đề thi
          </Link>
        </div>
      </div>

      <div className="filters">
        <SearchBox value={search} onChange={handleSearch} placeholder="Tìm theo tên hoặc mã đề" />
        <FormField as="select" label="Trạng thái" name="status" value={status} onChange={handleStatus}>
          <option value="">Tất cả</option>
          {EXAM_STATUS_OPTIONS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </FormField>
      </div>

      <ErrorMessage error={error ?? actionError} />
      {loading && <Loading />}

      {data && data.items.length === 0 && <p>Chưa có đề thi nào. Bấm "Tạo đề thi" để bắt đầu.</p>}

      {data && data.items.length > 0 && (
        <div className="table-wrap">
          <table>
            <caption className="sr-only">Danh sách đề thi</caption>
            <thead>
              <tr>
                <th scope="col">Mã đề</th>
                <th scope="col">Tên đề</th>
                <th scope="col">Môn</th>
                <th scope="col">Số câu</th>
                <th scope="col">Thời gian</th>
                <th scope="col">Mở / Đóng</th>
                <th scope="col">Trạng thái</th>
                <th scope="col">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((exam) => (
                <tr key={exam._id}>
                  <td>{exam.code}</td>
                  <td>{exam.title}</td>
                  <td>{exam.subject?.name}</td>
                  <td>{exam.questionCount}</td>
                  <td>{exam.durationMinutes} phút</td>
                  <td>
                    {formatDate(exam.openAt)}
                    <br />
                    {formatDate(exam.closeAt)}
                  </td>
                  <td>{EXAM_STATUS_LABELS[exam.status]}</td>
                  <td>
                    <div className="actions">
                      <Link className="btn" to={`/exams/${exam._id}/results`}>
                        Kết quả
                      </Link>
                      <Link className="btn" to={`/exams/${exam._id}/edit`}>
                        Sửa
                      </Link>
                      <button type="button" onClick={() => handleDelete(exam)}>
                        Xóa
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data && <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />}
    </section>
  );
};

export default ExamListPage;