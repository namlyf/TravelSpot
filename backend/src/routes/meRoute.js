import express from 'express';
import { getMyFavorites, addFavorite, removeFavorite } from '../controllers/favoriteController.js';
import { getMyVisited, markVisited, unmarkVisited } from '../controllers/visitedController.js';

// API của user đang đăng nhập. Đã gắn requireAuth ở server.js nên không cần thêm ở từng dòng
const router = express.Router();

// yêu thích
router.get('/favorites', getMyFavorites);
router.put('/favorites/:placeId', addFavorite);
router.delete('/favorites/:placeId', removeFavorite);

// travel map (tỉnh đã đến)
router.get('/visited', getMyVisited);
router.put('/visited/:code', markVisited);
router.delete('/visited/:code', unmarkVisited);

export default router;
