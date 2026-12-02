import { useState } from 'react';
import ErrorMessage from '../../components/ErrorMessage.jsx';
import FormField from '../../components/FormField.jsx';
import { ROLE_LABELS } from '../../utils/labels.js';

const EMPTY = { name: '', email: '', password: '', role: 'lecturer' };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Form admin tạo tài khoản mới (thường dùng để tạo tài khoản giảng viên)
const UserForm = ({ onSubmit }) => {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [saving, setSaving] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const validate = () => {
    const found = {};
    if (form.name.trim().length < 2) found.name = 'Họ tên cần ít nhất 2 ký tự';
    if (!EMAIL_RE.test(form.email.trim())) found.email = 'Email không đúng định dạng';
    if (form.password.length < 6) found.password = 'Mật khẩu tối thiểu 6 ký tự';
    return found;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    setSubmitError(null);
    try {
      await onSubmit(form);
      setForm(EMPTY); // tạo xong thì xóa trắng form
    } catch (err) {
      setErrors(err.details ?? {}); // ví dụ: email đã được đăng ký
      setSubmitError(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="filters">
        <FormField type='text' label="Họ tên" name="name" value={form.name} onChange={handleChange} error={errors.name} />
        <FormField
          type="email"
          label="Email"
          name="email"
          value={form.email}
          onChange={handleChange}
          error={errors.email}
        />
      </div>
      <div className="filters">
        <FormField
          type="password"
          label="Mật khẩu"
          name="password"
          value={form.password}
          onChange={handleChange}
          error={errors.password}
          autoComplete="new-password"
        />
        <FormField as="select" label="Vai trò" name="role" value={form.role} onChange={handleChange} error={errors.role}>
          {Object.entries(ROLE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </FormField>
      </div>
      <ErrorMessage error={submitError} />
      <button type="submit" disabled={saving}>
        {saving ? 'Đang tạo...' : 'Tạo tài khoản'}
      </button>
    </form>
  );
};

export default UserForm;
