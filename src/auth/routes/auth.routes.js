import express from 'express';
import { registerUser, loginUser, logoutUser, createAdminUser } from '../controllers/auth.controller.js';
import { checkBlacklist } from '../middleware/blacklist.middleware.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = express.Router();

router.post('/register', registerUser);
router.post('/login', checkBlacklist, loginUser);
router.post('/logout', checkBlacklist, logoutUser);
router.post('/create-admin', createAdminUser);
router.get('/me', authenticate, (req, res) => {
    res.status(200).json({
        success: true,
        data: {
            id: req.user._id,
            username: req.user.username,
            email: req.user.email,
            role: req.user.role,
            address: req.user.address
        }
    });
});

export default router;