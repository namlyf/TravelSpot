# TravelSpot — Wireframe

Bản 11/11/2026. Wireframe mức thô (khung xám): chỉ chốt **khối nào nằm ở đâu**, chưa chốt màu, font, icon.
Ô vàng trên mỗi ảnh là ghi chú hành vi / trạng thái.

- `web/desktop/`, `web/tablet/`, `web/mobile/`: ảnh web người dùng, **mỗi thư mục là một khung hình**, đủ 12 ảnh (W1–W9 + W1-popup + W4-guest).
- `admin/`: ảnh trang quản trị — **admin chỉ có trên desktop** (≥1200px).
- `mobile/`: ảnh app mobile (Expo), khung điện thoại 390px.
- `src/`: mã HTML + `wf.css` sinh ra các ảnh. Mở `src/html/*.html` bằng trình duyệt rồi kéo giãn cửa sổ để thấy bố cục đổi theo breakpoint.
  `wf.css` đã có sẵn 3 ngưỡng (`<800`, `800–1199`, `≥1200`) cho web người dùng — có thể tham khảo khi code CSS thật. Phần admin trong `wf.css` không có media query.

Kích thước chụp web: **desktop 1440px** (≥1200) · **tablet 1024px** (800–1199) · **mobile 390px** (<800). Admin: chỉ 1440px.

## Bố cục dùng chung (web)

| Thành phần | Desktop | Tablet | Mobile |
|---|---|---|---|
| Header | Logo · menu (Trang chủ, Travel Map, Yêu thích, Liên hệ) · Đăng nhập/Đăng ký hoặc avatar | như desktop | Logo + nút ☰ (menu trượt) |
| Footer | 3 cột + link "Xoá cookie popup (demo)" | 3 cột | 1 cột |
| Lưới thẻ địa điểm | 4 cột | 2 cột | 1 cột |
| Cột nội dung + cột phụ | 2 cột | 1 cột (cột phụ lên trên hoặc xuống dưới) | 1 cột |

## Admin — chỉ desktop

Trang quản trị **chỉ thiết kế và hỗ trợ màn hình desktop (≥1200px)**: sidebar 230px cố định + vùng nội dung, bảng đầy đủ cột. Không làm bố cục tablet/mobile cho admin.

## Web — người dùng

Ảnh nằm ở `web/<desktop|tablet|mobile>/<mã>.png`.

| Mã | Màn hình | Ảnh | API | Ghi chú chính |
|---|---|---|---|---|
| W1 | Trang chủ | `W1.png` | `GET /api/provinces` | Bản đồ + Giới thiệu (2 cột → 1 cột). Tỉnh đã mở màu đậm, chưa mở xám, quần đảo chỉ hiển thị. Mobile: nút +/− và tab "Danh sách tỉnh" |
| W1-popup | Popup quảng cáo | `W1-popup.png` | — | Hiện sau 60s; ✕/"Để sau" → set cookie |
| W2 | Trang tỉnh | `W2.png` | `GET /api/provinces/:code`, `PUT/DELETE /api/me/visited/:code` | Ảnh bìa, nút "Đã đến", bài HTML tĩnh + khối "Khám phá" (3 loại → W3) |
| W3 | Danh sách địa điểm | `W3.png` | `GET /api/places` | Chip lọc loại, ô tìm, sắp xếp, phân trang |
| W4 | Chi tiết – User | `W4.png` | `GET /api/places/:id`, `GET/POST /api/places/:id/reviews`, `PUT .../reviews/me`, `PUT/DELETE /api/me/favorites/:id` | Ảnh lớn + 4 ảnh nhỏ, thông tin, ♥; form đánh giá (tên/email chỉ đọc) + tổng hợp sao |
| W4-guest | Chi tiết – Guest | `W4-guest.png` | như trên | Thay form bằng nút "Đăng nhập để đánh giá" |
| W5 | Đăng nhập | `W5.png` | `POST /api/auth/login` | Admin → /admin/ |
| W6 | Đăng ký | `W6.png` | `POST /api/auth/register` | |
| W7 | Yêu thích | `W7.png` | `GET /api/me/favorites` | Rỗng → "Bạn chưa lưu địa điểm nào" |
| W8 | Travel Map | `W8.png` | `GET /api/me/visited`, `PUT/DELETE /api/me/visited/:code` | 3 màu: đã đến / đã mở / chưa mở; "3 / 63" + thanh tiến độ |
| W9 | Liên hệ | `W9.png` | `POST /api/contacts` | Thông tin liên hệ + form; User điền sẵn |

## Danh sách trang admin (desktop)

| Mã | Màn hình | Ảnh | API |
|---|---|---|---|
| A1 | Dashboard | `A1.png` | `GET /api/admin/stats` |
| A2 | Quản lý địa điểm | `A2.png` | `GET /api/admin/places` |
| A2-delete | Hộp xác nhận xoá | `A2-delete.png` | `DELETE /api/admin/places/:id` |
| A3 | Thêm / sửa địa điểm | `A3.png` | `POST/PUT /api/admin/places`, API ảnh |
| A4 | Quản lý tỉnh | `A4.png` | `GET /api/provinces`, `PATCH /api/admin/provinces/:id` |
| A5 | Quản lý review | `A5.png` | `GET/DELETE /api/admin/reviews` |
| A6 | Phản hồi liên hệ | `A6.png` | `GET /api/admin/contacts`, `PATCH .../read` |

## Mobile app (Expo)

Thanh tab dưới: **Khám phá · Yêu thích · Travel Map · Tài khoản**.

| Mã | Màn hình | Tab | API |
|---|---|---|---|
| M1 | Lưới tỉnh (màn chính) | Khám phá | `GET /api/provinces` |
| M2 | Đăng nhập | — | `POST /api/auth/login` |
| M3 | Đăng ký | — | `POST /api/auth/register` |
| M4 | Tỉnh + danh sách địa điểm | Khám phá | `GET /api/provinces/:code`, `GET /api/places`, visited |
| M5 | Chi tiết + đánh giá | Khám phá | `GET /api/places/:id`, reviews, favorites |
| M6 | Yêu thích | Yêu thích | `GET /api/me/favorites` |
| M7 | Travel Map (lưới tỉnh) | Travel Map | `GET /api/me/visited`, `PUT/DELETE /api/me/visited/:code` |
| M8 | Liên hệ | Tài khoản | `POST /api/contacts` |
| M9 | Tài khoản / hồ sơ | Tài khoản | `GET /api/auth/me`, logout |

Mở app: gọi `POST /api/visits` (đếm lượt) và `GET /api/auth/me` (tự đăng nhập lại nếu còn token).

## Trạng thái chung (mọi màn)

- **Đang tải:** khung xám nhấp nháy đúng hình thẻ / dòng sẽ hiện.
- **Rỗng:** câu thông báo + 1 nút hành động (ví dụ "Khám phá bản đồ").
- **Lỗi mạng / 500:** "Không tải được dữ liệu" + nút "Thử lại".
- **401:** chuyển sang Đăng nhập, đăng nhập xong quay lại màn cũ.
