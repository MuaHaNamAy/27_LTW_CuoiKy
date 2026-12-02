import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { validateLogin, validateRegister } from '../utils/validators.js';

// Payload chỉ chứa id và role, không chứa email/mật khẩu
const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });

const toPublicUser = ({ _id, name, email, role }) => ({ id: _id, name, email, role });

export const register = async (req, res) => {
  const errors = validateRegister(req.body);
  if (Object.keys(errors).length) throw new ApiError(400, 'Dữ liệu không hợp lệ', errors);

  const { name, email, password } = req.body;
  const normalizedEmail = email.trim().toLowerCase();
  if (await User.exists({ email: normalizedEmail })) {
    throw new ApiError(400, 'Dữ liệu không hợp lệ', { email: 'Email đã được sử dụng' });
  }

  // Đăng ký công khai chỉ tạo tài khoản thí sinh; giảng viên/admin do admin tạo hoặc seed
  const user = await User.create({ name: name.trim(), email: normalizedEmail, password, role: 'student' });
  res.status(201).json({ token: signToken(user), user: toPublicUser(user) });
};

export const login = async (req, res) => {
  const errors = validateLogin(req.body);
  if (Object.keys(errors).length) throw new ApiError(400, 'Dữ liệu không hợp lệ', errors);

  const { email, password } = req.body;
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
  // Cùng một thông báo cho "sai email" và "sai mật khẩu" để không lộ email nào tồn tại
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Email hoặc mật khẩu không đúng');
  }
  if (user.isActive === false) {
    throw new ApiError(403, 'Tài khoản đã bị khóa, hãy liên hệ quản trị viên');
  }
  res.json({ token: signToken(user), user: toPublicUser(user) });
};

export const getMe = (req, res) => res.json({ user: toPublicUser(req.user) });