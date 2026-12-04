import { Router } from 'express';
import {
  listMyAttempts,
  startAttempt,
  getAttemptById,
  submitAttempt,
} from '../controllers/attempt.controller.js';
import { protect, requireRole } from '../middlewares/auth.js';

const router = Router();

router.use(protect);

router.get('/', protect, requireRole('student'), listMyAttempts);

router.post('/', requireRole('student'), startAttempt);
router.get('/:id', getAttemptById);
router.post('/:id/submit', requireRole('student'), submitAttempt);

export default router;