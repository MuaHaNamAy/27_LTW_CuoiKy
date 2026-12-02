import { Router } from 'express';
import { createUser, deleteUser, listUsers, updateUser } from '../controllers/user.controller.js';
import { protect, requireRole } from '../middlewares/auth.js';

// Chỉ admin được quản lý tài khoản
const router = Router();

router.use(protect, requireRole('admin'));
router.route('/').get(listUsers).post(createUser);
router.route('/:id').patch(updateUser).delete(deleteUser);

export default router;
