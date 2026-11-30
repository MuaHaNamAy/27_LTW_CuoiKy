import { Router } from 'express';
import { createSubject, deleteSubject, listSubjects, updateSubject } from '../controllers/subject.controller.js';
const router = Router();
router.get('/', listSubjects);
router.post('/', createSubject);
router.route('/:id').put(updateSubject).delete(deleteSubject);
export default router;