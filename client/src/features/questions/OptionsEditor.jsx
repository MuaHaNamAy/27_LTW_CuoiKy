import { MAX_OPTIONS, MIN_OPTIONS, createOption } from './optionUtils.js';

const OptionsEditor = ({ options, onChange, error }) => {
  const updateOption = (key, patch) =>
    onChange(options.map((option) => (option.key === key ? { ...option, ...patch } : option)));
  const removeOption = (key) => onChange(options.filter((option) => option.key !== key));
  const addOption = () => onChange([...options, createOption()]);

  return (
    <fieldset className="options">
      <legend>Đáp án (tích vào ô của các đáp án đúng)</legend>
      {options.map((option, index) => (
        <div className="option-row" key={option.key}>
          <input
            type="checkbox"
            checked={option.isCorrect}
            onChange={(event) => updateOption(option.key, { isCorrect: event.target.checked })}
            aria-label={`Đáp án ${index + 1} là đáp án đúng`}
          />
          <input
            type="text"
            value={option.text}
            placeholder={`Đáp án ${index + 1}`}
            onChange={(event) => updateOption(option.key, { text: event.target.value })}
            aria-label={`Nội dung đáp án ${index + 1}`}
          />
          <button
            type="button"
            onClick={() => removeOption(option.key)}
            disabled={options.length <= MIN_OPTIONS}
          >
            Xóa
          </button>
        </div>
      ))}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button type="button" onClick={addOption} disabled={options.length >= MAX_OPTIONS}>
        Thêm đáp án
      </button>
    </fieldset>
  );
};

export default OptionsEditor;