// Kết nối SQLite dùng chung cho cả backend (một kết nối duy nhất, better-sqlite3 chạy đồng bộ).
import fs from 'fs';
import path from 'path';
import Database from 'better-sqlite3';
import config from '../config/index.js';

let db = null;

// Mở (hoặc trả về) kết nối DB. Lần đầu: tạo thư mục data/ và chạy schema.sql
export const getDb = () => {
  if (db) return db;

  fs.mkdirSync(path.dirname(config.paths.db), { recursive: true });
  db = new Database(config.paths.db);
  db.pragma('journal_mode = WAL'); // đọc/ghi đồng thời tốt hơn
  db.pragma('foreign_keys = ON'); // bắt buộc để CASCADE / RESTRICT hoạt động

  // tạo bảng nếu DB còn trống (các lệnh trong schema.sql đều là IF NOT EXISTS)
  db.exec(fs.readFileSync(config.paths.schema, 'utf8'));
  return db;
};

// Đóng kết nối (dùng trong script seed/check)
export const closeDb = () => {
  if (db) {
    db.close();
    db = null;
  }
};
