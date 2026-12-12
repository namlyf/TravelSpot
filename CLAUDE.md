# CLAUDE.md — TravelSpot

File này để Claude (và cả nhóm) theo dõi tiến độ dự án. **Đọc file này trước khi làm việc;
xong việc nào thì tick `[x]`, ghi ngày vào Nhật ký, và cập nhật bảng Trạng thái.**

Tài liệu đầy đủ: `docs/TravelSpot.docx` (bản chốt 11/11/2026). Đề bài: `docs/Yeu cau.pdf`.

---

## 1. Bối cảnh

TravelSpot: website + app mobile khám phá, đánh giá địa điểm du lịch Việt Nam qua bản đồ SVG.
Đồ án môn học, nhóm 3 người. Vai trò: Guest (chỉ web), User (web + mobile), Admin (web `/admin`, **chỉ desktop**). **App bắt buộc đăng nhập** (chốt 23/11).

**Ràng buộc từ đề (dễ mất điểm):**
- Không dùng thư viện UI dựng sẵn / không copy code (phạt -10). Web: HTML/CSS/JS thuần. Mobile: tự viết component bằng View/Text/Pressable.
  Thư viện hạ tầng (express, better-sqlite3, jsonwebtoken, bcryptjs, multer, React Navigation) **được dùng** (xác nhận 10/11).
- Trang giới thiệu + thông tin liên hệ + **form gửi ý kiến liên hệ** (web); **màn hình ý kiến và liên hệ** (mobile).
- Responsive 3 ngưỡng: `<800px`, `800–1199px`, `≥1200px` cho web người dùng. **Admin chỉ desktop (≥1200px)**, không làm responsive (chốt 11/11).
- Popup quảng cáo ở trang chủ sau 60 giây; đóng thì set cookie, lần sau không hiện.
- Admin xem tổng lượt truy cập, cập nhật nội dung, xem/xoá bình luận.
- Mobile giao tiếp với web qua API.

## 2. Quyết định đã chốt (không tự ý đổi)

- **Auth:** JWT cho cả web (cookie httpOnly) và mobile (`Authorization: Bearer`); middleware `optionalAuth`, `requireAuth`, `requireAdmin` đọc token từ cookie hoặc header.
- **Review địa điểm:** chỉ User đăng nhập; sao 1–5 bắt buộc, chữ tuỳ chọn (≤1000 ký tự); `unique(user_id, place_id)`; sửa được; chỉ Admin xoá. Form hiện tên + email tài khoản (chỉ đọc). POST lần 2 → 409; Guest POST → 401.
- **Tỉnh (chốt 11/11):** 63 tỉnh (ranh giới trước sáp nhập 2025). DB chỉ lưu `id, code, name, is_active, cover_image`; admin chỉ bật/tắt `is_active`. Bài giới thiệu tỉnh là **HTML tĩnh** `web/provinces/<code>.html` (chỉ phần nội dung), `province.html` fetch rồi chèn vào. Không có `province_sections`, không có `summary`. Mobile (đổi 10/12) hiện ảnh bìa, tên, **bài giới thiệu** (tải cùng file `content_url`, app tự tách mô tả ngắn / 3 thông tin / các mục rồi hiện bằng `Text` — `mobile/src/utils/provinceArticle.ts`; nên giữ đúng cấu trúc `data-slot` + `province-section` + `<li><strong>`) và danh sách địa điểm.
- **Loại địa điểm (chốt 11/11):** `EAT` = Ăn uống (quán ăn, nhà hàng, cafe), `VISIT` = Du lịch (tham quan, check-in), `STAY` = Chỗ ở. Lọc chủ yếu theo loại + tìm theo tên.
- **Địa điểm (chốt 11/11):** cột `id, province_id, category, name, address, description, cover_image, created_at` ; **mỗi địa điểm chỉ 1 ảnh bìa** (chốt 20/11) — đã bỏ bảng `place_images` (chốt 28/11). Không có district, price_level, opening_hours, phone, map_url, summary.
- **Bản đồ:** `web/assets/vn-63-hoangsa-truongsa.svg`. Path trong `#provinces`, `id` = `provinces.code` (VNHN, VNDN, VNSG, VNHP, VN34...), `data-name` = tên tiếng Việt. Nhóm `#islands` (Hoàng Sa → VNDN, Trường Sa → VN34) chỉ hiển thị, không click. Tỉnh chưa active tô xám, không click.
- **Travel Map (đổi 10/12):** "đã đến X/63" (mẫu số = COUNT(provinces)). **Đánh dấu được mọi tỉnh**, kể cả tỉnh chưa active (trước đây chưa active → 400, đã bỏ); Travel Map web/app chỉ còn 2 màu đã đến / chưa đến. Bản đồ trang chủ vẫn chỉ bấm được tỉnh active.
- **Yêu thích (chốt 28/11):** **bỏ** để giảm khối lượng (không có trong đề). Bỏ bảng `favorites`, 3 API `/api/me/favorites`, trường `is_favorite`, trang W7, tab/màn M6, nút ♥. Ghi vào mục 8.
- **Trang tỉnh W2 (chốt 28/11):** bố cục mới — thanh đường dẫn dưới header, ảnh bìa lớn + tên + mô tả ngắn + nút "Xem địa điểm", khung 3 thông tin (thời điểm tốt nhất, khí hậu, di chuyển) đè lên ảnh, rồi bài chi tiết. **Bỏ nút "Đã đến"** ở trang tỉnh (chỉ đánh dấu ở Travel Map) và **bỏ 3 ô loại địa điểm**. Mô tả ngắn + 3 thông tin viết trong file tĩnh `web/provinces/<MÃ>.html` (`data-slot="lead"`, `data-slot="facts"`), API không đổi.
- **Bỏ trang W3 `places.html` (chốt 28/11):** địa điểm của tỉnh hiện ở cuối trang tỉnh (chip lọc loại + lưới thẻ). `GET /api/places` vẫn giữ (dùng ở trang tỉnh, app).
- **Sửa địa điểm thuộc tỉnh đang tắt (chốt 01/12):** chọn cách đơn giản — **không thêm API**; ở bảng Quản lý địa điểm (A2) nút Sửa của địa điểm thuộc tỉnh tắt bị mờ, ghi "Bật tỉnh để sửa" (vì form sửa dùng `GET /api/places/:id`, tỉnh tắt trả 404). Xoá vẫn làm được.
- **Dashboard rút gọn (chốt 01/12, sửa 10/12):** 6 ô số liệu (**tổng lượt truy cập** — đề bắt buộc "số view của toàn bộ website", thêm lại 10/12 —, lượt truy cập hôm nay, người dùng, địa điểm, tỉnh đã mở, phản hồi chưa đọc). Bỏ biểu đồ 30 ngày, bảng top 5, ô đánh giá. API `GET /api/admin/stats` không đổi (vẫn trả đủ trường, web chỉ dùng một phần).
- **Popup:** một nội dung mặc định cố định trong web (không có API, không có is_featured).
- **Giới thiệu:** HTML tĩnh trên trang chủ, cạnh bản đồ.
- **Liên hệ (chốt 10/11):** trang riêng `web/contact.html` (link trên header + nút cuối phần Giới thiệu): thông tin liên hệ (email, SĐT, địa chỉ, giờ hỗ trợ) + form họ tên, email, nội dung (≤2000 ký tự). Guest tự nhập, User điền sẵn tên/email (lưu kèm user_id). Mobile có màn Liên hệ. Admin: mục Phản hồi, lọc chưa đọc, đánh dấu đã đọc. API: `POST /contacts` (optionalAuth, rate limit), `GET /admin/contacts?unread=`, `PATCH /admin/contacts/:id/read`.
- **Xoá địa điểm:** cascade review + xoá file ảnh bìa trên đĩa; admin xác nhận trước.
- **Tắt active tỉnh:** địa điểm ẩn khỏi trang công khai (danh sách, tìm kiếm) nhưng vẫn giữ trong DB. Admin chỉ thêm địa điểm vào tỉnh active.
- **Ảnh:** file trên đĩa `backend/uploads/`, DB lưu đường dẫn tương đối; URL ghép từ `PUBLIC_BASE_URL`. Seed copy từ `seed-images/`. JPG/PNG/WebP ≤ 2 MB, tên file ngẫu nhiên.
- **Thứ tự:** Mobile làm sau khi backend + web xong.
- **Phiên bản Node (chốt 07/12):** cả nhóm dùng **Node 26** (tối thiểu 22) cho cả backend và mobile; `better-sqlite3` ^13.2.0 (bản 11 không cài được trên Node 26). Đổi bản Node thì xoá `backend/node_modules` rồi `npm install` lại.
- **App mobile (chốt 23/11):** chỉ dùng khi đã đăng nhập — chưa có token chỉ hiện màn Đăng nhập / Đăng ký, không có chế độ Guest. Admin không dùng app.
- **Demo:** 3 thành phố active — Hà Nội (VNHN), Đà Nẵng (VNDN, chỉ Đà Nẵng cũ), Hải Phòng (VNHP); mỗi thành phố **3 địa điểm, đủ 3 loại** EAT/VISIT/STAY, **mỗi địa điểm 2 review** (chốt 18/11; trước đó 5 tỉnh gồm cả TP.HCM, Khánh Hòa).

## 3. Quy ước kỹ thuật

- Database (SQLite, 7 bảng): `users`, `provinces`, `places`, `reviews`, `visited_provinces`, `contacts`, `daily_views`. ERD: `docs/diagrams/travelspot.dbml`. `contacts.user_id` cho phép NULL, ON DELETE SET NULL. Chi tiết cột/ràng buộc: mục 8 trong docx.
- PK `INTEGER PRIMARY KEY AUTOINCREMENT`; thời gian ISO 8601 UTC; `PRAGMA foreign_keys = ON` mỗi lần mở kết nối.
- Điểm trung bình / số review tính bằng truy vấn, không lưu sẵn. Xoá cứng.
- Truy vấn luôn tham số hoá; escape nội dung review khi hiển thị; không bao giờ trả `password_hash`.
- API: **mọi endpoint có tiền tố `/api`**; đặc tả đầy đủ ở `docs/api.md` (25 endpoint) — code backend/web/mobile phải theo đúng file này, đổi API thì sửa file này trước, rồi cập nhật `docs/API_Design.xlsx` cho khớp.
- Response: `{ data }` / `{ error: { code, message, fields? } }`; mã 400, 401, 403, 404, 409, 413, 415, 429; **chưa phân trang** — API danh sách trả `{ items, total }` (chốt 19/11). Ảnh luôn trả URL đầy đủ.
- Travel Map dùng mã tỉnh: `PUT/DELETE /api/me/visited/:code`.
- Đếm lượt truy cập: chỉ web, 1 lượt / trình duyệt / ngày (cookie `ts_visit`) vào `daily_views`; không đếm `/api`, ảnh, CSS, JS, `web/provinces/*.html`.
- Không commit: `node_modules/`, `.env`, `backend/data/`, `backend/uploads/`.
- **Mức độ (chốt 19/11):** đồ án trên lớp, quy mô nhỏ → chỉ làm logic cơ bản đủ chức năng theo đề. Phần "làm kỹ" (tối ưu, mở rộng quy mô) không làm ngay mà ghi vào mục **8. Nâng cấp sau**, xong đồ án mới xem lại.
- **Phong cách code backend (chốt 18/11, theo mẫu project Moji):**
  - ES Module: `"type": "module"`, dùng `import` / `export`, import file của mình phải ghi đuôi `.js`.
  - Chia 3 lớp: `routes/xxxRoute.js` (chỉ khai báo URL → hàm) → `controllers/xxxController.js` (logic + SQL viết thẳng, không tách service) → `middlewares/xxxMiddleware.js`.
  - Mỗi controller: `export const ten = async (req, res) => { try { ... } catch (error) { console.error(...); return res.status(500).json(...) } }`; kiểm tra input bằng `if` rồi `return res.status(...).json(...)` ngay; comment tiếng Việt từng bước.
  - Response vẫn đúng `docs/api.md`: `{ data }` / `{ error: { code, message, fields? } }`.
  - API của user đang đăng nhập (`/api/me/...`) khai báo trong `routes/meRoute.js`, gắn bằng `app.use('/api/me', requireAuth, meRoute)`.
  - Mọi API admin khai báo trong `routes/adminRoute.js`, gắn ở `server.js` bằng `app.use('/api/admin', requireAuth, requireAdmin, adminRoute)`; hàm xử lý vẫn nằm trong controller của từng nhóm (vd `updateProvinceActive` trong `provinceController.js`).
  - Ảnh trả về luôn qua `toImageUrl()`, xoá file ảnh bằng `deleteImage()` (`utils/image.js`). Upload ảnh qua `uploadCover` (`middlewares/uploadMiddleware.js`).
  - `requireAdmin` luôn đặt sau `requireAuth`. Không làm tính năng ngoài `docs/api.md`, không thêm thư viện.
- **Làm giao diện (GĐ4–6) theo `docs/frontend-guide.md`:** mỗi màn hình ghi API gọi khi nào, trường → ô hiển thị, xử lý lỗi, mục "Xong khi".
- Mỗi trang web là một file HTML khung: đọc `code`/`id` trên URL, gọi API, render bằng JS.

## 4. Trạng thái tổng

| GĐ | Nội dung | Trạng thái |
|---|---|---|
| 0 | Khởi tạo thư mục, README, CLAUDE.md, bản đồ | ✅ Xong (09/11) |
| 1 | Requirement + Thiết kế | ✅ Xong (11/11) |
| 2 | Database | ✅ Xong (10/12) — nhóm đã điền nội dung 9 địa điểm + bài giới thiệu 3 tỉnh; seed + `db:check` 24/24 |
| 3 | Backend | ✅ Xong (22/11) — 28 API, Postman 59/59 test đạt. 28/11 bỏ Yêu thích → **25 API**, Postman 53/53 test đạt (28/11) |
| 4 | Web Client (Guest & User) | ✅ Xong (28/11), đã chạy với server thật 10/12 (GĐ7) |
| 5 | Web Admin + System features | ✅ Xong (01/12), đã chạy với server thật 10/12 (GĐ7) |
| 6 | Mobile App | ✅ Xong (10/12) — đủ màn M0–M9 (trừ M6 đã bỏ), đã chạy ổn trên máy thật |
| 7 | Integration + Testing + Báo cáo | ⏳ Test xong (10/12) — `docs/test-report.md`; **còn:** báo cáo `TravelSpot.docx` (thêm chương kiểm thử), nguồn ảnh trong README |

Ký hiệu: ⬜ chưa làm · ⏳ đang làm · ✅ xong · ⚠️ bị chặn

## 5. Checklist theo giai đoạn

### GĐ 0 — Khởi tạo
- [x] Tài liệu dự án bản chốt (`docs/TravelSpot.docx`)
- [x] Bản đồ SVG 63 tỉnh + Hoàng Sa, Trường Sa (`web/assets/vn-63-hoangsa-truongsa.svg`)
- [x] Cấu trúc thư mục, `.gitignore`, `README.md`, `CLAUDE.md`
- [x] `git init`, tạo repo chung, quy ước nhánh `main` + `feature/*`
- [x] Xoá/chuyển `vn.svg` cũ (Simplemaps) ra khỏi thư mục gốc

### GĐ 1 — Requirement + Thiết kế
- [x] Use Case Diagram (Guest, User kế thừa Guest, Admin, Hệ thống) theo mã G1–G8, U1–U7 (28/11 bỏ 2 UC yêu thích), A1–A7, S1–S4 → `docs/diagrams/usecase.png` + `usecase.drawio` (11/11)
- [x] Đặc tả use case → `docs/use-cases.md`: danh sách 26 UC + chi tiết G7, U2/U3, U4, A4, G8/U7, S1 (11/11)
- [x] ERD 7 bảng (28/11 bỏ `favorites`, `place_images`): `docs/diagrams/travelspot.dbml` (11/11)
- [x] Dán DBML vào dbdiagram.io, xuất ảnh → `docs/diagrams/ERD.png` (28/11 xuất lại, thay ERD.jpg)
- [x] Bảng thiết kế API dạng Excel → `docs/API_Design.xlsx` (khớp `docs/api.md`)
- [x] Danh sách API (method, path, quyền, body, mã lỗi) → `docs/api.md` (11/11)
- [x] Cả nhóm đọc và duyệt `docs/api.md`
- [x] Wireframe web người dùng W1–W9 (+ popup, + bản Guest) theo 3 khung hình → `docs/wireframes/web/desktop|tablet|mobile/` (11/11)
- [x] Wireframe admin A1–A6 (+ hộp xoá), chỉ desktop → `docs/wireframes/admin/` (11/11)
- [x] Wireframe app mobile M1–M9 (tab: Khám phá, Travel Map, Tài khoản — 28/11 bỏ tab Yêu thích, M6) → `docs/wireframes/mobile` (11/11). Mô tả + API từng màn: `docs/wireframes/README.md`
- [x] Cả nhóm duyệt (11/11)

### GĐ 2 — Database
- [x] `backend/package.json`, `.env.example`, `src/config/index.js` (11/11)
- [x] `src/db/schema.sql`: users → provinces → places → reviews → visited_provinces → contacts → daily_views; index (province_id, category)
- [x] `src/db/connection.js`: mở `data/*.db`, bật foreign_keys + WAL, chạy schema nếu DB trống
- [x] `seed/provinces.json`: 63 tỉnh, code khớp id SVG, tên chuẩn, 3 tỉnh active (18/11)
- [x] 3 tỉnh active: ảnh bìa `seed-images/provinces/<code>.jpg` + bài giới thiệu `web/provinces/<CODE>.html` (làm ở GĐ4) — bài giới thiệu 3 tỉnh nhóm đã viết xong (10/12)
- [x] `seed/places.json`: 9 địa điểm = 3 thành phố × 3 (1 EAT, 1 VISIT, 1 STAY); `samples.json` 18 review = 2/địa điểm (18/11)
- [x] Hoàn thiện nội dung 9 địa điểm (tên, địa chỉ, mô tả — nhóm điền xong 10/12) + ảnh `seed-images/places/<code>/<slug>-N.jpg` (hướng dẫn: `backend/seed/README.md`)
- [x] `seed/samples.json` + `src/db/seed.js`: admin + 3 user, 17 review, tỉnh đã đến, 3 liên hệ, lượt xem 30 ngày (11/11)
- [x] `npm run seed` chạy lại được nhiều lần (đã test)
- [x] `npm run db:check` (`src/db/check.js`): 24 kiểm tra — 63 tỉnh khớp SVG, mỗi tỉnh đủ 3 loại, mỗi địa điểm 2 review, cascade, restrict, set null, unique, CHECK — đạt 24/24 (18/11)
- [ ] Chạy `npm install` + `npm run seed` + `npm run db:check` trên máy Windows của từng thành viên

### GĐ 3 — Backend
- [x] Nền: `server.js` (gắn route, 404 API, JSON hỏng → 400, phục vụ `/uploads` + web tĩnh); chuyển toàn bộ backend sang ES Module (18/11)
- [x] Auth: register, login, logout, me; bcrypt; JWT cookie + Bearer; 3 middleware (18/11) — `routes/authRoute.js`, `controllers/authController.js`, `middlewares/authMiddleware.js`, `middlewares/rateLimitMiddleware.js`
- [x] Tỉnh: GET /provinces, GET /provinces/:code; PATCH /admin/provinces/:id (19/11) — `routes/provinceRoute.js`, `routes/adminRoute.js`, `controllers/provinceController.js`
- [x] Địa điểm: GET /places (lọc province, category, q), GET /places/:id (kèm my_review) (20/11) — `routes/placeRoute.js`, `controllers/placeController.js`
- [x] Admin địa điểm: GET danh sách, POST/PUT/DELETE + upload/xoá ảnh bìa (20/11) — thêm vào `placeController.js`, `adminRoute.js`; `middlewares/uploadMiddleware.js`, `utils/image.js`
- [x] Review: GET/POST /places/:id/reviews, PUT /places/:id/reviews/me; GET/DELETE /admin/reviews (20/11) — `routes/reviewRoute.js`, `controllers/reviewController.js`, thêm 2 dòng vào `adminRoute.js`
- [x] ~~Favorite: GET /me/favorites, PUT/DELETE /me/favorites/:placeId (20/11)~~ — **đã bỏ 28/11** (xoá `favoriteController.js`)
- [x] Travel Map: GET /me/visited, PUT/DELETE /me/visited/:code (20/11) — `controllers/visitedController.js`, thêm 3 dòng vào `meRoute.js`
- [x] Liên hệ: POST /contacts; GET /admin/contacts, PATCH /admin/contacts/:id/read (20/11) — `routes/contactRoute.js`, `controllers/contactController.js`
- [x] Middleware đếm lượt truy cập (chỉ web) + GET /admin/stats (20/11) — `middlewares/visitMiddleware.js`, `controllers/statsController.js`, `utils/date.js`
- [x] Rate limit: login, register (18/11), liên hệ (20/11); review bỏ (chốt 20/11). Ẩn password_hash: mọi SELECT user chỉ lấy id, name, email, role, created_at. Escape XSS: server lưu nguyên văn, web hiển thị bằng `textContent` (kiểm tra ở GĐ4)
- [x] Postman collection → `docs/postman/TravelSpot.postman_collection.json` (54 request, 28 API — 28/11 còn 49 request, 25 API; test sẵn 401/403/404/409; hướng dẫn `docs/postman/README.md`) (22/11)

### GĐ 4 — Web Client (Guest & User)
- [x] CSS nền: biến, layout chung, 3 breakpoint (28/11) — `web/css/style.css`, màu đỏ `#c62828` / trắng / chữ đen
- [x] `js/api.js` (fetch wrapper + hàm tiện ích), `js/header.js` (header đổi theo đăng nhập, menu ☰ dưới 800px, footer) (28/11)
- [x] Đăng ký / đăng nhập / đăng xuất (28/11) — `login.html` + `js/login.js`, `register.html` + `js/register.js`, đăng xuất ở `js/header.js`
- [x] Trang chủ: bản đồ SVG (hover tên, click tỉnh active, tỉnh chưa active xám, quần đảo có nhãn) + Giới thiệu tĩnh; màn nhỏ: thu phóng hoặc danh sách tỉnh (28/11) — `index.html`, `js/map.js` (dùng chung W8), `js/home.js`
- [x] Trang tỉnh: đường dẫn, cover, tên, mô tả ngắn, khung 3 thông tin, mục địa điểm cuối trang, chèn bài giới thiệu từ `provinces/<code>.html` (28/11) — `province.html`, `js/province.js`
- [x] ~~Trang danh sách địa điểm (W3)~~ — **đã bỏ 28/11**, địa điểm hiện ở cuối trang tỉnh
- [x] Chi tiết địa điểm: thông tin, ảnh, điểm TB, review; form đánh giá / chế độ sửa; Guest thấy nút đăng nhập (28/11) — `place.html`, `js/place.js`
- [x] Trang Liên hệ: thông tin liên hệ + form (User điền sẵn), báo gửi thành công/lỗi (28/11) — `contact.html`, `js/contact.js`
- [x] Travel Map: tô màu tỉnh đã đến, click bật/tắt, "đã đến X/63" (28/11) — `travel-map.html`, `js/travel-map.js`
- [x] Popup 60 giây + cookie + cách xoá cookie để demo (28/11) — `js/popup.js`; `/?demo=1` → hiện sau 5 giây
- [x] Loading / lỗi / rỗng ở mọi trang (28/11) — `showState()` trong `api.js`
- [x] Chạy thử toàn bộ GĐ4 với server thật (10/12, xem `docs/test-report.md`) (`npm run seed` + `npm run dev`), theo mục "Kiểm tra xong chưa" từng trang trong `docs/frontend-guide.md`
- [x] Thay nội dung tạm: lead + 3 thông tin trong `web/provinces/` (nhóm xong 10/12); địa chỉ ở `contact.html` + footer **giữ nguyên** (chốt 10/12)

### GĐ 5 — Web Admin + System
- [x] Layout `/admin` + guard (chỉ desktop ≥1200px, không responsive) (01/12) — `admin/css/admin.css`, `admin/js/admin.js`
- [x] Dashboard (rút gọn 01/12): 5 ô — lượt truy cập hôm nay, người dùng, địa điểm, tỉnh đã mở X/63, phản hồi chưa đọc — `admin/index.html`, `admin/js/dashboard.js`
- [x] Quản lý địa điểm: bảng + lọc + xoá (xác nhận), form thêm/sửa + upload ảnh (01/12) — `admin/places.html`, `admin/js/places.js`, `admin/place-form.html`, `admin/js/place-form.js`
- [x] Bảng 63 tỉnh với công tắc active (01/12) — `admin/provinces.html`, `admin/js/provinces.js`
- [x] Danh sách review + nút Xoá (01/12) — `admin/reviews.html`, `admin/js/reviews.js`
- [x] Phản hồi: danh sách liên hệ, lọc chưa đọc, đánh dấu đã đọc (01/12) — `admin/contacts.html`, `admin/js/contacts.js`
- [x] Kiểm tra với server thật (10/12): user thường vào /admin bị chặn (đã thử bằng API giả lập); F5 không tăng lượt truy cập; bật/tắt tỉnh, thêm/sửa/xoá địa điểm, xoá đánh giá phản ánh đúng trên web

### GĐ 6 — Mobile
- [x] Khởi tạo Expo + TS; `api/client.ts` (base URL IP LAN, Bearer, xử lý 401)
- [x] JWT: expo-secure-store, tự đăng nhập lại, xoá khi đăng xuất
- [x] Màn chính: lưới/danh sách tỉnh + tìm kiếm
- [x] Đăng nhập / đăng ký
- [x] Thông tin tỉnh + bài giới thiệu + danh sách địa điểm, lọc category (10/12)
- [x] Chi tiết + đánh giá/sửa review trong màn (app không có Guest)
- [x] Travel Map (lưới, X/63, đánh dấu được mọi tỉnh — 10/12); Hồ sơ + đăng xuất
- [x] Màn Liên hệ (POST /contacts)
- [x] Loading / lỗi mạng / rỗng; chạy trên Expo Go máy thật

### GĐ 7 — Integration + Testing
- [x] Test chéo web ↔ mobile: review, visited, liên hệ, admin xoá/sửa
- [x] Phân quyền & JWT (hết hạn, sai token, sai quyền)
- [x] Responsive 3 breakpoint, popup + cookie, đếm lượt truy cập
- [x] Bảo mật: XSS, SQL tham số hoá, không lộ password_hash
- [x] Đối chiếu từng mục trong `docs/Yeu cau.pdf`
- [x] Danh sách bug + sửa (`docs/test-report.md` mục 7)
- [ ] Báo cáo + README hoàn chỉnh (cài đặt, tài khoản demo, nguồn bản đồ/ảnh)

### Mở rộng (chỉ khi xong hết phần trên)
- [ ] Review kèm ảnh (`review_images`, ≤3 ảnh, ≤2 MB)
- [ ] Admin sửa nội dung tỉnh
- [ ] Tags địa điểm

## 6. Vấn đề mở / cần hỏi giảng viên

Đã xác nhận (10/11):
- [x] Form liên hệ: **làm** (trang Liên hệ web, màn Liên hệ mobile, Phản hồi trong admin, bảng `contacts`).
- [x] Thư viện hạ tầng (express, better-sqlite3, jsonwebtoken, bcryptjs, multer, React Navigation): **được dùng, không bị phạt**.
- [x] Dữ liệu bản đồ mã nguồn mở (Free-GIS-Data): **được dùng**, ghi nguồn trong báo cáo.

Còn lại:
- [ ] Ghi rõ trong báo cáo: dùng ranh giới 63 tỉnh trước sáp nhập 1/7/2025.
- [ ] Hỏi GV: app có được dùng `react-native-svg` (để vẽ bản đồ trên app) không? Chưa hỏi thì app dùng lưới tỉnh.

## 7. Nhật ký

| Ngày | Việc đã làm |
|---|---|
| 08/10/2026 | Lên ý tưởng, kế hoạch 7 giai đoạn |
| 28/10/2026 | Chốt chức năng theo vai trò, database 9 bảng, lưu ảnh, stack, cấu trúc thư mục |
| 09/11/2026 | Cập nhật `docs/TravelSpot.docx` theo bản chốt; tạo bản đồ `vn-63-hoangsa-truongsa.svg` (63 tỉnh + Hoàng Sa, Trường Sa); tạo cấu trúc thư mục, `.gitignore`, `README.md`, `CLAUDE.md` |
| 10/11/2026 | GV xác nhận: thư viện hạ tầng được dùng, dữ liệu bản đồ được dùng. Chốt làm form Liên hệ (trang `contact.html`, màn mobile, Phản hồi admin, bảng `contacts`); cập nhật docx, README, CLAUDE.md |
| 11/11/2026 | Rút gọn DB còn 9 bảng: bỏ `province_sections` và `provinces.summary` (bài tỉnh viết HTML tĩnh); `places` chỉ còn name, category, address, description, cover_image; 3 loại EAT/VISIT/STAY. Viết ERD `docs/diagrams/travelspot.dbml` |
| 11/11/2026 | Viết `docs/api.md`: 31 endpoint, tiền tố `/api`, kiểu dữ liệu trả về, mã lỗi, rate limit, đếm lượt truy cập (web: middleware + cookie; mobile: `POST /api/visits`), checklist Postman |
| 11/11/2026 | Use Case Diagram (`docs/diagrams/usecase.png`, `.drawio`) và đặc tả use case (`docs/use-cases.md`). Popup: bấm ✕ mới set cookie `ts_popup_closed` (30 ngày); bấm "Xem ngay" không set |
| 11/11/2026 | Wireframe: 52 ảnh (web 1440/1024/390, admin, app) + mã nguồn HTML/CSS trong `docs/wireframes/src` (`wf.css` có sẵn 3 breakpoint). Còn: cả nhóm duyệt GĐ1 |
| 11/11/2026 | Chốt: **admin chỉ desktop** (bỏ wireframe admin tablet/mobile, bỏ CSS responsive admin). Ảnh wireframe web xếp theo khung hình `web/desktop`, `web/tablet`, `web/mobile` (mỗi thư mục đủ 12 ảnh) |
| 11/11/2026 | **Chốt xong GĐ1** (use case, ERD, API, wireframe). Wireframe chỉ là tham khảo bố cục, khi code được thay đổi miễn giữ đủ chức năng theo đề, 3 breakpoint và khớp `docs/api.md` |
| 11/11/2026 | GĐ2 (nhánh `feature/database`): schema.sql 9 bảng, connection, config, seed.js (chạy lại được, copy ảnh seed-images → uploads), check.js 22 kiểm tra. 27 địa điểm mẫu, tài khoản admin@travelspot.local / Admin@123, user an/binh/chau@travelspot.local / User@123 |
| 15/11/2026 | Chốt seed: giữ 5 tỉnh active; **mỗi tỉnh 3 địa điểm đủ 3 loại** → `places.json` còn 15 (STAY Hải Phòng: Pullman Hải Phòng), nội dung địa điểm làm sau. `samples.json` còn 11 review, 5 yêu thích. `db:check` thêm kiểm tra mỗi tỉnh đủ 3 loại (23 kiểm tra) |
| 17/11/2026 | Chạy lại `npm run seed` + `npm run db:check`: đạt 23/23 (còn cảnh báo thiếu ảnh seed). Merge `feature/database` vào `main` |
| 18/11/2026 | Thu gọn seed (nhánh `feature/seed-3-thanh-pho`): còn **3 thành phố active** HN, ĐN, Hải Phòng (tắt TP.HCM, Khánh Hòa); 9 địa điểm; **mỗi địa điểm 2 review** → 18 review; yêu thích / tỉnh đã đến bỏ tham chiếu tới tỉnh đã tắt. `db:check` thêm kiểm tra 2 review/địa điểm (24 kiểm tra) |
| 18/11/2026 | GĐ3 phần 1 — Nền (bản rút gọn theo yêu cầu "đơn giản, không lằng nhằng"): `app.js` (API `/api`, ảnh `/uploads`, web tĩnh), `server.js`, `utils/http.js` (httpError, sendData, getPaging, paged), `middleware/error.js` (JSON hỏng → 400, 404 API, 500). Bỏ bộ validate chung, `wrap`, `GET /api/health`. Thêm quy ước "backend viết đơn giản" vào mục 3. Đã test bằng request thật (chưa có DB) |
| 18/11/2026 | GĐ3 phần 2 — Auth: `POST /api/auth/register` (validate tên 2–50, email ≤100, mật khẩu 6–72; trùng email → 409), `login` (sai → 401 INVALID_CREDENTIALS), `logout` (xoá cookie), `me`; JWT `{id, role}` 7 ngày, cookie httpOnly SameSite=Lax + trả token cho mobile; middleware `optionalAuth` / `requireAuth` / `requireAdmin` (header Bearer ưu tiên hơn cookie); `rateLimit(max, phút)` lưu trong bộ nhớ theo IP: login 5/15 phút, register 5/giờ. Đã test bằng request thật trên DB tạm |
| 18/11/2026 | Viết lại Nền + Auth theo phong cách project Moji: chuyển backend sang **ES Module** (config, connection, seed, check); chia `routes/authRoute.js` → `controllers/authController.js` → `middlewares/authMiddleware.js`, `rateLimitMiddleware.js`; mỗi controller tự `try/catch`, validate bằng `if` + `return res.status().json()`; giữ format response của `api.md`. Bỏ `app.js`, `utils/http.js`, `middleware/error.js`. Đã chạy thật: seed + db:check 24/24, 17 request Auth đúng mã (400/401/409/429/200/201) |
| 18/11/2026 | Dọn file thừa: xoá `docs/TravelSpot_ban-cu-08-10.docx`, mã nguồn wireframe `docs/wireframes/src/` (chỉ giữ ảnh PNG), thư mục ảnh seed `vnsg`/`vn34`, thư mục `middleware/` và `services/` cũ, các `.gitkeep` thừa. Giữ `docs/API_Design.xlsx` (sửa API thì sửa cả `api.md` và file Excel) |
| 19/11/2026 | Ảnh seed: đủ 12 ảnh (3 bìa tỉnh + 9 địa điểm); chuyển 2 ảnh WebP sang JPEG thật. GĐ3 phần 3 — Tỉnh: `GET /api/provinces` (63 tỉnh, sắp tên tiếng Việt bằng JS, `?active=1`, `is_visited` khi có token), `GET /api/provinces/:code` (tỉnh tắt → 404, `content_url`, `category_counts`), `PATCH /api/admin/provinces/:id`; thêm `routes/adminRoute.js` gom API admin, `utils/imageUrl.js`. Đã chạy thật: 17 trường hợp đúng mã |
| 19/11/2026 | Chốt **bỏ phân trang** (đồ án quy mô nhỏ): sửa `docs/api.md` + `docs/API_Design.xlsx` — 6 API danh sách (địa điểm, review, yêu thích, admin địa điểm/review/liên hệ) trả `{ items, total }`, bỏ `page`, `limit`, `total_pages`. Thêm nguyên tắc "làm mức cơ bản" và mục 8 "Nâng cấp sau" |
| 20/11/2026 | Đơn giản hoá thêm: `GET /api/places` bỏ `sort`, luôn sắp điểm TB cao trước; `GET /api/admin/reviews` bỏ `q`, chỉ lọc `place_id`. Đã sửa `api.md` + `API_Design.xlsx`, ghi vào mục 8. Bỏ rate limit cho review (giữ cho login, register, liên hệ) |
| 20/11/2026 | GĐ3 phần 4 — Địa điểm: `GET /api/places` (chỉ tỉnh active; lọc `province`, `category` — sai → 400; `q` tìm tên bằng JS để không phân biệt hoa/thường cả chữ có dấu; sắp điểm TB cao trước, chưa có review cuối, bằng điểm thì mới hơn trước; `is_favorite` khi có token), `GET /api/places/:id` (bộ ảnh, `created_at`, `my_review` khi có token; tỉnh tắt → 404). Đã chạy thật: lọc, tìm, yêu thích, tắt/bật tỉnh đều đúng |
| 20/11/2026 | Chốt: **mỗi địa điểm chỉ 1 ảnh bìa** (bỏ bộ ảnh, bỏ 2 API ảnh → còn 29 API); `PUT /api/admin/places/:id` **gửi đủ các trường**. Đã sửa `api.md`, `API_Design.xlsx`, `use-cases.md`, `GET /api/places/:id` bỏ trường `images` |
| 20/11/2026 | GĐ3 phần 5 — Admin địa điểm: `GET /api/admin/places` (gồm tỉnh tắt, thêm `province.is_active`), `POST` / `PUT` (multipart, 1 ảnh `cover`, JPG/PNG/WebP ≤ 2 MB → 413/415; tỉnh phải active, sửa mà giữ tỉnh cũ thì không cần; lỗi thì xoá ảnh vừa upload; thay ảnh thì xoá file cũ), `DELETE` (cascade review, yêu thích + xoá file ảnh). Gộp `utils/imageUrl.js` → `utils/image.js`, bỏ thư mục `storage/`. Đã chạy thật với ảnh thật, ảnh 2,1 MB, file PDF; kiểm tra file trên đĩa sau mỗi bước |
| 20/11/2026 | Nhánh mới `feature/backend-2` (PR #2 `feature/backend` đã merge vào `main`). GĐ3 phần 6 — Review: `GET /api/places/:id/reviews` (mới nhất trước, `avg_rating`, `rating_counts`, không trả email), `POST` (rating nguyên 1–5, content ≤ 1000, trùng → 409), `PUT .../reviews/me` (cập nhật `updated_at`, chưa có → 404), `GET /api/admin/reviews?place_id=` (kèm email, địa điểm), `DELETE /api/admin/reviews/:id`. Địa điểm thuộc tỉnh tắt → 404. Nội dung lưu nguyên văn, web phải dùng `textContent`. Đã chạy thật |
| 20/11/2026 | Postman: workspace **TravelSpot** (cloud), environment `TravelSpot Local` (baseUrl, tài khoản demo, token tự lưu), collection `TravelSpot API` 9 folder / 28 endpoint kèm test mã lỗi 400/401/403/404/409. Cập nhật theo API mới: bỏ `POST /api/visits`, stats không còn `days`; thêm test yêu thích (idempotent, 404, Guest 401), travel map (mã sai 404), liên hệ (User có token, `is_read` sai 400, 404), stats (User 403). Chưa export ra `docs/postman/` |
| 20/11/2026 | GĐ3 phần 7 — Yêu thích: `GET /api/me/favorites` (PlaceCard, mới lưu trước, ẩn tỉnh tắt nhưng không xoá), `PUT` (`INSERT OR IGNORE`, gọi lại không lỗi, địa điểm không có / tỉnh tắt → 404), `DELETE` (luôn 200). Thêm `routes/meRoute.js` gắn `requireAuth` ở `server.js`; `placeController.js` export `PLACE_SELECT`, `formatPlaceCard` để dùng lại. Đã chạy thật |
| 20/11/2026 | GĐ3 phần 8 — Travel Map: `GET /api/me/visited` (mới đánh dấu trước, `visited_count`, `total` = COUNT(provinces)), `PUT /api/me/visited/:code` (`INSERT OR IGNORE`; mã sai → 404, tỉnh tắt → 400 PROVINCE_INACTIVE), `DELETE` (mã sai → 404, tỉnh tắt vẫn bỏ được). Tỉnh bị tắt sau khi đánh dấu vẫn hiện và vẫn tính vào X. Sửa comment `favoriteController.js` cho rõ trường hợp tỉnh bị tắt sau khi yêu thích. Đã chạy thật |
| 20/11/2026 | Chốt: chỉ đếm lượt truy cập **web** (bỏ `POST /api/visits`), biểu đồ stats **cố định 30 ngày** (bỏ `?days=`) → còn **28 API**; sửa `api.md`, `API_Design.xlsx`, `use-cases.md`, `wireframes/README.md`, ghi vào mục 8. GĐ3 phần 9 — Liên hệ: `POST /api/contacts` (optionalAuth, rate limit 3/10 phút, lưu `user_id` nếu đăng nhập), `GET /api/admin/contacts?unread=1` (+ `unread_count`), `PATCH /api/admin/contacts/:id/read`. Phần 10 — `countVisit` (cookie `ts_visit` hết hạn 0 giờ đêm VN), `GET /api/admin/stats` (số liệu tổng, top 5 địa điểm, 30 ngày đủ ngày). Đã chạy thật |
| 22/11/2026 | **Xong GĐ3.** Postman collection `docs/postman/TravelSpot.postman_collection.json`: 10 thư mục, 54 request phủ 28 API, tự lưu token / id vào biến, tắt cookie, test mã trạng thái + không lộ `password_hash` / email; tạo địa điểm test rồi xoá ở cuối. Chạy thử 59/59 test đạt. Hướng dẫn + lưu ý rate limit: `docs/postman/README.md` |
| 23/11/2026 | Viết `docs/frontend-guide.md` — hướng dẫn làm giao diện cho nhóm: quy ước chung (hàm `api()`, đăng nhập web cookie / app Bearer, bảng xử lý lỗi, quy tắc `textContent`, 4 trạng thái, dữ liệu test) + 10 màn web (W1–W9), 7 mục admin (A0–A6), 10 mục app (M0–M9) + mục chờ chốt. Sửa `wireframes/README.md` (popup chỉ ✕ set cookie, W3 bỏ sắp xếp, W4/A3 chỉ 1 ảnh) và `use-cases.md` (A3). Phát hiện: admin không mở được form sửa địa điểm thuộc tỉnh đang tắt (chờ chốt) |
| 23/11/2026 | Chốt: **app mobile bắt buộc đăng nhập** (không có Guest; mở app chưa có token → màn Đăng nhập). Sửa `frontend-guide.md` (phần app), `README.md`, `use-cases.md`, `wireframes/README.md`. Viết lại `frontend-guide.md` cho dễ hiểu (mỗi màn 5 phần ngắn) |
| 28/11/2026 | Chốt **bỏ tính năng Yêu thích** (giảm khối lượng GĐ4/GĐ6, không có trong đề) → còn **25 API, 8 bảng**. Sửa `api.md` (bỏ mục 7, `is_favorite`, `GET /api/places` thành Public), `API_Design.xlsx`; backend: xoá `favoriteController.js`, bỏ 3 route trong `meRoute.js`, bỏ `is_favorite` trong `placeController.js`, bỏ `optionalAuth` ở `GET /api/places`; DB: bỏ bảng `favorites` trong `schema.sql`, `seed.js`, `samples.json`, `check.js` (vẫn 24 kiểm tra); tài liệu: `travelspot.dbml`, `use-cases.md` + `usecase.drawio` (bỏ U4/U5, đánh lại U4–U7), `frontend-guide.md`, `wireframes/README.md` (W7, M6 ghi "đã bỏ"), `TravelSpot.docx`, Postman (bỏ thư mục Yêu thích → 49 request, 53 test). **Đã chạy lại** seed + `db:check` 24/24 + Postman 53/53 (newman, 49 request). **Còn:** xuất lại `ERD.png`, `usecase.png` |
| 28/11/2026 | Dọn file thừa: xoá wireframe `W7.png` (3 khung hình) + `M6.png` (tính năng Yêu thích đã bỏ), 4 file `.gitkeep` trong `backend/seed-images/` (thư mục đã có ảnh), DB test `backend/data/postman-test.db*`. `ERD.jpg` thay bằng `ERD.png` |
| 28/11/2026 | Chốt **bỏ bảng `place_images`** (API không dùng từ 20/11) → còn **7 bảng**. Sửa `schema.sql` (đánh lại số 4–7), `seed.js` (chỉ copy ảnh bìa `<slug>-1`), `check.js` (kiểm tra cascade chỉ còn review, vẫn 24 kiểm tra), `seed/README.md`, `travelspot.dbml`, `TravelSpot.docx`; ghi cách làm lại vào mục 8. API không đổi. **Còn:** `npm run seed` + `db:check` trên máy, xuất lại `ERD.png` |
| 28/11/2026 | GĐ4 bước 0 — Nền chung (nhánh nên dùng: `feature/web`): chốt màu **đỏ `#c62828` / trắng / chữ đen `#111`** (bản đồ: đã đến đỏ, đang mở hồng `#fca5a5`, chưa mở xám). `web/css/style.css` (biến, header đỏ, footer, nút, form, chip, lưới thẻ 4/2/1 cột, trạng thái tải/lỗi/rỗng, 3 breakpoint), `web/js/api.js` (`api()`, `goToLogin`, `CATEGORY_NAMES`, `imageOrDefault`, `formatDate`, `showState`), `web/js/header.js` (`getCurrentUser()` gọi `/api/auth/me` 1 lần; menu Guest/User/Admin; Đăng xuất; footer + link xoá cookie popup), `web/assets/no-image.svg`, `web/index.html` khung tạm |
| 28/11/2026 | GĐ4 bước 1 — Đăng nhập (W5): `login.html`, `js/login.js` (đã đăng nhập → về trang `next` / admin → `/admin/`; kiểm tra ô trống trên trình duyệt; lỗi 401/429 hiện hộp đỏ; khoá nút khi đang gửi). `api.js` thêm `getNextUrl()` (chỉ nhận đường dẫn nội bộ, chặn `//trang-la.com`), `showFieldErrors`, `clearFieldErrors`, `showAlert`, `hideAlert`. Header: link Đăng ký cũng kèm `next`; ở trang đăng nhập/đăng ký giữ nguyên `next`. Đã thử bằng API giả lập: ô trống, sai mật khẩu, đúng → quay lại `next`, `next` độc hại → về trang chủ |
| 28/11/2026 | GĐ4 bước 2 — Đăng ký (W6): `register.html`, `js/register.js` (kiểm tra trên trình duyệt cùng điều kiện server: tên 2–50, email hợp lệ ≤100, mật khẩu 6–72, nhập lại khớp — ô nhập lại không gửi lên server; 409 EMAIL_EXISTS hiện dưới ô email; 400 hiện theo `fields`; 429/mất kết nối hiện hộp đỏ; thành công → server đã đăng nhập, về trang `next`). Đã thử bằng API giả lập |
| 28/11/2026 | GĐ4 bước 3 — Trang chủ (W1): `js/map.js` dùng chung (`loadMap` tải + chèn SVG, `paintMap` tô theo trạng thái visited/active/inactive, tooltip theo chuột, Tab + Enter cho tỉnh bấm được, quần đảo tô theo tỉnh quản lý, không bấm); `js/home.js` (`GET /api/provinces`, tỉnh đang mở tô **đỏ** + bấm → `province.html?code=`, chưa mở xám, tooltip "Hà Nội — 3 địa điểm"; lỗi → bản đồ xám + Thử lại; dưới 800px hiện danh sách tỉnh đang mở); `index.html` (bản đồ trái + Giới thiệu tĩnh phải từ 1200px, xếp dọc dưới 1200px); CSS phần 10–11. Đã thử bằng API giả lập ở 1440/1024/390px |
| 28/11/2026 | GĐ4 bước 4 — Trang tỉnh (W2): `province.html`, `js/province.js` (`GET /api/provinces/:code`; ảnh bìa + tên; nút "Đánh dấu đã đến" / "✓ Đã đến" gọi `PUT/DELETE /api/me/visited/:code`, báo "Bạn đã đến X/63 tỉnh"; Guest bấm → đăng nhập, admin ẩn nút; 3 ô Ăn uống / Du lịch / Chỗ ở kèm số lượng → `places.html?province=&category=`; tải bài giới thiệu từ `content_url`, thiếu bài → "Chưa có bài giới thiệu"; 404 → "Không tìm thấy tỉnh"). Bài giới thiệu `web/provinces/VNHN.html`, `VNDN.html`, `VNHP.html` là **nội dung tạm**. CSS phần 12. Đã thử bằng API giả lập |
| 28/11/2026 | Sửa trang tỉnh theo thiết kế mới: đường dẫn "⌂ Bản đồ / Tên tỉnh" trên ảnh, bỏ nút "Đã đến" và 3 ô Khám phá, thêm mô tả ngắn + nút "Xem N địa điểm" trên ảnh và khung 3 thông tin (📅 thời điểm tốt nhất, 🌡️ khí hậu, ✈️ di chuyển) đè lên mép ảnh. File `provinces/*.html` thêm `data-slot="lead"` và `data-slot="facts"` (nội dung vẫn tạm). Sửa `frontend-guide.md` mục W2 |
| 28/11/2026 | Trang tỉnh: đổi font có chân sang **Playfair Display** (tên tỉnh, tiêu đề mục) + **Noto Serif** (mô tả) qua Google Fonts ở `province.html` (Georgia lỗi dấu tiếng Việt; dự phòng Times New Roman); thay emoji bằng icon SVG tự vẽ (lịch, nhiệt kế, tàu) qua `data-icon` = calendar / weather / transport trong `province.js`. Nội dung 3 tỉnh theo bản nhóm gửi: lead + 3 thông tin + 4 mục (điểm đến, trải nghiệm, ẩm thực, lễ hội) dạng `<section class="province-section">` + `<ul class="highlight-list">`, hiện 2 cột từ 1200px |
| 28/11/2026 | Trang tỉnh hiện luôn **mục "Địa điểm ở …"** ở cuối trang: `GET /api/places?province=<MÃ>` lấy 1 lần, chip Tất cả / Ăn uống / Du lịch / Chỗ ở kèm số lượng (lọc trên trình duyệt), lưới thẻ; nút trên ảnh bìa cuộn xuống `#places`. Thẻ địa điểm tách thành `js/place-card.js` (`createPlaceCard()`, dùng lại ở W3). Sửa `frontend-guide.md` W2 |
| 28/11/2026 | Trang tỉnh: bỏ nút "Xem N địa điểm ở …" trên ảnh bìa (địa điểm đã hiện ở cuối trang) |
| 28/11/2026 | GĐ4 bước 5 — Danh sách địa điểm (W3): `places.html`, `js/places.js` (`GET /api/places` lọc ở server theo `province`, `category`, `q`; ô tìm gõ xong 300ms mới gọi, Enter tìm ngay; ô chọn tỉnh từ `GET /api/provinces?active=1`; chip loại; bộ lọc ghi lên URL bằng `history.replaceState`; tiêu đề "Địa điểm ở …"; thẻ hiện tên tỉnh khi không lọc tỉnh; rỗng → "Không có địa điểm phù hợp" + "Xoá bộ lọc"; `?category=` sai thì bỏ qua). Đã thử bằng API giả lập |
| 28/11/2026 | Chốt **bỏ W3**: xoá `web/places.html`, `web/js/places.js`, CSS bộ lọc, link "Tất cả địa điểm" ở footer; sửa `frontend-guide.md`, `wireframes/README.md`. Xoá `web/provinces/.gitkeep` |
| 28/11/2026 | GĐ4 bước 6 — Chi tiết địa điểm (W4): `place.html`, `js/place.js`. Đường dẫn "⌂ Bản đồ / Tỉnh / Địa điểm"; ảnh trái + thông tin phải (loại, tên, sao + điểm TB + số đánh giá, địa chỉ, nút "‹ Quay lại <tỉnh>" về `province.html#places`, mô tả giữ xuống dòng); khu Đánh giá: form (Guest → "Đăng nhập để đánh giá", admin ẩn, User: tên + email chỉ đọc, chọn 1–5 sao, nội dung ≤1000 + đếm ký tự; có `my_review` → điền sẵn, nút "Cập nhật đánh giá"; POST / PUT rồi tải lại điểm + danh sách; 409 → chuyển chế độ sửa), danh sách đánh giá hiện 5 + "Xem thêm" (chia trên trình duyệt), "(đã sửa)" khi có `updated_at`, tổng hợp 5★→1★ bên phải. Nội dung đánh giá gán bằng `textContent` (đã thử `<script>alert(1)</script>` không chạy). Font Playfair / Noto Serif. Đã thử bằng API giả lập: Guest, User mới, User đã đánh giá, admin, 404, 390px. Lưu ý: file sửa bằng lệnh ở máy làm việc của Claude có thể chép sang máy chậm → luôn so md5 sau khi ghi |
| 28/11/2026 | GĐ4 bước 7 — Travel Map (W8): `travel-map.html`, `js/travel-map.js` (dùng lại `map.js`; Guest → đăng nhập, admin → "Tài khoản quản trị không dùng Travel Map"; `GET /api/provinces` + `GET /api/me/visited`; tô 3 màu đã đến đỏ / đang mở hồng / chưa mở xám; bấm tỉnh → `PUT`/`DELETE /api/me/visited/:code`, cập nhật "X / 63 tỉnh", thanh tiến độ, % ; tỉnh đã đến nhưng bị tắt vẫn bấm để bỏ được; danh sách nút bật/tắt tỉnh đang mở (tiện trên điện thoại) + chip tỉnh đã đến). CSS phần 14. Đã thử bằng API giả lập |
| 28/11/2026 | Travel Map: bỏ danh sách nút "Tỉnh đang mở" và chip "Tỉnh đã đến" bên phải, chỉ giữ khung "X / 63 tỉnh" + thanh tiến độ; đánh dấu bằng cách bấm trên bản đồ |
| 28/11/2026 | GĐ4 bước 8 — Liên hệ (W9): `contact.html`, `js/contact.js` (thông tin liên hệ viết sẵn: email, điện thoại, địa chỉ, giờ hỗ trợ + icon SVG tự vẽ; form họ tên / email / nội dung 10–2000 + đếm ký tự; kiểm tra trên trình duyệt cùng điều kiện server; User điền sẵn tên + email; admin ẩn form, nhắc xem ở Quản trị → Phản hồi; gửi xong báo cảm ơn + xoá ô nội dung; 429 hiện hộp đỏ). Địa chỉ trong trang là **nội dung tạm**. CSS phần 15. Đã thử bằng API giả lập |
| 28/11/2026 | GĐ4 bước 9 — Popup quảng cáo (S1): `web/js/popup.js` nạp ở `index.html` (60 giây, không có cookie `ts_popup_closed` mới hiện; nội dung viết sẵn trong `POPUP_AD`: Sun World Ba Na Hills → `/place.html?id=5`, ảnh `web/assets/popup-ba-na-hills.jpg` copy từ seed-images; ✕ hoặc Esc → set cookie 30 ngày; "Xem ngay" không set cookie; link footer xoá cookie; `?demo=1` → 5 giây). CSS phần 16. Đã thử bằng đồng hồ giả lập: 59s chưa hiện, 61s hiện, đóng → tải lại không hiện, xoá cookie → hiện lại |
| 28/11/2026 | GĐ4 bước 10 — Rà soát: so md5 24 file web máy ↔ Claude khớp; `innerHTML` chỉ dùng cho khung viết sẵn / SVG / bài tỉnh của nhóm, dữ liệu người dùng luôn `textContent`; link nội bộ đều tồn tại (trừ `/admin/` — GĐ5); chạy 7 trang × 3 khung hình (390/1024/1440) bằng API giả lập: không lỗi JS, không tràn ngang, không ảnh vỡ; đếm lượt truy cập bỏ qua `provinces/*.html`, ảnh, CSS, JS. Sửa: ảnh trang chi tiết địa điểm tối đa 440px chiều cao dưới 1200px. Ghi chú: Guest mở trang nào console cũng có dòng "401" của `/api/auth/me` — đúng thiết kế API, không phải lỗi. **Xong code GĐ4** |
| 01/12/2026 | GĐ5 bước A0 — Khung chung trang quản trị: `web/admin/admin.css` (menu trái đỏ đậm 240px + nội dung, `min-width: 1200px`, bảng `.admin-table`, `.panel`, `.toolbar`, nút `.btn-sm`/`.btn-danger`, nhãn `.tag-muted`, hộp xác nhận, toast), `web/admin/admin.js` (`initAdmin(key)` chặn quyền: Guest → đăng nhập `?next=`, user thường → "Bạn không có quyền truy cập"; vẽ menu Dashboard / Địa điểm / Tỉnh thành / Đánh giá / Phản hồi + Về trang web / Đăng xuất, icon SVG tự vẽ; `confirmDialog()` thay `confirm()`; `toast()`; `setNavCount()`; `flashAfterRedirect()` qua sessionStorage `admin-flash`), `web/admin/index.html` khung tạm. `login.js`: admin đăng nhập xong quay lại trang `/admin/...` ở `next`. Đã thử bằng API giả lập |
| 01/12/2026 | GĐ5 bước A1 — Dashboard: `admin/index.html`, `admin/dashboard.js` (`GET /api/admin/stats` + `GET /api/provinces` đổi mã → tên tỉnh; 6 ô: lượt truy cập tổng + hôm nay, người dùng, địa điểm, đánh giá, tỉnh đã mở X/63, phản hồi chưa đọc (tô đỏ khi > 0); biểu đồ cột 30 ngày **SVG tự vẽ** (trục dọc số tròn, nhãn mỗi 5 ngày, cột hôm nay đỏ đậm, rê chuột hiện "dd/mm: N lượt"); bảng top 5 (link sang trang địa điểm); số chưa đọc cạnh menu Phản hồi; nút Tải lại; lỗi → Thử lại). Đã thử bằng API giả lập |
| 01/12/2026 | Rút gọn Dashboard: `admin/index.html` còn 5 ô, `admin/dashboard.js` chỉ gọi `GET /api/admin/stats` rồi gán số (bỏ biểu đồ SVG, top 5, gọi `/api/provinces`); bỏ CSS biểu đồ trong `admin/admin.css`; sửa `frontend-guide.md` mục A1 |
| 01/12/2026 | GĐ5 bước A2 — Quản lý địa điểm: `admin/places.html`, `admin/places.js` (`GET /api/admin/places` lấy hết 1 lần, lọc tên / tỉnh / loại trên trình duyệt; bảng ảnh nhỏ, tên (link sang web nếu tỉnh mở), loại, tỉnh + nhãn "Tỉnh đang tắt", điểm (số đánh giá); Sửa → `place-form.html?id=`, **mờ + "Bật tỉnh để sửa"** khi tỉnh tắt; Xoá → `confirmDialog` "Toàn bộ N đánh giá và ảnh bìa sẽ bị xoá vĩnh viễn" → `DELETE`, toast). CSS `.thumb`, `.btn.is-disabled`. Đã thử bằng API giả lập |
| 01/12/2026 | GĐ5 bước A3 — Thêm / sửa địa điểm: `admin/place-form.html`, `admin/place-form.js` (tỉnh từ `GET /api/provinces?active=1`, loại, tên 2–150, địa chỉ ≤255, mô tả ≤5000; ảnh bìa xem trước, kiểm tra JPG/PNG/WebP ≤ 2 MB ngay trên trình duyệt; sửa: `GET /api/places/:id` điền sẵn, đổi mã tỉnh → id; `FormData`, ảnh chỉ gửi khi có chọn; `POST` / `PUT` (gửi đủ ô); 413/415 hiện dưới ô ảnh, `PROVINCE_INACTIVE` dưới ô tỉnh; sửa ô nào xoá lỗi ô đó; lưu xong về danh sách + toast "Đã lưu"; 404 → "Không tìm thấy địa điểm (hoặc tỉnh đang tắt)"). Đã thử bằng API giả lập |
| 01/12/2026 | GĐ5 bước A4 — Quản lý tỉnh: `admin/provinces.html`, `admin/provinces.js` (`GET /api/provinces` 63 tỉnh; tìm theo tên + lọc Tất cả / Đang mở / Đang tắt trên trình duyệt; "Đang mở X / 63 tỉnh"; công tắc CSS tự làm `.switch`; bật → `PATCH /api/admin/provinces/:id` ngay; tắt → `confirmDialog` "N địa điểm sẽ bị ẩn khỏi web (không bị xoá)"; huỷ / lỗi → công tắc trả về; toast). Đã thử bằng API giả lập |
| 01/12/2026 | GĐ5 bước A5 — Quản lý đánh giá: `admin/reviews.html`, `admin/reviews.js` (`GET /api/admin/reviews` lấy hết 1 lần; lọc theo địa điểm trên trình duyệt (chỉ các địa điểm có đánh giá); bảng ngày, người viết + email, địa điểm (link), sao, nội dung rút gọn 3 dòng (`textContent`, rê chuột xem đủ); Xoá → `confirmDialog` → `DELETE /api/admin/reviews/:id`, toast). Đã thử bằng API giả lập, `<script>` hiện như chữ |
| 01/12/2026 | GĐ5 bước A6 — Phản hồi: `admin/contacts.html`, `admin/contacts.js` (`GET /api/admin/contacts` lấy hết 1 lần; "Chỉ xem chưa đọc" lọc trên trình duyệt; mỗi góp ý 1 khung: tên, nhãn Khách / Thành viên (theo `user_id`), email `mailto:`, ngày giờ, nội dung `textContent` giữ xuống dòng; chưa đọc → viền đỏ trái + chấm đỏ + tên đậm; nút Đánh dấu đã đọc / chưa đọc → `PATCH .../read`; cập nhật "N phản hồi · M chưa đọc" và số cạnh menu). **Xong code GĐ5** |
| 10/12/2026 | Nhánh `feature/web`: **Travel Map đánh dấu được mọi tỉnh** (kể cả chưa active). Backend `visitedController.js` bỏ `400 PROVINCE_INACTIVE` ở `PUT /api/me/visited/:code`; web `travel-map.js` / `.html` bấm được mọi tỉnh, chỉ còn 2 màu đã đến / chưa đến. **Còn:** app `TravelMapScreen.tsx` (nhánh `feature/mobile`) bỏ chặn tỉnh chưa mở + 2 màu. Sửa `api.md`, `API_Design.xlsx`, `use-cases.md` (U4), `frontend-guide.md` (W8, M7), `wireframes/README.md`, Postman (VNSG → 200 + bỏ đánh dấu, 50 request / 55 test) |
| 10/12/2026 | Nhánh `feature/mobile`: merge `main` (Travel Map mọi tỉnh). App Travel Map (M7) bấm được mọi tỉnh, 2 màu; sửa lỗi mỗi lần mở tab hiện vòng tải toàn màn (`useRef` nhớ đã tải lần đầu). **Màn tỉnh (M4) hiện bài giới thiệu**: tải file `content_url` (`/provinces/<MÃ>.html`), `utils/provinceArticle.ts` tách mô tả ngắn, 3 thông tin, các mục `<li><strong>`; `components/ProvinceArticle.tsx` hiện bằng `Text`/`View` (icon emoji 📅 🌡️ 🚆); chưa có bài (404) → "Chưa có bài giới thiệu", lỗi mạng → chạm để thử lại; địa điểm vẫn ở cuối. API không đổi. Đã thử tách 3 bài HN/ĐN/HP (đủ lead, 3 thông tin, 4 mục), typecheck 0 lỗi |
| 10/12/2026 | Rà soát toàn dự án + sửa nhỏ: `db:check` — các kiểm tra "dữ liệu seed" (3 tỉnh active, địa điểm thuộc tỉnh active, đủ 3 loại, 2 review/địa điểm, lượt xem ≥30 ngày) chuyển thành **cảnh báo ⚠** (không còn báo lỗi khi DB đã dùng thử), ràng buộc vẫn là lỗi; app mobile đổi tên `TravelSpot` (`app.json` name/slug, `package.json` → `travelspot-mobile`); README thêm mục **"Trước khi demo"** (sửa `PUBLIC_BASE_URL` theo IP LAN, seed lại, restart server để reset rate limit, `/?demo=1`). Đã chạy `db:check`: 23/24 đạt + 1 cảnh báo, exit 0 |
| 10/12/2026 | **Xong GĐ6 Mobile**: nhóm xác nhận mọi màn app chạy ổn trên máy thật (Expo Go) — tick toàn bộ checklist GĐ6, cập nhật bảng Trạng thái |
| 10/12/2026 | **GĐ7 — kiểm thử** trên bản sao dự án (DB riêng): seed + `db:check` 24/24; Postman (newman) 50 request / 55/55 test; script test chéo web (cookie) ↔ app (Bearer) + JWT + bảo mật + upload + đếm lượt truy cập + rate limit **69/69**; Chromium tự động 13 trang × 390/1024/1440px + admin + ngưỡng 799/800/1199/1200 + popup (giả lập đồng hồ) + XSS khi hiển thị **136/136**; app `tsc` 0 lỗi. Đối chiếu đề: phát hiện Dashboard thiếu **tổng lượt truy cập** (đề yêu cầu "số view của toàn bộ website") → thêm lại ô `total_views` (6 ô), sửa `frontend-guide.md` A1 + mục 2. Biên bản: `docs/test-report.md`. Lưu ý: file trên máy dùng CRLF — sửa bằng script phải giữ CRLF |
| 10/12/2026 | Dọn file thừa: xoá `mobile/LICENSE` (giấy phép MIT của template Expo — tránh bị hiểu là copy code), `mobile/AGENTS.md` (hướng dẫn AI của template), `mobile/assets/splash-icon.png` (không dùng), wireframe `W3.png` × 3 khung hình (W3 đã bỏ 28/11), `web/admin/.gitkeep`, thư mục `.github/modernize` (file của extension VS Code). Sửa `docs/wireframes/README.md` |
| 12/12/2026 | Sắp lại `web/admin/` giống `web/`: `admin.css` → `admin/css/`, 7 file JS → `admin/js/`; sửa đường dẫn `<link>`, `<script>` trong 6 trang HTML. Không đổi code

## 8. Nâng cấp sau (xem lại khi xong đồ án)

Những phần cố ý chưa làm để giữ code đơn giản. Khi nâng cấp: sửa `docs/api.md` + `API_Design.xlsx` trước, rồi mới code.

| Hạng mục | Hiện tại | Nâng cấp |
|---|---|---|
| Phân trang | API danh sách trả hết một lần | Thêm `page`, `limit` (mặc định 12, tối đa 50), trả thêm `total_pages`; `LIMIT ? OFFSET ?` trong SQL; web/app thêm nút trang hoặc cuộn tải thêm |
| Sắp xếp địa điểm | Luôn điểm TB cao trước | Thêm query `sort` = `rating` / `newest` / `name` |
| Tìm review (admin) | Chỉ lọc theo `place_id` | Thêm `q` tìm trong nội dung / tên người viết |
| Rate limit review | Không giới hạn (đã có unique 1 review / user / địa điểm) | `rateLimit(10, 10)` cho POST / PUT review |
| Bộ ảnh địa điểm | Chỉ 1 ảnh bìa (`places.cover_image`); bảng `place_images` đã bỏ (28/11) | Tạo lại bảng `place_images` (id, place_id CASCADE, file_path, sort_order) + seed ảnh `<slug>-2, -3…`; thêm lại trường `images` trong chi tiết + 2 API `POST /api/admin/places/:id/images`, `DELETE .../images/:imageId`; web/app làm khung trượt ảnh |
| Đếm lượt truy cập mobile | Chỉ đếm web (middleware + cookie) | Thêm `POST /api/visits` theo header `X-Device-Id`, 1 lượt / thiết bị / ngày (cần thêm bảng hoặc cột lưu thiết bị đã đếm) |
| Số ngày biểu đồ | Cố định 30 ngày | Thêm query `days` (mặc định 30, tối đa 90) cho `GET /api/admin/stats` |
| Bản đồ trên app | Lưới / danh sách tỉnh (M1, M7) | Nếu GV cho dùng `react-native-svg`: chuyển SVG thành `mapData.ts` ({ code, d }), vẽ `<Svg><Path onPress/>` ở màn Travel Map (M7), giữ lưới bên dưới vì tỉnh nhỏ khó bấm |
| Yêu thích địa điểm | Đã bỏ (chốt 28/11) | Thêm lại bảng `favorites` (user_id, place_id, created_at; PK ghép; CASCADE), 3 API `GET /api/me/favorites`, `PUT/DELETE /api/me/favorites/:placeId`, trường `is_favorite` trong PlaceCard; web: nút ♥ + trang Yêu thích (W7); app: tab Yêu thích (M6) |
