import jwt from 'jsonwebtoken';
import config from '../config/index.js';
import { getDb } from '../db/connection.js';

// Lấy user từ token, trả về user (không có password_hash) hoặc null
const getUserFromToken = (req) => {
  // mobile gửi header: Authorization: Bearer <token>, web gửi cookie "token"
  const authHeader = req.headers['authorization'];
  const token = (authHeader && authHeader.split(' ')[1]) || req.cookies?.token;

  if (!token) {
    return null;
  }

  // xác nhận token hợp lệ
  let decoded;
  try {
    decoded = jwt.verify(token, config.jwtSecret);
  } catch (err) {
    return null; // token sai hoặc đã hết hạn
  }

  // tìm user trong db (không lấy password_hash)
  const user = getDb()
    .prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ?')
    .get(decoded.id);

  return user || null;
};

// Bắt buộc đăng nhập (user hoặc admin)
export const requireAuth = (req, res, next) => {
  try {
    const user = getUserFromToken(req);
    if (!user) {
      return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Bạn cần đăng nhập' } });
    }

    // trả user về trong req
    req.user = user;
    next();
  } catch (error) {
    console.error('Lỗi khi gọi requireAuth', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Lỗi hệ thống' } });
  }
};

// Bắt buộc là admin — luôn đặt SAU requireAuth: router.get('/...', requireAuth, requireAdmin, handler)
export const requireAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Bạn không có quyền truy cập' } });
  }
  next();
};

// Không bắt buộc đăng nhập: có token hợp lệ thì req.user = user, không thì req.user = null
export const optionalAuth = (req, res, next) => {
  try {
    req.user = getUserFromToken(req);
    next();
  } catch (error) {
    console.error('Lỗi khi gọi optionalAuth', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Lỗi hệ thống' } });
  }
};
