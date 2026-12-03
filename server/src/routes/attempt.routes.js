import { Router } from 'express';
import { listMyAttempts } from '../controllers/attempt.controller.js';
import { protect, requireRole } from '../middlewares/auth.js';

const router = Router();

router.use(protect);

router.get('/', protect, requireRole('student'), listMyAttempts);

router.post('/', startAttempt);
router.get('/:id', getAttemptById);
router.post('/:id/submit', submitAttempt);

export default router;