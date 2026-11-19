import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import config from '../config/index.js';
import { getDb } from '../db/connection.js';

const TOKEN_MAX_AGE = 7 * 24 * 60 * 60 * 1000; // 7 ngày
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Tạo token, set cookie cho web, trả token trong body cho mobile
const createToken = (res, user) => {
  const token = jwt.sign({ id: user.id, role: user.role }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });

  res.cookie('token', token, {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: TOKEN_MAX_AGE,
  });

  return token;
};

// POST /api/auth/register
export const register = async (req, res) => {
  try {
    // lấy input
    const name = (req.body.name || '').trim();
    const email = (req.body.email || '').trim().toLowerCase();
    const password = req.body.password || '';

    // kiểm tra input
    const fields = {};
    if (name.length < 2 || name.length > 50) fields.name = 'Họ tên phải từ 2 đến 50 ký tự';
    if (!EMAIL_REGEX.test(email) || email.length > 100) fields.email = 'Email không hợp lệ';
    if (password.length < 6 || password.length > 72) fields.password = 'Mật khẩu phải từ 6 đến 72 ký tự';

    if (Object.keys(fields).length > 0) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Dữ liệu không hợp lệ', fields } });
    }

    const db = getDb();

    // email đã tồn tại chưa
    const duplicateUser = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (duplicateUser) {
      return res.status(409).json({ error: { code: 'EMAIL_EXISTS', message: 'Email đã được sử dụng' } });
    }

    // mã hóa password
    const passwordHash = await bcrypt.hash(password, 10);

    // tạo user mới
    const result = db
      .prepare("INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'user')")
      .run(name, email, passwordHash);

    const user = db
      .prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ?')
      .get(result.lastInsertRowid);

    // đăng ký xong thì đăng nhập luôn
    const token = createToken(res, user);

    return res.status(201).json({ data: { user, token } });
  } catch (error) {
    console.error('Lỗi khi gọi register', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Lỗi hệ thống' } });
  }
};

// POST /api/auth/login
export const login = async (req, res) => {
  try {
    // lấy input
    const email = (req.body.email || '').trim().toLowerCase();
    const password = req.body.password || '';

    if (!email || !password) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Vui lòng nhập email và mật khẩu' } });
    }

    // tìm user theo email
    const db = getDb();
    const found = db.prepare('SELECT id, password_hash FROM users WHERE email = ?').get(email);

    // kiểm tra password có khớp với password_hash trong db không
    // (không nói rõ sai email hay sai mật khẩu)
    const match = found && (await bcrypt.compare(password, found.password_hash));
    if (!match) {
      return res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Email hoặc mật khẩu không đúng' } });
    }

    const user = db.prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ?').get(found.id);

    // nếu khớp, tạo token
    const token = createToken(res, user);

    return res.status(200).json({ data: { user, token } });
  } catch (error) {
    console.error('Lỗi khi gọi login', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Lỗi hệ thống' } });
  }
};

// POST /api/auth/logout
export const logout = (req, res) => {
  try {
    // xóa cookie (mobile tự xóa token trong secure-store)
    res.clearCookie('token');

    return res.status(200).json({ data: { ok: true } });
  } catch (error) {
    console.error('Lỗi khi gọi logout', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Lỗi hệ thống' } });
  }
};

// GET /api/auth/me
export const authMe = (req, res) => {
  try {
    const user = req.user; // lấy từ requireAuth

    return res.status(200).json({ data: { user } });
  } catch (error) {
    console.error('Lỗi khi gọi authMe', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Lỗi hệ thống' } });
  }
};
