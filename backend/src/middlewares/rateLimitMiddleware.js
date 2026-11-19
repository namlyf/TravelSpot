// Giới hạn số lần gọi API theo IP, lưu trong bộ nhớ (khởi động lại server là xoá).
// Dùng: router.post('/login', rateLimit(5, 15), login)  → tối đa 5 lần trong 15 phút
export const rateLimit = (max, minutes) => {
  const hits = {}; // ip → { count, resetAt }

  return (req, res, next) => {
    const now = Date.now();
    let entry = hits[req.ip];

    // chưa gọi lần nào hoặc đã hết khoảng thời gian → đếm lại từ đầu
    if (!entry || now > entry.resetAt) {
      entry = { count: 0, resetAt: now + minutes * 60 * 1000 };
      hits[req.ip] = entry;
    }

    entry.count++;
    if (entry.count > max) {
      const waitMinutes = Math.ceil((entry.resetAt - now) / 60000);
      return res.status(429).json({
        error: { code: 'TOO_MANY_REQUESTS', message: `Thao tác quá nhiều lần, vui lòng thử lại sau ${waitMinutes} phút` },
      });
    }
    next();
  };
};
