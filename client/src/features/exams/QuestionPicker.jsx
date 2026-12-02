import { useState } from 'react';
import ErrorMessage from '../../components/ErrorMessage.jsx';
import Loading from '../../components/Loading.jsx';
import Pagination from '../../components/Pagination.jsx';
import { useFetch } from '../../hooks/useFetch.js';
import { DIFFICULTY_LABELS } from '../../utils/labels.js';

// Chọn tay: tick vào từng câu hỏi trong ngân hàng của môn đã chọn
const QuestionPicker = ({ subject, selected, onChange, error }) => {
  const [page, setPage] = useState(1);
  const url = subject ? `/api/questions?subject=${subject}&page=${page}&limit=20` : null;
  const { data, loading, error: loadError } = useFetch(url);

  // Đã chọn thì bỏ chọn, chưa chọn thì thêm vào
  const toggle = (id) => {
    onChange(selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id]);
  };

  return (
    <fieldset>
      <legend>Chọn câu hỏi (đã chọn {selected.length} câu)</legend>
      {!subject && <p>Hãy chọn môn học trước.</p>}
      <ErrorMessage error={loadError} />
      {loading && <Loading />}
      {data && data.items.length === 0 && <p>Môn này chưa có câu hỏi nào trong ngân hàng của bạn.</p>}
      {data?.items.map((question) => (
        <div key={question._id}>
          <label className="inline">
            <input
              type="checkbox"
              checked={selected.includes(question._id)}
              onChange={() => toggle(question._id)}
            />
            {question.content} ({DIFFICULTY_LABELS[question.difficulty]})
          </label>
        </div>
      ))}
      {data && <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </fieldset>
  );
};

export default QuestionPicker;