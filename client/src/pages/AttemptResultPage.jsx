import { useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { fetchAttemptById } from '../store/attemptSlice';
import Loading from '../components/Loading';
import ErrorMessage from '../components/ErrorMessage';

const OPTION_LABELS = ['A', 'B', 'C', 'D', 'E', 'F'];

export default function AttemptResultPage() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const { currentAttempt, loading, error } = useSelector((state) => state.attempt);

  useEffect(() => {
    if (id && (!currentAttempt || currentAttempt._id !== id)) {
      dispatch(fetchAttemptById(id));
    }
  }, [id, currentAttempt, dispatch]);

  if (loading && !currentAttempt) return <Loading />;
  if (error && !currentAttempt) return <ErrorMessage message={error} />;
  if (!currentAttempt) return null;

  const questions = currentAttempt.questions || [];

  return (
    <div style={{ maxWidth: '900px', margin: '24px auto', padding: '0 16px' }}>
      <div
        className="card"
        style={{
          padding: '20px',
          marginBottom: '20px',
          borderRadius: '10px',
          border: '1px solid #e5e7eb',
        }}
      >
        <h2 style={{ marginTop: 0, marginBottom: '8px' }}>
          Kết quả: {currentAttempt.exam?.title || 'Bài thi trắc nghiệm'}
        </h2>
        <p style={{ color: '#6b7280', marginTop: 0 }}>
          Mã đề: <strong>{currentAttempt.exam?.code || 'N/A'}</strong>
          {currentAttempt.autoSubmitted && ' • Hệ thống tự động nộp khi hết giờ'}
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: '12px',
            marginTop: '16px',
          }}
        >
          <div style={{ padding: '12px', borderRadius: '8px', backgroundColor: '#eff6ff', color: '#1e3a8a' }}>
            <div style={{ fontSize: '13px' }}>Điểm số (thang 10)</div>
            <div style={{ fontSize: '24px', fontWeight: 700 }}>{currentAttempt.score ?? 0}</div>
          </div>

          <div style={{ padding: '12px', borderRadius: '8px', backgroundColor: '#f0fdf4', color: '#14532d' }}>
            <div style={{ fontSize: '13px' }}>Số câu đúng</div>
            <div style={{ fontSize: '24px', fontWeight: 700 }}>
              {currentAttempt.correctCount ?? 0}/{currentAttempt.totalQuestions ?? questions.length}
            </div>
          </div>

          <div style={{ padding: '12px', borderRadius: '8px', backgroundColor: '#fef2f2', color: '#7f1d1d' }}>
            <div style={{ fontSize: '13px' }}>Số lần rời tab</div>
            <div style={{ fontSize: '24px', fontWeight: 700 }}>{currentAttempt.tabSwitchCount ?? 0}</div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
          <Link to="/attempts" className="btn btn-secondary">
            Lịch sử thi
          </Link>
          <Link to="/open-exams" className="btn btn-primary">
            Danh sách kỳ thi
          </Link>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {questions.map((q) => {
          const selectedIds = q.selectedOptionIds || [];
          return (
            <div
              key={q.questionId}
              className="card"
              style={{
                padding: '18px',
                borderRadius: '10px',
                border: q.isCorrect ? '1px solid #86efac' : '1px solid #fca5a5',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '8px',
                }}
              >
                <strong>
                  Câu {q.index} ({q.type === 'multiple' ? 'Nhiều đáp án' : 'Một đáp án'})
                </strong>
                <span
                  style={{
                    fontWeight: 700,
                    color: q.isCorrect ? '#15803d' : '#b91c1c',
                  }}
                >
                  {q.isCorrect ? '✓ Đúng' : selectedIds.length === 0 ? 'Chưa trả lời' : '✗ Sai'}
                </span>
              </div>

              <p style={{ marginTop: 0, marginBottom: '12px', whiteSpace: 'pre-line' }}>
                {q.content}
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {(q.options || []).map((opt, idx) => {
                  const isSelected = selectedIds.includes(opt.optionId);
                  let bg = '#ffffff';
                  let border = '1px solid #e5e7eb';

                  if (opt.isCorrect) {
                    bg = '#dcfce7';
                    border = '1px solid #22c55e';
                  } else if (isSelected && !opt.isCorrect) {
                    bg = '#fee2e2';
                    border = '1px solid #ef4444';
                  }

                  return (
                    <div
                      key={opt.optionId}
                      style={{
                        padding: '10px 12px',
                        borderRadius: '6px',
                        backgroundColor: bg,
                        border,
                        color: '#111827',
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: '8px',
                      }}
                    >
                      <span>
                        <strong>{OPTION_LABELS[idx] || idx + 1}.</strong> {opt.text}
                      </span>
                      <span style={{ fontSize: '12px', fontWeight: 600 }}>
                        {opt.isCorrect && 'Đáp án đúng'}
                        {opt.isCorrect && isSelected && ' • '}
                        {isSelected && 'Bạn chọn'}
                      </span>
                    </div>
                  );
                })}
              </div>

              {q.explanation && (
                <div
                  style={{
                    marginTop: '10px',
                    padding: '10px 12px',
                    borderRadius: '6px',
                    backgroundColor: '#f8fafc',
                    color: '#334155',
                    fontSize: '14px',
                  }}
                >
                  <strong>Giải thích:</strong> {q.explanation}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}