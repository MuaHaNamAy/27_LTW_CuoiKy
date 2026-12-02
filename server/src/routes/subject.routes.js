import { Router } from 'express';
import { createSubject, deleteSubject, listSubjects, updateSubject } from '../controllers/subject.controller.js';
import { protect, requireRole } from '../middlewares/auth.js';

const router = Router();

router.use(protect);                                   // phải đăng nhập mới xem được
router.get('/', listSubjects);                         // ai đăng nhập cũng xem được
router.post('/', requireRole('admin'), createSubject); // chỉ admin thêm
router.route('/:id').all(requireRole('admin')).put(updateSubject).delete(deleteSubject);

export default router;