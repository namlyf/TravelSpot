# TravelSpot — Tài liệu API

Bản chốt 11/11/2026. Backend Node.js + Express, dùng chung cho web và mobile.
Database: xem `docs/diagrams/travelspot.dbml`.

---

## 1. Quy ước chung

### Base URL

| Môi trường | Base URL |
|---|---|
| Web (cùng origin) | `/api` |
| Mobile (chạy thật) | `http://<IP-LAN-máy-chạy-backend>:3000/api` |

Mọi endpoint đều có tiền tố **`/api`** để không trùng với các trang web tĩnh mà Express phục vụ
(ví dụ trang `web/provinces/VNHN.html` và API `/api/provinces/VNHN`).

### Xác thực (JWT)

- Đăng nhập / đăng ký thành công → server trả `token` trong body **và** set cookie `token` (httpOnly, SameSite=Lax, 7 ngày).
- **Web:** trình duyệt tự gửi cookie, không cần làm gì thêm (`fetch` cùng origin).
- **Mobile:** lưu `token` bằng expo-secure-store, gửi header `Authorization: Bearer <token>`.
- Payload JWT: `{ id, role }`, hết hạn sau 7 ngày.
- Middleware đọc token theo thứ tự: header `Authorization` → cookie `token`.

| Ký hiệu quyền | Nghĩa |
|---|---|
| Public | Không cần token |
| Public* | Không cần token; nếu có token hợp lệ thì trả thêm dữ liệu cá nhân (`optionalAuth`) |
| User | Cần token (role `user` hoặc `admin`) |
| Admin | Cần token role `admin` |

> Quy tắc nghiệp vụ: Admin không viết review, không yêu thích, không đánh dấu tỉnh (giao diện admin không có các nút này).

### Định dạng response

Thành công:
```json
{ "data": { ... } }
```

Danh sách có phân trang:
```json
{
  "data": {
    "items": [ ... ],
    "page": 1,
    "limit": 12,
    "total": 57,
    "total_pages": 5
  }
}
```

Lỗi:
```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Email không hợp lệ", "fields": { "email": "Email không hợp lệ" } } }
```
`fields` chỉ có khi lỗi validate.

### Mã trạng thái và mã lỗi

| HTTP | `error.code` | Khi nào |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Thiếu / sai dữ liệu gửi lên |
| 400 | `PROVINCE_INACTIVE` | Thêm địa điểm hoặc đánh dấu "đã đến" với tỉnh chưa active |
| 401 | `UNAUTHORIZED` | Chưa đăng nhập, token sai hoặc hết hạn |
| 401 | `INVALID_CREDENTIALS` | Sai email hoặc mật khẩu |
| 403 | `FORBIDDEN` | Đã đăng nhập nhưng không đủ quyền |
| 404 | `NOT_FOUND` | Không tìm thấy (kể cả tỉnh chưa active / địa điểm thuộc tỉnh chưa active với API public) |
| 409 | `EMAIL_EXISTS` | Đăng ký trùng email |
| 409 | `REVIEW_EXISTS` | User đã review địa điểm này (dùng PUT để sửa) |
| 413 | `FILE_TOO_LARGE` | Ảnh > 2 MB |
| 415 | `UNSUPPORTED_FILE` | Ảnh không phải JPG / PNG / WebP |
| 429 | `TOO_MANY_REQUESTS` | Vượt rate limit |
| 500 | `INTERNAL_ERROR` | Lỗi server |

Client xử lý chung: **401 → chuyển sang màn đăng nhập (xoá token trên mobile)**, 403 → báo không có quyền.

### Phân trang

Query `page` (mặc định 1) và `limit` (mặc định 12, tối đa 50).

### Ảnh

DB lưu đường dẫn tương đối (`places/a1b2c3.jpg`); API luôn trả **URL đầy đủ**
ghép từ `PUBLIC_BASE_URL` trong `.env`, ví dụ `http://192.168.1.10:3000/uploads/places/a1b2c3.jpg`.
Không có ảnh → `null` (client tự hiện ảnh mặc định).

### Thời gian

Chuỗi ISO 8601 UTC, ví dụ `"2026-11-11T03:15:00.000Z"`. Client tự đổi sang giờ Việt Nam.

### Rate limit

| Endpoint | Giới hạn (theo IP) |
|---|---|
| `POST /api/auth/login` | 5 lần / 15 phút |
| `POST /api/auth/register` | 5 lần / giờ |
| `POST /api/places/:id/reviews`, `PUT .../reviews/me` | 10 lần / 10 phút |
| `POST /api/contacts` | 3 lần / 10 phút |

---

## 2. Các kiểu dữ liệu trả về

### User
```json
{ "id": 2, "name": "Nguyễn Văn A", "email": "a@example.com", "role": "user", "created_at": "2026-11-11T03:15:00.000Z" }
```
Không bao giờ trả `password_hash`.

### Province
```json
{
  "id": 24,
  "code": "VNHN",
  "name": "Hà Nội",
  "is_active": true,
  "cover_image": "http://localhost:3000/uploads/provinces/vnhn.jpg",
  "place_count": 14
}
```

### PlaceCard (dùng trong danh sách)
```json
{
  "id": 12,
  "name": "Phở Thìn Lò Đúc",
  "category": "EAT",
  "address": "13 Lò Đúc, Hai Bà Trưng, Hà Nội",
  "cover_image": "http://localhost:3000/uploads/places/9f2c1a.jpg",
  "province": { "code": "VNHN", "name": "Hà Nội" },
  "avg_rating": 4.5,
  "review_count": 8,
  "is_favorite": false
}
```
- `category`: `EAT` (Ăn uống) · `VISIT` (Du lịch) · `STAY` (Chỗ ở).
- `avg_rating`: làm tròn 1 chữ số, `null` khi chưa có review.
- `is_favorite`: chỉ có khi gửi kèm token.

### PlaceDetail
PlaceCard + các trường:
```json
{
  "description": "Quán phở bò tái lăn nổi tiếng...",
  "images": [
    { "id": 31, "url": "http://localhost:3000/uploads/places/9f2c1a-2.jpg", "sort_order": 0 }
  ],
  "created_at": "2026-11-11T03:15:00.000Z",
  "my_review": null
}
```
`my_review`: review của chính user đang đăng nhập (kiểu Review) hoặc `null`; chỉ có khi gửi token.

### Review
```json
{
  "id": 5,
  "rating": 5,
  "content": "Nước dùng đậm, thịt mềm.",
  "created_at": "2026-11-11T03:15:00.000Z",
  "updated_at": null,
  "user": { "id": 2, "name": "Nguyễn Văn A" }
}
```
Danh sách review công khai **không trả email** người viết.

---

## 3. Auth

### `POST /api/auth/register` — Public
Body:
```json
{ "name": "Nguyễn Văn A", "email": "a@example.com", "password": "matkhau123" }
```
Validate: `name` 2–50 ký tự · `email` đúng định dạng, ≤ 100 ký tự · `password` 6–72 ký tự.

`201` — đăng nhập luôn sau khi đăng ký, set cookie `token`:
```json
{ "data": { "user": { "...User" }, "token": "eyJhbGciOi..." } }
```
Lỗi: `400 VALIDATION_ERROR`, `409 EMAIL_EXISTS`, `429`.

### `POST /api/auth/login` — Public
Body: `{ "email": "a@example.com", "password": "matkhau123" }`

`200` — set cookie `token`:
```json
{ "data": { "user": { "...User" }, "token": "eyJhbGciOi..." } }
```
Lỗi: `400`, `401 INVALID_CREDENTIALS` (không nói rõ sai email hay sai mật khẩu), `429`.

Web: sau khi đăng nhập, `role = admin` → chuyển tới `/admin/`, ngược lại về trang trước đó.

### `POST /api/auth/logout` — User
Xoá cookie `token`. Mobile chỉ cần xoá token trong secure-store (có thể không gọi API).

`200`: `{ "data": { "ok": true } }`

### `GET /api/auth/me` — User
`200`: `{ "data": { "user": { "...User" } } }` · Lỗi: `401`.

Dùng khi mở web/app để biết đang đăng nhập hay không.

---

## 4. Tỉnh

### `GET /api/provinces` — Public*
Trả đủ **63 tỉnh** (cả tỉnh chưa active, để tô màu bản đồ), sắp theo tên. Không phân trang.

Query: `active=1` → chỉ tỉnh active (dùng cho lưới tỉnh trên mobile, dropdown của admin).

`200`:
```json
{ "data": { "items": [ { "...Province", "is_visited": true } ], "total": 63, "active_count": 5 } }
```
`is_visited` chỉ có khi gửi token.

### `GET /api/provinces/:code` — Public*
Ví dụ `/api/provinces/VNHN`.

`200`:
```json
{
  "data": {
    "...Province": "",
    "content_url": "/provinces/VNHN.html",
    "is_visited": false,
    "category_counts": { "EAT": 5, "VISIT": 6, "STAY": 3 }
  }
}
```
- `content_url`: đường dẫn bài giới thiệu HTML tĩnh; web `fetch(content_url)` rồi chèn vào trang. Mobile bỏ qua.
- Tỉnh chưa active → `404 NOT_FOUND`.

### `PATCH /api/admin/provinces/:id` — Admin
Body: `{ "is_active": true }`

`200`: `{ "data": { "...Province" } }` · Lỗi: `400`, `401`, `403`, `404`.

Tắt active: địa điểm của tỉnh vẫn giữ trong DB nhưng ẩn khỏi mọi API public; bản ghi "đã đến" vẫn giữ.

---

## 5. Địa điểm

### `GET /api/places` — Public*
Chỉ trả địa điểm thuộc **tỉnh active**.

| Query | Ví dụ | Ghi chú |
|---|---|---|
| `province` | `VNHN` | Mã tỉnh |
| `category` | `EAT` | `EAT` / `VISIT` / `STAY` |
| `q` | `phở` | Tìm theo tên, không phân biệt hoa thường |
| `sort` | `rating` | `rating` (mặc định, điểm cao trước) · `newest` · `name` |
| `page`, `limit` | `1`, `12` | |

`200`: danh sách phân trang các **PlaceCard**. Không có kết quả → `items: []` (không phải lỗi).

### `GET /api/places/:id` — Public*
`200`: `{ "data": { "...PlaceDetail" } }` · Lỗi: `404` (không có hoặc thuộc tỉnh chưa active).

### `GET /api/admin/places` — Admin
Giống `GET /api/places` nhưng **gồm cả tỉnh chưa active**, mỗi item có thêm `province.is_active`.

### `POST /api/admin/places` — Admin
`Content-Type: multipart/form-data`

| Trường | Bắt buộc | Ghi chú |
|---|---|---|
| `province_id` | ✔ | Tỉnh phải active, nếu không → `400 PROVINCE_INACTIVE` |
| `category` | ✔ | `EAT` / `VISIT` / `STAY` |
| `name` | ✔ | 2–150 ký tự |
| `address` | ✔ | ≤ 255 ký tự |
| `description` | | ≤ 5000 ký tự |
| `cover` | | 1 file ảnh bìa |
| `images` | | Tối đa 10 file (bộ ảnh trang chi tiết) |

Ảnh: JPG / PNG / WebP, mỗi file ≤ 2 MB. Server tự đặt tên file ngẫu nhiên.

`201`: `{ "data": { "...PlaceDetail" } }` · Lỗi: `400`, `401`, `403`, `413`, `415`.

### `PUT /api/admin/places/:id` — Admin
`multipart/form-data`, các trường như POST, **gửi trường nào sửa trường đó**.
Gửi `cover` mới → thay ảnh bìa cũ (xoá file cũ trên đĩa). Bộ ảnh sửa bằng 2 API ảnh bên dưới.

`200`: `{ "data": { "...PlaceDetail" } }` · Lỗi: `400`, `401`, `403`, `404`, `413`, `415`.

### `DELETE /api/admin/places/:id` — Admin
Xoá địa điểm + review, yêu thích, bộ ảnh (cascade trong DB) + **xoá file ảnh trên đĩa**.
Giao diện admin phải hỏi xác nhận trước khi gọi.

`200`: `{ "data": { "deleted_id": 12 } }` · Lỗi: `401`, `403`, `404`.

### `POST /api/admin/places/:id/images` — Admin
`multipart/form-data`, trường `images` (tối đa 10 file / lần). Ảnh mới thêm vào cuối bộ ảnh.

`201`: `{ "data": { "images": [ { "id": 40, "url": "...", "sort_order": 3 } ] } }`

### `DELETE /api/admin/places/:id/images/:imageId` — Admin
Xoá 1 ảnh (cả file trên đĩa). `200`: `{ "data": { "deleted_id": 40 } }` · Lỗi: `404`.

---

## 6. Review

### `GET /api/places/:id/reviews` — Public
Query: `page`, `limit`. Sắp mới nhất trước.

`200`: danh sách phân trang các **Review**, kèm thống kê:
```json
{
  "data": {
    "items": [ { "...Review" } ],
    "page": 1, "limit": 12, "total": 8, "total_pages": 1,
    "avg_rating": 4.5,
    "rating_counts": { "1": 0, "2": 0, "3": 1, "4": 2, "5": 5 }
  }
}
```

### `POST /api/places/:id/reviews` — User
Body:
```json
{ "rating": 5, "content": "Nước dùng đậm, thịt mềm." }
```
- `rating`: số nguyên 1–5, **bắt buộc**.
- `content`: không bắt buộc, ≤ 1000 ký tự. Server lưu nguyên văn; client **escape khi hiển thị** (dùng `textContent`, không dùng `innerHTML`).

Form hiển thị tên + email của tài khoản (chỉ đọc) — lấy từ `/api/auth/me`, không gửi lên.

`201`: `{ "data": { "...Review" } }`

Lỗi: `400`, `401` (Guest), `404`, `409 REVIEW_EXISTS`, `429`.

### `PUT /api/places/:id/reviews/me` — User
Sửa review của chính mình. Body như POST. Server cập nhật `updated_at`.

`200`: `{ "data": { "...Review" } }` · Lỗi: `400`, `401`, `404` (chưa có review để sửa), `429`.

> User không tự xoá review; chỉ Admin xoá.

### `GET /api/admin/reviews` — Admin
Query: `place_id`, `q` (tìm trong nội dung / tên người viết), `page`, `limit`. Mới nhất trước.

Mỗi item = Review + `user.email` + `place: { id, name, province_code }`.

### `DELETE /api/admin/reviews/:id` — Admin
`200`: `{ "data": { "deleted_id": 5 } }` · Lỗi: `401`, `403`, `404`.

---

## 7. Yêu thích

### `GET /api/me/favorites` — User
Query: `page`, `limit`. Danh sách phân trang các **PlaceCard** (`is_favorite` luôn `true`),
mới lưu trước. Địa điểm thuộc tỉnh bị tắt active được ẩn.

### `PUT /api/me/favorites/:placeId` — User
Thêm vào yêu thích. Gọi lại lần nữa không lỗi (idempotent).

`200`: `{ "data": { "place_id": 12, "is_favorite": true } }` · Lỗi: `401`, `404`.

### `DELETE /api/me/favorites/:placeId` — User
`200`: `{ "data": { "place_id": 12, "is_favorite": false } }` · Lỗi: `401`.

---

## 8. Travel Map (tỉnh đã đến)

### `GET /api/me/visited` — User
`200`:
```json
{
  "data": {
    "items": [ { "province_id": 24, "code": "VNHN", "name": "Hà Nội", "created_at": "2026-11-11T03:15:00.000Z" } ],
    "visited_count": 3,
    "total": 63
  }
}
```
`total` = số dòng bảng `provinces` (không hard-code). Tỉnh bị tắt active sau khi đánh dấu vẫn được tính.

### `PUT /api/me/visited/:code` — User
Ví dụ `/api/me/visited/VNHN`. Idempotent.

`200`: `{ "data": { "code": "VNHN", "is_visited": true, "visited_count": 4, "total": 63 } }`

Lỗi: `400 PROVINCE_INACTIVE`, `401`, `404`.

### `DELETE /api/me/visited/:code` — User
`200`: `{ "data": { "code": "VNHN", "is_visited": false, "visited_count": 3, "total": 63 } }`

> Dùng mã tỉnh (`code`) thay vì `id` vì cả bản đồ SVG lẫn URL trang tỉnh đều dùng mã.

---

## 9. Liên hệ

### `POST /api/contacts` — Public*
Body:
```json
{ "name": "Trần Thị B", "email": "b@example.com", "message": "Mình muốn góp ý thêm địa điểm..." }
```
- `name` 2–50 ký tự · `email` hợp lệ · `message` 10–2000 ký tự.
- Có token → server lưu kèm `user_id`. Web/mobile điền sẵn `name`, `email` từ tài khoản (vẫn gửi trong body).

`201`: `{ "data": { "id": 7, "created_at": "2026-11-11T03:15:00.000Z" } }` · Lỗi: `400`, `429`.

### `GET /api/admin/contacts` — Admin
Query: `unread=1` (chỉ chưa đọc), `page`, `limit`. Mới nhất trước.

Item:
```json
{ "id": 7, "name": "Trần Thị B", "email": "b@example.com", "message": "...", "is_read": false, "user_id": null, "created_at": "..." }
```
Kèm `"unread_count": 2` trong `data`.

### `PATCH /api/admin/contacts/:id/read` — Admin
Body: `{ "is_read": true }` (gửi `false` để đánh dấu chưa đọc lại).

`200`: `{ "data": { "id": 7, "is_read": true } }` · Lỗi: `404`.

---

## 10. Thống kê và lượt truy cập

### Đếm lượt truy cập (không phải API)
Middleware chạy khi Express trả **trang HTML** của web (không đếm request `/api`, CSS, JS, ảnh):
- Nếu chưa có cookie `ts_visit` hoặc giá trị khác ngày hôm nay (giờ Việt Nam) → tăng `daily_views.count` của ngày hôm nay và set cookie `ts_visit=YYYY-MM-DD` hết hạn cuối ngày.
- Kết quả: 1 lượt / trình duyệt / ngày; F5 nhiều lần không tăng.

### `POST /api/visits` — Public (mobile)
App gọi 1 lần khi mở; server dùng cùng quy tắc 1 lượt/ngày theo header `X-Device-Id`
(app tự sinh và lưu UUID). `200`: `{ "data": { "counted": true } }`

### `GET /api/admin/stats` — Admin
Query: `days` (mặc định 30, tối đa 90) — số ngày cho biểu đồ.

`200`:
```json
{
  "data": {
    "total_views": 1520,
    "today_views": 34,
    "users": 12,
    "places": 63,
    "reviews": 41,
    "active_provinces": 5,
    "total_provinces": 63,
    "unread_contacts": 2,
    "top_places": [
      { "id": 12, "name": "Phở Thìn Lò Đúc", "province_code": "VNHN", "avg_rating": 4.8, "review_count": 6 }
    ],
    "views_by_day": [ { "date": "2026-11-10", "count": 40 }, { "date": "2026-11-11", "count": 34 } ]
  }
}
```
- `top_places`: 5 địa điểm điểm cao nhất, chỉ tính địa điểm có ≥ 1 review.
- `views_by_day`: đủ `days` ngày, ngày không có lượt → `count: 0` (để vẽ biểu đồ liền mạch).

---

## 11. Bảng tổng hợp

| # | Method | Endpoint | Quyền |
|---|---|---|---|
| 1 | POST | `/api/auth/register` | Public |
| 2 | POST | `/api/auth/login` | Public |
| 3 | POST | `/api/auth/logout` | User |
| 4 | GET | `/api/auth/me` | User |
| 5 | GET | `/api/provinces` | Public* |
| 6 | GET | `/api/provinces/:code` | Public* |
| 7 | PATCH | `/api/admin/provinces/:id` | Admin |
| 8 | GET | `/api/places` | Public* |
| 9 | GET | `/api/places/:id` | Public* |
| 10 | GET | `/api/admin/places` | Admin |
| 11 | POST | `/api/admin/places` | Admin |
| 12 | PUT | `/api/admin/places/:id` | Admin |
| 13 | DELETE | `/api/admin/places/:id` | Admin |
| 14 | POST | `/api/admin/places/:id/images` | Admin |
| 15 | DELETE | `/api/admin/places/:id/images/:imageId` | Admin |
| 16 | GET | `/api/places/:id/reviews` | Public |
| 17 | POST | `/api/places/:id/reviews` | User |
| 18 | PUT | `/api/places/:id/reviews/me` | User |
| 19 | GET | `/api/admin/reviews` | Admin |
| 20 | DELETE | `/api/admin/reviews/:id` | Admin |
| 21 | GET | `/api/me/favorites` | User |
| 22 | PUT | `/api/me/favorites/:placeId` | User |
| 23 | DELETE | `/api/me/favorites/:placeId` | User |
| 24 | GET | `/api/me/visited` | User |
| 25 | PUT | `/api/me/visited/:code` | User |
| 26 | DELETE | `/api/me/visited/:code` | User |
| 27 | POST | `/api/contacts` | Public* |
| 28 | GET | `/api/admin/contacts` | Admin |
| 29 | PATCH | `/api/admin/contacts/:id/read` | Admin |
| 30 | POST | `/api/visits` | Public |
| 31 | GET | `/api/admin/stats` | Admin |

## 12. Checklist kiểm thử (Postman)

- [ ] Không token gọi API User/Admin → `401`; token user gọi API Admin → `403`.
- [ ] Guest `POST /api/places/:id/reviews` → `401`; review lần 2 → `409`; `PUT .../reviews/me` sửa được.
- [ ] Token qua cookie (web) và qua `Authorization: Bearer` (Postman/mobile) đều chạy.
- [ ] Token hết hạn / sửa 1 ký tự → `401`.
- [ ] Không response nào chứa `password_hash`.
- [ ] `GET /api/places/:id` của tỉnh chưa active → `404`; `PUT /api/me/visited/<tỉnh chưa active>` → `400`.
- [ ] Xoá địa điểm → review, yêu thích, ảnh biến mất; file trong `uploads/` bị xoá.
- [ ] Upload file > 2 MB → `413`; file `.gif`/`.pdf` → `415`.
- [ ] Gửi review chứa `<script>alert(1)</script>` → hiển thị như chữ thường trên web.
- [ ] Đăng nhập sai 6 lần liên tiếp → `429`.
- [ ] F5 trang chủ nhiều lần → `today_views` chỉ tăng 1.
