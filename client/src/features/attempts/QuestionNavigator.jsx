export default function QuestionNavigator({
  questions = [],
  currentIndex = 0,
  answers = {},
  flagged = {},
  onSelectQuestion,
}) {
  const answeredCount = questions.filter((q) => Boolean(answers[q.questionId])).length;

  return (
    <div
      className="card"
      style={{
        padding: '16px',
        borderRadius: '10px',
        border: '1px solid #e5e7eb',
      }}
    >
      <div style={{ marginBottom: '12px', fontWeight: 700 }}>
        Danh sách câu hỏi ({answeredCount}/{questions.length})
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(5, 1fr)',
          gap: '8px',
        }}
      >
        {questions.map((q, idx) => {
          const isCurrent = idx === currentIndex;
          const isAnswered = Boolean(answers[q.questionId]);
          const isFlagged = Boolean(flagged[q.questionId]);

          let backgroundColor = '#f3f4f6';
          let color = '#111827';
          let borderColor = '#d1d5db';

          if (isAnswered) {
            backgroundColor = '#dcfce7';
            color = '#166534';
            borderColor = '#4ade80';
          }
          if (isFlagged) {
            backgroundColor = '#fef3c7';
            color = '#92400e';
            borderColor = '#f59e0b';
          }
          if (isCurrent) {
            borderColor = '#2563eb';
          }

          return (
            <button
              key={q.questionId}
              type="button"
              onClick={() => onSelectQuestion?.(idx)}
              style={{
                padding: '8px 0',
                borderRadius: '6px',
                border: `${isCurrent ? '2px' : '1px'} solid ${borderColor}`,
                backgroundColor,
                color,
                fontWeight: isCurrent || isAnswered ? 700 : 500,
                cursor: 'pointer',
              }}
            >
              {q.index}
            </button>
          );
        })}
      </div>

      <div
        style={{
          marginTop: '14px',
          fontSize: '0.85rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '4px',
          color: '#4b5563',
        }}
      >
        <span>• Nền xanh lá: Đã trả lời</span>
        <span>• Nền vàng: Đánh dấu xem lại</span>
        <span>• Viền xanh dương: Câu đang chọn</span>
      </div>
    </div>
  );
}