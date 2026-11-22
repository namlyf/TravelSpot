import path from 'path';
import { getDb } from '../db/connection.js';
import { todayVN, msUntilMidnightVN } from '../utils/date.js';

// Đếm lượt truy cập web: 1 lượt / trình duyệt / ngày (F5 nhiều lần không tăng)
// Đặt trước express.static của web/ trong server.js
export const countVisit = (req, res, next) => {
  try {
    // chỉ đếm khi mở trang HTML (vd /, /contact, /place.html), không đếm ảnh, CSS, JS
    const urlPath = req.path;
    const isPage = urlPath.endsWith('/') || urlPath.endsWith('.html') || path.extname(urlPath) === '';
    if (req.method !== 'GET' || !isPage) return next();

    // web/provinces/*.html là đoạn bài giới thiệu được trang tỉnh tải vào, không phải 1 trang riêng
    if (urlPath.startsWith('/provinces/')) return next();

    // hôm nay trình duyệt này đã được đếm rồi thì bỏ qua
    const today = todayVN();
    if (req.cookies.ts_visit === today) return next();

    // cộng 1 lượt cho hôm nay (chưa có dòng của hôm nay thì tạo mới)
    getDb()
      .prepare('INSERT INTO daily_views (date, count) VALUES (?, 1) ON CONFLICT(date) DO UPDATE SET count = count + 1')
      .run(today);

    // đánh dấu đã đếm, cookie hết hạn lúc 0 giờ đêm nay
    res.cookie('ts_visit', today, { maxAge: msUntilMidnightVN(), sameSite: 'lax' });
    next();
  } catch (error) {
    // lỗi đếm lượt không được làm hỏng việc mở trang
    console.error('Lỗi khi đếm lượt truy cập', error);
    next();
  }
};
