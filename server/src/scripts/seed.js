import dns from 'node:dns';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { Subject } from '../models/Subject.js'; // model của bạn làm phần môn học
import { Question } from '../models/Question.js';
import { Attempt } from '../models/Attempt.js';

dns.setServers(['8.8.8.8', '1.1.1.1']); // giống src/index.js của nhóm

const DEMO_USERS = [
  { name: 'Quản trị viên', email: 'admin@example.com', password: 'Admin@123', role: 'admin' },
  { name: 'Giảng viên Demo', email: 'gv@example.com', password: 'Lecturer@123', role: 'lecturer' },
  { name: 'Thí sinh Demo', email: 'sv@example.com', password: 'Student@123', role: 'student' },
];

const DEMO_SUBJECTS = [
  { code: 'LTW', name: 'Lập trình Web' },
  { code: 'CSDL', name: 'Cơ sở dữ liệu' },
];

const q = (content, subject, difficulty, options) => ({
  content,
  subject,
  difficulty,
  options: options.map(([text, isCorrect]) => ({ text, isCorrect })),
});

const run = async () => {
  await mongoose.connect(env.mongoUri);
  console.log('Connected to MongoDB');

  // Seed chạy lại nhiều lần vẫn an toàn: chỉ tạo những gì chưa có
  const users = {};
  for (const data of DEMO_USERS) {
    users[data.role] = (await User.findOne({ email: data.email })) || (await User.create(data));
  }

  const subjects = {};
  for (const data of DEMO_SUBJECTS) {
    // Nếu model Subject của nhóm có thêm trường bắt buộc thì bổ sung vào DEMO_SUBJECTS ở trên
    subjects[data.code] = (await Subject.findOne({ code: data.code })) || (await Subject.create(data));
  }

  if ((await Question.countDocuments({ createdBy: users.lecturer._id })) === 0) {
    const ltw = subjects.LTW._id;
    const csdl = subjects.CSDL._id;
    const samples = [
      q('React là gì?', ltw, 'easy', [['Thư viện JavaScript xây dựng giao diện', true], ['Hệ quản trị CSDL', false], ['Ngôn ngữ lập trình', false], ['Trình duyệt web', false]]),
      q('Hook nào dùng để lưu trạng thái trong function component?', ltw, 'easy', [['useState', true], ['useEffect', false], ['useRef', false]]),
      q('Hook nào cần có hàm cleanup khi dùng timer?', ltw, 'medium', [['useEffect', true], ['useState', false], ['useMemo', false], ['useId', false]]),
      q('Mã trạng thái HTTP nào thể hiện chưa đăng nhập?', ltw, 'medium', [['401', true], ['403', false], ['404', false], ['500', false]]),
      q('Chọn các toán tử so sánh của MongoDB', csdl, 'medium', [['$gte', true], ['$in', true], ['$print', false], ['$lt', true]]),
      q('Aggregation Pipeline dùng stage nào để nhóm dữ liệu?', csdl, 'hard', [['$group', true], ['$sort', false], ['$limit', false], ['$skip', false]]),
    ].map((item) => ({ ...item, createdBy: users.lecturer._id }));
    await Question.create(samples);
  }

  if ((await Attempt.countDocuments({ user: users.student._id })) === 0) {
    const now = Date.now();
    await Attempt.create([
      { user: users.student._id, examTitle: 'Kiểm tra giữa kỳ Lập trình Web', score: 8, correctCount: 8, totalQuestions: 10, startedAt: new Date(now - 86400000 - 1800000), submittedAt: new Date(now - 86400000) },
      { user: users.student._id, examTitle: 'Kiểm tra Cơ sở dữ liệu', score: 6.5, correctCount: 13, totalQuestions: 20, startedAt: new Date(now - 3600000 - 2400000), submittedAt: new Date(now - 3600000) },
    ]);
  }

  console.log('Seed xong. Tài khoản demo:');
  DEMO_USERS.forEach(({ role, email, password }) => console.log(`  ${role}: ${email} / ${password}`));
  await mongoose.disconnect();
};

run().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect();
  process.exit(1);
});