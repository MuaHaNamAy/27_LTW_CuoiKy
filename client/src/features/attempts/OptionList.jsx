const OPTION_LABELS = ['A', 'B', 'C', 'D', 'E', 'F'];

export default function OptionList({
  questionId,
  questionType = 'single',
  options = [],
  selectedOptionIds = [],
  onSelect,
}) {
  const isMultiple = questionType === 'multiple';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      {options.map((opt, idx) => {
        const isChecked = selectedOptionIds.includes(opt.optionId);
        return (
          <label
            key={opt.optionId}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '12px 14px',
              borderRadius: '8px',
              border: isChecked ? '2px solid #2563eb' : '1px solid #d1d5db',
              backgroundColor: isChecked ? '#eff6ff' : '#ffffff',
              color: '#111827',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <input
              type={isMultiple ? 'checkbox' : 'radio'}
              name={`question_${questionId}`}
              checked={isChecked}
              onChange={() => onSelect(opt.optionId)}
              style={{ width: '16px', height: '16px', cursor: 'pointer' }}
            />
            <span style={{ fontWeight: 700, minWidth: '22px' }}>
              {OPTION_LABELS[idx] || idx + 1}.
            </span>
            <span style={{ flex: 1 }}>{opt.text}</span>
          </label>
        );
      })}
    </div>
  );
}