import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { startAttempt } from '../store/attemptSlice';
import ErrorMessage from '../components/ErrorMessage';

export default function JoinExamPage() {
  const [code, setCode] = useState('');
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error } = useSelector((state) => state.attempt);

  const handleJoin = async (e) => {
    e.preventDefault();
    if (!code.trim()) return;

    const action = await dispatch(startAttempt({ code: code.trim() }));
    if (startAttempt.fulfilled.match(action)) {
      const attempt = action.payload;
      if (attempt.status === 'submitted') {
        navigate(`/attempts/${attempt._id}/result`);
      } else {
        navigate(`/attempts/${attempt._id}/take`);
      }
    }
  };

  return (
    <div style={{ maxWidth: '480px', margin: '40px auto', padding: '0 16px' }}>
      <div
        className="card"
        style={{
          padding: '28px',
          borderRadius: '12px',
          border: '1px solid #e5e7eb',
        }}
      >
        <h2 style={{ marginTop: 0, marginBottom: '8px' }}>Vào thi bằng mã đề</h2>
        <p style={{ color: '#6b7280', marginBottom: '20px' }}>
          Nhập mã đề thi do giảng viên cung cấp để bắt đầu làm bài.
        </p>

        {error && <ErrorMessage message={error} />}

        <form onSubmit={handleJoin}>
          <div style={{ marginBottom: '16px' }}>
            <label
              htmlFor="examCode"
              style={{ display: 'block', fontWeight: 600, marginBottom: '6px' }}
            >
              Mã đề thi
            </label>
            <input
              id="examCode"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Ví dụ: LTW2026"
              required
              style={{
                width: '100%',
                padding: '10px 14px',
                borderRadius: '8px',
                border: '1px solid #d1d5db',
                fontSize: '1.05rem',
                letterSpacing: '1px',
                textTransform: 'uppercase',
              }}
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading || !code.trim()}
            style={{ width: '100%', padding: '10px' }}
          >
            {loading ? 'Đang chuẩn bị đề thi...' : 'Bắt đầu làm bài'}
          </button>
        </form>
      </div>
    </div>
  );
}