import { getDb } from '../db/connection.js';
import { todayVN, vnDateDaysAgo } from '../utils/date.js';

// Chạy 1 câu SELECT COUNT/SUM và trả về con số (cột đặt tên là n)
const count = (sql) => getDb().prepare(sql).get().n;

// GET /api/admin/stats — số liệu cho Dashboard admin
export const getStats = (req, res) => {
  try {
    const db = getDb();

    // top 5 địa điểm điểm trung bình cao nhất (chỉ tính địa điểm có ít nhất 1 review)
    const topPlaces = db
      .prepare(
        `SELECT pl.id, pl.name, pr.code AS province_code,
                ROUND(AVG(r.rating), 1) AS avg_rating, COUNT(r.id) AS review_count
         FROM places pl
         JOIN provinces pr ON pr.id = pl.province_id
         JOIN reviews r ON r.place_id = pl.id
         GROUP BY pl.id
         ORDER BY avg_rating DESC, review_count DESC
         LIMIT 5`
      )
      .all();

    // lượt xem 30 ngày gần nhất (cũ → mới), ngày không có lượt thì count = 0 để biểu đồ liền mạch
    const viewRows = db.prepare('SELECT date, count FROM daily_views WHERE date >= ?').all(vnDateDaysAgo(29));
    const viewMap = {};
    viewRows.forEach((row) => {
      viewMap[row.date] = row.count;
    });

    const viewsByDay = [];
    for (let i = 29; i >= 0; i--) {
      const date = vnDateDaysAgo(i);
      viewsByDay.push({ date, count: viewMap[date] || 0 });
    }

    const todayRow = db.prepare('SELECT count FROM daily_views WHERE date = ?').get(todayVN());

    return res.status(200).json({
      data: {
        total_views: count('SELECT COALESCE(SUM(count), 0) AS n FROM daily_views'),
        today_views: todayRow ? todayRow.count : 0,
        users: count("SELECT COUNT(*) AS n FROM users WHERE role = 'user'"),
        places: count('SELECT COUNT(*) AS n FROM places'),
        reviews: count('SELECT COUNT(*) AS n FROM reviews'),
        active_provinces: count('SELECT COUNT(*) AS n FROM provinces WHERE is_active = 1'),
        total_provinces: count('SELECT COUNT(*) AS n FROM provinces'),
        unread_contacts: count('SELECT COUNT(*) AS n FROM contacts WHERE is_read = 0'),
        top_places: topPlaces,
        views_by_day: viewsByDay,
      },
    });
  } catch (error) {
    console.error('Lỗi khi gọi getStats', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Lỗi hệ thống' } });
  }
};
