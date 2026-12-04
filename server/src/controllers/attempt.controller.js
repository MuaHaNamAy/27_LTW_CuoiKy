import { Attempt } from '../models/Attempt.js';
import { buildPageResult, parsePagination } from '../utils/pagination.js';
import { Exam } from '../models/Exam.js';
import { Question } from '../models/Question.js';
import * as ApiErrorMod from '../utils/ApiError.js';

const ApiError = ApiErrorMod.ApiError || ApiErrorMod.default;

const createApiError = (statusCode, message) => {
  const err = new ApiError(statusCode, message);
  if (typeof err.message !== 'string' || !err.message || err.message === String(statusCode)) {
    const swapped = new ApiError(message, statusCode);
    swapped.statusCode = statusCode;
    return swapped;
  }
  err.statusCode = err.statusCode || statusCode;
  return err;
};

// 1. Hàm trộn mảng ngẫu nhiên theo thuật toán Fisher-Yates
const shuffleArray = (array) => {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

// 2. Chuẩn hóa danh sách đáp án của 1 câu hỏi để luôn có optionId thống nhất
const normalizeOptions = (question) => {
  return (question.options || []).map((opt, idx) => ({
    optionId: opt._id ? opt._id.toString() : String(idx),
    text: opt.text || opt.content || String(opt),
    isCorrect:
      opt.isCorrect === true ||
      (question.correctOption !== undefined &&
        String(question.correctOption) === String(opt._id ?? idx)),
  }));
};

// 3. Hàm chấm điểm và khóa trạng thái bài thi (chống nộp trùng)
const finalizeAndGradeAttempt = async ({
  attempt,
  submittedAnswers = [],
  tabSwitchCount = 0,
  autoSubmitted = false,
}) => {
  const answerMap = new Map();
  // Ưu tiên đáp án đã lưu sẵn trên attempt (nếu có), sau đó ghi đè bằng đáp án client gửi lên
  (attempt.answers || []).forEach((a) => {
    if (a.selectedOptionId) {
      answerMap.set(a.questionId.toString(), a.selectedOptionId);
    }
  });
  (submittedAnswers || []).forEach((a) => {
    if (a?.questionId) {
      answerMap.set(String(a.questionId), a.selectedOptionId || null);
    }
  });

  const questionIds = attempt.shuffledQuestions.map((sq) => sq.questionId);
  const questions = await Question.find({ _id: { $in: questionIds } }).lean();
  const questionMap = new Map(questions.map((q) => [q._id.toString(), q]));

  let totalScore = 0;
  let maxScore = 0;
  let correctCount = 0;
  const gradedAnswers = [];

  for (const item of attempt.shuffledQuestions) {
    const qId = item.questionId.toString();
    const q = questionMap.get(qId);
    if (!q) continue;

    const points = Number(q.points) > 0 ? Number(q.points) : 1;
    maxScore += points;

    const options = normalizeOptions(q);
    const correctOpt = options.find((o) => o.isCorrect);
    const selectedOptionId = answerMap.get(qId) || null;
    const isCorrect = Boolean(
      selectedOptionId && correctOpt && selectedOptionId === correctOpt.optionId
    );

    if (isCorrect) {
      correctCount += 1;
      totalScore += points;
    }

    gradedAnswers.push({
      questionId: q._id,
      selectedOptionId,
      isCorrect,
      pointsEarned: isCorrect ? points : 0,
    });
  }

  const totalQuestions = attempt.shuffledQuestions.length;
  const scoreOnTen =
    maxScore > 0 ? Number(((totalScore / maxScore) * 10).toFixed(2)) : 0;

  // Atomic update với điều kiện status: 'in_progress' để chống nộp trùng
  const updatedAttempt = await Attempt.findOneAndUpdate(
    { _id: attempt._id, status: 'in_progress' },
    {
      $set: {
        status: 'submitted',
        answers: gradedAnswers,
        submittedAt: new Date(),
        autoSubmitted: Boolean(autoSubmitted),
        tabSwitchCount: Math.max(attempt.tabSwitchCount || 0, Number(tabSwitchCount) || 0),
        score: scoreOnTen,      // Điểm thang 10 (khớp min: 0, max: 10 và TV1, TV2)
        rawScore: totalScore,   // Tổng điểm cộng dồn theo từng câu
        maxScore,
        correctCount,
        totalQuestions,
      },
    },
    { new: true }
  );

  // Nếu có request khác vừa nộp trước đó vài mili-giây, trả về bản đã nộp đó
  if (!updatedAttempt) {
    return Attempt.findById(attempt._id);
  }

  return updatedAttempt;
};

// 4. Đóng gói dữ liệu trả về client (ẩn toàn bộ đáp án đúng khi status === 'in_progress')
const buildAttemptPayload = async (attempt) => {
  const exam = await Exam.findById(attempt.exam)
    .select('title code examCode durationMinutes duration description')
    .lean();

  const questionIds = attempt.shuffledQuestions.map((sq) => sq.questionId);
  const questions = await Question.find({ _id: { $in: questionIds } }).lean();
  const questionMap = new Map(questions.map((q) => [q._id.toString(), q]));

  const isSubmitted = attempt.status === 'submitted';
  const answerMap = new Map(
    (attempt.answers || []).map((a) => [a.questionId.toString(), a])
  );

  const formattedQuestions = attempt.shuffledQuestions
    .map((sq, index) => {
      const qId = sq.questionId.toString();
      const q = questionMap.get(qId);
      if (!q) return null;

      const allOptions = normalizeOptions(q);
      const optionMap = new Map(allOptions.map((o) => [o.optionId, o]));

      // Sắp xếp đáp án đúng theo thứ tự đã trộn lưu trong attempt
      const orderedOptions = sq.optionOrder
        .map((optId) => optionMap.get(optId))
        .filter(Boolean)
        .map((opt) => {
          const baseOption = {
            optionId: opt.optionId,
            text: opt.text,
          };
          // Chỉ trả về isCorrect sau khi thí sinh đã nộp bài
          if (isSubmitted) {
            baseOption.isCorrect = opt.isCorrect;
          }
          return baseOption;
        });

      const userAnswer = answerMap.get(qId);

      const questionPayload = {
        index: index + 1,
        questionId: qId,
        content: q.content || q.text || q.question || '',
        points: Number(q.points) > 0 ? Number(q.points) : 1,
        options: orderedOptions,
        selectedOptionId: userAnswer?.selectedOptionId || null,
      };

      if (isSubmitted) {
        questionPayload.isCorrect = userAnswer?.isCorrect || false;
        questionPayload.pointsEarned = userAnswer?.pointsEarned || 0;
        questionPayload.explanation = q.explanation || '';
      }

      return questionPayload;
    })
    .filter(Boolean);

  return {
    _id: attempt._id,
    exam,
    status: attempt.status,
    startedAt: attempt.startedAt,
    expiresAt: attempt.expiresAt,
    submittedAt: attempt.submittedAt,
    autoSubmitted: attempt.autoSubmitted,
    tabSwitchCount: attempt.tabSwitchCount,
    score: isSubmitted ? (attempt.rawScore ?? attempt.score) : undefined,
    maxScore: isSubmitted ? attempt.maxScore : undefined,
    scoreOnTen: isSubmitted ? attempt.score : undefined,
    correctCount: isSubmitted ? attempt.correctCount : undefined,
    totalQuestions: formattedQuestions.length,
    questions: formattedQuestions,
  };
};

// [Thành viên 1] GET /api/attempts: lịch sử các lần thi của chính thí sinh đang đăng nhập
export const listMyAttempts = async (req, res) => {
  const pageInfo = parsePagination(req.query);
  const filter = { user: req.user._id };

  const [items, total] = await Promise.all([
    Attempt.find(filter).sort({ submittedAt: -1, createdAt: -1 }).skip(pageInfo.skip).limit(pageInfo.limit),
    Attempt.countDocuments(filter),
  ]);
  res.json(buildPageResult(items, total, pageInfo));
};

// [Thành viên 3] POST /api/attempts - Vào thi bằng mã đề hoặc examId
export const startAttempt = async (req, res, next) => {
  try {
    const { code, examId } = req.body;
    const userId = req.user._id;

    if (!code && !examId) {
      throw createApiError(400, 'Vui lòng nhập mã đề thi');
    }

    let exam;
    if (examId) {
      exam = await Exam.findById(examId);
    } else {
      const normalizedCode = String(code).trim().toUpperCase();
      exam = await Exam.findOne({
        $or: [{ code: normalizedCode }, { examCode: normalizedCode }],
      });
    }

    if (!exam) {
      throw createApiError(404, 'Không tìm thấy đề thi với mã đã nhập');
    }

    const now = new Date();
    const openTime = exam.startTime || exam.openAt;
    const closeTime = exam.endTime || exam.closeAt;

    if (openTime && now < new Date(openTime)) {
      throw createApiError(400, 'Kỳ thi chưa đến giờ mở đề');
    }
    if (closeTime && now > new Date(closeTime)) {
      throw createApiError(400, 'Kỳ thi đã kết thúc');
    }

    // Nếu thí sinh có lượt thi đang dở cho đề này
    const existingInProgress = await Attempt.findOne({
      exam: exam._id,
      user: userId,
      status: 'in_progress',
    });

    if (existingInProgress) {
      if (existingInProgress.expiresAt && now < new Date(existingInProgress.expiresAt)) {
        const payload = await buildAttemptPayload(existingInProgress);
        return res.status(200).json({ success: true, data: payload });
      }
      await finalizeAndGradeAttempt({
        attempt: existingInProgress,
        autoSubmitted: true,
      });
    }

    // Kiểm tra giới hạn số lần làm bài (nếu đề có cấu hình maxAttempts)
    if (exam.maxAttempts && exam.maxAttempts > 0) {
      const submittedCount = await Attempt.countDocuments({
        exam: exam._id,
        user: userId,
        status: 'submitted',
      });
      if (submittedCount >= exam.maxAttempts) {
        throw createApiError(
          400,
          `Bạn đã sử dụng hết ${exam.maxAttempts} lượt làm bài cho đề thi này`
        );
      }
    }

    const rawQuestions = exam.questions || [];
    const examQuestionIds = rawQuestions.map((item) =>
      item?.question ? item.question : item
    );

    const questions = await Question.find({ _id: { $in: examQuestionIds } }).lean();
    if (!questions.length) {
      throw createApiError(400, 'Đề thi chưa có câu hỏi');
    }

    const shuffledQuestions = shuffleArray(questions).map((q) => {
      const options = normalizeOptions(q);
      const shuffledOptionIds = shuffleArray(options).map((o) => o.optionId);
      return {
        questionId: q._id,
        optionOrder: shuffledOptionIds,
      };
    });

    const durationMinutes = Number(exam.durationMinutes || exam.duration || 45);
    const startedAt = new Date();
    const expiresAt = new Date(startedAt.getTime() + durationMinutes * 60 * 1000);

    const newAttempt = await Attempt.create({
      exam: exam._id,
      examTitle: exam.title || 'Bài thi trắc nghiệm',
      user: userId,
      status: 'in_progress',
      shuffledQuestions,
      answers: [],
      startedAt,
      expiresAt,
      totalQuestions: shuffledQuestions.length,
    });

    const payload = await buildAttemptPayload(newAttempt);
    return res.status(201).json({ success: true, data: payload });
  } catch (err) {
    next(err);
  }
};

// [Thành viên 3] GET /api/attempts/:id - Lấy thông tin bài thi hoặc kết quả
export const getAttemptById = async (req, res, next) => {
  try {
    const attempt = await Attempt.findById(req.params.id);
    if (!attempt) {
      throw createApiError(404, 'Không tìm thấy lượt làm bài');
    }

    const isOwner = attempt.user.toString() === req.user._id.toString();
    const isStaff = ['admin', 'lecturer'].includes(req.user.role);
    if (!isOwner && !isStaff) {
      throw createApiError(403, 'Bạn không có quyền truy cập lượt làm bài này');
    }

    // Nếu đang thi mà đồng hồ server đã hết giờ -> tự động chấm điểm
    if (
      attempt.status === 'in_progress' &&
      attempt.expiresAt &&
      new Date() >= new Date(attempt.expiresAt)
    ) {
      const graded = await finalizeAndGradeAttempt({
        attempt,
        autoSubmitted: true,
      });
      const payload = await buildAttemptPayload(graded);
      return res.json({ success: true, data: payload });
    }

    const payload = await buildAttemptPayload(attempt);
    return res.json({ success: true, data: payload });
  } catch (err) {
    next(err);
  }
};

// [Thành viên 3] POST /api/attempts/:id/submit - Nộp bài và chấm điểm
export const submitAttempt = async (req, res, next) => {
  try {
    const { answers = [], tabSwitchCount = 0, autoSubmitted = false } = req.body;
    const attempt = await Attempt.findById(req.params.id);

    if (!attempt) {
      throw createApiError(404, 'Không tìm thấy lượt làm bài');
    }

    if (attempt.user.toString() !== req.user._id.toString()) {
      throw createApiError(403, 'Bạn không có quyền nộp bài thi này');
    }

    // Chống nộp trùng: nếu đã submitted rồi thì trả về luôn kết quả đã chấm
    if (attempt.status === 'submitted') {
      const payload = await buildAttemptPayload(attempt);
      return res.status(200).json({
        success: true,
        message: 'Bài thi đã được nộp trước đó',
        data: payload,
      });
    }

    // Kiểm tra giờ server (cho phép ân hạn 5 giây độ trễ mạng)
    const now = new Date();
    const isOvertime = attempt.expiresAt
      ? now > new Date(new Date(attempt.expiresAt).getTime() + 5000)
      : false;

    const gradedAttempt = await finalizeAndGradeAttempt({
      attempt,
      submittedAnswers: answers,
      tabSwitchCount,
      autoSubmitted: autoSubmitted || isOvertime,
    });

    const payload = await buildAttemptPayload(gradedAttempt);
    return res.status(200).json({
      success: true,
      data: payload,
    });
  } catch (err) {
    next(err);
  }
};