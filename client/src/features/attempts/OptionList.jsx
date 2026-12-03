const OPTION_LABELS = ['A', 'B', 'C', 'D', 'E', 'F'];

export default function OptionList({
  options = [],
  selectedOptionId,
  onSelect,
  disabled = false,
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '16px' }}>
      {options.map((opt, idx) => {
        const isSelected = selectedOptionId === opt.optionId;
        const label = OPTION_LABELS[idx] || idx + 1;

        return (
          <label
            key={opt.optionId}
            onClick={() => !disabled && onSelect?.(opt.optionId)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '12px 16px',
              borderRadius: '8px',
              border: `2px solid ${isSelected ? '#2563eb' : '#d1d5db'}`,
              backgroundColor: isSelected ? 'rgba(37, 99, 235, 0.08)' : 'transparent',
              cursor: disabled ? 'default' : 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <input
              type="radio"
              checked={isSelected}
              onChange={() => !disabled && onSelect?.(opt.optionId)}
              disabled={disabled}
              style={{ accentColor: '#2563eb' }}
            />
            <span style={{ fontWeight: 700, minWidth: '24px' }}>{label}.</span>
            <span>{opt.text}</span>
          </label>
        );
      })}
    </div>
  );
}