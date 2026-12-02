import { DIFFICULTIES, MIN_OPTIONS, MAX_OPTIONS } from '../constants.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isObjectId = (value) =>
  typeof value === 'string' && /^[0-9a-fA-F]{24}$/.test(value);

export const validateRegister = ({ name, email, password } = {}) => {
  const errors = {};
  if (typeof name !== 'string' || name.trim().length < 2) errors.name = 'Họ tên tối thiểu 2 ký tự';
  if (typeof email !== 'string' || !EMAIL_RE.test(email.trim())) errors.email = 'Email không hợp lệ';
  if (typeof password !== 'string' || password.length < 6) errors.password = 'Mật khẩu tối thiểu 6 ký tự';
  return errors;
};

export const validateLogin = ({ email, password } = {}) => {
  const errors = {};
  if (typeof email !== 'string' || !EMAIL_RE.test(email.trim())) errors.email = 'Email không hợp lệ';
  if (typeof password !== 'string' || password.length === 0) errors.password = 'Vui lòng nhập mật khẩu';
  return errors;
};

export const validateQuestionInput = ({ content, subject, difficulty, options } = {}) => {
  const errors = {};
  if (typeof content !== 'string' || content.trim().length < 5 || content.trim().length > 1000) {
    errors.content = 'Nội dung câu hỏi từ 5 đến 1000 ký tự';
  }
  if (!isObjectId(subject)) errors.subject = 'Vui lòng chọn môn học';
  if (!DIFFICULTIES.includes(difficulty)) errors.difficulty = 'Độ khó không hợp lệ';

  if (!Array.isArray(options) || options.length < MIN_OPTIONS || options.length > MAX_OPTIONS) {
    errors.options = `Câu hỏi cần từ ${MIN_OPTIONS} đến ${MAX_OPTIONS} đáp án`;
  } else if (options.some((o) => typeof o?.text !== 'string' || o.text.trim() === '' || o.text.length > 300)) {
    errors.options = 'Mỗi đáp án không được để trống và tối đa 300 ký tự';
  } else if (!options.some((o) => o.isCorrect === true)) {
    errors.options = 'Cần chọn ít nhất một đáp án đúng';
  }
  return errors;
};

// Chỉ giữ các trường cho phép (không cho client tự gửi createdBy, type...)
export const sanitizeQuestion = ({ content, subject, difficulty, options }) => ({
  content: content.trim(),
  subject,
  difficulty,
  options: options.map(({ text, isCorrect }) => ({ text: text.trim(), isCorrect: isCorrect === true })),
});
