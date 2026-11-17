-- TravelSpot - schema SQLite (bản chốt 11/11/2026, 9 bảng)
-- ERD: docs/diagrams/travelspot.dbml
-- Quy ước: thời gian là TEXT ISO 8601 UTC; boolean là INTEGER 0/1.
-- PRAGMA foreign_keys = ON được bật trong connection.js mỗi lần mở kết nối.

-- 1. Tài khoản
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT    NOT NULL,
  email         TEXT    NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT    NOT NULL,
  role          TEXT    NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- 2. Tỉnh (63 tỉnh, code = id path trong web/assets/vn-63-hoangsa-truongsa.svg)
CREATE TABLE IF NOT EXISTS provinces (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  code        TEXT    NOT NULL UNIQUE,
  name        TEXT    NOT NULL,
  is_active   INTEGER NOT NULL DEFAULT 0 CHECK (is_active IN (0, 1)),
  cover_image TEXT
);

-- 3. Địa điểm
CREATE TABLE IF NOT EXISTS places (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  province_id INTEGER NOT NULL REFERENCES provinces(id) ON DELETE RESTRICT,
  category    TEXT    NOT NULL CHECK (category IN ('EAT', 'VISIT', 'STAY')),
  name        TEXT    NOT NULL,
  address     TEXT    NOT NULL,
  description TEXT,
  cover_image TEXT,
  created_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_places_province_category ON places (province_id, category);

-- 4. Bộ ảnh của địa điểm (trang chi tiết)
CREATE TABLE IF NOT EXISTS place_images (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  place_id   INTEGER NOT NULL REFERENCES places(id) ON DELETE CASCADE,
  file_path  TEXT    NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_place_images_place ON place_images (place_id, sort_order);

-- 5. Đánh giá: mỗi user 1 review / địa điểm
CREATE TABLE IF NOT EXISTS reviews (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  place_id   INTEGER NOT NULL REFERENCES places(id) ON DELETE CASCADE,
  user_id    INTEGER NOT NULL REFERENCES users(id)  ON DELETE CASCADE,
  rating     INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  content    TEXT,
  created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT,
  UNIQUE (user_id, place_id)
);
CREATE INDEX IF NOT EXISTS idx_reviews_place ON reviews (place_id, created_at);

-- 6. Yêu thích
CREATE TABLE IF NOT EXISTS favorites (
  user_id    INTEGER NOT NULL REFERENCES users(id)  ON DELETE CASCADE,
  place_id   INTEGER NOT NULL REFERENCES places(id) ON DELETE CASCADE,
  created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (user_id, place_id)
);

-- 7. Travel Map: tỉnh đã đến
CREATE TABLE IF NOT EXISTS visited_provinces (
  user_id     INTEGER NOT NULL REFERENCES users(id)     ON DELETE CASCADE,
  province_id INTEGER NOT NULL REFERENCES provinces(id) ON DELETE RESTRICT,
  created_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (user_id, province_id)
);

-- 8. Phản hồi liên hệ (Guest gửi thì user_id = NULL)
CREATE TABLE IF NOT EXISTS contacts (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER REFERENCES users(id) ON DELETE SET NULL,
  name       TEXT    NOT NULL,
  email      TEXT    NOT NULL,
  message    TEXT    NOT NULL,
  is_read    INTEGER NOT NULL DEFAULT 0 CHECK (is_read IN (0, 1)),
  created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_contacts_read ON contacts (is_read, created_at);

-- 9. Lượt truy cập theo ngày (ngày theo giờ Việt Nam, YYYY-MM-DD)
CREATE TABLE IF NOT EXISTS daily_views (
  date  TEXT    PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 0 CHECK (count >= 0)
);
