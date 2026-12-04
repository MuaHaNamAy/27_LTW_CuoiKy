import mongoose from 'mongoose';

const answerSchema = new mongoose.Schema(
  {
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Question',
      required: true,
    },
    selectedOptionId: {
      type: String,
      default: null,
    },
    isCorrect: {
      type: Boolean,
      default: false,
    },
    pointsEarned: {
      type: Number,
      default: 0,
    },
  },
  { _id: false }
);

const shuffledQuestionSchema = new mongoose.Schema(
  {
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Question',
      required: true,
    },
    optionOrder: [{ type: String }],
  },
  { _id: false }
);

// Model tối thiểu phục vụ "lịch sử thi". Người làm chức năng làm bài/nộp bài sẽ bổ sung
// thêm các trường (answers, status, ...) và tạo bản ghi khi thí sinh nộp bài.
const attemptSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    exam: { type: mongoose.Schema.Types.ObjectId, ref: 'Exam' },
    examTitle: { type: String, required: true },
    score: { type: Number, min: 0, max: 10, default: 0 },
    correctCount: { type: Number, default: 0 },
    totalQuestions: { type: Number, default: 0 },
    startedAt: { type: Date, required: true },
    submittedAt: { type: Date },

    // Các trường bổ sung cho chức năng làm bài & chấm điểm (Thành viên 3)
    status: {
      type: String,
      enum: ['in_progress', 'submitted'],
      default: 'in_progress',
      index: true,
    },
    shuffledQuestions: [shuffledQuestionSchema],
    answers: [answerSchema],
    expiresAt: { type: Date },
    autoSubmitted: { type: Boolean, default: false },
    tabSwitchCount: { type: Number, default: 0 },
    rawScore: { type: Number, default: 0 },
    maxScore: { type: Number, default: 0 },
  },
  { timestamps: true }
);

attemptSchema.index({ user: 1, submittedAt: -1 });

export const Attempt = mongoose.model('Attempt', attemptSchema);