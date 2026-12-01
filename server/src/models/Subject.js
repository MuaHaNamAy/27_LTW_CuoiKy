import { Schema, model } from 'mongoose';
//môn học: mã(duy nhất, in hoa) và tên môn
const subjectSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
  },
  { timestamps: true },
);
export const Subject = model('Subject', subjectSchema);