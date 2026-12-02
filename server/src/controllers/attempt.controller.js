import { Attempt } from '../models/Attempt.js';
import { buildPageResult, parsePagination } from '../utils/pagination.js';

// GET /api/attempts: lịch sử các lần thi của chính thí sinh đang đăng nhập
export const listMyAttempts = async (req, res) => {
  const pageInfo = parsePagination(req.query);
  const filter = { user: req.user._id };

  const [items, total] = await Promise.all([
    Attempt.find(filter).sort({ submittedAt: -1, createdAt: -1 }).skip(pageInfo.skip).limit(pageInfo.limit),
    Attempt.countDocuments(filter),
  ]);
  res.json(buildPageResult(items, total, pageInfo));
};
