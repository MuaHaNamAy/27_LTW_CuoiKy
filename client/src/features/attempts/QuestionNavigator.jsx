export default function QuestionNavigator({
  questions = [],
  currentIndex = 0,
  answers = {},
  flagged = {},
  onSelectQuestion,
}) {
  const answeredCount = questions.filter(
    (q) => (answers[q.questionId]?.length || 0) > 0
  ).length;

  return (
    <div
      className="card"
      style={{
        padding: '16px',
        borderRadius: '10px',
        border: '1px solid #e5e7eb',
      }}
    >
      <div style={{ fontWeight: 700, marginBottom: '8px' }}>
        Danh sách câu hỏi ({answeredCount}/{questions.length})
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(5, 1fr)',
          gap: '8px',
          marginBottom: '14px',
        }}
      >
        {questions.map((q, idx) => {
          const isCurrent = idx === currentIndex;
          const isAnswered = (answers[q.questionId]?.length || 0) > 0;
          const isFlag = Boolean(flagged[q.questionId]);

          let bg = '#f3f4f6';
          let color = '#111827';
          let border = '1px solid #d1d5db';

          if (isAnswered) {
            bg = '#dcfce7';
            color = '#166534';
            border = '1px solid #86efac';
          }
          if (isFlag) {
            bg = '#fef3c7';
            color = '#92400e';
            border = '1px solid #fcd34d';
          }
          if (isCurrent) {
            border = '2px solid #2563eb';
          }

          return (
            <button
              key={q.questionId}
              type="button"
              onClick={() => onSelectQuestion(idx)}
              style={{
                padding: '8px 0',
                borderRadius: '6px',
                backgroundColor: bg,
                color,
                border,
                fontWeight: isCurrent ? 700 : 500,
                cursor: 'pointer',
              }}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>

      <div style={{ fontSize: '12px', color: '#6b7280', lineHeight: 1.7 }}>
        <div>• Viền xanh: Câu đang xem</div>
        <div>• Nền xanh lá: Đã chọn đáp án</div>
        <div>• Nền vàng: Đánh dấu xem lại</div>
      </div>
    </div>
  );
}