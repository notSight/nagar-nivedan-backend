import express from 'express';
import { getDepartments } from './departments.controller.js';

const router = express.Router();
router.get('/', getDepartments);

export default router;
