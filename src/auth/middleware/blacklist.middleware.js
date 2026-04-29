import redisClient from '../../config/redis.js';

export const checkBlacklist = async (req, res, next) => {
  try {
    const token = req.cookies?.token || req.headers?.authorization?.split(' ')[1];
    if (!token) return next(); // no token -> other auth middleware will handle

    const exists = await redisClient.get(`bl_${token}`);
    if (exists) return res.status(401).json({ message: 'Token revoked' });

    next();
  } catch (error) {
    console.error('Blacklist check error:', error);
    // Fail safe: allow next so auth middleware can handle token verification
    next();
  }
};
