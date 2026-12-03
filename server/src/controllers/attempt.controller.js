import { Attempt } from '../models/Attempt.js';
import { buildPageResult, parsePagination } from '../utils/pagination.js';
import Exam from '../models/Exam.js';
import Question from '../models/Question.js';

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
        score: totalScore,
        maxScore,
        scoreOnTen,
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
    score: isSubmitted ? attempt.score : undefined,
    maxScore: isSubmitted ? attempt.maxScore : undefined,
    scoreOnTen: isSubmitted ? attempt.scoreOnTen : undefined,
    correctCount: isSubmitted ? attempt.correctCount : undefined,
    totalQuestions: formattedQuestions.length,
    questions: formattedQuestions,
  };
};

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
