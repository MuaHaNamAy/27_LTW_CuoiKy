import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  startAttempt,
  fetchAttemptById,
  setCurrentIndex,
  selectOption,
  toggleFlagQuestion,
  incrementTabSwitch,
  submitAttempt,
} from '../store/attemptSlice';
import CountdownTimer from '../features/attempts/CountdownTimer';
import QuestionCard from '../features/attempts/QuestionCard';
import QuestionNavigator from '../features/attempts/QuestionNavigator';
import ConfirmDialog from '../components/ConfirmDialog';
import Loading from '../components/Loading';
import ErrorMessage from '../components/ErrorMessage';

export default function TakeExamPage() {
  const { id, examId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const startedExamRef = useRef(null);

  const {
    currentAttempt,
    currentIndex,
    answers,
    flagged,
    tabSwitchCount,
    loading,
    submitting,
    error,
  } = useSelector((state) => state.attempt);

  const [showConfirm, setShowConfirm] = useState(false);
  const [tabWarning, setTabWarning] = useState('');

  const activeAttemptId = id || currentAttempt?._id;

  // Tải thông tin bài thi: hỗ trợ cả /exams/:examId/take lẫn /attempts/:id/take (và khôi phục khi F5)
  useEffect(() => {
    if (examId) {
      if (startedExamRef.current === examId) return;
      startedExamRef.current = examId;

      dispatch(startAttempt({ examId })).then((action) => {
        if (startAttempt.fulfilled.match(action)) {
          const attempt = action.payload;
          if (attempt.status === 'submitted') {
            navigate(`/attempts/${attempt._id}/result`, { replace: true });
          } else {
            navigate(`/attempts/${attempt._id}/take`, { replace: true });
          }
        }
      });
      return;
    }

    if (id && (!currentAttempt || currentAttempt._id !== id)) {
      dispatch(fetchAttemptById(id));
    }
  }, [id, examId, currentAttempt, dispatch, navigate]);

  // Nếu bài thi đã nộp (ví dụ quá giờ trên server), chuyển sang trang kết quả
  useEffect(() => {
    if (!examId && currentAttempt?._id === id && currentAttempt?.status === 'submitted') {
      navigate(`/attempts/${id}/result`, { replace: true });
    }
  }, [id, examId, currentAttempt, navigate]);

  // Cảnh báo rời tab / chuyển cửa sổ khi đang làm bài
  useEffect(() => {
    if (!currentAttempt || currentAttempt.status !== 'in_progress') return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        dispatch(incrementTabSwitch());
        setTabWarning(
          'Cảnh báo: Bạn vừa rời khỏi màn hình làm bài! Hệ thống đã ghi nhận số lần chuyển tab.'
        );
      }
    };

    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [currentAttempt, dispatch]);

  const handleFinalizeSubmit = useCallback(
    async (isAuto = false) => {
      if (!activeAttemptId || submitting) return;
      setShowConfirm(false);
      const action = await dispatch(
        submitAttempt({ attemptId: activeAttemptId, autoSubmitted: isAuto })
      );
      if (submitAttempt.fulfilled.match(action)) {
        navigate(`/attempts/${activeAttemptId}/result`, { replace: true });
      }
    },
    [activeAttemptId, dispatch, navigate, submitting]
  );

  if ((loading && !currentAttempt) || (examId && loading)) return <Loading />;
  if (error && !currentAttempt) return <ErrorMessage message={error} />;
  if (!currentAttempt) return null;

  const questions = currentAttempt.questions || [];
  const activeQuestion = questions[currentIndex];
  const answeredCount = questions.filter((q) => Boolean(answers[q.questionId])).length;
  const unansweredCount = questions.length - answeredCount;

  return (
    <div style={{ maxWidth: '1100px', margin: '24px auto', padding: '0 16px' }}>
      {/* Thanh tiêu đề & đồng hồ */}
      <div
        className="card"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
          padding: '16px 20px',
          marginBottom: '16px',
          borderRadius: '10px',
          border: '1px solid #e5e7eb',
        }}
      >
        <div>
          <h2 style={{ margin: 0 }}>{currentAttempt.exam?.title || 'Bài thi'}</h2>
          <small style={{ color: '#6b7280' }}>
            Mã đề: {currentAttempt.exam?.code || currentAttempt.exam?.examCode || 'N/A'} • Số lần rời tab: {tabSwitchCount}
          </small>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <CountdownTimer
            expiresAt={currentAttempt.expiresAt}
            onExpire={() => handleFinalizeSubmit(true)}
          />
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setShowConfirm(true)}
            disabled={submitting}
          >
            {submitting ? 'Đang nộp...' : 'Nộp bài'}
          </button>
        </div>
      </div>

      {/* Banner cảnh báo rời tab */}
      {tabWarning && (
        <div
          style={{
            padding: '12px 16px',
            marginBottom: '16px',
            borderRadius: '8px',
            backgroundColor: '#fef2f2',
            color: '#b91c1c',
            border: '1px solid #fca5a5',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span>
            {tabWarning} (Tổng: <strong>{tabSwitchCount}</strong> lần)
          </span>
          <button
            type="button"
            onClick={() => setTabWarning('')}
            style={{
              background: 'none',
              border: 'none',
              color: '#b91c1c',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Đóng
          </button>
        </div>
      )}

      {error && <ErrorMessage message={error} />}

      {/* Khu vực làm bài 2 cột */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) 290px',
          gap: '20px',
          alignItems: 'start',
        }}
      >
        <div>
          <QuestionCard
            question={activeQuestion}
            selectedOptionId={
              activeQuestion ? answers[activeQuestion.questionId] : null
            }
            isFlagged={
              activeQuestion ? Boolean(flagged[activeQuestion.questionId]) : false
            }
            onSelectOption={(questionId, optionId) =>
              dispatch(selectOption({ questionId, optionId }))
            }
            onToggleFlag={(questionId) => dispatch(toggleFlagQuestion(questionId))}
          />

          {/* Nút điều hướng Trước / Sau */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginTop: '16px',
            }}
          >
            <button
              type="button"
              className="btn btn-secondary"
              disabled={currentIndex <= 0}
              onClick={() => dispatch(setCurrentIndex(currentIndex - 1))}
            >
              ← Câu trước
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              disabled={currentIndex >= questions.length - 1}
              onClick={() => dispatch(setCurrentIndex(currentIndex + 1))}
            >
              Câu tiếp theo →
            </button>
          </div>
        </div>

        <QuestionNavigator
          questions={questions}
          currentIndex={currentIndex}
          answers={answers}
          flagged={flagged}
          onSelectQuestion={(idx) => dispatch(setCurrentIndex(idx))}
        />
      </div>

      {/* Hộp thoại xác nhận nộp bài */}
      <ConfirmDialog
        open={showConfirm}
        title="Xác nhận nộp bài thi"
        message={
          unansweredCount > 0
            ? `Bạn còn ${unansweredCount}/${questions.length} câu chưa trả lời. Bạn có chắc chắn muốn nộp bài ngay bây giờ?`
            : `Bạn đã hoàn thành toàn bộ ${questions.length} câu hỏi. Xác nhận nộp bài?`
        }
        confirmText="Nộp bài ngay"
        cancelText="Tiếp tục làm"
        loading={submitting}
        onConfirm={() => handleFinalizeSubmit(false)}
        onCancel={() => setShowConfirm(false)}
      />
    </div>
  );
}