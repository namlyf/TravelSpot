import express from 'express';
import { getPlaces, getPlaceById } from '../controllers/placeController.js';
import { optionalAuth } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.get('/', optionalAuth, getPlaces);
router.get('/:id', optionalAuth, getPlaceById);

export default router;
