import express from 'express';
import cookieParser from 'cookie-parser';
import config from './config/index.js';
import { getDb } from './db/connection.js';
import authRoute from './routes/authRoute.js';
import provinceRoute from './routes/provinceRoute.js';
import placeRoute from './routes/placeRoute.js';
import adminRoute from './routes/adminRoute.js';
import { requireAuth, requireAdmin } from './middlewares/authMiddleware.js';

const app = express();
const PORT = config.port;

app.use(express.json());
app.use(cookieParser());

// public route
app.use('/api/auth', authRoute);
app.use('/api/provinces', provinceRoute);
app.use('/api/places', placeRoute);

// admin route (phải đăng nhập + là admin)
app.use('/api/admin', requireAuth, requireAdmin, adminRoute);

// api không tồn tại → trả JSON thay vì trang HTML
app.use('/api', (req, res) => {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'API không tồn tại' } });
});

// body gửi lên không phải JSON hợp lệ
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Dữ liệu JSON không hợp lệ' } });
  }
  next(err);
});

// ảnh đã upload
app.use('/uploads', express.static(config.paths.uploads));

// trang web tĩnh (web/), cho phép gõ /contact thay vì /contact.html
app.use(express.static(config.paths.web, { extensions: ['html'] }));

// mở DB trước rồi mới chạy server
getDb();
app.listen(PORT, () => {
  console.log(`server working at http://localhost:${PORT}`);
});
