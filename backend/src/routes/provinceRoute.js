import express from 'express';
import { getProvinces, getProvinceByCode } from '../controllers/provinceController.js';
import { optionalAuth } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.get('/', optionalAuth, getProvinces);
router.get('/:code', optionalAuth, getProvinceByCode);

export default router;
