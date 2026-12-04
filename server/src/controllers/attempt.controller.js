import { Attempt } from '../models/Attempt.js';
import { buildPageResult, parsePagination } from '../utils/pagination.js';
import { Exam } from '../models/Exam.js';
import { Question } from '../models/Question.js';
import { ApiError } from '../utils/ApiError.js';

// Trộn mảng ngẫu nhiên theo thuật toán Fisher-Yates
const shuffleArray = (array) => {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

// Chuẩn hóa danh sách phương án trả lời của 1 câu hỏi
const normalizeOptions = (question) =>
  (question.options || []).map((opt, idx) => ({
    optionId: opt._id ? opt._id.toString() : String(idx),
    text: opt.text,
    isCorrect: opt.isCorrect === true,
  }));

// Chấm điểm (hỗ trợ cả câu 1 đáp án và nhiều đáp án) và khóa trạng thái bài thi
const finalizeAndGradeAttempt = async ({
  attempt,
  submittedAnswers = [],
  tabSwitchCount = 0,
  autoSubmitted = false,
}) => {
  const answerMap = new Map();
  (attempt.answers || []).forEach((a) => {
    if (Array.isArray(a.selectedOptionIds) && a.selectedOptionIds.length > 0) {
      answerMap.set(a.questionId.toString(), a.selectedOptionIds.map(String));
    }
  });
  (submittedAnswers || []).forEach((a) => {
    if (a?.questionId) {
      const ids = Array.isArray(a.selectedOptionIds)
        ? a.selectedOptionIds.map(String)
        : a.selectedOptionId
          ? [String(a.selectedOptionId)]
          : [];
      answerMap.set(String(a.questionId), ids);
    }
  });

  const questionIds = attempt.shuffledQuestions.map((sq) => sq.questionId);
  const questions = await Question.find({ _id: { $in: questionIds } }).lean();
  const questionMap = new Map(questions.map((q) => [q._id.toString(), q]));

  let correctCount = 0;
  const gradedAnswers = [];

  for (const item of attempt.shuffledQuestions) {
    const qId = item.questionId.toString();
    const q = questionMap.get(qId);
    if (!q) continue;

    const options = normalizeOptions(q);
    const validOptionIdSet = new Set(options.map((o) => o.optionId));
    const correctOptionIds = options
      .filter((o) => o.isCorrect)
      .map((o) => o.optionId);

    // Lọc các optionId hợp lệ và loại bỏ trùng lặp
    const uniqueSelectedIds = [
      ...new Set(
        (answerMap.get(qId) || []).filter((id) => validOptionIdSet.has(id))
      ),
    ];

    // Chỉ tính đúng khi chọn đủ tất cả đáp án đúng và không chọn thừa đáp án sai
    const isCorrect =
      correctOptionIds.length > 0 &&
      uniqueSelectedIds.length === correctOptionIds.length &&
      correctOptionIds.every((id) => uniqueSelectedIds.includes(id));

    if (isCorrect) {
      correctCount += 1;
    }

    gradedAnswers.push({
      questionId: q._id,
      selectedOptionIds: uniqueSelectedIds,
      isCorrect,
    });
  }

  const totalQuestions = attempt.shuffledQuestions.length;
  const score =
    totalQuestions > 0
      ? Number(((correctCount / totalQuestions) * 10).toFixed(2))
      : 0;

  const updatedAttempt = await Attempt.findOneAndUpdate(
    { _id: attempt._id, status: 'in_progress' },
    {
      $set: {
        status: 'submitted',
        answers: gradedAnswers,
        submittedAt: new Date(),
        autoSubmitted: Boolean(autoSubmitted),
        tabSwitchCount: Math.max(
          attempt.tabSwitchCount || 0,
          Number(tabSwitchCount) || 0
        ),
        score,
        correctCount,
        totalQuestions,
      },
    },
    { new: true }
  );

  if (!updatedAttempt) {
    return Attempt.findById(attempt._id);
  }

  return updatedAttempt;
};

// Đóng gói dữ liệu trả về client (ẩn đáp án đúng khi status === 'in_progress')
const buildAttemptPayload = async (attempt) => {
  const exam = await Exam.findById(attempt.exam)
    .select('title code durationMinutes description')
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

      const orderedOptions = sq.optionOrder
        .map((optId) => optionMap.get(optId))
        .filter(Boolean)
        .map((opt) => {
          const baseOption = {
            optionId: opt.optionId,
            text: opt.text,
          };
          if (isSubmitted) {
            baseOption.isCorrect = opt.isCorrect;
          }
          return baseOption;
        });

      const userAnswer = answerMap.get(qId);

      const questionPayload = {
        index: index + 1,
        questionId: qId,
        type: q.type || 'single',
        content: q.content || '',
        options: orderedOptions,
        selectedOptionIds: userAnswer?.selectedOptionIds || [],
      };

      if (isSubmitted) {
        questionPayload.isCorrect = userAnswer?.isCorrect || false;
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
    score: isSubmitted ? attempt.score : undefined,
    correctCount: isSubmitted ? attempt.correctCount : undefined,
    totalQuestions: formattedQuestions.length,
    questions: formattedQuestions,
  };
};

// [Thành viên 1] GET /api/attempts: lịch sử các lần thi đã nộp của thí sinh
export const listMyAttempts = async (req, res) => {
  const pageInfo = parsePagination(req.query);
  const filter = { user: req.user._id, status: { $ne: 'in_progress' } };

  const [items, total] = await Promise.all([
    Attempt.find(filter)
      .sort({ submittedAt: -1, createdAt: -1 })
      .skip(pageInfo.skip)
      .limit(pageInfo.limit),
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
      throw new ApiError(400, 'Vui lòng nhập mã đề thi');
    }

    const exam = examId
      ? await Exam.findById(examId)
      : await Exam.findOne({ code: String(code).trim().toUpperCase() });

    if (!exam) {
      throw new ApiError(404, 'Không tìm thấy đề thi với mã đã nhập');
    }

    const now = new Date();
    if (exam.openAt && now < new Date(exam.openAt)) {
      throw new ApiError(400, 'Kỳ thi chưa đến giờ mở đề');
    }
    if (exam.closeAt && now > new Date(exam.closeAt)) {
      throw new ApiError(400, 'Kỳ thi đã kết thúc');
    }

    // Khôi phục lượt thi đang làm dở nếu vẫn còn thời gian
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

    if (exam.maxAttempts && exam.maxAttempts > 0) {
      const submittedCount = await Attempt.countDocuments({
        exam: exam._id,
        user: userId,
        status: 'submitted',
      });
      if (submittedCount >= exam.maxAttempts) {
        throw new ApiError(
          400,
          `Bạn đã sử dụng hết ${exam.maxAttempts} lượt làm bài cho đề thi này`
        );
      }
    }

    const examQuestionIds = (exam.questions || []).map((item) =>
      item?.question ? item.question : item
    );

    const questions = await Question.find({ _id: { $in: examQuestionIds } }).lean();
    if (!questions.length) {
      throw new ApiError(400, 'Đề thi chưa có câu hỏi');
    }

    const shuffledQuestions = shuffleArray(questions).map((q) => {
      const options = normalizeOptions(q);
      const shuffledOptionIds = shuffleArray(options).map((o) => o.optionId);
      return {
        questionId: q._id,
        optionOrder: shuffledOptionIds,
      };
    });

    const durationMinutes = Number(exam.durationMinutes || 45);
    const startedAt = new Date();
    const expiresAt = new Date(startedAt.getTime() + durationMinutes * 60 * 1000);

    const newAttempt = await Attempt.create({
      exam: exam._id,
      examTitle: exam.title,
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
      throw new ApiError(404, 'Không tìm thấy lượt làm bài');
    }

    const isOwner = attempt.user.toString() === req.user._id.toString();
    const isStaff = ['admin', 'lecturer'].includes(req.user.role);
    if (!isOwner && !isStaff) {
      throw new ApiError(403, 'Bạn không có quyền truy cập lượt làm bài này');
    }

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
      throw new ApiError(404, 'Không tìm thấy lượt làm bài');
    }

    if (attempt.user.toString() !== req.user._id.toString()) {
      throw new ApiError(403, 'Bạn không có quyền nộp bài thi này');
    }

    if (attempt.status === 'submitted') {
      const payload = await buildAttemptPayload(attempt);
      return res.status(200).json({
        success: true,
        message: 'Bài thi đã được nộp trước đó',
        data: payload,
      });
    }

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