import { getDb } from '../db/connection.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Đổi 1 dòng trong DB sang đúng kiểu của api.md (is_read dạng true/false)
const formatContact = (row) => ({
  id: row.id,
  name: row.name,
  email: row.email,
  message: row.message,
  is_read: row.is_read === 1,
  user_id: row.user_id,
  created_at: row.created_at,
});

// POST /api/contacts   body: { name, email, message }
export const createContact = (req, res) => {
  try {
    // lấy input
    const name = (req.body.name || '').trim();
    const email = (req.body.email || '').trim().toLowerCase();
    const message = (req.body.message || '').trim();

    // kiểm tra input
    const fields = {};
    if (name.length < 2 || name.length > 50) fields.name = 'Họ tên phải từ 2 đến 50 ký tự';
    if (!EMAIL_REGEX.test(email) || email.length > 100) fields.email = 'Email không hợp lệ';
    if (message.length < 10 || message.length > 2000) fields.message = 'Nội dung phải từ 10 đến 2000 ký tự';

    if (Object.keys(fields).length > 0) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Dữ liệu không hợp lệ', fields } });
    }

    // đã đăng nhập thì lưu kèm user_id, Guest thì để trống (NULL)
    const userId = req.user ? req.user.id : null;

    const db = getDb();
    const result = db
      .prepare('INSERT INTO contacts (user_id, name, email, message) VALUES (?, ?, ?, ?)')
      .run(userId, name, email, message);

    const row = db.prepare('SELECT id, created_at FROM contacts WHERE id = ?').get(result.lastInsertRowid);
    return res.status(201).json({ data: row });
  } catch (error) {
    console.error('Lỗi khi gọi createContact', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Lỗi hệ thống' } });
  }
};

// ============ API admin ============

// GET /api/admin/contacts?unread=1
export const getAdminContacts = (req, res) => {
  try {
    const db = getDb();

    // có ?unread=1 thì chỉ lấy phản hồi chưa đọc
    let sql = 'SELECT * FROM contacts';
    if (req.query.unread === '1') sql += ' WHERE is_read = 0';
    sql += ' ORDER BY created_at DESC';

    const items = db.prepare(sql).all().map(formatContact);
    const unreadCount = db.prepare('SELECT COUNT(*) AS n FROM contacts WHERE is_read = 0').get().n;

    return res.status(200).json({ data: { items, total: items.length, unread_count: unreadCount } });
  } catch (error) {
    console.error('Lỗi khi gọi getAdminContacts', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Lỗi hệ thống' } });
  }
};

// PATCH /api/admin/contacts/:id/read   body: { "is_read": true }
export const markContactRead = (req, res) => {
  try {
    const id = Number(req.params.id);
    const isRead = req.body.is_read;

    // kiểm tra input: chỉ nhận true / false
    if (typeof isRead !== 'boolean') {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Dữ liệu không hợp lệ',
          fields: { is_read: 'is_read phải là true hoặc false' },
        },
      });
    }

    // cập nhật, không có dòng nào bị đổi nghĩa là không tồn tại
    const result = getDb().prepare('UPDATE contacts SET is_read = ? WHERE id = ?').run(isRead ? 1 : 0, id);
    if (result.changes === 0) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Không tìm thấy phản hồi' } });
    }

    return res.status(200).json({ data: { id, is_read: isRead } });
  } catch (error) {
    console.error('Lỗi khi gọi markContactRead', error);
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Lỗi hệ thống' } });
  }
};
