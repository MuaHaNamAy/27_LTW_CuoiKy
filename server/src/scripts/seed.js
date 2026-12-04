import dns from 'node:dns';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { Subject } from '../models/Subject.js'; // model của bạn làm phần môn học
import { Question } from '../models/Question.js';
import { Attempt } from '../models/Attempt.js';
import { Exam } from '../models/Exam.js';

dns.setServers(['8.8.8.8', '1.1.1.1']); // giống src/index.js của nhóm

const DEMO_USERS = [
  { name: 'Quản trị viên', email: 'admin@example.com', password: 'Admin@123', role: 'admin' },
  { name: 'Giảng viên Demo', email: 'gv@example.com', password: 'Lecturer@123', role: 'lecturer' },
  { name: 'Thí sinh Demo', email: 'sv@example.com', password: 'Student@123', role: 'student' },
];

const DEMO_SUBJECTS = [
  { code: 'LTW', name: 'Lập trình Web' },
  { code: 'CSDL', name: 'Cơ sở dữ liệu' },
  { code: 'MMT', name: 'Mạng máy tính' }, // [TV2] thêm môn thứ 3
];

const q = (content, subject, difficulty, options) => ({
  content,
  subject,
  difficulty,
  options: options.map(([text, isCorrect]) => ({ text, isCorrect })),
});

// ===== [TV2] Câu hỏi bổ sung để đề thi mẫu đủ câu ở cả 3 mức độ =====
// Mỗi dòng: [mã môn, độ khó, nội dung, [[đáp án, đúng?], ...]]
const EXTRA_QUESTIONS = [
  ['LTW', 'easy', 'Thẻ HTML nào dùng để tạo liên kết?', [['<a>', true], ['<link>', false], ['<p>', false], ['<div>', false]]],
  ['LTW', 'easy', 'Phương thức HTTP nào thường dùng để tạo mới dữ liệu?', [['POST', true], ['GET', false], ['DELETE', false]]],
  ['LTW', 'medium', 'Middleware trong Express nhận những tham số nào?', [['req, res, next', true], ['req, res', false], ['app, router', false]]],
  ['LTW', 'hard', 'JWT gồm mấy phần, ngăn cách bởi dấu chấm?', [['3', true], ['2', false], ['4', false]]],
  ['LTW', 'hard', 'Chọn các nơi có thể lưu token đăng nhập ở trình duyệt', [['localStorage', true], ['sessionStorage', true], ['Cookie', true], ['Biến CSS', false]]],
  ['CSDL', 'easy', 'MongoDB lưu dữ liệu dưới dạng nào?', [['Document (BSON)', true], ['Bảng và cột', false], ['File CSV', false]]],
  ['CSDL', 'easy', 'Hàm nào của Mongoose tìm nhiều document?', [['find()', true], ['findOne()', false], ['create()', false]]],
  ['CSDL', 'medium', 'Stage nào lấy mẫu ngẫu nhiên trong Aggregation?', [['$sample', true], ['$random', false], ['$match', false], ['$project', false]]],
  ['CSDL', 'hard', 'populate() trong Mongoose dùng để làm gì?', [['Thay id bằng document được tham chiếu', true], ['Xóa document', false], ['Tạo index', false]]],
  ['MMT', 'easy', 'Giao thức nào dùng để duyệt web?', [['HTTP', true], ['FTP', false], ['SMTP', false]]],
  ['MMT', 'easy', 'Địa chỉ IPv4 gồm bao nhiêu bit?', [['32', true], ['64', false], ['128', false]]],
  ['MMT', 'medium', 'Cổng mặc định của HTTPS là bao nhiêu?', [['443', true], ['80', false], ['21', false], ['8080', false]]],
  ['MMT', 'hard', 'Chọn các giao thức thuộc tầng Giao vận (Transport)', [['TCP', true], ['UDP', true], ['IP', false], ['HTTP', false]]],
];

// ===== [TV2] Đề thi mẫu: đủ 3 trạng thái đang mở / sắp mở / đã đóng =====
const DAY = 24 * 60 * 60 * 1000;
// openIn/closeIn: số ngày tính từ lúc chạy seed (số âm = trong quá khứ)
// pick: số câu lấy theo từng độ khó từ ngân hàng của giảng viên demo
const DEMO_EXAMS = [
  { code: 'DEMO-LTW-01', title: 'Kiểm tra 15 phút Lập trình Web', subject: 'LTW', durationMinutes: 15, maxAttempts: 2, openIn: -1, closeIn: 30, pick: { easy: 2, medium: 2, hard: 1 } },
  { code: 'DEMO-CSDL-01', title: 'Kiểm tra Cơ sở dữ liệu', subject: 'CSDL', durationMinutes: 20, maxAttempts: 1, openIn: -1, closeIn: 30, pick: { easy: 2, medium: 2, hard: 1 } },
  { code: 'DEMO-MMT-01', title: 'Kiểm tra giữa kỳ Mạng máy tính', subject: 'MMT', durationMinutes: 30, maxAttempts: 1, openIn: 3, closeIn: 10, pick: { easy: 2, medium: 1, hard: 1 } },
  { code: 'DEMO-LTW-00', title: 'Bài kiểm tra cũ Lập trình Web', subject: 'LTW', durationMinutes: 10, maxAttempts: 1, openIn: -14, closeIn: -7, pick: { easy: 1, medium: 1, hard: 0 } },
];

const seedExtraQuestions = async (lecturer, subjects) => {
  let added = 0;
  for (const [subjectCode, difficulty, content, options] of EXTRA_QUESTIONS) {
    const subject = subjects[subjectCode]._id;
    // Đã có câu cùng nội dung thì bỏ qua, chạy lại seed không bị trùng
    if (await Question.exists({ createdBy: lecturer._id, content })) continue;
    await Question.create({ ...q(content, subject, difficulty, options), createdBy: lecturer._id });
    added += 1;
  }
  console.log(`  [TV2] Thêm ${added} câu hỏi mẫu`);
};

const seedExams = async (lecturer, subjects) => {
  const now = Date.now();
  let added = 0;
  for (const { code, subject: subjectCode, openIn, closeIn, pick, ...rest } of DEMO_EXAMS) {
    if (await Exam.exists({ code })) continue; // đề đã có thì giữ nguyên

    const subject = subjects[subjectCode]._id;
    const questionIds = [];
    for (const [difficulty, count] of Object.entries(pick)) {
      if (!count) continue;
      const found = await Question.find({ createdBy: lecturer._id, subject, difficulty })
        .sort({ createdAt: 1 })
        .limit(count)
        .select('_id');
      questionIds.push(...found.map((item) => item._id));
    }

    await Exam.create({
      ...rest,
      code,
      subject,
      questions: questionIds,
      openAt: new Date(now + openIn * DAY),
      closeAt: new Date(now + closeIn * DAY),
      createdBy: lecturer._id,
    });
    added += 1;
  }
  console.log(`  [TV2] Thêm ${added} đề thi mẫu`);
};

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

  // [TV2] Câu hỏi bổ sung và đề thi mẫu (phải chạy sau khi đã có câu hỏi)
  await seedExtraQuestions(users.lecturer, subjects);
  await seedExams(users.lecturer, subjects);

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
