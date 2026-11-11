# TravelSpot — Use Case

Bản chốt 11/11/2026. Sơ đồ: `docs/diagrams/usecase.png` (bản sửa được: `docs/diagrams/usecase.drawio`, mở bằng https://app.diagrams.net).
API tương ứng: `docs/api.md`.

## 1. Tác nhân

| Tác nhân | Mô tả |
|---|---|
| Guest | Người dùng chưa đăng nhập, dùng web (mobile chỉ duyệt) |
| User | Người đã đăng nhập; **kế thừa toàn bộ use case của Guest** |
| Admin | Quản trị viên, chỉ dùng web `/admin` trên desktop (≥1200px) |
| Hệ thống | Các xử lý tự động: popup, đếm lượt truy cập, xác thực, phân quyền |

## 2. Danh sách use case

| Mã | Use case | Tác nhân | Nền tảng | API chính |
|---|---|---|---|---|
| G1 | Xem bản đồ Việt Nam | Guest | Web (mobile: lưới tỉnh) | `GET /api/provinces` |
| G2 | Xem trang tỉnh | Guest | Web, mobile | `GET /api/provinces/:code` |
| G3 | Xem / lọc địa điểm (loại, tên) | Guest | Web, mobile | `GET /api/places` |
| G4 | Xem chi tiết địa điểm & review | Guest | Web, mobile | `GET /api/places/:id`, `GET /api/places/:id/reviews` |
| G5 | Xem Giới thiệu | Guest | Web | (HTML tĩnh) |
| G6 | Đăng ký | Guest | Web, mobile | `POST /api/auth/register` |
| G7 | Đăng nhập | Guest | Web, mobile | `POST /api/auth/login` |
| G8 | Gửi liên hệ | Guest | Web, mobile | `POST /api/contacts` |
| U1 | Đăng xuất | User | Web, mobile | `POST /api/auth/logout` |
| U2 | Đánh giá địa điểm | User | Web, mobile | `POST /api/places/:id/reviews` |
| U3 | Sửa review của mình («extend» U2) | User | Web, mobile | `PUT /api/places/:id/reviews/me` |
| U4 | Yêu thích / bỏ yêu thích địa điểm | User | Web, mobile | `PUT/DELETE /api/me/favorites/:placeId` |
| U5 | Xem danh sách yêu thích | User | Web, mobile | `GET /api/me/favorites` |
| U6 | Đánh dấu / bỏ đánh dấu tỉnh đã đến | User | Web, mobile | `PUT/DELETE /api/me/visited/:code` |
| U7 | Xem Travel Map cá nhân | User | Web, mobile | `GET /api/me/visited` |
| U8 | Xem hồ sơ | User | Mobile | `GET /api/auth/me` |
| U9 | Gửi liên hệ, điền sẵn tên/email («extend» G8) | User | Web, mobile | `POST /api/contacts` |
| A1 | Xem Dashboard thống kê | Admin | Web (desktop) | `GET /api/admin/stats` |
| A2 | Thêm địa điểm | Admin | Web (desktop) | `POST /api/admin/places` |
| A3 | Sửa địa điểm | Admin | Web (desktop) | `PUT /api/admin/places/:id` + 2 API ảnh |
| A4 | Xoá địa điểm | Admin | Web (desktop) | `DELETE /api/admin/places/:id` |
| A5 | Bật / tắt active tỉnh | Admin | Web (desktop) | `PATCH /api/admin/provinces/:id` |
| A6 | Xem / xoá review | Admin | Web (desktop) | `GET/DELETE /api/admin/reviews` |
| A7 | Xem phản hồi liên hệ | Admin | Web (desktop) | `GET /api/admin/contacts`, `PATCH .../read` |
| S1 | Popup quảng cáo (60 giây, cookie) | Hệ thống | Web | — |
| S2 | Đếm lượt truy cập | Hệ thống | Web, mobile | middleware, `POST /api/visits` |
| S3 | Xác thực JWT | Hệ thống | Web, mobile | middleware |
| S4 | Kiểm tra phân quyền | Hệ thống | Web, mobile | middleware |

Quan hệ trong sơ đồ:
- User **kế thừa** Guest.
- U3 «extend» U2: chỉ xảy ra khi user đã có review cho địa điểm.
- U9 «extend» G8: khi đã đăng nhập, form liên hệ được điền sẵn.
- Mọi use case của User và Admin «include» G7 Đăng nhập; mỗi request được S3 + S4 kiểm tra.

---

## 3. Đặc tả chi tiết

### UC G7 — Đăng nhập

| Mục | Nội dung |
|---|---|
| Tác nhân | Guest (sau khi thành công trở thành User hoặc Admin) |
| Mô tả | Người dùng đăng nhập bằng email và mật khẩu để dùng các chức năng cần tài khoản |
| Tiền điều kiện | Đã có tài khoản; chưa đăng nhập |
| Hậu điều kiện | Có JWT: web lưu trong cookie httpOnly `token`, mobile lưu trong secure-store; header web đổi sang trạng thái đã đăng nhập |
| Kích hoạt | Bấm "Đăng nhập" trên header, hoặc bấm nút "Đăng nhập để đánh giá" ở trang chi tiết |

**Luồng chính**
1. Người dùng mở trang / màn Đăng nhập.
2. Nhập email và mật khẩu, bấm "Đăng nhập".
3. Client kiểm tra nhanh: không để trống, email đúng định dạng.
4. Client gọi `POST /api/auth/login`.
5. Hệ thống tìm user theo email, so sánh mật khẩu bằng bcrypt.
6. Hệ thống tạo JWT `{ id, role }` hạn 7 ngày, set cookie và trả `{ user, token }`.
7. Web: `role = admin` → chuyển tới `/admin/`; ngược lại quay về trang trước đó. Mobile: lưu token, về màn chính.

**Luồng thay thế / ngoại lệ**
- 3a. Thiếu dữ liệu hoặc email sai định dạng → báo lỗi ngay dưới ô nhập, không gọi API.
- 5a. Sai email hoặc mật khẩu → `401 INVALID_CREDENTIALS`, hiện "Email hoặc mật khẩu không đúng" (không nói rõ sai cái nào).
- 5b. Sai quá 5 lần trong 15 phút → `429`, hiện "Bạn thử quá nhiều lần, vui lòng đợi ít phút".
- 7a. Chưa có tài khoản → bấm link "Đăng ký" (G6).

---

### UC U2 — Đánh giá địa điểm (kèm U3 Sửa review)

| Mục | Nội dung |
|---|---|
| Tác nhân | User |
| Mô tả | User chấm 1–5 sao và (tuỳ chọn) viết nhận xét cho một địa điểm |
| Tiền điều kiện | Đã đăng nhập; địa điểm thuộc tỉnh active; user chưa review địa điểm này |
| Hậu điều kiện | Review mới hiển thị công khai trên web và mobile; điểm trung bình và số review được cập nhật |
| Quy tắc | Mỗi user 1 review cho 1 địa điểm; sao bắt buộc; nội dung ≤ 1000 ký tự; user không tự xoá review |

**Luồng chính**
1. User mở trang chi tiết địa điểm (G4). Client gọi `GET /api/places/:id`, nhận `my_review = null`.
2. Hệ thống hiển thị form đánh giá: tên và email của tài khoản (chỉ đọc), 5 ngôi sao, ô nội dung.
3. User chọn số sao, nhập nội dung (có thể bỏ trống), bấm "Gửi đánh giá".
4. Client gọi `POST /api/places/:id/reviews` với `{ rating, content }`.
5. Hệ thống kiểm tra token, dữ liệu, ràng buộc 1 review/người rồi lưu.
6. Trả `201` kèm review; client thêm review lên đầu danh sách, cập nhật điểm trung bình, form chuyển sang chế độ "Sửa đánh giá".

**Luồng thay thế / ngoại lệ**
- 1a. Guest (chưa đăng nhập) → không có form, hiện nút "Đăng nhập để đánh giá" → G7, đăng nhập xong quay lại trang này.
- 1b. `my_review` khác null → form mở sẵn ở chế độ sửa (**U3**): điền sẵn sao và nội dung cũ; bấm "Cập nhật" → `PUT /api/places/:id/reviews/me` → `200`, review trong danh sách được cập nhật, hiện "(đã chỉnh sửa)".
- 3a. Chưa chọn sao → báo "Vui lòng chọn số sao", không gửi.
- 3b. Nội dung quá 1000 ký tự → bộ đếm ký tự báo đỏ, không gửi.
- 5a. Token hết hạn → `401` → chuyển sang đăng nhập.
- 5b. Đã có review (gửi từ thiết bị khác) → `409 REVIEW_EXISTS` → client tải lại, chuyển sang chế độ sửa.
- 5c. Gửi quá 10 lần / 10 phút → `429`.
- 5d. Địa điểm vừa bị xoá hoặc tỉnh bị tắt → `404` → báo "Địa điểm không còn tồn tại".

---

### UC U6 — Đánh dấu tỉnh đã đến

| Mục | Nội dung |
|---|---|
| Tác nhân | User |
| Mô tả | User đánh dấu (hoặc bỏ đánh dấu) một tỉnh đã từng đến để xây dựng Travel Map cá nhân |
| Tiền điều kiện | Đã đăng nhập; tỉnh đang active |
| Hậu điều kiện | Trạng thái tỉnh đổi trên trang tỉnh và Travel Map (web và mobile); bộ đếm "Đã đến X/63" cập nhật |
| Điểm bắt đầu | Nút "Đã đến" ở trang tỉnh; hoặc bấm vào tỉnh trên Travel Map (web) / chạm ô tỉnh (mobile) |

**Luồng chính**
1. User mở trang tỉnh (G2). Client gọi `GET /api/provinces/:code`, nhận `is_visited`.
2. Nút hiện "Đánh dấu đã đến" (chưa đến) hoặc "✓ Đã đến" (đã đến).
3. User bấm nút.
4. Client gọi `PUT /api/me/visited/:code` (đánh dấu) hoặc `DELETE` (bỏ đánh dấu).
5. Hệ thống lưu / xoá bản ghi trong `visited_provinces`, trả `is_visited`, `visited_count`, `total`.
6. Client đổi trạng thái nút và hiện "Đã đến X/63".

**Luồng thay thế / ngoại lệ**
- 3a. Guest → nút dẫn tới đăng nhập (G7).
- 3b. Trên Travel Map (U7): bấm tỉnh active → bật/tắt như bước 4–6; tỉnh tô màu ngay. Tỉnh chưa active → chỉ hiện tooltip "Chưa mở", không gửi API.
- 5a. Tỉnh vừa bị admin tắt → `400 PROVINCE_INACTIVE` → báo "Tỉnh này tạm thời chưa mở".
- 5b. Mất mạng → trả nút về trạng thái cũ, báo lỗi.

**Ghi chú:** tỉnh bị tắt active *sau khi* user đã đánh dấu thì bản ghi vẫn giữ và vẫn tính vào X.

---

### UC A4 — Xoá địa điểm

| Mục | Nội dung |
|---|---|
| Tác nhân | Admin |
| Mô tả | Admin xoá vĩnh viễn một địa điểm khỏi hệ thống |
| Tiền điều kiện | Đăng nhập với role `admin`; địa điểm tồn tại |
| Hậu điều kiện | Địa điểm, toàn bộ review, yêu thích, bộ ảnh bị xoá khỏi DB; file ảnh bị xoá khỏi `uploads/`; web và mobile không còn thấy địa điểm |

**Luồng chính**
1. Admin mở trang Quản lý địa điểm (`GET /api/admin/places`).
2. Admin bấm "Xoá" ở dòng địa điểm cần xoá.
3. Hệ thống hiện hộp xác nhận (tự làm bằng HTML, không dùng `confirm()` của trình duyệt): "Xoá *[tên]*? Toàn bộ X review, Y lượt yêu thích và ảnh sẽ bị xoá vĩnh viễn."
4. Admin bấm "Xoá vĩnh viễn".
5. Client gọi `DELETE /api/admin/places/:id`.
6. Hệ thống lấy danh sách file ảnh (cover + place_images), xoá bản ghi địa điểm (DB tự cascade review, favorites, place_images), rồi xoá các file ảnh trên đĩa.
7. Trả `200 { deleted_id }`; client bỏ dòng khỏi bảng, hiện "Đã xoá".

**Luồng thay thế / ngoại lệ**
- 4a. Admin bấm "Huỷ" → đóng hộp xác nhận, không làm gì.
- 5a. Token hết hạn → `401` → về trang đăng nhập.
- 5b. Tài khoản không phải admin → `403`.
- 6a. Địa điểm đã bị xoá trước đó → `404` → tải lại bảng.
- 6b. Xoá file ảnh lỗi (file không còn) → bỏ qua, ghi log, vẫn trả thành công.

---

### UC G8 / U9 — Gửi liên hệ

| Mục | Nội dung |
|---|---|
| Tác nhân | Guest, User |
| Mô tả | Người dùng gửi ý kiến / câu hỏi tới nhóm quản trị |
| Tiền điều kiện | Không |
| Hậu điều kiện | Phản hồi được lưu với `is_read = 0`; Admin thấy ở mục Phản hồi (A7) và số "chưa đọc" trên Dashboard |

**Luồng chính**
1. Người dùng mở trang Liên hệ (menu header hoặc nút cuối phần Giới thiệu) / màn Liên hệ trên mobile.
2. Hệ thống hiển thị thông tin liên hệ (email, SĐT, địa chỉ, giờ hỗ trợ) và form: họ tên, email, nội dung.
3. Người dùng nhập và bấm "Gửi".
4. Client gọi `POST /api/contacts`.
5. Hệ thống validate, lưu (kèm `user_id` nếu có token), trả `201`.
6. Client xoá nội dung form, hiện "Cảm ơn bạn, chúng tôi đã nhận được ý kiến".

**Luồng thay thế / ngoại lệ**
- 2a. **U9** — User đã đăng nhập: họ tên và email được điền sẵn từ `GET /api/auth/me` (vẫn sửa được).
- 3a. Thiếu trường, email sai, nội dung < 10 hoặc > 2000 ký tự → báo lỗi dưới ô nhập.
- 5a. Gửi quá 3 lần / 10 phút → `429` → "Bạn gửi quá nhanh, vui lòng thử lại sau".

---

### UC S1 — Popup quảng cáo

| Mục | Nội dung |
|---|---|
| Tác nhân | Hệ thống (người xem: Guest / User trên trang chủ web) |
| Mô tả | Sau 60 giây ở trang chủ, hiện popup quảng cáo một nội dung định trước |
| Tiền điều kiện | Đang ở trang chủ; trình duyệt **chưa có** cookie `ts_popup_closed` |
| Hậu điều kiện | Nếu người dùng đóng popup: cookie `ts_popup_closed=1` được set (30 ngày), các lần mở sau không hiện nữa |

**Luồng chính**
1. Trang chủ tải xong, JS kiểm tra cookie `ts_popup_closed`.
2. Chưa có cookie → đặt hẹn giờ 60 giây.
3. Hết 60 giây (người dùng vẫn ở trang chủ) → hiện popup: ảnh, tiêu đề, mô tả ngắn, nút "Xem ngay" và nút đóng ✕.
4. Người dùng bấm ✕ (hoặc bấm ra ngoài popup).
5. JS set cookie `ts_popup_closed=1; max-age=2592000; path=/` và ẩn popup.

**Luồng thay thế / ngoại lệ**
- 1a. Đã có cookie → không hẹn giờ, không hiện popup.
- 2a. Rời trang chủ trước 60 giây → hẹn giờ bị huỷ cùng trang.
- 4a. Bấm "Xem ngay" → mở trang đích của quảng cáo; popup đóng **nhưng không set cookie** (lần sau vẫn hiện, vì người dùng chưa chủ động đóng).
- Demo: có nút nhỏ "Xoá cookie popup" ở footer (hoặc gõ `?resetPopup=1` trên URL) để xoá cookie và trình diễn lại.
