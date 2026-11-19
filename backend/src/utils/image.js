import fs from 'fs';
import path from 'path';
import config from '../config/index.js';

// Đổi đường dẫn ảnh lưu trong DB (vd "places/abc.jpg") thành URL đầy đủ để client hiển thị
// Không có ảnh → null (client tự hiện ảnh mặc định)
export const toImageUrl = (filePath) => {
  if (!filePath) return null;
  return `${config.publicBaseUrl}/uploads/${filePath}`;
};

// Xoá file ảnh trong uploads/ theo đường dẫn lưu trong DB (không có file thì bỏ qua)
export const deleteImage = (filePath) => {
  if (!filePath) return;
  const fullPath = path.join(config.paths.uploads, filePath);
  if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
};
