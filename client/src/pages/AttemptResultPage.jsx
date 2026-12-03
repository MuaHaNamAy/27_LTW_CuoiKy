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
    dispatch(fetchAttemptById(id));
  }, [id, dispatch]);

  if (loading && !currentAttempt) return <Loading />;
  if (error) return <ErrorMessage message={error} />;
  if (!currentAttempt) return null;

  const questions = currentAttempt.questions || [];

  return (
    <div style={{ maxWidth: '900px', margin: '28px auto', padding: '0 16px' }}>
      {/* Tổng quan điểm số */}
      <div
        className="card"
        style={{
          padding: '24px',
          borderRadius: '12px',
          border: '1px solid #e5e7eb',
          marginBottom: '24px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div>
            <h2 style={{ margin: 0 }}>
              Kết quả: {currentAttempt.exam?.title || 'Bài thi'}
            </h2>
            <p style={{ color: '#6b7280', marginTop: '6px' }}>
              Nộp lúc:{' '}
              {currentAttempt.submittedAt
                ? new Date(currentAttempt.submittedAt).toLocaleString('vi-VN')
                : 'N/A'}{' '}
              {currentAttempt.autoSubmitted ? '(Tự động nộp khi hết giờ)' : ''}
            </p>
          </div>

          <div
            style={{
              padding: '14px 24px',
              borderRadius: '10px',
              backgroundColor: '#eff6ff',
              border: '1px solid #93c5fd',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: '0.85rem', color: '#1d4ed8', fontWeight: 600 }}>
              ĐIỂM SỐ (THANG 10)
            </div>
            <div style={{ fontSize: '2rem', fontWeight: 800, color: '#1e40af' }}>
              {currentAttempt.scoreOnTen ?? 0}
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: '12px',
            marginTop: '20px',
            paddingTop: '16px',
            borderTop: '1px solid #e5e7eb',
          }}
        >
          <div>
            <strong>Số câu đúng:</strong> {currentAttempt.correctCount}/
            {currentAttempt.totalQuestions}
          </div>
          <div>
            <strong>Tổng điểm câu:</strong> {currentAttempt.score}/
            {currentAttempt.maxScore}
          </div>
          <div>
            <strong>Số lần rời tab:</strong> {currentAttempt.tabSwitchCount || 0}
          </div>
        </div>

        <div style={{ marginTop: '20px', display: 'flex', gap: '12px' }}>
          <Link to="/join-exam" className="btn btn-primary">
            Nhập mã đề khác
          </Link>
          <Link to="/attempts" className="btn btn-secondary">
            Lịch sử thi
          </Link>
        </div>
      </div>

      {/* Chi tiết từng câu hỏi */}
      <h3 style={{ marginBottom: '14px' }}>Chi tiết bài làm</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {questions.map((q) => (
          <div
            key={q.questionId}
            className="card"
            style={{
              padding: '18px',
              borderRadius: '10px',
              border: `1px solid ${q.isCorrect ? '#86efac' : '#fca5a5'}`,
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginBottom: '8px',
                fontWeight: 700,
              }}
            >
              <span>Câu {q.index}</span>
              <span style={{ color: q.isCorrect ? '#16a34a' : '#dc2626' }}>
                {q.isCorrect ? `+${q.pointsEarned} điểm (Đúng)` : '0 điểm (Sai)'}
              </span>
            </div>

            <p style={{ marginBottom: '12px', lineHeight: 1.5 }}>{q.content}</p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {(q.options || []).map((opt, idx) => {
                const isSelected = q.selectedOptionId === opt.optionId;
                const isCorrect = opt.isCorrect;

                let bg = 'transparent';
                let border = '#e5e7eb';
                if (isCorrect) {
                  bg = '#dcfce7';
                  border = '#22c55e';
                } else if (isSelected && !isCorrect) {
                  bg = '#fee2e2';
                  border = '#ef4444';
                }

                return (
                  <div
                    key={opt.optionId}
                    style={{
                      padding: '10px 14px',
                      borderRadius: '8px',
                      border: `1px solid ${border}`,
                      backgroundColor: bg,
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: '10px',
                    }}
                  >
                    <span>
                      <strong>{OPTION_LABELS[idx] || idx + 1}.</strong> {opt.text}
                    </span>
                    <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>
                      {isCorrect ? 'Đáp án đúng' : isSelected ? 'Bạn đã chọn' : ''}
                    </span>
                  </div>
                );
              })}
            </div>

            {q.explanation && (
              <div
                style={{
                  marginTop: '12px',
                  padding: '10px 12px',
                  borderRadius: '6px',
                  backgroundColor: '#f8fafc',
                  fontSize: '0.92rem',
                }}
              >
                <strong>Giải thích:</strong> {q.explanation}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}