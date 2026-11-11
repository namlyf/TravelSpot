// npm run seed — xoá DB cũ, tạo lại schema và nạp dữ liệu mẫu. Chạy lại bao nhiêu lần cũng ra cùng dữ liệu.
//
// Nguồn dữ liệu (backend/seed/):
//   provinces.json  63 tỉnh (code khớp id path SVG)
//   places.json     địa điểm của các tỉnh active
//   samples.json    user mẫu, review, yêu thích, tỉnh đã đến, liên hệ
// Ảnh (backend/seed-images/, có commit) được copy sang backend/uploads/ (không commit):
//   seed-images/provinces/<code viết thường>.jpg          → ảnh bìa tỉnh
//   seed-images/places/<code viết thường>/<slug>-1.jpg    → ảnh bìa địa điểm (ảnh số 1)
//   seed-images/places/<code viết thường>/<slug>-2.jpg …  → bộ ảnh trang chi tiết (gồm cả ảnh 1)
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const config = require('../config');
const { getDb, closeDb } = require('./connection');

const IMG_EXT = ['.jpg', '.jpeg', '.png', '.webp'];
const P = config.paths;
const warnings = [];

const readJson = (file) => JSON.parse(fs.readFileSync(path.join(P.seed, file), 'utf8'));
// Thời gian mẫu tính lùi từ HÔM NAY (giờ VN) để dashboard "30 ngày gần nhất" luôn có số liệu khi demo.
// Nội dung dữ liệu luôn giống nhau, chỉ ngày tháng dịch theo ngày chạy seed.
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const todayVN = new Date(Date.now() + VN_OFFSET_MS).toISOString().slice(0, 10); // YYYY-MM-DD
const isoDaysAgo = (days, hour = 9) => {
  const d = new Date(`${todayVN}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() - days);
  d.setUTCHours(hour - 7); // hour là giờ VN → đổi sang UTC
  return d.toISOString();
};
const vnDateDaysAgo = (days) => {
  const d = new Date(`${todayVN}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
};

/** Xoá file DB cũ (cả file -wal, -shm của chế độ WAL). */
function removeOldDb() {
  for (const suffix of ['', '-wal', '-shm']) {
    const f = P.db + suffix;
    if (fs.existsSync(f)) fs.rmSync(f);
  }
}

/** Xoá ảnh cũ trong uploads/ nhưng giữ .gitkeep. */
function cleanUploads(dir) {
  if (!fs.existsSync(dir)) return;
  for (const name of fs.readdirSync(dir)) {
    const f = path.join(dir, name);
    if (fs.statSync(f).isDirectory()) {
      cleanUploads(f);
      if (fs.readdirSync(f).length === 0 && !['places', 'provinces'].includes(name)) fs.rmdirSync(f);
    } else if (name !== '.gitkeep') {
      fs.rmSync(f);
    }
  }
}

/** Copy 1 ảnh từ seed-images sang uploads, trả về đường dẫn tương đối để lưu DB (dùng dấu /). */
function copyImage(relPath) {
  const src = path.join(P.seedImages, relPath);
  if (!fs.existsSync(src)) return null;
  const dest = path.join(P.uploads, relPath);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
  return relPath.split(path.sep).join('/');
}

/** Tìm file ảnh theo tên gốc (không đuôi) với các đuôi hỗ trợ. */
function findImage(relBase) {
  for (const ext of IMG_EXT) {
    if (fs.existsSync(path.join(P.seedImages, relBase + ext))) return relBase + ext;
  }
  return null;
}

/** Ảnh của 1 địa điểm: <slug>-1, <slug>-2, … (dừng ở số đầu tiên không có). */
function placeImages(provinceCode, slug) {
  const list = [];
  for (let i = 1; i <= 10; i++) {
    const rel = findImage(path.join('places', provinceCode.toLowerCase(), `${slug}-${i}`));
    if (!rel) break;
    list.push(copyImage(rel));
  }
  return list;
}

function seed() {
  const provinces = readJson('provinces.json');
  const places = readJson('places.json');
  const samples = readJson('samples.json');

  removeOldDb();
  cleanUploads(P.uploads);
  const db = getDb(); // tạo DB mới + chạy schema.sql

  const insProvince = db.prepare('INSERT INTO provinces (code, name, is_active, cover_image) VALUES (?, ?, ?, ?)');
  const insUser = db.prepare('INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)');
  const insPlace = db.prepare(
    'INSERT INTO places (province_id, category, name, address, description, cover_image, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  const insImage = db.prepare('INSERT INTO place_images (place_id, file_path, sort_order) VALUES (?, ?, ?)');
  const insReview = db.prepare(
    'INSERT INTO reviews (place_id, user_id, rating, content, created_at) VALUES (?, ?, ?, ?, ?)'
  );
  const insFav = db.prepare('INSERT INTO favorites (user_id, place_id, created_at) VALUES (?, ?, ?)');
  const insVisited = db.prepare('INSERT INTO visited_provinces (user_id, province_id, created_at) VALUES (?, ?, ?)');
  const insContact = db.prepare(
    'INSERT INTO contacts (user_id, name, email, message, is_read, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  );
  const insView = db.prepare('INSERT INTO daily_views (date, count) VALUES (?, ?)');

  const run = db.transaction(() => {
    // 1. Tỉnh
    const provinceId = {};
    for (const p of provinces) {
      let cover = null;
      if (p.is_active) {
        const rel = findImage(path.join('provinces', p.code.toLowerCase()));
        cover = rel ? copyImage(rel) : null;
        if (!cover) warnings.push(`Thiếu ảnh bìa tỉnh: seed-images/provinces/${p.code.toLowerCase()}.jpg`);
      }
      provinceId[p.code] = insProvince.run(p.code, p.name, p.is_active ? 1 : 0, cover).lastInsertRowid;
    }

    // 2. Tài khoản: 1 admin + user mẫu
    const userId = {};
    const adminHash = bcrypt.hashSync(config.seed.adminPassword, 10);
    const userHash = bcrypt.hashSync(config.seed.userPassword, 10);
    insUser.run('Quản trị viên', config.seed.adminEmail, adminHash, 'admin', isoDaysAgo(40));
    for (const u of samples.users) {
      userId[u.key] = insUser.run(u.name, u.email, userHash, 'user', isoDaysAgo(35)).lastInsertRowid;
    }

    // 3. Địa điểm + ảnh
    const activeCodes = new Set(provinces.filter((p) => p.is_active).map((p) => p.code));
    const placeId = {};
    places.forEach((pl, i) => {
      if (!provinceId[pl.province]) throw new Error(`places.json: không có tỉnh ${pl.province} (${pl.name})`);
      if (!activeCodes.has(pl.province)) warnings.push(`${pl.name}: tỉnh ${pl.province} chưa active nên sẽ bị ẩn`);
      if (placeId[pl.slug]) throw new Error(`places.json: slug bị trùng "${pl.slug}"`);
      const imgs = placeImages(pl.province, pl.slug);
      if (imgs.length === 0) warnings.push(`Chưa có ảnh: seed-images/places/${pl.province.toLowerCase()}/${pl.slug}-1.jpg`);
      const id = insPlace.run(
        provinceId[pl.province], pl.category, pl.name, pl.address, pl.description || null,
        imgs[0] || null, isoDaysAgo(40 - Math.floor(i / 2))
      ).lastInsertRowid;
      imgs.forEach((f, order) => insImage.run(id, f, order));
      placeId[pl.slug] = id;
    });

    // 4. Review, yêu thích, tỉnh đã đến, liên hệ
    const need = (map, key, what) => {
      if (!map[key]) throw new Error(`samples.json: không tìm thấy ${what} "${key}"`);
      return map[key];
    };
    for (const r of samples.reviews) {
      insReview.run(need(placeId, r.place, 'địa điểm'), need(userId, r.user, 'user'), r.rating, r.content, isoDaysAgo(r.days_ago, 12));
    }
    for (const f of samples.favorites) {
      insFav.run(need(userId, f.user, 'user'), need(placeId, f.place, 'địa điểm'), isoDaysAgo(5));
    }
    for (const v of samples.visited) {
      insVisited.run(need(userId, v.user, 'user'), need(provinceId, v.province, 'tỉnh'), isoDaysAgo(10));
    }
    for (const c of samples.contacts) {
      insContact.run(c.user ? need(userId, c.user, 'user') : null, c.name, c.email, c.message, c.is_read ? 1 : 0, isoDaysAgo(c.days_ago, 14));
    }

    // 5. Lượt truy cập 30 ngày gần nhất (số giả lập, cố định)
    for (let d = 29; d >= 0; d--) {
      insView.run(vnDateDaysAgo(d), 20 + ((d * 37) % 45));
    }
  });
  run();

  // Tổng kết
  const count = (t, where = '') => db.prepare(`SELECT COUNT(*) AS n FROM ${t} ${where}`).get().n;
  console.log('✔ Seed xong:', config.paths.db);
  console.table({
    'Tỉnh (active)': `${count('provinces')} (${count('provinces', 'WHERE is_active = 1')})`,
    'Địa điểm': count('places'),
    'Ảnh địa điểm': count('place_images'),
    'Tài khoản': `${count('users')} (1 admin)`,
    'Review': count('reviews'),
    'Yêu thích': count('favorites'),
    'Tỉnh đã đến': count('visited_provinces'),
    'Liên hệ': count('contacts'),
    'Ngày có lượt xem': count('daily_views'),
  });
  console.log(`Admin: ${config.seed.adminEmail} / ${config.seed.adminPassword}`);
  console.log(`User : ${samples.users.map((u) => u.email).join(', ')} / ${config.seed.userPassword}`);
  if (warnings.length) {
    const imgWarn = warnings.filter((w) => w.startsWith('Thiếu ảnh') || w.startsWith('Chưa có ảnh')).length;
    console.log(`\n⚠ ${warnings.length} cảnh báo (${imgWarn} về ảnh — chạy được bình thường, chỉ hiện ảnh mặc định):`);
    warnings.slice(0, 8).forEach((w) => console.log('  - ' + w));
    if (warnings.length > 8) console.log(`  … và ${warnings.length - 8} cảnh báo khác`);
  }
  closeDb();
}

try {
  seed();
} catch (err) {
  console.error('✖ Seed lỗi:', err.message);
  closeDb();
  process.exit(1);
}
