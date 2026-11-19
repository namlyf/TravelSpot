import express from 'express';
import { updateProvinceActive } from '../controllers/provinceController.js';
import { getAdminPlaces, createPlace, updatePlace, deletePlace } from '../controllers/placeController.js';
import { uploadCover } from '../middlewares/uploadMiddleware.js';

// Mọi API admin. Đã gắn requireAuth + requireAdmin ở server.js nên không cần thêm ở từng dòng
const router = express.Router();

// tỉnh
router.patch('/provinces/:id', updateProvinceActive);

// địa điểm
router.get('/places', getAdminPlaces);
router.post('/places', uploadCover, createPlace);
router.put('/places/:id', uploadCover, updatePlace);
router.delete('/places/:id', deletePlace);

export default router;
