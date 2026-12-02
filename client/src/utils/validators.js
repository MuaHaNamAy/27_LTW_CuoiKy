const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const validateLogin = ({ email, password }) => {
  const errors = {};
  if (!EMAIL_RE.test(email.trim())) errors.email = 'Email không hợp lệ';
  if (password === '') errors.password = 'Vui lòng nhập mật khẩu';
  return errors;
};

export const validateRegister = ({ name, email, password, confirm }) => {
  const errors = {};
  if (name.trim().length < 2) errors.name = 'Họ tên tối thiểu 2 ký tự';
  if (!EMAIL_RE.test(email.trim())) errors.email = 'Email không hợp lệ';
  if (password.length < 6) errors.password = 'Mật khẩu tối thiểu 6 ký tự';
  if (confirm !== password) errors.confirm = 'Mật khẩu nhập lại không khớp';
  return errors;
};

export const validateQuestion = ({ content, subject, options }) => {
  const errors = {};
  if (content.trim().length < 5) errors.content = 'Nội dung câu hỏi tối thiểu 5 ký tự';
  if (!subject) errors.subject = 'Vui lòng chọn môn học';
  if (options.some((o) => o.text.trim() === '')) errors.options = 'Đáp án không được để trống';
  else if (!options.some((o) => o.isCorrect)) errors.options = 'Cần chọn ít nhất một đáp án đúng';
  return errors;
};
