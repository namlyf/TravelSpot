import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';
import config from '../config/index.js';

const PLACE_DIR = path.join(config.paths.uploads, 'places');
const ALLOWED_TYPES = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

// lưu file vào uploads/places/ với tên ngẫu nhiên (vd 9f2c1a7b3e4d5f60.jpg)
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    fs.mkdirSync(PLACE_DIR, { recursive: true });
    cb(null, PLACE_DIR);
  },
  filename: (req, file, cb) => {
    const name = crypto.randomBytes(8).toString('hex') + ALLOWED_TYPES[file.mimetype];
    cb(null, name);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB
  fileFilter: (req, file, cb) => {
    // chỉ nhận JPG / PNG / WebP
    if (ALLOWED_TYPES[file.mimetype]) return cb(null, true);
    const err = new Error('UNSUPPORTED_FILE');
    err.code = 'UNSUPPORTED_FILE';
    cb(err);
  },
}).single('cover');

// Nhận 1 file ở trường "cover", đổi lỗi của multer sang đúng format api.md
// Sau middleware này: req.file (nếu có ảnh), req.body (các trường chữ)
export const uploadCover = (req, res, next) => {
  upload(req, res, (err) => {
    if (!err) return next();

    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ error: { code: 'FILE_TOO_LARGE', message: 'Ảnh vượt quá 2 MB' } });
    }
    if (err.code === 'UNSUPPORTED_FILE') {
      return res.status(415).json({ error: { code: 'UNSUPPORTED_FILE', message: 'Chỉ nhận ảnh JPG, PNG hoặc WebP' } });
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Chỉ gửi 1 ảnh ở trường cover' } });
    }

    console.error('Lỗi khi upload ảnh', err);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Lỗi hệ thống' } });
  });
};
