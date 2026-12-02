import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import FormField from '../../components/FormField.jsx';
import { DIFFICULTY_OPTIONS } from '../../utils/labels.js';
import { validateQuestion } from '../../utils/validators.js';
import OptionsEditor from './OptionsEditor.jsx';
import { createOption } from './optionUtils.js';

const toFormValues = (initial) =>
  initial
    ? {
        content: initial.content,
        subject: initial.subject?._id ?? initial.subject ?? '',
        difficulty: initial.difficulty,
        options: initial.options.map(({ text, isCorrect }) => createOption(text, isCorrect)),
      }
    : {
        content: '',
        subject: '',
        difficulty: 'easy',
        options: [createOption(), createOption(), createOption(), createOption()],
      };

// Form controlled dùng chung cho "Thêm" và "Sửa" câu hỏi
const QuestionForm = ({ initial, subjects, onSubmit, submitting, serverErrors }) => {
  const [values, setValues] = useState(() => toFormValues(initial));
  const [errors, setErrors] = useState({});
  const correctCount = useMemo(() => values.options.filter((o) => o.isCorrect).length, [values.options]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const found = validateQuestion(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    onSubmit({
      content: values.content.trim(),
      subject: values.subject,
      difficulty: values.difficulty,
      options: values.options.map(({ text, isCorrect }) => ({ text: text.trim(), isCorrect })),
    });
  };

  const shown = { ...serverErrors, ...errors };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <FormField
        as="textarea"
        rows={3}
        label="Nội dung câu hỏi"
        name="content"
        value={values.content}
        onChange={handleChange}
        error={shown.content}
      />
      <div className="row">
        <FormField
          as="select"
          label="Môn học"
          name="subject"
          value={values.subject}
          onChange={handleChange}
          error={shown.subject}
        >
          <option value="">-- Chọn môn --</option>
          {subjects.map((subject) => (
            <option key={subject._id} value={subject._id}>
              {subject.name}
            </option>
          ))}
        </FormField>
        <FormField
          as="select"
          label="Độ khó"
          name="difficulty"
          value={values.difficulty}
          onChange={handleChange}
          error={shown.difficulty}
        >
          {DIFFICULTY_OPTIONS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </FormField>
      </div>

      <OptionsEditor
        options={values.options}
        onChange={(options) => setValues((prev) => ({ ...prev, options }))}
        error={shown.options}
      />
      <p>{correctCount > 1 ? 'Đây là câu hỏi nhiều đáp án đúng.' : 'Đây là câu hỏi một đáp án đúng.'}</p>

      <div className="actions">
        <button type="submit" disabled={submitting}>
          {submitting ? 'Đang lưu...' : 'Lưu câu hỏi'}
        </button>
        <Link to="/questions">Hủy</Link>
      </div>
    </form>
  );
};

export default QuestionForm;