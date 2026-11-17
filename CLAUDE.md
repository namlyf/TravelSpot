# CLAUDE.md — TravelSpot

File này để Claude (và cả nhóm) theo dõi tiến độ dự án. **Đọc file này trước khi làm việc;
xong việc nào thì tick `[x]`, ghi ngày vào Nhật ký, và cập nhật bảng Trạng thái.**

Tài liệu đầy đủ: `docs/TravelSpot.docx` (bản chốt 11/11/2026). Đề bài: `docs/Yeu cau.pdf`.

---

## 1. Bối cảnh

TravelSpot: website + app mobile khám phá, đánh giá địa điểm du lịch Việt Nam qua bản đồ SVG.
Đồ án môn học, nhóm 3 người. Vai trò: Guest (web), User (web + mobile), Admin (web `/admin`, **chỉ desktop**).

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
- **Tỉnh (chốt 11/11):** 63 tỉnh (ranh giới trước sáp nhập 2025). DB chỉ lưu `id, code, name, is_active, cover_image`; admin chỉ bật/tắt `is_active`. Bài giới thiệu tỉnh là **HTML tĩnh** `web/provinces/<code>.html` (chỉ phần nội dung), `province.html` fetch rồi chèn vào. Không có `province_sections`, không có `summary`. Mobile chỉ hiện ảnh bìa, tên, danh sách địa điểm.
- **Loại địa điểm (chốt 11/11):** `EAT` = Ăn uống (quán ăn, nhà hàng, cafe), `VISIT` = Du lịch (tham quan, check-in), `STAY` = Chỗ ở. Lọc chủ yếu theo loại + tìm theo tên.
- **Địa điểm (chốt 11/11):** cột `id, province_id, category, name, address, description, cover_image, created_at` + bảng `place_images` (bộ ảnh trang chi tiết). Không có district, price_level, opening_hours, phone, map_url, summary.
- **Bản đồ:** `web/assets/vn-63-hoangsa-truongsa.svg`. Path trong `#provinces`, `id` = `provinces.code` (VNHN, VNDN, VNSG, VNHP, VN34...), `data-name` = tên tiếng Việt. Nhóm `#islands` (Hoàng Sa → VNDN, Trường Sa → VN34) chỉ hiển thị, không click. Tỉnh chưa active tô xám, không click.
- **Travel Map:** "đã đến X/63" (mẫu số = COUNT(provinces)). Chỉ đánh dấu được tỉnh active; tỉnh bị tắt sau đó vẫn tính vào X. Đánh dấu tỉnh chưa active → 400.
- **Popup:** một nội dung mặc định cố định trong web (không có API, không có is_featured).
- **Giới thiệu:** HTML tĩnh trên trang chủ, cạnh bản đồ.
- **Liên hệ (chốt 10/11):** trang riêng `web/contact.html` (link trên header + nút cuối phần Giới thiệu): thông tin liên hệ (email, SĐT, địa chỉ, giờ hỗ trợ) + form họ tên, email, nội dung (≤2000 ký tự). Guest tự nhập, User điền sẵn tên/email (lưu kèm user_id). Mobile có màn Liên hệ. Admin: mục Phản hồi, lọc chưa đọc, đánh dấu đã đọc. API: `POST /contacts` (optionalAuth, rate limit), `GET /admin/contacts?unread=`, `PATCH /admin/contacts/:id/read`.
- **Xoá địa điểm:** cascade review, favorites, place_images + xoá file ảnh trên đĩa; admin xác nhận trước.
- **Tắt active tỉnh:** địa điểm ẩn khỏi trang công khai (danh sách, tìm kiếm, yêu thích) nhưng vẫn giữ trong DB. Admin chỉ thêm địa điểm vào tỉnh active.
- **Ảnh:** file trên đĩa `backend/uploads/`, DB lưu đường dẫn tương đối; URL ghép từ `PUBLIC_BASE_URL`. Seed copy từ `seed-images/`. JPG/PNG/WebP ≤ 2 MB, tên file ngẫu nhiên.
- **Thứ tự:** Mobile làm sau khi backend + web xong.
- **Demo:** 5 tỉnh active — Hà Nội (VNHN), Đà Nẵng (VNDN, chỉ Đà Nẵng cũ), TP.HCM (VNSG), Hải Phòng (VNHP), Khánh Hòa (VN34, tập trung Nha Trang); mỗi tỉnh **3 địa điểm, đủ 3 loại** EAT/VISIT/STAY (chốt 15/11).

## 3. Quy ước kỹ thuật

- Database (SQLite, 9 bảng): `users`, `provinces`, `places`, `place_images`, `reviews`, `favorites`, `visited_provinces`, `contacts`, `daily_views`. ERD: `docs/diagrams/travelspot.dbml`. `contacts.user_id` cho phép NULL, ON DELETE SET NULL. Chi tiết cột/ràng buộc: mục 8 trong docx.
- PK `INTEGER PRIMARY KEY AUTOINCREMENT`; thời gian ISO 8601 UTC; `PRAGMA foreign_keys = ON` mỗi lần mở kết nối.
- Điểm trung bình / số review tính bằng truy vấn, không lưu sẵn. Xoá cứng.
- Truy vấn luôn tham số hoá; escape nội dung review khi hiển thị; không bao giờ trả `password_hash`.
- API: **mọi endpoint có tiền tố `/api`**; đặc tả đầy đủ ở `docs/api.md` (31 endpoint) — code backend/web/mobile phải theo đúng file này, đổi API thì sửa file này trước.
- Response: `{ data }` / `{ error: { code, message, fields? } }`; mã 400, 401, 403, 404, 409, 413, 415, 429; phân trang `page` (mặc định 1), `limit` (mặc định 12, tối đa 50). Ảnh luôn trả URL đầy đủ.
- Travel Map dùng mã tỉnh: `PUT/DELETE /api/me/visited/:code`.
- Đếm lượt truy cập: 1 lượt/session/ngày vào `daily_views`.
- Không commit: `node_modules/`, `.env`, `backend/data/`, `backend/uploads/`.
- Mỗi trang web là một file HTML khung: đọc `code`/`id` trên URL, gọi API, render bằng JS.

## 4. Trạng thái tổng

| GĐ | Nội dung | Trạng thái |
|---|---|---|
| 0 | Khởi tạo thư mục, README, CLAUDE.md, bản đồ | ✅ Xong (09/11) |
| 1 | Requirement + Thiết kế | ✅ Xong (11/11) |
| 2 | Database | ⏳ Đang làm — code + seed 15 địa điểm xong, còn nội dung địa điểm + ảnh |
| 3 | Backend | ⬜ |
| 4 | Web Client (Guest & User) | ⬜ |
| 5 | Web Admin + System features | ⬜ |
| 6 | Mobile App | ⬜ |
| 7 | Integration + Testing + Báo cáo | ⬜ |

Ký hiệu: ⬜ chưa làm · ⏳ đang làm · ✅ xong · ⚠️ bị chặn

## 5. Checklist theo giai đoạn

### GĐ 0 — Khởi tạo
- [x] Tài liệu dự án bản chốt (`docs/TravelSpot.docx`)
- [x] Bản đồ SVG 63 tỉnh + Hoàng Sa, Trường Sa (`web/assets/vn-63-hoangsa-truongsa.svg`)
- [x] Cấu trúc thư mục, `.gitignore`, `README.md`, `CLAUDE.md`
- [x] `git init`, tạo repo chung, quy ước nhánh `main` + `feature/*`
- [x] Xoá/chuyển `vn.svg` cũ (Simplemaps) ra khỏi thư mục gốc

### GĐ 1 — Requirement + Thiết kế
- [x] Use Case Diagram (Guest, User kế thừa Guest, Admin, Hệ thống) theo mã G1–G8, U1–U9, A1–A7, S1–S4 → `docs/diagrams/usecase.png` + `usecase.drawio` (11/11)
- [x] Đặc tả use case → `docs/use-cases.md`: danh sách 28 UC + chi tiết G7, U2/U3, U6, A4, G8/U9, S1 (11/11)
- [x] ERD 9 bảng: `docs/diagrams/travelspot.dbml` (11/11)
- [x] Dán DBML vào dbdiagram.io, xuất ảnh → `docs/diagrams/ERD.jpg`
- [x] Bảng thiết kế API dạng Excel → `docs/API_Design.xlsx` (khớp `docs/api.md`)
- [x] Danh sách API (method, path, quyền, body, mã lỗi) → `docs/api.md` (11/11)
- [x] Cả nhóm đọc và duyệt `docs/api.md`
- [x] Wireframe web người dùng W1–W9 (+ popup, + bản Guest) theo 3 khung hình → `docs/wireframes/web/desktop|tablet|mobile/` (11/11)
- [x] Wireframe admin A1–A6 (+ hộp xoá), chỉ desktop → `docs/wireframes/admin/` (11/11)
- [x] Wireframe app mobile M1–M9 (tab: Khám phá, Yêu thích, Travel Map, Tài khoản) → `docs/wireframes/mobile` (11/11). Mô tả + API từng màn: `docs/wireframes/README.md`
- [x] Cả nhóm duyệt (11/11)

### GĐ 2 — Database
- [x] `backend/package.json`, `.env.example`, `src/config/index.js` (11/11)
- [x] `src/db/schema.sql`: users → provinces → places → place_images → reviews → favorites → visited_provinces → contacts → daily_views; index (province_id, category)
- [x] `src/db/connection.js`: mở `data/*.db`, bật foreign_keys + WAL, chạy schema nếu DB trống
- [x] `seed/provinces.json`: 63 tỉnh, code khớp id SVG, tên chuẩn, 5 tỉnh active
- [ ] 5 tỉnh active: ảnh bìa `seed-images/provinces/<code>.jpg` + bài giới thiệu `web/provinces/<CODE>.html` (làm ở GĐ4)
- [x] `seed/places.json`: 15 địa điểm = 5 tỉnh × 3 (1 EAT, 1 VISIT, 1 STAY) (15/11)
- [ ] Hoàn thiện nội dung 15 địa điểm (tên, địa chỉ, mô tả — hiện là dữ liệu tạm) + ảnh `seed-images/places/<code>/<slug>-N.jpg` (hướng dẫn: `backend/seed/README.md`)
- [x] `seed/samples.json` + `src/db/seed.js`: admin + 3 user, 17 review, yêu thích, tỉnh đã đến, 3 liên hệ, lượt xem 30 ngày (11/11)
- [x] `npm run seed` chạy lại được nhiều lần (đã test)
- [x] `npm run db:check` (`src/db/check.js`): 23 kiểm tra — 63 tỉnh khớp SVG, mỗi tỉnh đủ 3 loại, cascade, restrict, set null, unique, CHECK — đạt 23/23 (17/11)
- [ ] Chạy `npm install` + `npm run seed` + `npm run db:check` trên máy Windows của từng thành viên

### GĐ 3 — Backend
- [ ] Nền: app.js, server.js, format response, error handler, validate
- [ ] Auth: register, login, logout, me; bcrypt; JWT cookie + Bearer; 3 middleware
- [ ] Tỉnh: GET /provinces, GET /provinces/:code; PATCH /admin/provinces/:id
- [ ] Địa điểm: GET /places (lọc province, category, q, page), GET /places/:id (kèm bộ ảnh, is_favorite, my_review)
- [ ] Admin địa điểm: POST/PUT/DELETE + upload/xoá ảnh (module storage)
- [ ] Review: GET/POST /places/:id/reviews, PUT /places/:id/reviews/me; GET/DELETE /admin/reviews
- [ ] Favorite: GET /me/favorites, PUT/DELETE /me/favorites/:placeId
- [ ] Travel Map: GET /me/visited, PUT/DELETE /me/visited/:code
- [ ] Liên hệ: POST /contacts; GET /admin/contacts, PATCH /admin/contacts/:id/read
- [ ] Middleware đếm lượt truy cập + GET /admin/stats
- [ ] Rate limit (login, review, liên hệ), escape XSS, ẩn password_hash
- [ ] Postman collection → `docs/postman/`; test đủ 3 vai trò (401/403/409)

### GĐ 4 — Web Client (Guest & User)
- [ ] CSS nền: biến, layout chung, 3 breakpoint
- [ ] `js/api.js` (fetch wrapper), header đổi theo trạng thái đăng nhập
- [ ] Đăng ký / đăng nhập / đăng xuất
- [ ] Trang chủ: bản đồ SVG (hover tên, click tỉnh active, tỉnh chưa active xám, quần đảo có nhãn) + Giới thiệu tĩnh; màn nhỏ: thu phóng hoặc danh sách tỉnh
- [ ] Trang tỉnh: cover, tên, nút "Đã đến", chèn bài giới thiệu từ `provinces/<code>.html`
- [ ] Trang danh sách địa điểm: lọc theo loại (Ăn uống / Du lịch / Chỗ ở), tìm theo tên, phân trang
- [ ] Chi tiết địa điểm: thông tin, ảnh, điểm TB, review, ♥; form đánh giá / chế độ sửa; Guest thấy nút đăng nhập
- [ ] Trang Yêu thích
- [ ] Trang Liên hệ: thông tin liên hệ + form (User điền sẵn), báo gửi thành công/lỗi
- [ ] Travel Map: tô màu tỉnh đã đến, click bật/tắt, "đã đến X/63"
- [ ] Popup 60 giây + cookie + cách xoá cookie để demo
- [ ] Loading / lỗi / rỗng ở mọi trang

### GĐ 5 — Web Admin + System
- [ ] Layout `/admin` + guard (chỉ desktop ≥1200px, không responsive)
- [ ] Dashboard: lượt truy cập, số user/địa điểm/review, tỉnh active/63, phản hồi chưa đọc, top rating, biểu đồ tự vẽ (canvas/SVG)
- [ ] Quản lý địa điểm: bảng, thêm/sửa/xoá (xác nhận), upload ảnh
- [ ] Bảng 63 tỉnh với công tắc active
- [ ] Danh sách review + nút Xoá
- [ ] Phản hồi: danh sách liên hệ, lọc chưa đọc, đánh dấu đã đọc
- [ ] Kiểm tra: user thường vào /admin bị chặn; F5 không tăng lượt truy cập

### GĐ 6 — Mobile
- [ ] Khởi tạo Expo + TS; `api/client.ts` (base URL IP LAN, Bearer, xử lý 401)
- [ ] JWT: expo-secure-store, tự đăng nhập lại, xoá khi đăng xuất
- [ ] Màn chính: lưới/danh sách tỉnh + tìm kiếm
- [ ] Đăng nhập / đăng ký
- [ ] Thông tin tỉnh + danh sách địa điểm, lọc category
- [ ] Chi tiết + đánh giá/sửa review trong màn; Guest thấy lời nhắc
- [ ] Yêu thích; Travel Map (lưới, X/63); Hồ sơ + đăng xuất
- [ ] Màn Liên hệ (POST /contacts)
- [ ] Loading / lỗi mạng / rỗng; chạy trên Expo Go máy thật

### GĐ 7 — Integration + Testing
- [ ] Test chéo web ↔ mobile: review, favorite, visited, liên hệ, admin xoá/sửa
- [ ] Phân quyền & JWT (hết hạn, sai token, sai quyền)
- [ ] Responsive 3 breakpoint, popup + cookie, đếm lượt truy cập
- [ ] Bảo mật: XSS, SQL tham số hoá, không lộ password_hash
- [ ] Đối chiếu từng mục trong `docs/Yeu cau.pdf`
- [ ] Danh sách bug + sửa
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
