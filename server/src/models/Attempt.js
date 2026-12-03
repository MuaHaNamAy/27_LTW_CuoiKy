import mongoose from 'mongoose';

// Model tối thiểu phục vụ "lịch sử thi". Người làm chức năng làm bài/nộp bài sẽ bổ sung
// thêm các trường (answers, status, ...) và tạo bản ghi khi thí sinh nộp bài.
const attemptSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    exam: { type: mongoose.Schema.Types.ObjectId, ref: 'Exam' },
    status: {type: String, enum: ['in_progress', 'submitted'], default: 'in_progress', index: true},
    examTitle: { type: String, required: true },
    score: { type: Number, min: 0, max: 10, default: 0 },
    correctCount: { type: Number, default: 0 },
    totalQuestions: { type: Number, default: 0 },
    shuffledQuestions: [shuffledQuestionSchema],
    answers: [answerSchema],
    startedAt: { type: Date, required: true },
    expiresAt: {type: Date, required: true},
    submittedAt: { type: Date },
    autoSubmitted: {type: Boolean, default: false},
    tabSwitchCount: {type: Number, default: 0},
  },
  { timestamps: true }
);

attemptSchema.index({ user: 1, submittedAt: -1 });

export const Attempt = mongoose.model('Attempt', attemptSchema);