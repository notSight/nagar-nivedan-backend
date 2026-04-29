import jwt from 'jsonwebtoken';
import User from '../models/user.model.js';
import redisClient from '../../config/redis.js';

export const authenticate = async (req, res, next) => {
  try {
    const token = req.cookies?.token || req.headers?.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ message: 'No token provided' });

    // check blacklist
    const blacklisted = await redisClient.get(`bl_${token}`);
    if (blacklisted) return res.status(401).json({ message: 'Token is blacklisted' });

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      return res.status(401).json({ message: 'Invalid or expired token' });
    }

    const user = await User.findById(decoded.id);
    if (!user) return res.status(401).json({ message: 'User not found' });

    req.user = user;
    next();
  } catch (err) {
    console.log('authenticate error:', err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) return res.status(403).json({ message: 'Forbidden' });
  next();
};
