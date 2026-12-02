import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

// Xác thực: đọc JWT từ header Authorization: Bearer <token>
export const protect = async (req, _res, next) => {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) throw new ApiError(401, 'Bạn chưa đăng nhập');

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new ApiError(401, 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn');
  }

  const user = await User.findById(payload.id);
  if (!user) throw new ApiError(401, 'Tài khoản không còn tồn tại');
  if (user.isActive === false) throw new ApiError(403, 'Tài khoản đã bị khóa');
  req.user = user;
  next();
};

// Phân quyền: chỉ cho phép các vai trò được liệt kê
export const requireRole =
  (...roles) =>
  (req, res, next) =>
    roles.includes(req.user.role)
      ? next()
      : next(new ApiError(403, 'Bạn không có quyền thực hiện thao tác này'));