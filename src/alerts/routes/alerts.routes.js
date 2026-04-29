import express from 'express';
import { getUserAlerts, markAlertRead } from '../controllers/alerts.controller.js';
import { authenticate } from '../../auth/middleware/auth.middleware.js';

const router = express.Router();

router.get('/', authenticate, getUserAlerts);
router.post('/:id/read', authenticate, markAlertRead);

export default router;
