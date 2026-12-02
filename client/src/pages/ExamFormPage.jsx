import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiRequest } from '../api/api.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import FormField from '../components/FormField.jsx';
import Loading from '../components/Loading.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import QuestionPicker from '../features/exams/QuestionPicker.jsx';
import RandomPicker from '../features/exams/RandomPicker.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { toList } from '../utils/list.js';

const CODE_RE = /^[A-Z0-9-]{3,20}$/;
const EMPTY_FORM = { title: '', code: '', subject: '', durationMinutes: 15, maxAttempts: 1, openAt: '', closeAt: '' };

// datetime-local cần dạng "2026-12-02T19:30" theo giờ máy
const toLocalInput = (value) => {
  const date = new Date(value);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
};

const ExamFormPage = () => {
  const { id } = useParams(); // có id trên đường dẫn = đang sửa đề
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { token } = useAuth();

  const { data: subjectData } = useFetch('/api/subjects');
  const subjects = toList(subjectData);
  const { data: exam, loading, error: loadError } = useFetch(isEdit ? `/api/exams/${id}` : null);

  const [form, setForm] = useState(EMPTY_FORM);
  const [mode, setMode] = useState('manual');
  const [selected, setSelected] = useState([]);
  const [random, setRandom] = useState({ easy: 0, medium: 0, hard: 0 });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [saving, setSaving] = useState(false);

  // Sửa đề: tải xong đề thì đổ dữ liệu cũ vào form
  useEffect(() => {
    if (!exam) return;
    setForm({
      title: exam.title,
      code: exam.code,
      subject: exam.subject._id,
      durationMinutes: exam.durationMinutes,
      maxAttempts: exam.maxAttempts,
      openAt: toLocalInput(exam.openAt),
      closeAt: toLocalInput(exam.closeAt),
    });
    setSelected(exam.questions.map((question) => question._id));
  }, [exam]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined })); // sửa ô nào thì xóa lỗi của ô đó
  };

  const handleSubject = (event) => {
    handleChange(event);
    setSelected([]); // đổi môn thì bỏ các câu đã chọn của môn cũ
  };

  // Kiểm tra nhanh ở trình duyệt, server vẫn kiểm tra lại lần nữa
  const validate = () => {
    const found = {};
    if (form.title.trim().length < 3) found.title = 'Tên đề cần ít nhất 3 ký tự';
    if (!CODE_RE.test(form.code.trim().toUpperCase())) found.code = 'Mã đề 3–20 ký tự: chữ, số hoặc dấu -';
    if (!form.subject) found.subject = 'Hãy chọn môn học';
    if (!form.openAt) found.openAt = 'Hãy chọn giờ mở đề';
    if (!form.closeAt) found.closeAt = 'Hãy chọn giờ đóng đề';
    else if (form.openAt && form.closeAt <= form.openAt) found.closeAt = 'Giờ đóng phải sau giờ mở';
    if (mode === 'manual' && selected.length === 0) found.questions = 'Hãy chọn ít nhất 1 câu hỏi';
    return found;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const body = {
      ...form,
      durationMinutes: Number(form.durationMinutes),
      maxAttempts: Number(form.maxAttempts),
      openAt: new Date(form.openAt).toISOString(),
      closeAt: new Date(form.closeAt).toISOString(),
      mode,
      questions: selected,
      random: {
        easy: Number(random.easy) || 0,
        medium: Number(random.medium) || 0,
        hard: Number(random.hard) || 0,
      },
    };

    setSaving(true);
    setSubmitError(null);
    try {
      await apiRequest(isEdit ? `/api/exams/${id}` : '/api/exams', {
        method: isEdit ? 'PUT' : 'POST',
        body,
        token,
      });
      navigate('/exams'); // lưu xong quay về danh sách đề
    } catch (err) {
      setErrors(err.details ?? {}); // lỗi từng ô do server trả về
      setSubmitError(err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading />;
  if (loadError) return <ErrorMessage error={loadError} />;

  return (
    <section>
      <h1>{isEdit ? 'Sửa đề thi' : 'Tạo đề thi'}</h1>
      {exam?.hasAttempts && (
        <p className="error">Đề đã có người thi: chỉ sửa được tên, mã, giờ mở/đóng và số lần thi.</p>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <FormField type="text" label="Tên đề" name="title" value={form.title} onChange={handleChange} error={errors.title} />
        <FormField type="text" label="Mã đề" name="code" value={form.code} onChange={handleChange} error={errors.code} />
        <FormField
          as="select"
          label="Môn học"
          name="subject"
          value={form.subject}
          onChange={handleSubject}
          error={errors.subject}
        >
          <option value="">-- Chọn môn --</option>
          {subjects.map((item) => (
            <option key={item._id} value={item._id}>
              {item.name}
            </option>
          ))}
        </FormField>

        <div className="filters">
          <FormField
            type="number"
            min="1"
            label="Thời gian làm bài (phút)"
            name="durationMinutes"
            value={form.durationMinutes}
            onChange={handleChange}
            error={errors.durationMinutes}
          />
          <FormField
            type="number"
            min="1"
            label="Số lần thi tối đa"
            name="maxAttempts"
            value={form.maxAttempts}
            onChange={handleChange}
            error={errors.maxAttempts}
          />
        </div>
        <div className="filters">
          <FormField
            type="datetime-local"
            label="Giờ mở đề"
            name="openAt"
            value={form.openAt}
            onChange={handleChange}
            error={errors.openAt}
          />
          <FormField
            type="datetime-local"
            label="Giờ đóng đề"
            name="closeAt"
            value={form.closeAt}
            onChange={handleChange}
            error={errors.closeAt}
          />
        </div>

        <fieldset>
          <legend>Cách chọn câu hỏi</legend>
          <label className="inline">
            <input type="radio" name="mode" checked={mode === 'manual'} onChange={() => setMode('manual')} />
            Chọn tay
          </label>
          <label className="inline">
            <input type="radio" name="mode" checked={mode === 'random'} onChange={() => setMode('random')} />
            Bốc ngẫu nhiên theo độ khó
          </label>
        </fieldset>

        {mode === 'manual' ? (
          <QuestionPicker
            key={form.subject}
            subject={form.subject}
            selected={selected}
            onChange={setSelected}
            error={errors.questions}
          />
        ) : (
          <RandomPicker subject={form.subject} value={random} onChange={setRandom} error={errors.random} />
        )}

        <ErrorMessage error={submitError} />
        <div className="actions">
          <button type="submit" disabled={saving}>
            {saving ? 'Đang lưu...' : isEdit ? 'Lưu thay đổi' : 'Tạo đề'}
          </button>
          <Link className="btn" to="/exams">
            Hủy
          </Link>
        </div>
      </form>
    </section>
  );
};

export default ExamFormPage;
