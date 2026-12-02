import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import ErrorMessage from '../components/ErrorMessage.jsx';
import FormField from '../components/FormField.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { validateRegister } from '../utils/validators.js';

const RegisterPage = () => {
  const { user, register } = useAuth();
  const [values, setValues] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const found = validateRegister(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    setServerError(null);
    try {
      const { name, email, password } = values;
      await register({ name: name.trim(), email: email.trim(), password });
    } catch (error) {
      setErrors({ ...error.details }); // lỗi từng ô do server trả về (vd: email đã tồn tại)
      setServerError(error);
      setSubmitting(false);
    }
  };

  return (
    <section className="narrow">
      <h1>Đăng ký tài khoản thí sinh</h1>
      <form onSubmit={handleSubmit} noValidate>
        <FormField label="Họ tên" name="name" autoComplete="name" value={values.name} onChange={handleChange} error={errors.name} />
        <FormField label="Email" name="email" type="email" autoComplete="email" value={values.email} onChange={handleChange} error={errors.email} />
        <FormField label="Mật khẩu" name="password" type="password" autoComplete="new-password" value={values.password} onChange={handleChange} error={errors.password} />
        <FormField label="Nhập lại mật khẩu" name="confirm" type="password" autoComplete="new-password" value={values.confirm} onChange={handleChange} error={errors.confirm} />
        <ErrorMessage error={serverError} />
        <button type="submit" disabled={submitting}>
          {submitting ? 'Đang đăng ký...' : 'Đăng ký'}
        </button>
      </form>
      <p>
        Đã có tài khoản? <Link to="/login">Đăng nhập</Link>
      </p>
    </section>
  );
};

export default RegisterPage;