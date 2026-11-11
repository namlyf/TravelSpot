// Kết nối SQLite dùng chung cho cả backend (một kết nối duy nhất, better-sqlite3 chạy đồng bộ).
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const config = require('../config');

let db = null;

/** Tạo bảng nếu DB còn trống (chạy schema.sql — các lệnh đều là IF NOT EXISTS). */
function ensureSchema(database) {
  const sql = fs.readFileSync(config.paths.schema, 'utf8');
  database.exec(sql);
}

/** Mở (hoặc trả về) kết nối DB. Tự tạo thư mục data/ và chạy schema lần đầu. */
function getDb() {
  if (db) return db;
  fs.mkdirSync(path.dirname(config.paths.db), { recursive: true });
  db = new Database(config.paths.db);
  db.pragma('journal_mode = WAL'); // đọc/ghi đồng thời tốt hơn
  db.pragma('foreign_keys = ON'); // bắt buộc để CASCADE / RESTRICT hoạt động
  ensureSchema(db);
  return db;
}

/** Đóng kết nối (dùng trong script seed/check). */
function closeDb() {
  if (db) {
    db.close();
    db = null;
  }
}

module.exports = { getDb, closeDb };
