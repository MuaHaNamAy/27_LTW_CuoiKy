//xem,thêm,sửa,xóa
import mongoose from 'mongoose';
import { Subject } from '../models/Subject.js';
import { Exam } from '../models/Exam.js';
import { Question } from '../models/Question.js';
import { ApiError } from '../utils/ApiError.js';

const CODE_RE = /^[A-Z0-9]{2,10}$/;

// Kiểm tra dữ liệu,sai thì báo lỗi 400
const parseSubject = ({ code, name } = {}) => {
  const cleanCode = typeof code === 'string' ? code.trim().toUpperCase() : '';
  const cleanName = typeof name === 'string' ? name.trim() : '';
  const errors = {};
  if (!CODE_RE.test(cleanCode)) errors.code = 'Mã môn gồm 2–10 chữ in hoa hoặc số, không dấu cách';
  if (cleanName.length < 2 || cleanName.length > 100) errors.name = 'Tên môn cần từ 2 đến 100 ký tự';
  if (Object.keys(errors).length) throw new ApiError(400, 'Dữ liệu không hợp lệ', errors);
  return { code: cleanCode, name: cleanName };
};
// Tìm môn theo id, không có thì lỗi 404
const findSubject = async (id) => {
  const subject = mongoose.isValidObjectId(id) ? await Subject.findById(id) : null;
  if (!subject) throw new ApiError(404, 'Không tìm thấy môn học');
  return subject;
};

// Mã môn không được trùng, trùng thì lỗi 409
const ensureCodeFree = async (code, exceptId) => {
  if (await Subject.exists({ code, ...(exceptId && { _id: { $ne: exceptId } }) })) {
    throw new ApiError(409, 'Mã môn đã tồn tại', { code: 'Mã môn này đã được dùng' });
  }
};

// Xem /api/subjects
export const listSubjects = async (_req, res) => {
  const data = await Subject.find().sort({ code: 1 }).lean();
  res.json({ data });
};

// Thêm /api/subjects
export const createSubject = async (req, res) => {
  const data = parseSubject(req.body);
  await ensureCodeFree(data.code);
  res.status(201).json(await Subject.create(data));
};

// Sửa /api/subjects/id
export const updateSubject = async (req, res) => {
  const subject = await findSubject(req.params.id);
  const data = parseSubject(req.body);
  await ensureCodeFree(data.code, subject._id);
  subject.set(data);
  await subject.save();
  res.json(subject);
};
export const deleteSubject = async (req, res) => {
  const subject = await findSubject(req.params.id);

  // Đếm song song số câu hỏi và số đề thi đang dùng môn này
  const [questionCount, examCount] = await Promise.all([
    Question.countDocuments({ subject: subject._id }),
    Exam.countDocuments({ subject: subject._id }),
  ]);

  if (questionCount > 0 || examCount > 0) {
    throw new ApiError(
      409,
      `Không thể xóa: môn đang có ${questionCount} câu hỏi và ${examCount} đề thi`,
    );
  }

  await subject.deleteOne();
  res.json({ message: 'Đã xóa môn học' });
};