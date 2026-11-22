import { getDb } from '../db/connection.js';

// Câu SELECT dùng chung: review + tên người viết (+ email, địa điểm cho trang admin)
const REVIEW_SELECT = `
  SELECT r.id, r.rating, r.content, r.created_at, r.updated_at,
         u.id AS user_id, u.name AS user_name, u.email AS user_email,
         pl.id AS place_id, pl.name AS place_name, pr.code AS province_code
  FROM reviews r
  JOIN users u ON u.id = r.user_id
  JOIN places pl ON pl.id = r.place_id
  JOIN provinces pr ON pr.id = pl.province_id`;

// Đổi 1 dòng trong DB sang kiểu Review của api.md (trang công khai không trả email)
const formatReview = (row) => ({
  id: row.id,
  rating: row.rating,
  content: row.content,
  created_at: row.created_at,
  updated_at: row.updated_at,
  user: { id: row.user_id, name: row.user_name },
});

// Địa điểm có tồn tại và thuộc tỉnh đang bật không
const isPlaceVisible = (placeId) => {
  const place = getDb()
    .prepare('SELECT 1 FROM places pl JOIN provinces pr ON pr.id = pl.province_id WHERE pl.id = ? AND pr.is_active = 1')
    .get(placeId);
  return !!place;
};

// Kiểm tra rating, content gửi lên, trả về { rating, content, fields }
const checkReviewInput = (body) => {
  const rating = Number(body.rating);
  const content = (body.content || '').trim() || null;

  const fields = {};
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) fields.rating = 'Vui lòng chọn từ 1 đến 5 sao';
  if (content && content.length > 1000) fields.content = 'Nội dung tối đa 1000 ký tự';

  return { rating, content, fields };
};

// ============ API công khai ============

// GET /api/places/:id/reviews
export const getPlaceReviews = (req, res) => {
  try {
    const db = getDb();
    const placeId = Number(req.params.id);

    if (!isPlaceVisible(placeId)) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Không tìm thấy địa điểm' } });
    }

    // danh sách review, mới nhất trước
    const rows = db.prepare(`${REVIEW_SELECT} WHERE r.place_id = ? ORDER BY r.created_at DESC`).all(placeId);
    const items = rows.map(formatReview);

    // đếm số review theo từng mức sao và tính điểm trung bình
    const ratingCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let sum = 0;
    rows.forEach((row) => {
      ratingCounts[row.rating]++;
      sum += row.rating;
    });
    const avgRating = rows.length > 0 ? Math.round((sum / rows.length) * 10) / 10 : null;

    return res.status(200).json({
      data: { items, total: items.length, avg_rating: avgRating, rating_counts: ratingCounts },
    });
  } catch (error) {
    console.error('Lỗi khi gọi getPlaceReviews', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Lỗi hệ thống' } });
  }
};

// POST /api/places/:id/reviews   body: { rating, content }
export const createReview = (req, res) => {
  try {
    const db = getDb();
    const placeId = Number(req.params.id);

    if (!isPlaceVisible(placeId)) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Không tìm thấy địa điểm' } });
    }

    // kiểm tra input
    const { rating, content, fields } = checkReviewInput(req.body);
    if (Object.keys(fields).length > 0) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Dữ liệu không hợp lệ', fields } });
    }

    // mỗi user chỉ được 1 review cho 1 địa điểm
    const existed = db.prepare('SELECT id FROM reviews WHERE place_id = ? AND user_id = ?').get(placeId, req.user.id);
    if (existed) {
      return res.status(409).json({ error: { code: 'REVIEW_EXISTS', message: 'Bạn đã đánh giá địa điểm này' } });
    }

    // thêm review
    const result = db
      .prepare('INSERT INTO reviews (place_id, user_id, rating, content) VALUES (?, ?, ?, ?)')
      .run(placeId, req.user.id, rating, content);

    const row = db.prepare(`${REVIEW_SELECT} WHERE r.id = ?`).get(result.lastInsertRowid);
    return res.status(201).json({ data: formatReview(row) });
  } catch (error) {
    console.error('Lỗi khi gọi createReview', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Lỗi hệ thống' } });
  }
};

// PUT /api/places/:id/reviews/me   body: { rating, content }
export const updateMyReview = (req, res) => {
  try {
    const db = getDb();
    const placeId = Number(req.params.id);

    if (!isPlaceVisible(placeId)) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Không tìm thấy địa điểm' } });
    }

    // tìm review của chính mình
    const review = db.prepare('SELECT id FROM reviews WHERE place_id = ? AND user_id = ?').get(placeId, req.user.id);
    if (!review) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Bạn chưa đánh giá địa điểm này' } });
    }

    // kiểm tra input
    const { rating, content, fields } = checkReviewInput(req.body);
    if (Object.keys(fields).length > 0) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Dữ liệu không hợp lệ', fields } });
    }

    // cập nhật review + thời gian sửa
    db.prepare('UPDATE reviews SET rating = ?, content = ?, updated_at = ? WHERE id = ?').run(
      rating,
      content,
      new Date().toISOString(),
      review.id
    );

    const row = db.prepare(`${REVIEW_SELECT} WHERE r.id = ?`).get(review.id);
    return res.status(200).json({ data: formatReview(row) });
  } catch (error) {
    console.error('Lỗi khi gọi updateMyReview', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Lỗi hệ thống' } });
  }
};

// ============ API admin ============

// GET /api/admin/reviews?place_id=12
export const getAdminReviews = (req, res) => {
  try {
    const db = getDb();

    // có place_id thì lọc theo địa điểm
    let sql = REVIEW_SELECT;
    const params = [];
    if (req.query.place_id) {
      sql += ' WHERE r.place_id = ?';
      params.push(Number(req.query.place_id));
    }
    sql += ' ORDER BY r.created_at DESC';

    // admin xem thêm email người viết và địa điểm
    const items = db
      .prepare(sql)
      .all(...params)
      .map((row) => {
        const review = formatReview(row);
        review.user.email = row.user_email;
        review.place = { id: row.place_id, name: row.place_name, province_code: row.province_code };
        return review;
      });

    return res.status(200).json({ data: { items, total: items.length } });
  } catch (error) {
    console.error('Lỗi khi gọi getAdminReviews', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Lỗi hệ thống' } });
  }
};

// DELETE /api/admin/reviews/:id
export const deleteReview = (req, res) => {
  try {
    const db = getDb();
    const id = Number(req.params.id);

    const result = db.prepare('DELETE FROM reviews WHERE id = ?').run(id);
    if (result.changes === 0) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Không tìm thấy review' } });
    }

    return res.status(200).json({ data: { deleted_id: id } });
  } catch (error) {
    console.error('Lỗi khi gọi deleteReview', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Lỗi hệ thống' } });
  }
};
