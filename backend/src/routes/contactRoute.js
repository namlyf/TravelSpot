import express from 'express';
import { createContact } from '../controllers/contactController.js';
import { optionalAuth } from '../middlewares/authMiddleware.js';
import { rateLimit } from '../middlewares/rateLimitMiddleware.js';

const router = express.Router();

// Guest và User đều gửi được; tối đa 3 lần / 10 phút để chống spam
router.post('/', rateLimit(3, 10), optionalAuth, createContact);

export default router;
