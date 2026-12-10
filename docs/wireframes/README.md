# TravelSpot — Wireframe

> Màn hình nào gọi API nào, trường nào điền vào ô nào: xem **`docs/frontend-guide.md`**.

Bản 11/11/2026. Wireframe mức thô (khung xám): chỉ chốt **khối nào nằm ở đâu**, chưa chốt màu, font, icon.
Ô vàng trên mỗi ảnh là ghi chú hành vi / trạng thái.

- `web/desktop/`, `web/tablet/`, `web/mobile/`: ảnh web người dùng, **mỗi thư mục là một khung hình**, gồm 9 ảnh (W1–W9 trừ W3, W7 đã bỏ, + W1-popup + W4-guest).
- `admin/`: ảnh trang quản trị — **admin chỉ có trên desktop** (≥1200px).
- `mobile/`: ảnh app mobile (Expo), khung điện thoại 390px.

Kích thước chụp web: **desktop 1440px** (≥1200) · **tablet 1024px** (800–1199) · **mobile 390px** (<800). Admin: chỉ 1440px.

## Bố cục dùng chung (web)

| Thành phần | Desktop | Tablet | Mobile |
|---|---|---|---|
| Header | Logo · menu (Trang chủ, Travel Map, Liên hệ) · Đăng nhập/Đăng ký hoặc avatar | như desktop | Logo + nút ☰ (menu trượt) |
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
| W1-popup | Popup quảng cáo | `W1-popup.png` | — | Hiện sau 60s; chỉ bấm ✕ mới set cookie (chốt 11/11); "Xem ngay" không set |
| W2 | Trang tỉnh | `W2.png` | `GET /api/provinces/:code`, `PUT/DELETE /api/me/visited/:code` | Ảnh bìa, nút "Đã đến", bài HTML tĩnh + khối "Khám phá" (3 loại → W3) |
| W3 | ~~Danh sách địa điểm~~ | — | — | **Đã bỏ (chốt 28/11)** — địa điểm hiện ở cuối trang tỉnh W2; đã xoá ảnh (10/12) |
| W4 | Chi tiết – User | `W4.png` | `GET /api/places/:id`, `GET/POST /api/places/:id/reviews`, `PUT .../reviews/me` | Ảnh bìa (chỉ 1 ảnh — chốt 20/11, bỏ 4 ảnh nhỏ), thông tin (bỏ nút ♥ trong ảnh — chốt 28/11); form đánh giá (tên/email chỉ đọc) + tổng hợp sao |
| W4-guest | Chi tiết – Guest | `W4-guest.png` | như trên | Thay form bằng nút "Đăng nhập để đánh giá" |
| W5 | Đăng nhập | `W5.png` | `POST /api/auth/login` | Admin → /admin/ |
| W6 | Đăng ký | `W6.png` | `POST /api/auth/register` | |
| W7 | ~~Yêu thích~~ | — | — | **Đã bỏ (chốt 28/11)**, đã xoá ảnh |
| W8 | Travel Map | `W8.png` | `GET /api/me/visited`, `PUT/DELETE /api/me/visited/:code` | 2 màu: đã đến / chưa đến (bấm được mọi tỉnh — chốt 10/12); "3 / 63" + thanh tiến độ |
| W9 | Liên hệ | `W9.png` | `POST /api/contacts` | Thông tin liên hệ + form; User điền sẵn |

## Danh sách trang admin (desktop)

| Mã | Màn hình | Ảnh | API |
|---|---|---|---|
| A1 | Dashboard | `A1.png` | `GET /api/admin/stats` |
| A2 | Quản lý địa điểm | `A2.png` | `GET /api/admin/places` |
| A2-delete | Hộp xác nhận xoá | `A2-delete.png` | `DELETE /api/admin/places/:id` |
| A3 | Thêm / sửa địa điểm | `A3.png` | `POST/PUT /api/admin/places` (1 ảnh bìa — bỏ phần bộ ảnh, chốt 20/11) |
| A4 | Quản lý tỉnh | `A4.png` | `GET /api/provinces`, `PATCH /api/admin/provinces/:id` |
| A5 | Quản lý review | `A5.png` | `GET/DELETE /api/admin/reviews` |
| A6 | Phản hồi liên hệ | `A6.png` | `GET /api/admin/contacts`, `PATCH .../read` |

## Mobile app (Expo)

Thanh tab dưới: **Khám phá · Travel Map · Tài khoản** (bỏ tab Yêu thích — chốt 28/11).

| Mã | Màn hình | Tab | API |
|---|---|---|---|
| M1 | Lưới tỉnh (màn chính) | Khám phá | `GET /api/provinces` |
| M2 | Đăng nhập | — | `POST /api/auth/login` |
| M3 | Đăng ký | — | `POST /api/auth/register` |
| M4 | Tỉnh + bài giới thiệu + danh sách địa điểm | Khám phá | `GET /api/provinces/:code`, file `content_url`, `GET /api/places` |
| M5 | Chi tiết + đánh giá | Khám phá | `GET /api/places/:id`, reviews |
| M6 | ~~Yêu thích~~ | — | **Đã bỏ (chốt 28/11)**, đã xoá ảnh |
| M7 | Travel Map (lưới tỉnh) | Travel Map | `GET /api/me/visited`, `PUT/DELETE /api/me/visited/:code` |
| M8 | Liên hệ | Tài khoản | `POST /api/contacts` |
| M9 | Tài khoản / hồ sơ | Tài khoản | `GET /api/auth/me`, logout |

Mở app: **chưa có token → chỉ hiện màn Đăng nhập (M2)**, app bắt buộc đăng nhập (chốt 23/11). Có token → gọi `GET /api/auth/me` (tự đăng nhập lại); 401 → xoá token, về M2.

## Trạng thái chung (mọi màn)

- **Đang tải:** khung xám nhấp nháy đúng hình thẻ / dòng sẽ hiện.
- **Rỗng:** câu thông báo + 1 nút hành động (ví dụ "Khám phá bản đồ").
- **Lỗi mạng / 500:** "Không tải được dữ liệu" + nút "Thử lại".
- **401:** chuyển sang Đăng nhập, đăng nhập xong quay lại màn cũ.
