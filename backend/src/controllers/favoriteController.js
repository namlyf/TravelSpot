import { getDb } from '../db/connection.js';
import { PLACE_SELECT, formatPlaceCard } from './placeController.js';

// GET /api/me/favorites
export const getMyFavorites = (req, res) => {
  try {
    const db = getDb();
    const userId = req.user.id;

    // địa điểm user đã yêu thích, mới lưu trước
    // ẩn địa điểm của tỉnh bị admin tắt sau khi user đã yêu thích (vẫn giữ trong DB, bật lại thì hiện lại)
    const rows = db
      .prepare(
        `${PLACE_SELECT}
         AND pr.is_active = 1
         AND pl.id IN (SELECT place_id FROM favorites WHERE user_id = ?)
         ORDER BY (SELECT created_at FROM favorites WHERE user_id = ? AND place_id = pl.id) DESC`
      )
      .all(userId, userId, userId);

    const items = rows.map((row) => formatPlaceCard(row, true, false));

    return res.status(200).json({ data: { items, total: items.length } });
  } catch (error) {
    console.error('Lỗi khi gọi getMyFavorites', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Lỗi hệ thống' } });
  }
};

// PUT /api/me/favorites/:placeId
export const addFavorite = (req, res) => {
  try {
    const db = getDb();
    const placeId = Number(req.params.placeId);

    // địa điểm phải tồn tại và thuộc tỉnh đang bật
    const place = db
      .prepare('SELECT 1 FROM places pl JOIN provinces pr ON pr.id = pl.province_id WHERE pl.id = ? AND pr.is_active = 1')
      .get(placeId);
    if (!place) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Không tìm thấy địa điểm' } });
    }

    // thêm yêu thích (đã có rồi thì bỏ qua, không báo lỗi)
    db.prepare('INSERT OR IGNORE INTO favorites (user_id, place_id) VALUES (?, ?)').run(req.user.id, placeId);

    return res.status(200).json({ data: { place_id: placeId, is_favorite: true } });
  } catch (error) {
    console.error('Lỗi khi gọi addFavorite', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Lỗi hệ thống' } });
  }
};

// DELETE /api/me/favorites/:placeId
export const removeFavorite = (req, res) => {
  try {
    const placeId = Number(req.params.placeId);

    // bỏ yêu thích (chưa có thì cũng không báo lỗi)
    getDb().prepare('DELETE FROM favorites WHERE user_id = ? AND place_id = ?').run(req.user.id, placeId);

    return res.status(200).json({ data: { place_id: placeId, is_favorite: false } });
  } catch (error) {
    console.error('Lỗi khi gọi removeFavorite', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Lỗi hệ thống' } });
  }
};
