// npm run db:check — kiểm tra DB sau khi seed: số tỉnh khớp bản đồ SVG và các ràng buộc (cascade, unique, CHECK).
// Mọi thao tác thử đều chạy trong SAVEPOINT rồi ROLLBACK nên không làm thay đổi dữ liệu.
import fs from 'fs';
import path from 'path';
import config from '../config/index.js';
import { getDb, closeDb } from './connection.js';

const db = getDb();
let pass = 0;
let fail = 0;
let warn = 0;
const ok = (cond, msg) => {
  if (cond) { pass++; console.log('  ✔ ' + msg); } else { fail++; console.log('  ✖ ' + msg); }
};
// Dữ liệu đúng như lúc vừa seed? Sai chỉ cảnh báo, không tính là lỗi
// (dùng web / admin một thời gian thì số review, số tỉnh mở, số ngày lượt xem sẽ khác seed — vẫn bình thường)
const seedCheck = (cond, msg) => {
  if (cond) { pass++; console.log('  ✔ ' + msg); } else { warn++; console.log('  ⚠ ' + msg + ' — khác dữ liệu seed, chạy npm run seed để về lại'); }
};
const throws = (fn) => { try { fn(); return false; } catch { return true; } };
const n = (sql, ...args) => db.prepare(sql).get(...args).n;

/** Chạy fn trong savepoint rồi rollback để không lưu gì. */
function sandbox(fn) {
  db.exec('SAVEPOINT test');
  try { fn(); } finally { db.exec('ROLLBACK TO test; RELEASE test'); }
}

console.log('\n1. Tỉnh và bản đồ SVG');
const svgFile = path.join(config.paths.web, 'assets', 'vn-63-hoangsa-truongsa.svg');
const svgIds = fs.existsSync(svgFile)
  ? [...fs.readFileSync(svgFile, 'utf8').split('id="islands"')[0].matchAll(/<path id="([^"]+)"/g)].map((m) => m[1])
  : [];
const dbCodes = db.prepare('SELECT code FROM provinces').all().map((r) => r.code);
ok(dbCodes.length === 63, `Có 63 tỉnh trong DB (thực tế ${dbCodes.length})`);
ok(svgIds.length === 63, `SVG có 63 path tỉnh (thực tế ${svgIds.length})`);
const missingInDb = svgIds.filter((c) => !dbCodes.includes(c));
const missingInSvg = dbCodes.filter((c) => !svgIds.includes(c));
ok(missingInDb.length === 0 && missingInSvg.length === 0,
  `Mã tỉnh trong DB khớp 100% id path SVG${missingInDb.length + missingInSvg.length ? ` (lệch: ${[...missingInDb, ...missingInSvg].join(', ')})` : ''}`);
seedCheck(n('SELECT COUNT(*) n FROM provinces WHERE is_active = 1') === 3, 'Có 3 tỉnh active');

console.log('\n2. Dữ liệu seed');
ok(n('SELECT COUNT(*) n FROM places') > 0, 'Có địa điểm');
seedCheck(n(`SELECT COUNT(*) n FROM places p JOIN provinces v ON v.id = p.province_id WHERE v.is_active = 0`) === 0, 'Mọi địa điểm thuộc tỉnh active');
seedCheck(n(`SELECT COUNT(*) n FROM provinces v WHERE v.is_active = 1
      AND (SELECT COUNT(DISTINCT category) FROM places p WHERE p.province_id = v.id) < 3`) === 0,
  'Mỗi tỉnh active có đủ 3 loại EAT / VISIT / STAY');
seedCheck(n(`SELECT COUNT(*) n FROM places p WHERE (SELECT COUNT(*) FROM reviews r WHERE r.place_id = p.id) <> 2`) === 0,
  'Mỗi địa điểm có đúng 2 review (dữ liệu seed)');
ok(n(`SELECT COUNT(*) n FROM users WHERE role = 'admin'`) === 1, 'Có đúng 1 admin');
ok(n(`SELECT COUNT(*) n FROM users WHERE password_hash NOT LIKE '$2%'`) === 0, 'Mật khẩu đều đã băm bcrypt');
seedCheck(n(`SELECT COUNT(*) n FROM daily_views`) >= 30, 'Có lượt truy cập ít nhất 30 ngày');

console.log('\n3. Ràng buộc');
ok(db.pragma('foreign_keys', { simple: true }) === 1, 'PRAGMA foreign_keys đang bật');
const anyProvince = db.prepare('SELECT id FROM provinces WHERE is_active = 1 LIMIT 1').get().id;
const anyUser = db.prepare(`SELECT id FROM users WHERE role = 'user' LIMIT 1`).get().id;

sandbox(() => {
  ok(throws(() => db.prepare(`INSERT INTO places (province_id, category, name, address) VALUES (?, 'FOOD', 'x', 'y')`).run(anyProvince)),
    'category ngoài EAT/VISIT/STAY bị từ chối');
  ok(throws(() => db.prepare(`INSERT INTO places (province_id, category, name, address) VALUES (99999, 'EAT', 'x', 'y')`).run()),
    'province_id không tồn tại bị từ chối (FK)');
});

sandbox(() => {
  const pid = db.prepare(`INSERT INTO places (province_id, category, name, address) VALUES (?, 'EAT', 'Test', 'Addr')`).run(anyProvince).lastInsertRowid;
  ok(throws(() => db.prepare('INSERT INTO reviews (place_id, user_id, rating) VALUES (?, ?, 6)').run(pid, anyUser)), 'rating = 6 bị từ chối');
  ok(throws(() => db.prepare('INSERT INTO reviews (place_id, user_id, rating) VALUES (?, ?, NULL)').run(pid, anyUser)), 'Thiếu rating bị từ chối');
  db.prepare('INSERT INTO reviews (place_id, user_id, rating, content) VALUES (?, ?, 5, NULL)').run(pid, anyUser);
  ok(true, 'Review không có nội dung chữ vẫn lưu được');
  ok(throws(() => db.prepare('INSERT INTO reviews (place_id, user_id, rating) VALUES (?, ?, 4)').run(pid, anyUser)),
    'Review lần 2 của cùng user cho cùng địa điểm bị từ chối (UNIQUE)');
  ok(throws(() => db.prepare('DELETE FROM provinces WHERE id = ?').run(anyProvince)), 'Không xoá được tỉnh đang có địa điểm (RESTRICT)');
  db.prepare('DELETE FROM places WHERE id = ?').run(pid);
  ok(n('SELECT COUNT(*) n FROM reviews WHERE place_id = ?', pid) === 0,
    'Xoá địa điểm → tự xoá review (CASCADE)');
});

sandbox(() => {
  const uid = db.prepare(`INSERT INTO users (name, email, password_hash) VALUES ('T', 'test-check@x.com', 'h')`).run().lastInsertRowid;
  ok(throws(() => db.prepare(`INSERT INTO users (name, email, password_hash) VALUES ('T2', 'TEST-CHECK@x.com', 'h')`).run()),
    'Email trùng (không phân biệt hoa thường) bị từ chối');
  ok(throws(() => db.prepare(`UPDATE users SET role = 'boss' WHERE id = ?`).run(uid)), 'role ngoài user/admin bị từ chối');
  const cid = db.prepare(`INSERT INTO contacts (user_id, name, email, message) VALUES (?, 'T', 't@x.com', 'xin chào')`).run(uid).lastInsertRowid;
  db.prepare(`INSERT INTO visited_provinces (user_id, province_id) VALUES (?, ?)`).run(uid, anyProvince);
  db.prepare('DELETE FROM users WHERE id = ?').run(uid);
  ok(db.prepare('SELECT user_id FROM contacts WHERE id = ?').get(cid).user_id === null, 'Xoá user → liên hệ vẫn giữ, user_id = NULL (SET NULL)');
  ok(n('SELECT COUNT(*) n FROM visited_provinces WHERE user_id = ?', uid) === 0, 'Xoá user → tự xoá tỉnh đã đến (CASCADE)');
});

console.log(`\n${fail === 0 ? '✔' : '✖'} ${pass}/${pass + fail + warn} kiểm tra đạt${warn ? `, ${warn} cảnh báo dữ liệu khác seed` : ''}${fail ? `, ${fail} lỗi` : ''}`);
closeDb();
process.exit(fail ? 1 : 0);
