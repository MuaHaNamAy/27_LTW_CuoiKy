import { Schema, model } from 'mongoose';
const examSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },                          // tên đề
    code: { type: String, required: true, unique: true, uppercase: true, trim: true }, // mã đề thí sinh nhập để vào thi
    subject: { type: Schema.Types.ObjectId, ref: 'Subject', required: true },     // thuộc môn nào
    questions: [{ type: Schema.Types.ObjectId, ref: 'Question' }],                // danh sách câu hỏi
    durationMinutes: { type: Number, required: true, min: 1 },                    // thời gian làm bài (phút)
    openAt: { type: Date, required: true },                                       // giờ mở đề
    closeAt: { type: Date, required: true },                                      // giờ đóng đề
    maxAttempts: { type: Number, default: 1, min: 1 },                            // số lượt thi tối đa
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },      // giảng viên tạo đề
  },
  { timestamps: true },
);
// Index giúp tìm nhanh: đề của một giảng viên (mới nhất trước), đề đang mở theo thời gian
examSchema.index({ createdBy: 1, createdAt: -1 });
examSchema.index({ openAt: 1, closeAt: 1 });

export const Exam = model('Exam', examSchema);