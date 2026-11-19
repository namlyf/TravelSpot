import { getDb } from '../db/connection.js';
import { toImageUrl } from '../utils/image.js';

// Câu SELECT dùng chung: thông tin tỉnh + số địa điểm của tỉnh
const PROVINCE_SELECT = `
  SELECT p.id, p.code, p.name, p.is_active, p.cover_image,
         (SELECT COUNT(*) FROM places WHERE province_id = p.id) AS place_count
  FROM provinces p`;

// Đổi 1 dòng trong DB sang đúng kiểu Province của api.md
const formatProvince = (row) => ({
  id: row.id,
  code: row.code,
  name: row.name,
  is_active: row.is_active === 1,
  cover_image: toImageUrl(row.cover_image),
  place_count: row.place_count,
});

// Danh sách id tỉnh user đã đánh dấu "đã đến"
const getVisitedIds = (userId) => {
  const rows = getDb().prepare('SELECT province_id FROM visited_provinces WHERE user_id = ?').all(userId);
  return rows.map((r) => r.province_id);
};

// GET /api/provinces?active=1
export const getProvinces = (req, res) => {
  try {
    const db = getDb();

    // có ?active=1 thì chỉ lấy tỉnh đang bật
    const onlyActive = req.query.active === '1';
    const sql = onlyActive ? `${PROVINCE_SELECT} WHERE p.is_active = 1` : PROVINCE_SELECT;
    const rows = db.prepare(sql).all();

    // sắp theo tên tiếng Việt (SQL sắp sai chữ Đ, chữ có dấu nên sắp bằng JS)
    rows.sort((a, b) => a.name.localeCompare(b.name, 'vi'));

    // đã đăng nhập thì thêm is_visited cho từng tỉnh
    const visitedIds = req.user ? getVisitedIds(req.user.id) : null;

    const items = rows.map((row) => {
      const province = formatProvince(row);
      if (visitedIds) province.is_visited = visitedIds.includes(row.id);
      return province;
    });

    const activeCount = db.prepare('SELECT COUNT(*) AS n FROM provinces WHERE is_active = 1').get().n;

    return res.status(200).json({ data: { items, total: items.length, active_count: activeCount } });
  } catch (error) {
    console.error('Lỗi khi gọi getProvinces', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Lỗi hệ thống' } });
  }
};

// GET /api/provinces/:code
export const getProvinceByCode = (req, res) => {
  try {
    const db = getDb();
    const code = req.params.code.toUpperCase();

    // tìm tỉnh, tỉnh chưa bật coi như không tồn tại
    const row = db.prepare(`${PROVINCE_SELECT} WHERE p.code = ?`).get(code);
    if (!row || row.is_active !== 1) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Không tìm thấy tỉnh' } });
    }

    // đếm địa điểm theo từng loại
    const categoryCounts = { EAT: 0, VISIT: 0, STAY: 0 };
    const counts = db
      .prepare('SELECT category, COUNT(*) AS n FROM places WHERE province_id = ? GROUP BY category')
      .all(row.id);
    counts.forEach((c) => {
      categoryCounts[c.category] = c.n;
    });

    // đã đăng nhập thì kiểm tra đã đến tỉnh này chưa
    let isVisited = false;
    if (req.user) {
      const visited = db
        .prepare('SELECT 1 FROM visited_provinces WHERE user_id = ? AND province_id = ?')
        .get(req.user.id, row.id);
      isVisited = !!visited;
    }

    return res.status(200).json({
      data: {
        ...formatProvince(row),
        content_url: `/provinces/${row.code}.html`, // bài giới thiệu HTML tĩnh trong web/provinces/
        is_visited: isVisited,
        category_counts: categoryCounts,
      },
    });
  } catch (error) {
    console.error('Lỗi khi gọi getProvinceByCode', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Lỗi hệ thống' } });
  }
};

// PATCH /api/admin/provinces/:id   body: { "is_active": true }
export const updateProvinceActive = (req, res) => {
  try {
    const db = getDb();
    const id = Number(req.params.id);
    const isActive = req.body.is_active;

    // kiểm tra input: chỉ nhận true / false
    if (typeof isActive !== 'boolean') {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Dữ liệu không hợp lệ',
          fields: { is_active: 'is_active phải là true hoặc false' },
        },
      });
    }

    // tỉnh có tồn tại không
    const exists = db.prepare('SELECT id FROM provinces WHERE id = ?').get(id);
    if (!exists) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Không tìm thấy tỉnh' } });
    }

    // cập nhật trạng thái (địa điểm và "đã đến" vẫn giữ nguyên trong DB)
    db.prepare('UPDATE provinces SET is_active = ? WHERE id = ?').run(isActive ? 1 : 0, id);

    const row = db.prepare(`${PROVINCE_SELECT} WHERE p.id = ?`).get(id);
    return res.status(200).json({ data: formatProvince(row) });
  } catch (error) {
    console.error('Lỗi khi gọi updateProvinceActive', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Lỗi hệ thống' } });
  }
};
