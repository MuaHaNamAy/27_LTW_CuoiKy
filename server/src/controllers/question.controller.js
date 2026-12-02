import { parse } from 'csv-parse/sync';
import { Question } from '../models/Question.js';
import { Subject } from '../models/Subject.js';
import { ApiError } from '../utils/ApiError.js';
import { DIFFICULTIES, MAX_OPTIONS } from '../constants.js';
import { buildPageResult, parsePagination } from '../utils/pagination.js';
import { isObjectId, sanitizeQuestion, validateQuestionInput } from '../utils/validators.js';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'].slice(0, MAX_OPTIONS);
const MAX_CSV_ROWS = 200; // app.js giới hạn body 100kb nên không nên nhập quá nhiều dòng một lần

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Giảng viên chỉ thấy câu hỏi của mình, admin thấy tất cả
const buildFilter = ({ search, subject, difficulty }, user) => {
  const filter = {};
  if (user.role !== 'admin') filter.createdBy = user._id;

  if (typeof search === 'string' && search.trim()) {
    filter.content = { $regex: escapeRegex(search.trim()), $options: 'i' };
  }
  if (subject) {
    if (!isObjectId(subject)) throw new ApiError(400, 'Mã môn học không hợp lệ');
    filter.subject = subject;
  }
  if (difficulty) {
    const list = String(difficulty).split(',').filter((d) => DIFFICULTIES.includes(d));
    if (list.length) filter.difficulty = { $in: list };
  }
  return filter;
};

const loadQuestion = async (id, user) => {
  if (!isObjectId(id)) throw new ApiError(400, 'Mã câu hỏi không hợp lệ');
  const question = await Question.findById(id);
  if (!question) throw new ApiError(404, 'Không tìm thấy câu hỏi');
  if (user.role !== 'admin' && !question.createdBy.equals(user._id)) {
    throw new ApiError(403, 'Bạn không có quyền với câu hỏi này');
  }
  return question;
};

const assertValidBody = async (body) => {
  const errors = validateQuestionInput(body);
  if (Object.keys(errors).length) throw new ApiError(400, 'Dữ liệu không hợp lệ', errors);
  if (!(await Subject.exists({ _id: body.subject }))) {
    throw new ApiError(400, 'Dữ liệu không hợp lệ', { subject: 'Môn học không tồn tại' });
  }
};

export const listQuestions = async (req, res) => {
  const pageInfo = parsePagination(req.query);
  const filter = buildFilter(req.query, req.user);

  const [items, total] = await Promise.all([
    Question.find(filter)
      .populate('subject', 'name code')
      .sort({ createdAt: -1 })
      .skip(pageInfo.skip)
      .limit(pageInfo.limit),
    Question.countDocuments(filter),
  ]);
  res.json(buildPageResult(items, total, pageInfo));
};

export const getQuestion = async (req, res) => {
  const question = await loadQuestion(req.params.id, req.user);
  await question.populate('subject', 'name code');
  res.json(question);
};

export const createQuestion = async (req, res) => {
  await assertValidBody(req.body);
  const question = await Question.create({ ...sanitizeQuestion(req.body), createdBy: req.user._id });
  await question.populate('subject', 'name code');
  res.status(201).json(question);
};

export const updateQuestion = async (req, res) => {
  const question = await loadQuestion(req.params.id, req.user);
  await assertValidBody(req.body);
  question.set(sanitizeQuestion(req.body));
  await question.save();
  await question.populate('subject', 'name code');
  res.json(question);
};

export const deleteQuestion = async (req, res) => {
  const question = await loadQuestion(req.params.id, req.user);
  await question.deleteOne();
  res.json({ message: 'Đã xóa câu hỏi' });
};

// POST /api/questions/import  body: { csv: "<nội dung file csv>" }
// Cột: content, subject (mã môn), difficulty, optionA..optionF, correct (vd: A hoặc A|C)
export const importQuestions = async (req, res) => {
  const { csv } = req.body ?? {};
  if (typeof csv !== 'string' || !csv.trim()) throw new ApiError(400, 'Thiếu nội dung file CSV');

  let rows;
  try {
    // Cho phép cả dấu phẩy và chấm phẩy (Excel tiếng Việt hay xuất dấu chấm phẩy)
    rows = parse(csv, { columns: true, skip_empty_lines: true, trim: true, bom: true, delimiter: [',', ';'] });
  } catch {
    throw new ApiError(400, 'File CSV không đúng định dạng');
  }
  if (rows.length === 0) throw new ApiError(400, 'File CSV không có dòng dữ liệu nào');
  if (rows.length > MAX_CSV_ROWS) throw new ApiError(400, `Mỗi lần nhập tối đa ${MAX_CSV_ROWS} câu hỏi`);

  const subjects = await Subject.find();
  const subjectByCode = new Map(subjects.map((s) => [s.code, s]));

  const valid = [];
  const failed = [];

  rows.forEach((row, index) => {
    const rowNumber = index + 2; // dòng 1 là tiêu đề
    const subject = subjectByCode.get(String(row.subject || '').toUpperCase());
    const correctLetters = String(row.correct || '')
      .toUpperCase()
      .split(/[|;,\s]+/)
      .filter(Boolean);

    const filled = OPTION_LETTERS.map((letter) => ({ letter, text: row[`option${letter}`] })).filter(
      (o) => o.text
    );
    const input = {
      content: row.content,
      subject: subject ? String(subject._id) : '',
      difficulty: String(row.difficulty || '').toLowerCase(),
      options: filled.map(({ letter, text }) => ({ text, isCorrect: correctLetters.includes(letter) })),
    };

    const errors = validateQuestionInput(input);
    if (!subject) errors.subject = `Mã môn "${row.subject || ''}" không tồn tại`;
    if (!correctLetters.every((l) => filled.some((o) => o.letter === l))) {
      errors.correct = 'Đáp án đúng trỏ tới đáp án không có nội dung';
    }

    if (Object.keys(errors).length) {
      failed.push({ row: rowNumber, message: Object.values(errors).join('; ') });
    } else {
      valid.push({ ...sanitizeQuestion(input), createdBy: req.user._id });
    }
  });

  if (valid.length === 0) throw new ApiError(400, 'Không có dòng nào hợp lệ', { failed });

  const created = await Question.create(valid);
  res.status(201).json({ created: created.length, failed });
};