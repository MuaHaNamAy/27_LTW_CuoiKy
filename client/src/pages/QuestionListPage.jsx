import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/api.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import FormField from '../components/FormField.jsx';
import Loading from '../components/Loading.jsx';
import Pagination from '../components/Pagination.jsx';
import SearchBox from '../components/SearchBox.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import QuestionTable from '../features/questions/QuestionTable.jsx';
import { useDebounce } from '../hooks/useDebounce.js';
import { useFetch } from '../hooks/useFetch.js';
import { DIFFICULTY_OPTIONS } from '../utils/labels.js';
import { toList } from '../utils/list.js';

const PAGE_SIZE = 10;

const QuestionListPage = () => {
  const { token } = useAuth();
  const [search, setSearch] = useState('');
  const [subject, setSubject] = useState('');
  const [difficulties, setDifficulties] = useState([]);
  const [page, setPage] = useState(1);
  const [actionError, setActionError] = useState(null);
  const debouncedSearch = useDebounce(search, 400); // chỉ gọi API khi ngừng gõ 400ms

  const url = useMemo(() => {
    const params = new URLSearchParams({ page, limit: PAGE_SIZE });
    if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());
    if (subject) params.set('subject', subject);
    if (difficulties.length > 0) params.set('difficulty', difficulties.join(','));
    return `/api/questions?${params}`;
  }, [page, debouncedSearch, subject, difficulties]);

  const { data, loading, error, refetch } = useFetch(url);
  const { data: subjectData } = useFetch('/api/subjects');
  const subjects = toList(subjectData);

  const handleSearch = (value) => {
    setSearch(value);
    setPage(1);
  };

  const handleSubject = (event) => {
    setSubject(event.target.value);
    setPage(1);
  };

  const toggleDifficulty = (value) => {
    setDifficulties((prev) => (prev.includes(value) ? prev.filter((d) => d !== value) : [...prev, value]));
    setPage(1);
  };

  const handleDelete = async (question) => {
    if (!window.confirm(`Xóa câu hỏi "${question.content.slice(0, 60)}"?`)) return;
    setActionError(null);
    try {
      await apiRequest(`/api/questions/${question._id}`, { method: 'DELETE', token });
      if (data.items.length === 1 && page > 1) setPage(page - 1);
      else refetch();
    } catch (err) {
      setActionError(err);
    }
  };

  return (
    <section>
      <div className="page-head">
        <h1>Ngân hàng câu hỏi</h1>
        <div className="actions">
          <Link className="btn" to="/questions/new">
            Thêm câu hỏi
          </Link>
          <Link className="btn" to="/questions/import">
            Nhập từ CSV
          </Link>
        </div>
      </div>

      <div className="filters">
        <SearchBox value={search} onChange={handleSearch} placeholder="Tìm theo nội dung câu hỏi" />
        <FormField as="select" label="Môn học" name="subject" value={subject} onChange={handleSubject}>
          <option value="">Tất cả các môn</option>
          {subjects.map((item) => (
            <option key={item._id} value={item._id}>
              {item.name}
            </option>
          ))}
        </FormField>
        <fieldset>
          <legend>Độ khó</legend>
          {DIFFICULTY_OPTIONS.map(([value, label]) => (
            <label key={value} className="inline">
              <input
                type="checkbox"
                checked={difficulties.includes(value)}
                onChange={() => toggleDifficulty(value)}
              />
              {label}
            </label>
          ))}
        </fieldset>
      </div>

      <ErrorMessage error={error ?? actionError} />
      {loading && <Loading />}
      {data && <QuestionTable questions={data.items} onDelete={handleDelete} />}
      {data && <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />}
    </section>
  );
};

export default QuestionListPage;