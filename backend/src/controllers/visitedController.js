import { getDb } from '../db/connection.js';

// Đếm "đã đến X / tổng số tỉnh" của user
// tỉnh bị admin tắt sau khi user đã đánh dấu vẫn được tính vào X
const countVisited = (userId) => {
  const db = getDb();
  const visitedCount = db.prepare('SELECT COUNT(*) AS n FROM visited_provinces WHERE user_id = ?').get(userId).n;
  const total = db.prepare('SELECT COUNT(*) AS n FROM provinces').get().n; // không ghi cứng 63
  return { visited_count: visitedCount, total };
};

// GET /api/me/visited
export const getMyVisited = (req, res) => {
  try {
    // tỉnh user đã đánh dấu, mới đánh dấu trước
    const items = getDb()
      .prepare(
        `SELECT v.province_id, p.code, p.name, v.created_at
         FROM visited_provinces v
         JOIN provinces p ON p.id = v.province_id
         WHERE v.user_id = ?
         ORDER BY v.created_at DESC`
      )
      .all(req.user.id);

    return res.status(200).json({ data: { items, ...countVisited(req.user.id) } });
  } catch (error) {
    console.error('Lỗi khi gọi getMyVisited', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Lỗi hệ thống' } });
  }
};

// PUT /api/me/visited/:code  (vd /api/me/visited/VNHN)
export const markVisited = (req, res) => {
  try {
    const db = getDb();
    const code = req.params.code.toUpperCase();

    // tỉnh có tồn tại không
    const province = db.prepare('SELECT id, is_active FROM provinces WHERE code = ?').get(code);
    if (!province) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Không tìm thấy tỉnh' } });
    }

    // chỉ đánh dấu được tỉnh đang bật
    if (province.is_active !== 1) {
      return res.status(400).json({ error: { code: 'PROVINCE_INACTIVE', message: 'Tỉnh chưa được bật' } });
    }

    // đánh dấu (đã có rồi thì bỏ qua, không báo lỗi)
    db.prepare('INSERT OR IGNORE INTO visited_provinces (user_id, province_id) VALUES (?, ?)').run(req.user.id, province.id);

    return res.status(200).json({ data: { code, is_visited: true, ...countVisited(req.user.id) } });
  } catch (error) {
    console.error('Lỗi khi gọi markVisited', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Lỗi hệ thống' } });
  }
};

// DELETE /api/me/visited/:code
export const unmarkVisited = (req, res) => {
  try {
    const db = getDb();
    const code = req.params.code.toUpperCase();

    // tỉnh có tồn tại không (tỉnh đang tắt vẫn bỏ đánh dấu được)
    const province = db.prepare('SELECT id FROM provinces WHERE code = ?').get(code);
    if (!province) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Không tìm thấy tỉnh' } });
    }

    // bỏ đánh dấu (chưa có thì cũng không báo lỗi)
    db.prepare('DELETE FROM visited_provinces WHERE user_id = ? AND province_id = ?').run(req.user.id, province.id);

    return res.status(200).json({ data: { code, is_visited: false, ...countVisited(req.user.id) } });
  } catch (error) {
    console.error('Lỗi khi gọi unmarkVisited', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Lỗi hệ thống' } });
  }
};
