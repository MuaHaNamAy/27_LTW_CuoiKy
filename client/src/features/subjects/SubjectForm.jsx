import { useState } from 'react';
import ErrorMessage from '../../components/ErrorMessage.jsx';
import FormField from '../../components/FormField.jsx';

const CODE_RE = /^[A-Z0-9]{2,10}$/;
const EMPTY = { code: '', name: '' };

// Kiểm tra giống server để báo lỗi ngay, không cần chờ gọi API
const validate = ({ code, name }) => {
  const errors = {};
  if (!CODE_RE.test(code.trim().toUpperCase())) errors.code = 'Mã môn gồm 2–10 chữ in hoa hoặc số, không dấu cách';
  if (name.trim().length < 2 || name.trim().length > 100) errors.name = 'Tên môn cần từ 2 đến 100 ký tự';
  return errors;
};

// Form dùng cho cả thêm và sửa. Trang cha truyền vào giá trị ban đầu và hàm lưu.
const SubjectForm = ({ initial = EMPTY, submitLabel, onSubmit, onCancel }) => {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [saving, setSaving] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined })); // gõ lại thì xóa lỗi của ô đó
  };

  const handleSubmit = async (event) => {
    event.preventDefault(); // không cho trình duyệt tải lại trang
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    setServerError(null);
    try {
      await onSubmit({ code: values.code.trim().toUpperCase(), name: values.name.trim() });
      setValues(EMPTY);
    } catch (err) {
      setErrors(err.details ?? {}); //
      setServerError(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="row">
        <FormField type="text" label="Mã môn" name="code" value={values.code} onChange={handleChange} error={errors.code} placeholder="VD: LTW" />
        <FormField type="text" label="Tên môn" name="name" value={values.name} onChange={handleChange} error={errors.name} placeholder="VD: Lập trình Web" />
      </div>
      <ErrorMessage error={serverError} />
      <div className="actions">
        <button type="submit" disabled={saving}>{saving ? 'Đang lưu...' : submitLabel}</button>
        {onCancel && <button type="button" onClick={onCancel}>Hủy</button>}
      </div>
    </form>
  );
};

export default SubjectForm;