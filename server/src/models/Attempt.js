import mongoose from 'mongoose';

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
  },
  { timestamps: true }
);

attemptSchema.index({ user: 1, submittedAt: -1 });

export const Attempt = mongoose.model('Attempt', attemptSchema);