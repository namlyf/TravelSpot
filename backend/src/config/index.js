// Đọc biến môi trường từ backend/.env và gom cấu hình về một chỗ.
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

// ES Module không có sẵn __dirname nên tự tính
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BACKEND_DIR = path.resolve(__dirname, '..', '..');

dotenv.config({ path: path.join(BACKEND_DIR, '.env') });

const env = process.env;

const config = {
  port: Number(env.PORT) || 3000,
  jwtSecret: env.JWT_SECRET || 'dev-secret-change-me',
  jwtExpiresIn: env.JWT_EXPIRES_IN || '7d',
  publicBaseUrl: (env.PUBLIC_BASE_URL || 'http://localhost:3000').replace(/\/+$/, ''),

  paths: {
    backend: BACKEND_DIR,
    root: path.resolve(BACKEND_DIR, '..'),
    db: path.resolve(BACKEND_DIR, env.DB_PATH || 'data/travelspot.db'),
    schema: path.join(BACKEND_DIR, 'src', 'db', 'schema.sql'),
    seed: path.join(BACKEND_DIR, 'seed'),
    seedImages: path.join(BACKEND_DIR, 'seed-images'),
    uploads: path.join(BACKEND_DIR, 'uploads'),
    web: path.resolve(BACKEND_DIR, '..', 'web'),
  },

  seed: {
    adminEmail: env.SEED_ADMIN_EMAIL || 'admin@travelspot.local',
    adminPassword: env.SEED_ADMIN_PASSWORD || 'Admin@123',
    userPassword: env.SEED_USER_PASSWORD || 'User@123',
  },
};

export default config;
