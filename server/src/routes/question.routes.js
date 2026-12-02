import { Router } from 'express';
import {
  createQuestion,
  deleteQuestion,
  getQuestion,
  importQuestions,
  listQuestions,
  updateQuestion,
} from '../controllers/question.controller.js';
import { protect, requireRole } from '../middlewares/auth.js';

const router = Router();

// Toàn bộ ngân hàng câu hỏi chỉ dành cho giảng viên và admin
router.use(protect, requireRole('lecturer', 'admin'));

router.get('/', listQuestions);
router.post('/', createQuestion);
router.post('/import', importQuestions); // phải đặt trước '/:id'
router.get('/:id', getQuestion);
router.put('/:id', updateQuestion);
router.delete('/:id', deleteQuestion);

export default router;