// Admin quản lý tài khoản: xem danh sách, tạo, đổi vai trò, khóa/mở, xóa
import mongoose from 'mongoose';
import { ROLES } from '../constants.js';
import { Attempt } from '../models/Attempt.js';
import { Exam } from '../models/Exam.js';
import { Question } from '../models/Question.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { buildPageResult, parsePagination } from '../utils/pagination.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const asText = (value) => (typeof value === 'string' ? value.trim() : '');
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const isValidPassword = (password) => typeof password === 'string' && password.length >= 6 && password.length <= 72;

// Chỉ trả về các trường an toàn, không bao giờ trả mật khẩu
const toAdminView = ({ _id, name, email, role, isActive, createdAt }) => ({
  _id,
  name,
  email,
  role,
  isActive: isActive !== false, // tài khoản cũ chưa có trường này thì coi như đang hoạt động
  createdAt,
});

const findUser = async (id) => {
  const user = mongoose.isValidObjectId(id) ? await User.findById(id) : null;
  if (!user) throw new ApiError(404, 'Không tìm thấy tài khoản');
  return user;
};

// GET /api/users?q=&role=&page=&limit=
export const listUsers = async (req, res) => {
  const { q, role } = req.query;
  const paging = parsePagination(req.query);
  const filter = {};
  if (typeof q === 'string' && q.trim()) {
    const pattern = { $regex: escapeRegex(q.trim()), $options: 'i' };
    filter.$or = [{ name: pattern }, { email: pattern }]; // tìm theo tên hoặc email
  }
  if (ROLES.includes(role)) filter.role = role;

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(paging.skip).limit(paging.limit),
    User.countDocuments(filter),
  ]);
  res.json(buildPageResult(users.map(toAdminView), total, paging));
};

// POST /api/users: admin tạo tài khoản với vai trò bất kỳ (giảng viên không tự đăng ký được)
export const createUser = async (req, res) => {
  const { password, role } = req.body ?? {};
  const name = asText(req.body?.name);
  const email = asText(req.body?.email).toLowerCase();
  const errors = {};
  if (name.length < 2 || name.length > 60) errors.name = 'Họ tên cần từ 2 đến 60 ký tự';
  if (!EMAIL_RE.test(email)) errors.email = 'Email không đúng định dạng';
  if (!isValidPassword(password)) errors.password = 'Mật khẩu cần từ 6 đến 72 ký tự';
  if (!ROLES.includes(role)) errors.role = 'Vai trò không hợp lệ';
  if (Object.keys(errors).length) throw new ApiError(400, 'Dữ liệu không hợp lệ', errors);
  if (await User.exists({ email })) {
    throw new ApiError(409, 'Email này đã được đăng ký', { email: 'Email này đã được đăng ký' });
  }

  // Gán mật khẩu thường, model User tự mã hóa (bcrypt) trước khi lưu
  const user = await User.create({ name, email, password, role });
  res.status(201).json(toAdminView(user));
};

// PATCH /api/users/:id { name?, role?, isActive?, password? }: chỉ đổi những trường được gửi
export const updateUser = async (req, res) => {
  const user = await findUser(req.params.id);
  const { name, role, isActive, password } = req.body ?? {};
  const errors = {};
  const changes = {};

  if (name !== undefined) {
    const cleanName = asText(name);
    if (cleanName.length < 2 || cleanName.length > 60) errors.name = 'Họ tên cần từ 2 đến 60 ký tự';
    else changes.name = cleanName;
  }
  if (role !== undefined) {
    if (!ROLES.includes(role)) errors.role = 'Vai trò không hợp lệ';
    else changes.role = role;
  }
  if (isActive !== undefined) {
    if (typeof isActive !== 'boolean') errors.isActive = 'Trạng thái không hợp lệ';
    else changes.isActive = isActive;
  }
  if (password !== undefined) {
    if (!isValidPassword(password)) errors.password = 'Mật khẩu cần từ 6 đến 72 ký tự';
    else changes.password = password; // model tự mã hóa khi save
  }
  if (Object.keys(errors).length) throw new ApiError(400, 'Dữ liệu không hợp lệ', errors);

  // Không cho admin tự khóa mình hoặc tự bỏ quyền admin, tránh hệ thống không còn ai quản trị
  const isSelf = user._id.equals(req.user._id);
  if (isSelf && (changes.isActive === false || (changes.role && changes.role !== 'admin'))) {
    throw new ApiError(400, 'Bạn không thể tự khóa hoặc tự bỏ quyền quản trị của chính mình');
  }

  user.set(changes);
  await user.save();
  res.json(toAdminView(user));
};

// DELETE /api/users/:id: tài khoản đã có dữ liệu thì chỉ được khóa, không được xóa
export const deleteUser = async (req, res) => {
  const user = await findUser(req.params.id);
  if (user._id.equals(req.user._id)) throw new ApiError(400, 'Bạn không thể xóa tài khoản của chính mình');

  const [questions, exams, attempts] = await Promise.all([
    Question.exists({ createdBy: user._id }),
    Exam.exists({ createdBy: user._id }),
    Attempt.exists({ user: user._id }),
  ]);
  if (questions || exams || attempts) {
    throw new ApiError(409, 'Tài khoản đã có dữ liệu (câu hỏi, đề thi hoặc bài thi). Hãy khóa thay vì xóa.');
  }
  await user.deleteOne();
  res.json({ message: 'Đã xóa tài khoản' });
};
