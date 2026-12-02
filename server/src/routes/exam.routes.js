import { Router } from 'express';
import {
  createExam,
  deleteExam,
  getExam,
  getQuestionCounts,
  listMyExams,
  updateExam,
} from '../controllers/exam.controller.js';
import { protect, requireRole } from '../middlewares/auth.js';

const router = Router();

// Mọi route đề thi: phải đăng nhập và là giảng viên
router.use(protect, requireRole('lecturer'));

// Đặt trước '/:id' để "question-counts" không bị hiểu là một id
router.get('/question-counts', getQuestionCounts);
router.route('/').get(listMyExams).post(createExam);
router.route('/:id').get(getExam).put(updateExam).delete(deleteExam);

export default router;