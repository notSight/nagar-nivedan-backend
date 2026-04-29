import express from 'express';
import { getOverview } from './analytics.controller.js';
import { authenticate, authorize } from '../auth/middleware/auth.middleware.js';

const router = express.Router();
router.get('/overview', authenticate, authorize('municipal_officer', 'admin'), getOverview);
export default router;
