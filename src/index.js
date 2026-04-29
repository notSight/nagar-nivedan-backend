import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import authRoutes from './auth/routes/auth.routes.js';
import complaintRoutes from './complaint/routes/complaint.routes.js';
import departmentRoutes from './departments/departments.routes.js';
import alertsRoutes from './alerts/routes/alerts.routes.js';
import analyticsRoutes from './analytics/analytics.routes.js';
import mlRoutes from './ml/ml.routes.js';

const app = express();

app.use(express.json());
// allow frontend dev server to send credentials (cookies)
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173', credentials: true }));
app.use(cookieParser());
app.use('/api/auth', authRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/alerts', alertsRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/ml', mlRoutes);

app.get('/', (req, res) => {
    res.send('Welcome to the Interview Master API');
});

export default app;
