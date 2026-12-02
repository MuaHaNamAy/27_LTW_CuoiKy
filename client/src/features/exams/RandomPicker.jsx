import FormField from '../../components/FormField.jsx';
import { useFetch } from '../../hooks/useFetch.js';
import { DIFFICULTY_OPTIONS } from '../../utils/labels.js';

// Bốc ngẫu nhiên: nhập số câu muốn lấy cho từng độ khó
const RandomPicker = ({ subject, value, onChange, error }) => {
  // Hỏi server: môn này đang có bao nhiêu câu mỗi độ khó
  const { data: counts } = useFetch(subject ? `/api/exams/question-counts?subject=${subject}` : null);
  const total = DIFFICULTY_OPTIONS.reduce((sum, [level]) => sum + (Number(value[level]) || 0), 0);

  return (
    <fieldset>
      <legend>Số câu bốc ngẫu nhiên</legend>
      {!subject && <p>Hãy chọn môn học trước.</p>}
      {subject && (
        <div className="filters">
          {DIFFICULTY_OPTIONS.map(([level, label]) => (
            <FormField
              key={level}
              type="number"
              min="0"
              label={`${label} (có ${counts?.[level] ?? '...'} câu)`}
              name={level}
              value={value[level]}
              onChange={(event) => onChange({ ...value, [level]: event.target.value })}
            />
          ))}
        </div>
      )}
      <p>Tổng: {total} câu</p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </fieldset>
  );
};

export default RandomPicker;