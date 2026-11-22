// Ngày theo giờ Việt Nam (UTC+7), dạng "YYYY-MM-DD" — dùng cho bảng daily_views
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

// Hôm nay theo giờ Việt Nam
export const todayVN = () => new Date(Date.now() + VN_OFFSET_MS).toISOString().slice(0, 10);

// Ngày cách hôm nay `days` ngày về trước (giờ Việt Nam)
export const vnDateDaysAgo = (days) => {
  const date = new Date(Date.now() + VN_OFFSET_MS);
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
};

// Số mili giây từ bây giờ tới 0 giờ đêm nay (giờ Việt Nam) — để cookie hết hạn cuối ngày
export const msUntilMidnightVN = () => {
  const now = Date.now() + VN_OFFSET_MS;
  const nextMidnight = new Date(now);
  nextMidnight.setUTCHours(24, 0, 0, 0);
  return nextMidnight.getTime() - now;
};
