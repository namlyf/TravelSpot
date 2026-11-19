import express from 'express';
import { register, login, logout, authMe } from '../controllers/authController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';
import { rateLimit } from '../middlewares/rateLimitMiddleware.js';

const router = express.Router();

router.post('/register', rateLimit(5, 60), register);
router.post('/login', rateLimit(5, 15), login);
router.post('/logout', requireAuth, logout);
router.get('/me', requireAuth, authMe);

export default router;
