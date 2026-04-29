import express from 'express';
import {
  registerComplaint,
  getUserComplaints,
  updateComplaintStatus,
  deleteComplaint,
  adminListComplaints,
} from '../controllers/complaint.controller.js';
import { authenticate, authorize } from '../../auth/middleware/auth.middleware.js';
import { upload } from '../../middleware/upload.middleware.js';
import { body, validationResult } from 'express-validator';
import { createComplaintLimiter } from '../../middleware/rateLimit.middleware.js';

const router = express.Router();

// validation middleware for create complaint
const validateCreate = [
  body('category').isString().notEmpty(),
  body('description').isString().isLength({ min: 10 }),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });
    next();
  },
];

// protected routes
router.post('/', authenticate, createComplaintLimiter, upload.array('photos', 5), validateCreate, registerComplaint);
router.get('/me', authenticate, getUserComplaints);

// admin/officer listing (requires role)
router.get('/', authenticate, authorize('municipal_officer', 'admin'), adminListComplaints);

// officer/admin routes
router.put('/:id/status', authenticate, authorize('municipal_officer', 'admin'), updateComplaintStatus);
router.delete('/:id', authenticate, authorize('admin', 'municipal_officer'), deleteComplaint);

export default router;
