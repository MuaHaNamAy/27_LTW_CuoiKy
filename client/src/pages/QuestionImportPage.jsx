import { useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/api.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import ImportResult from '../features/questions/ImportResult.jsx';

const QuestionImportPage = () => {
  const { token } = useAuth();
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleFileChange = (event) => {
    setFile(event.target.files[0] ?? null);
    setResult(null);
    setError(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!file || !file.name.toLowerCase().endsWith('.csv')) {
      setError({ message: 'Vui lòng chọn một file có đuôi .csv' });
      return;
    }

    setSubmitting(true);
    setError(null);
    setResult(null);
    try {
      const csv = await file.text();
      setResult(await apiRequest('/api/questions/import', { method: 'POST', body: { csv }, token }));
    } catch (err) {
      setError(err);
      if (err.details?.failed) setResult({ created: 0, failed: err.details.failed });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="narrow">
      <h1>Nhập câu hỏi từ file CSV</h1>
      <p>
        Các cột: <code>content, subject, difficulty, optionA ... optionF, correct</code>. Cột <code>subject</code> là
        mã môn (vd: LTW), <code>difficulty</code> là easy / medium / hard, <code>correct</code> ghi chữ cái đáp án
        đúng (vd: <code>A</code> hoặc <code>A|C</code>).
      </p>
      <p>
        <a href="/sample-questions.csv" download>
          Tải file CSV mẫu
        </a>
      </p>

      <form onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="csv-file">Chọn file CSV</label>
          <input id="csv-file" type="file" accept=".csv,text/csv" onChange={handleFileChange} />
        </div>
        <ErrorMessage error={error} />
        <div className="actions">
          <button type="submit" disabled={submitting}>
            {submitting ? 'Đang nhập...' : 'Nhập câu hỏi'}
          </button>
          <Link to="/questions">Quay lại danh sách</Link>
        </div>
      </form>

      {result && <ImportResult result={result} />}
    </section>
  );
};

export default QuestionImportPage;