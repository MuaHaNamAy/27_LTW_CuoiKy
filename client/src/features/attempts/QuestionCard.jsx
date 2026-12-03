import OptionList from './OptionList';

export default function QuestionCard({
  question,
  selectedOptionId,
  isFlagged,
  onSelectOption,
  onToggleFlag,
}) {
  if (!question) return null;

  return (
    <div
      className="card"
      style={{
        padding: '20px',
        borderRadius: '10px',
        border: '1px solid #e5e7eb',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '12px',
          gap: '12px',
        }}
      >
        <span style={{ fontWeight: 700, fontSize: '1.05rem' }}>
          Câu {question.index} ({question.points} điểm)
        </span>
        <button
          type="button"
          onClick={() => onToggleFlag?.(question.questionId)}
          style={{
            padding: '6px 12px',
            borderRadius: '6px',
            border: '1px solid #f59e0b',
            backgroundColor: isFlagged ? '#fef3c7' : 'transparent',
            color: '#b45309',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          {isFlagged ? 'Đã đánh dấu xem lại' : 'Đánh dấu xem lại'}
        </button>
      </div>

      <p style={{ fontSize: '1.05rem', lineHeight: 1.6, marginBottom: '8px' }}>
        {question.content}
      </p>

      <OptionList
        options={question.options}
        selectedOptionId={selectedOptionId}
        onSelect={(optionId) => onSelectOption?.(question.questionId, optionId)}
      />
    </div>
  );
}