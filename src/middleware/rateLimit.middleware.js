import rateLimit from 'express-rate-limit';

export const createComplaintLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 5, // limit to 5 requests per minute per IP (tunable)
  message: { success: false, message: 'Too many complaints created. Please try again later.' },
});
