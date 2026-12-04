import OptionList from './OptionList';

export default function QuestionCard({
  question,
  selectedOptionIds = [],
  isFlagged = false,
  onSelectOption,
  onToggleFlag,
}) {
  if (!question) return null;

  const isMultiple = question.type === 'multiple';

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
          gap: '8px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontWeight: 700, fontSize: '16px' }}>
            Câu {question.index}
          </span>
          <span
            style={{
              fontSize: '12px',
              padding: '2px 8px',
              borderRadius: '999px',
              backgroundColor: isMultiple ? '#fef3c7' : '#e0f2fe',
              color: isMultiple ? '#92400e' : '#075985',
              fontWeight: 600,
            }}
          >
            {isMultiple ? 'Chọn nhiều đáp án' : 'Chọn một đáp án'}
          </span>
        </div>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => onToggleFlag(question.questionId)}
          style={{
            padding: '4px 10px',
            fontSize: '13px',
            borderColor: isFlagged ? '#f59e0b' : undefined,
            color: isFlagged ? '#b45309' : undefined,
          }}
        >
          {isFlagged ? '★ Đã đánh dấu xem lại' : '☆ Đánh dấu xem lại'}
        </button>
      </div>

      <p
        style={{
          fontSize: '16px',
          lineHeight: 1.6,
          marginBottom: '16px',
          whiteSpace: 'pre-line',
        }}
      >
        {question.content}
      </p>

      <OptionList
        questionId={question.questionId}
        questionType={question.type}
        options={question.options}
        selectedOptionIds={selectedOptionIds}
        onSelect={(optionId) =>
          onSelectOption(question.questionId, optionId, question.type)
        }
      />
    </div>
  );
}