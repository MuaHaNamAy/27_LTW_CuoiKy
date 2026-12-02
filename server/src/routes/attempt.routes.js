import { Router } from 'express';
import { listMyAttempts } from '../controllers/attempt.controller.js';
import { protect, requireRole } from '../middlewares/auth.js';

const router = Router();

router.get('/', protect, requireRole('student'), listMyAttempts);

export default router;