import mongoose from 'mongoose';
import { DIFFICULTIES } from '../constants.js';
import { Attempt } from '../models/Attempt.js';
import { Exam } from '../models/Exam.js';
import { Question } from '../models/Question.js';
import { Subject } from '../models/Subject.js';
import { ApiError } from '../utils/ApiError.js';
import { buildPageResult, parsePagination } from '../utils/pagination.js';

const CODE_RE = /^[A-Z0-9-]{3,20}$/; // mã đề: chữ in hoa, số, dấu gạch ngang
const MAX_QUESTIONS = 100;
const LEVEL_LABELS = { easy: 'Dễ', medium: 'Trung bình', hard: 'Khó' };

const toObjectId = (id) => new mongoose.Types.ObjectId(id);
const isIntInRange = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const parseDate = (value) => (typeof value === 'string' && value ? new Date(value) : new Date(Number.NaN));

// Trạng thái đề tính theo giờ hiện tại: sắp mở / đang mở / đã đóng
export const examStatus = ({ openAt, closeAt }, now = new Date()) => {
  if (now < openAt) return 'upcoming';
  if (now > closeAt) return 'closed';
  return 'open';
};

// Tìm đề theo id và kiểm tra đề có phải của giảng viên đang đăng nhập không
const findOwnedExam = async (id, user) => {
  const exam = mongoose.isValidObjectId(id) ? await Exam.findById(id) : null;
  if (!exam) throw new ApiError(404, 'Không tìm thấy đề thi');
  if (!exam.createdBy.equals(user._id)) throw new ApiError(403, 'Đây không phải đề thi của bạn');
  return exam;
};

// Kiểm tra thông tin chung của đề. Trả về lỗi từng ô và dữ liệu đã làm sạch.
const parseExamFields = async (body = {}) => {
  const { title, code, subject, durationMinutes, maxAttempts, openAt, closeAt } = body;
  const errors = {};
  const data = {
    title: typeof title === 'string' ? title.trim() : '',
    code: typeof code === 'string' ? code.trim().toUpperCase() : '',
    subject,
    durationMinutes: Number(durationMinutes),
    maxAttempts: Number(maxAttempts),
    openAt: parseDate(openAt),
    closeAt: parseDate(closeAt),
  };

  if (data.title.length < 3 || data.title.length > 120) errors.title = 'Tên đề cần từ 3 đến 120 ký tự';
  if (!CODE_RE.test(data.code)) errors.code = 'Mã đề gồm 3–20 ký tự: chữ in hoa, số hoặc dấu gạch ngang';
  if (typeof subject !== 'string' || !mongoose.isValidObjectId(subject) || !(await Subject.exists({ _id: subject }))) {
    errors.subject = 'Môn học không tồn tại';
  }
  if (!isIntInRange(data.durationMinutes, 1, 300)) errors.durationMinutes = 'Thời gian làm bài từ 1 đến 300 phút';
  if (!isIntInRange(data.maxAttempts, 1, 10)) errors.maxAttempts = 'Số lần thi tối đa từ 1 đến 10';
  if (Number.isNaN(data.openAt.getTime())) errors.openAt = 'Vui lòng chọn giờ mở đề';
  if (Number.isNaN(data.closeAt.getTime())) errors.closeAt = 'Vui lòng chọn giờ đóng đề';
  else if (!errors.openAt && data.closeAt <= data.openAt) errors.closeAt = 'Giờ đóng phải sau giờ mở';

  return { errors, data };
};

// Lấy danh sách câu cho đề:
//  - mode 'random': bốc ngẫu nhiên theo độ khó, body.random = { easy: 2, medium: 1, hard: 0 }
//  - còn lại: chọn tay, body.questions = [id, id, ...]
// Chỉ dùng câu trong ngân hàng của chính giảng viên và đúng môn của đề.
const pickQuestions = async (body, { subject, teacherId }, errors) => {
  if (errors.subject) return [];
  const subjectId = toObjectId(subject);

  if (body?.mode === 'random') {
    const wanted = DIFFICULTIES.map((level) => ({ level, count: Number(body.random?.[level] ?? 0) }));
    if (wanted.some(({ count }) => !isIntInRange(count, 0, MAX_QUESTIONS))) {
      errors.random = 'Số câu mỗi mức độ phải là số nguyên từ 0 trở lên';
      return [];
    }
    const total = wanted.reduce((sum, { count }) => sum + count, 0);
    if (total < 1 || total > MAX_QUESTIONS) {
      errors.random = `Tổng số câu phải từ 1 đến ${MAX_QUESTIONS}`;
      return [];
    }
    // $sample bốc ngẫu nhiên ngay trong MongoDB
    const groups = await Promise.all(
      wanted.map(({ level, count }) => (count
        ? Question.aggregate([
          { $match: { createdBy: teacherId, subject: subjectId, difficulty: level } },
          { $sample: { size: count } },
          { $project: { _id: 1 } },
        ])
        : [])),
    );
    // Ngân hàng ít câu hơn số cần thì báo rõ thiếu mức nào
    const shortages = wanted
      .map(({ level, count }, index) => ({ level, count, have: groups[index].length }))
      .filter(({ count, have }) => have < count);
    if (shortages.length) {
      errors.random = `Ngân hàng không đủ câu: ${shortages
        .map(({ level, count, have }) => `${LEVEL_LABELS[level]} cần ${count}, chỉ có ${have}`)
        .join('; ')}`;
      return [];
    }
    return groups.flat().map(({ _id }) => _id);
  }

  const ids = Array.isArray(body?.questions) ? body.questions : [];
  const validIds = [...new Set(ids.filter((id) => typeof id === 'string' && mongoose.isValidObjectId(id)))];
  if (!validIds.length || validIds.length !== ids.length) {
    errors.questions = 'Hãy chọn ít nhất 1 câu hỏi, không chọn trùng';
    return [];
  }
  if (validIds.length > MAX_QUESTIONS) {
    errors.questions = `Một đề có tối đa ${MAX_QUESTIONS} câu`;
    return [];
  }
  // $in: đếm xem tất cả id gửi lên có đúng là câu của giảng viên này, đúng môn không
  const found = await Question.countDocuments({ _id: { $in: validIds }, createdBy: teacherId, subject: subjectId });
  if (found !== validIds.length) {
    errors.questions = 'Có câu hỏi không thuộc ngân hàng của bạn hoặc không đúng môn đã chọn';
    return [];
  }
  return validIds.map(toObjectId);
};

const ensureCodeFree = async (code, exceptId) => {
  if (await Exam.exists({ code, ...(exceptId && { _id: { $ne: exceptId } }) })) {
    throw new ApiError(409, 'Mã đề đã tồn tại', { code: 'Mã đề này đã được dùng cho đề khác' });
  }
};

// GET /api/exams?q=&status=open|upcoming|closed&page=&limit=
export const listMyExams = async (req, res) => {
  const { q, status } = req.query;
  const paging = parsePagination(req.query);
  const now = new Date();
  const filter = { createdBy: req.user._id };
  if (typeof q === 'string' && q.trim()) {
    const pattern = { $regex: escapeRegex(q.trim()), $options: 'i' };
    filter.$or = [{ title: pattern }, { code: pattern }]; // tìm theo tên hoặc mã đề
  }
  if (status === 'open') Object.assign(filter, { openAt: { $lte: now }, closeAt: { $gte: now } });
  if (status === 'upcoming') filter.openAt = { $gt: now };
  if (status === 'closed') filter.closeAt = { $lt: now };

  const [exams, total] = await Promise.all([
    Exam.find(filter).populate('subject', 'code name').sort({ createdAt: -1 }).skip(paging.skip).limit(paging.limit).lean(),
    Exam.countDocuments(filter),
  ]);
  const items = exams.map(({ questions, ...exam }) => ({
    ...exam,
    questionCount: questions.length,
    status: examStatus(exam, now),
  }));
  res.json(buildPageResult(items, total, paging));
};

// GET /api/exams/question-counts?subject=: số câu theo từng độ khó (Aggregation $group)
export const getQuestionCounts = async (req, res) => {
  const { subject } = req.query;
  if (typeof subject !== 'string' || !mongoose.isValidObjectId(subject)) {
    throw new ApiError(400, 'Thiếu hoặc sai môn học');
  }
  const groups = await Question.aggregate([
    { $match: { createdBy: req.user._id, subject: toObjectId(subject) } },
    { $group: { _id: '$difficulty', count: { $sum: 1 } } },
  ]);
  const counts = Object.fromEntries(DIFFICULTIES.map((level) => [level, 0]));
  groups.forEach(({ _id, count }) => { counts[_id] = count; });
  res.json(counts);
};

// GET /api/exams/:id
export const getExam = async (req, res) => {
  const exam = await findOwnedExam(req.params.id, req.user);
  await exam.populate([
    { path: 'subject', select: 'code name' },
    { path: 'questions', select: 'content type difficulty' },
  ]);
  const hasAttempts = Boolean(await Attempt.exists({ exam: exam._id }));
  res.json({ ...exam.toObject(), status: examStatus(exam), hasAttempts });
};

// Các cách sắp xếp bảng điểm mà client được chọn (không nhận tên trường tùy ý từ query)
const RESULT_SORTS = {
  '-score': { score: -1, submittedAt: 1 }, // điểm cao trước, cùng điểm thì ai nộp trước đứng trước
  score: { score: 1, submittedAt: 1 },
  '-submittedAt': { submittedAt: -1 },
  name: { 'student.name': 1 },
};

// GET /api/exams/:id/attempts: bảng điểm các bài đã nộp của một đề (có phân trang, sắp xếp)
export const getExamAttempts = async (req, res) => {
  const exam = await findOwnedExam(req.params.id, req.user);
  const pageInfo = parsePagination(req.query, 10);
  const sort = Object.hasOwn(RESULT_SORTS, req.query.sort) ? req.query.sort : '-score';

  const [result] = await Attempt.aggregate([
    { $match: { exam: exam._id, status: 'submitted' } },
    // Ghép thông tin thí sinh từ collection users (giống JOIN trong SQL)
    { $lookup: { from: 'users', localField: 'user', foreignField: '_id', as: 'student' } },
    { $unwind: '$student' },
    { $sort: { ...RESULT_SORTS[sort], _id: 1 } },
    {
      // $facet: chạy 2 nhánh trên cùng dữ liệu, một nhánh lấy trang hiện tại, một nhánh đếm tổng
      $facet: {
        items: [
          { $skip: pageInfo.skip },
          { $limit: pageInfo.limit },
          {
            $project: {
              score: 1, correctCount: 1, totalQuestions: 1, startedAt: 1, submittedAt: 1, autoSubmitted: 1,
              student: { _id: '$student._id', name: '$student.name', email: '$student.email' },
            },
          },
        ],
        total: [{ $count: 'count' }],
      },
    },
  ]).collation({ locale: 'vi' }); // sắp xếp tên theo bảng chữ cái tiếng Việt

  res.json({ ...buildPageResult(result.items, result.total[0]?.count ?? 0, pageInfo), sort });
};

// Khoảng điểm của phổ điểm: [0,1), [1,2), ..., [9,10]. Mốc cuối 10.01 để điểm 10 rơi vào cột 9–10.
const SCORE_BOUNDARIES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10.01];

// GET /api/exams/:id/stats: điểm trung bình, cao nhất, thấp nhất, số đạt và phổ điểm.
// Thí sinh thi nhiều lần chỉ tính lượt điểm cao nhất, để không làm lệch thống kê.
export const getExamStats = async (req, res) => {
  const exam = await findOwnedExam(req.params.id, req.user);

  const [[stats], inProgress] = await Promise.all([
    Attempt.aggregate([
      { $match: { exam: exam._id, status: 'submitted' } },
      { $sort: { score: -1 } },
      { $group: { _id: '$user', score: { $first: '$score' }, attempts: { $sum: 1 } } },
      {
        $facet: {
          summary: [
            {
              $group: {
                _id: null,
                students: { $sum: 1 },
                submitted: { $sum: '$attempts' },
                average: { $avg: '$score' },
                highest: { $max: '$score' },
                lowest: { $min: '$score' },
                passed: { $sum: { $cond: [{ $gte: ['$score', 5] }, 1, 0] } },
              },
            },
          ],
          // $bucket: chia điểm vào từng khoảng rồi đếm số thí sinh mỗi khoảng
          distribution: [
            { $bucket: { groupBy: '$score', boundaries: SCORE_BOUNDARIES, default: 'other', output: { count: { $sum: 1 } } } },
          ],
        },
      },
    ]),
    Attempt.countDocuments({ exam: exam._id, status: 'in_progress' }),
  ]);

  const summary = stats.summary[0] ?? { students: 0, submitted: 0, average: null, highest: null, lowest: null, passed: 0 };
  const countByBucket = new Map(stats.distribution.map(({ _id, count }) => [_id, count]));
  // Trả đủ 10 khoảng, kể cả khoảng không có ai, để client vẽ biểu đồ luôn
  const distribution = SCORE_BOUNDARIES.slice(0, -1).map((from) => ({
    from,
    to: from + 1,
    count: countByBucket.get(from) ?? 0,
  }));

  res.json({
    exam: { _id: exam._id, code: exam.code, title: exam.title },
    students: summary.students,
    submitted: summary.submitted,
    inProgress,
    average: summary.average === null ? null : Math.round(summary.average * 100) / 100,
    highest: summary.highest,
    lowest: summary.lowest,
    passed: summary.passed,
    distribution,
  });
};

// POST /api/exams
export const createExam = async (req, res) => {
  const { errors, data } = await parseExamFields(req.body);
  const questions = await pickQuestions(req.body, { subject: data.subject, teacherId: req.user._id }, errors);
  if (Object.keys(errors).length) throw new ApiError(400, 'Dữ liệu không hợp lệ', errors);
  await ensureCodeFree(data.code);
  const exam = await Exam.create({ ...data, questions, createdBy: req.user._id });
  res.status(201).json(exam);
};

// PUT /api/exams/:id
export const updateExam = async (req, res) => {
  const exam = await findOwnedExam(req.params.id, req.user);
  const { errors, data } = await parseExamFields(req.body);
  const questions = await pickQuestions(req.body, { subject: data.subject, teacherId: req.user._id }, errors);
  if (Object.keys(errors).length) throw new ApiError(400, 'Dữ liệu không hợp lệ', errors);
  await ensureCodeFree(data.code, exam._id);

  // Đề đã có người thi: không đổi môn, câu hỏi, thời gian làm bài (để điểm đã chấm vẫn đúng)
  if (await Attempt.exists({ exam: exam._id })) {
    const sameQuestions = questions.length === exam.questions.length
      && questions.every((id, index) => String(id) === String(exam.questions[index]));
    if (!sameQuestions || data.durationMinutes !== exam.durationMinutes || data.subject !== String(exam.subject)) {
      throw new ApiError(409, 'Đề đã có người thi nên không đổi được môn, câu hỏi hay thời gian làm bài');
    }
  }

  exam.set({ ...data, questions });
  await exam.save();
  res.json(exam);
};

// DELETE /api/exams/:id
export const deleteExam = async (req, res) => {
  const exam = await findOwnedExam(req.params.id, req.user);
  if (await Attempt.exists({ exam: exam._id })) {
    throw new ApiError(409, 'Đề đã có người thi nên không xóa được. Bạn có thể đổi giờ đóng để đóng đề sớm.');
  }
  await exam.deleteOne();
  res.json({ message: 'Đã xóa đề thi' });
};
// GET /api/exams/open: các đề đang mở, cho thí sinh
export const listOpenExams = async (req, res) => {
  const now = new Date();
  const exams = await Exam.find({ openAt: { $lte: now }, closeAt: { $gte: now } })
    .populate('subject', 'code name')
    .sort({ closeAt: 1 }) // đề sắp đóng hiện lên trước
    .lean();

  // Aggregation: với mỗi đề, đếm số bài thí sinh này ĐÃ NỘP
  // và lấy id lượt thi đang làm dở (nếu có) để hiện nút "Làm tiếp"
  const used = await Attempt.aggregate([
    { $match: { user: req.user._id, exam: { $in: exams.map((exam) => exam._id) } } },
    {
      $group: {
        _id: '$exam',
        submitted: { $sum: { $cond: [{ $eq: ['$status', 'submitted'] }, 1, 0] } },
        inProgressId: { $max: { $cond: [{ $eq: ['$status', 'in_progress'] }, '$_id', null] } },
      },
    },
  ]);
  const usedByExam = new Map(used.map((item) => [String(item._id), item]));

  // Không gửi danh sách câu hỏi cho thí sinh, chỉ gửi số câu
  const items = exams.map(({ questions, createdBy, ...exam }) => {
    const usage = usedByExam.get(String(exam._id));
    const attemptsUsed = usage?.submitted ?? 0;
    const inProgressAttemptId = usage?.inProgressId ?? null;
    return {
      ...exam,
      questionCount: questions.length,
      attemptsUsed,
      inProgressAttemptId,
      // Đang làm dở thì luôn được làm tiếp; chưa thì còn lượt mới được vào thi
      canStart: Boolean(inProgressAttemptId) || attemptsUsed < exam.maxAttempts,
    };
  });
  res.json({ data: items });
};