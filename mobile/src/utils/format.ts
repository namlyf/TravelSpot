// "2026-11-11T03:15:00.000Z" -> "11/11/2026" (Vietnam format)
export const formatDate = (iso: string): string => new Date(iso).toLocaleDateString('vi-VN');

// "ha noi" should match "Hà Nội": strip accents and lowercase before comparing
export const normalize = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();

// 4.5, 8 reviews -> "4.5 (8 đánh giá)";  null -> "Chưa có đánh giá"
export const ratingText = (avg: number | null, count: number): string =>
  avg === null ? 'Chưa có đánh giá' : `${avg.toFixed(1)} (${count} đánh giá)`;
