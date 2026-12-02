import mongoose from 'mongoose';
import { DIFFICULTIES, MIN_OPTIONS, MAX_OPTIONS } from '../constants.js';

const optionSchema = new mongoose.Schema({
  text: { type: String, required: true, trim: true },
  isCorrect: { type: Boolean, default: false },
});

const questionSchema = new mongoose.Schema(
  {
    content: { type: String, required: true, trim: true },
    subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    difficulty: { type: String, enum: DIFFICULTIES, required: true },
    // single: 1 đáp án đúng, multiple: nhiều đáp án đúng (tự suy ra từ options)
    type: { type: String, enum: ['single', 'multiple'], default: 'single' },
    options: { type: [optionSchema], default: [] },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

questionSchema.path('options').validate(
  (options) =>
    options.length >= MIN_OPTIONS && options.length <= MAX_OPTIONS && options.some((o) => o.isCorrect),
  `Cần ${MIN_OPTIONS}-${MAX_OPTIONS} đáp án và ít nhất một đáp án đúng`
);

questionSchema.pre('validate', function setType() {
  const correctCount = this.options.filter((o) => o.isCorrect).length;
  this.type = correctCount > 1 ? 'multiple' : 'single';
});

questionSchema.index({ createdBy: 1, subject: 1, difficulty: 1 });

export const Question = mongoose.model('Question', questionSchema);