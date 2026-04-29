import express from 'express';
import { mlUpdateComplaint, mlRunBatch } from './ml.controller.js';
import { authenticate, authorize } from '../auth/middleware/auth.middleware.js';

const router = express.Router();
// webhook - protected by ML key header
router.post('/complaints/:id/score', mlUpdateComplaint);
// run batch - internal use, restrict to admin
router.post('/run-batch', authenticate, authorize('admin'), mlRunBatch);

export default router;
