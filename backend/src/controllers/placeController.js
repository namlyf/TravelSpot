import { getDb } from '../db/connection.js';
import { toImageUrl, deleteImage } from '../utils/image.js';

const CATEGORIES = ['EAT', 'VISIT', 'STAY'];

// Câu SELECT dùng chung: địa điểm + tỉnh + điểm trung bình + số review + đã yêu thích chưa
// Tham số ? đầu tiên là id user (Guest truyền 0 → is_favorite luôn 0)
// WHERE 1 = 1 để phía sau nối thêm điều kiện bằng AND cho dễ
export const PLACE_SELECT = `
  SELECT pl.id, pl.name, pl.category, pl.address, pl.description, pl.cover_image, pl.created_at,
         pr.code AS province_code, pr.name AS province_name, pr.is_active AS province_active,
         (SELECT ROUND(AVG(rating), 1) FROM reviews WHERE place_id = pl.id) AS avg_rating,
         (SELECT COUNT(*) FROM reviews WHERE place_id = pl.id) AS review_count,
         EXISTS (SELECT 1 FROM favorites WHERE place_id = pl.id AND user_id = ?) AS is_favorite
  FROM places pl
  JOIN provinces pr ON pr.id = pl.province_id
  WHERE 1 = 1`;

// Đổi 1 dòng trong DB sang kiểu PlaceCard của api.md
// is_favorite chỉ trả khi đã đăng nhập; admin xem thêm province.is_active
export const formatPlaceCard = (row, isLoggedIn, isAdmin) => {
  const place = {
    id: row.id,
    name: row.name,
    category: row.category,
    address: row.address,
    cover_image: toImageUrl(row.cover_image),
    province: { code: row.province_code, name: row.province_name },
    avg_rating: row.avg_rating,
    review_count: row.review_count,
  };
  if (isAdmin) place.province.is_active = row.province_active === 1;
  if (isLoggedIn) place.is_favorite = row.is_favorite === 1;
  return place;
};

// Lấy chi tiết 1 địa điểm (PlaceDetail), không có thì trả null
// onlyActive = true: chỉ tìm trong tỉnh đang bật (trang công khai)
const findPlaceDetail = (id, user, onlyActive) => {
  const db = getDb();
  const userId = user ? user.id : 0;

  let sql = `${PLACE_SELECT} AND pl.id = ?`;
  if (onlyActive) sql += ' AND pr.is_active = 1';
  const row = db.prepare(sql).get(userId, id);
  if (!row) return null;

  const place = {
    ...formatPlaceCard(row, !!user, !onlyActive),
    description: row.description,
    created_at: row.created_at,
  };

  // đã đăng nhập thì kèm review của chính mình (chưa viết → null)
  if (user) {
    const review = db
      .prepare(
        `SELECT r.id, r.rating, r.content, r.created_at, r.updated_at, u.id AS user_id, u.name AS user_name
         FROM reviews r JOIN users u ON u.id = r.user_id
         WHERE r.place_id = ? AND r.user_id = ?`
      )
      .get(id, user.id);

    place.my_review = review
      ? {
          id: review.id,
          rating: review.rating,
          content: review.content,
          created_at: review.created_at,
          updated_at: review.updated_at,
          user: { id: review.user_id, name: review.user_name },
        }
      : null;
  }

  return place;
};

// Danh sách địa điểm có lọc, dùng chung cho trang công khai và trang admin
const listPlaces = (req, res, isAdmin) => {
  const db = getDb();
  const userId = req.user ? req.user.id : 0;

  // lấy input
  const province = (req.query.province || '').trim().toUpperCase();
  const category = (req.query.category || '').trim().toUpperCase();
  const q = (req.query.q || '').trim().toLowerCase();

  // kiểm tra category
  if (category && !CATEGORIES.includes(category)) {
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Dữ liệu không hợp lệ',
        fields: { category: 'category phải là EAT, VISIT hoặc STAY' },
      },
    });
  }

  // ghép điều kiện lọc
  let sql = PLACE_SELECT;
  const params = [userId];
  if (!isAdmin) {
    sql += ' AND pr.is_active = 1'; // trang công khai chỉ thấy tỉnh đang bật
  }
  if (province) {
    sql += ' AND pr.code = ?';
    params.push(province);
  }
  if (category) {
    sql += ' AND pl.category = ?';
    params.push(category);
  }

  // sắp: điểm cao trước, chưa có review xếp cuối, bằng điểm thì mới hơn trước
  sql += ' ORDER BY avg_rating IS NULL, avg_rating DESC, pl.created_at DESC';

  let rows = db.prepare(sql).all(...params);

  // tìm theo tên bằng JS (LIKE của SQLite không phân biệt hoa/thường với chữ có dấu như Đ/đ)
  if (q) {
    rows = rows.filter((row) => row.name.toLowerCase().includes(q));
  }

  const items = rows.map((row) => formatPlaceCard(row, !!req.user, isAdmin));
  return res.status(200).json({ data: { items, total: items.length } });
};

// Kiểm tra dữ liệu form thêm / sửa địa điểm, trả về { values, fields }
const checkPlaceInput = (body) => {
  const values = {
    province_id: Number(body.province_id),
    category: (body.category || '').trim().toUpperCase(),
    name: (body.name || '').trim(),
    address: (body.address || '').trim(),
    description: (body.description || '').trim() || null,
  };

  const fields = {};
  if (!Number.isInteger(values.province_id) || values.province_id < 1) fields.province_id = 'Vui lòng chọn tỉnh';
  if (!CATEGORIES.includes(values.category)) fields.category = 'Loại phải là EAT, VISIT hoặc STAY';
  if (values.name.length < 2 || values.name.length > 150) fields.name = 'Tên phải từ 2 đến 150 ký tự';
  if (!values.address || values.address.length > 255) fields.address = 'Địa chỉ là bắt buộc, tối đa 255 ký tự';
  if (values.description && values.description.length > 5000) fields.description = 'Mô tả tối đa 5000 ký tự';

  return { values, fields };
};

// ============ API công khai ============

// GET /api/places?province=VNHN&category=EAT&q=phở
export const getPlaces = (req, res) => {
  try {
    return listPlaces(req, res, false);
  } catch (error) {
    console.error('Lỗi khi gọi getPlaces', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Lỗi hệ thống' } });
  }
};

// GET /api/places/:id
export const getPlaceById = (req, res) => {
  try {
    const place = findPlaceDetail(Number(req.params.id), req.user, true);
    if (!place) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Không tìm thấy địa điểm' } });
    }
    return res.status(200).json({ data: place });
  } catch (error) {
    console.error('Lỗi khi gọi getPlaceById', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Lỗi hệ thống' } });
  }
};

// ============ API admin ============

// GET /api/admin/places — giống GET /api/places nhưng gồm cả tỉnh đang tắt
export const getAdminPlaces = (req, res) => {
  try {
    return listPlaces(req, res, true);
  } catch (error) {
    console.error('Lỗi khi gọi getAdminPlaces', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Lỗi hệ thống' } });
  }
};

// POST /api/admin/places (multipart/form-data, ảnh ở trường "cover")
export const createPlace = (req, res) => {
  // đường dẫn ảnh vừa upload (nếu có), lưu vào DB dạng "places/<tên file>"
  const coverPath = req.file ? `places/${req.file.filename}` : null;

  try {
    const db = getDb();

    // kiểm tra input
    const { values, fields } = checkPlaceInput(req.body);
    if (Object.keys(fields).length > 0) {
      deleteImage(coverPath); // dữ liệu sai thì bỏ ảnh vừa upload
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Dữ liệu không hợp lệ', fields } });
    }

    // tỉnh phải tồn tại và đang bật
    const province = db.prepare('SELECT is_active FROM provinces WHERE id = ?').get(values.province_id);
    if (!province) {
      deleteImage(coverPath);
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'Dữ liệu không hợp lệ', fields: { province_id: 'Tỉnh không tồn tại' } },
      });
    }
    if (province.is_active !== 1) {
      deleteImage(coverPath);
      return res.status(400).json({ error: { code: 'PROVINCE_INACTIVE', message: 'Tỉnh chưa được bật' } });
    }

    // thêm địa điểm
    const result = db
      .prepare(
        'INSERT INTO places (province_id, category, name, address, description, cover_image) VALUES (?, ?, ?, ?, ?, ?)'
      )
      .run(values.province_id, values.category, values.name, values.address, values.description, coverPath);

    const place = findPlaceDetail(result.lastInsertRowid, req.user, false);
    return res.status(201).json({ data: place });
  } catch (error) {
    deleteImage(coverPath);
    console.error('Lỗi khi gọi createPlace', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Lỗi hệ thống' } });
  }
};

// PUT /api/admin/places/:id (gửi đủ các trường; có "cover" mới thì thay ảnh cũ)
export const updatePlace = (req, res) => {
  const newCoverPath = req.file ? `places/${req.file.filename}` : null;

  try {
    const db = getDb();
    const id = Number(req.params.id);

    // địa điểm có tồn tại không
    const old = db.prepare('SELECT province_id, cover_image FROM places WHERE id = ?').get(id);
    if (!old) {
      deleteImage(newCoverPath);
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Không tìm thấy địa điểm' } });
    }

    // kiểm tra input
    const { values, fields } = checkPlaceInput(req.body);
    if (Object.keys(fields).length > 0) {
      deleteImage(newCoverPath);
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Dữ liệu không hợp lệ', fields } });
    }

    // đổi sang tỉnh khác thì tỉnh mới phải tồn tại và đang bật
    if (values.province_id !== old.province_id) {
      const province = db.prepare('SELECT is_active FROM provinces WHERE id = ?').get(values.province_id);
      if (!province) {
        deleteImage(newCoverPath);
        return res.status(400).json({
          error: { code: 'VALIDATION_ERROR', message: 'Dữ liệu không hợp lệ', fields: { province_id: 'Tỉnh không tồn tại' } },
        });
      }
      if (province.is_active !== 1) {
        deleteImage(newCoverPath);
        return res.status(400).json({ error: { code: 'PROVINCE_INACTIVE', message: 'Tỉnh chưa được bật' } });
      }
    }

    // có ảnh mới thì dùng ảnh mới, không thì giữ ảnh cũ
    const coverPath = newCoverPath || old.cover_image;

    db.prepare(
      'UPDATE places SET province_id = ?, category = ?, name = ?, address = ?, description = ?, cover_image = ? WHERE id = ?'
    ).run(values.province_id, values.category, values.name, values.address, values.description, coverPath, id);

    // đã thay ảnh thì xoá file ảnh cũ trên đĩa
    if (newCoverPath) deleteImage(old.cover_image);

    const place = findPlaceDetail(id, req.user, false);
    return res.status(200).json({ data: place });
  } catch (error) {
    deleteImage(newCoverPath);
    console.error('Lỗi khi gọi updatePlace', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Lỗi hệ thống' } });
  }
};

// DELETE /api/admin/places/:id
export const deletePlace = (req, res) => {
  try {
    const db = getDb();
    const id = Number(req.params.id);

    // địa điểm có tồn tại không
    const place = db.prepare('SELECT cover_image FROM places WHERE id = ?').get(id);
    if (!place) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Không tìm thấy địa điểm' } });
    }

    // xoá địa điểm (DB tự xoá review, yêu thích nhờ ON DELETE CASCADE)
    db.prepare('DELETE FROM places WHERE id = ?').run(id);

    // xoá file ảnh bìa trên đĩa (DB không tự xoá file)
    deleteImage(place.cover_image);

    return res.status(200).json({ data: { deleted_id: id } });
  } catch (error) {
    console.error('Lỗi khi gọi deletePlace', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Lỗi hệ thống' } });
  }
};
