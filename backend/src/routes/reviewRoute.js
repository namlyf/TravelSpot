import express from 'express';
import { getPlaceReviews, createReview, updateMyReview } from '../controllers/reviewController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';

// Gắn ở /api/places (chung với placeRoute) vì đường dẫn có dạng /api/places/:id/reviews
const router = express.Router();

router.get('/:id/reviews', getPlaceReviews);
router.post('/:id/reviews', requireAuth, createReview);
router.put('/:id/reviews/me', requireAuth, updateMyReview);

export default router;
