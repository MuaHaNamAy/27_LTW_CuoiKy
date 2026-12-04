import { Router } from 'express';
import {
  createExam,
  deleteExam,
  getExam,
  getExamAttempts,
  getExamStats,
  getQuestionCounts,
  listMyExams,
  listOpenExams,
  updateExam,
} from '../controllers/exam.controller.js';
import { protect, requireRole } from '../middlewares/auth.js';

const router = Router();

// Mọi route đề thi: phải đăng nhập và là giảng viên
router.use(protect);

// Thí sinh: đặt TRƯỚC dòng chặn giảng viên, và trước '/:id' để "open" không bị hiểu là một id
router.get('/open', requireRole('student'), listOpenExams);

// Các route bên dưới chỉ dành cho giảng viên
router.use(requireRole('lecturer'));

// Đặt trước '/:id' để "question-counts" không bị hiểu là một id
router.get('/question-counts', getQuestionCounts);
router.route('/').get(listMyExams).post(createExam);
router.route('/:id').get(getExam).put(updateExam).delete(deleteExam);
router.get('/:id/attempts', getExamAttempts); // bảng điểm
router.get('/:id/stats', getExamStats); // thống kê phổ điểm

export default router;
