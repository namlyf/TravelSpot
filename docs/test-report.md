# Biên bản kiểm thử — GĐ7 (10/12/2026)

Kiểm thử trên **bản sao** của dự án (DB riêng `data/test.db`, `npm run seed` với nội dung địa điểm và bài giới thiệu tỉnh đã hoàn thiện),
không đụng vào dữ liệu trên máy làm việc. Backend Node 22, `better-sqlite3` 13.2.

| Nhóm kiểm thử | Công cụ | Kết quả |
|---|---|---|
| Ràng buộc DB (`npm run db:check`) | script có sẵn | **24/24** |
| 25 API theo `docs/api.md` | Postman collection (newman), 50 request | **55/55** test |
| Test chéo web ↔ app, phân quyền, JWT, bảo mật, upload, đếm lượt truy cập, rate limit | script Node gọi API thật (web = cookie, app = Bearer) | **69/69** |
| Giao diện web: 13 trang × 3 khung hình, admin, ngưỡng responsive, popup, XSS khi hiển thị | trình duyệt Chromium tự động (Playwright) | **136/136** |
| App mobile: kiểm tra kiểu TypeScript | `tsc --noEmit` | **0 lỗi** |
| App mobile chạy trên máy thật (Expo Go) | nhóm tự chạy | Ổn (nhóm xác nhận 10/12) |

## 1. Test chéo web ↔ mobile

Cùng một tài khoản đăng nhập 2 nơi: "web" gửi cookie `token`, "app" gửi `Authorization: Bearer`.

| Kịch bản | Kết quả |
|---|---|
| App viết review → Guest trên web thấy ngay; web (cùng tài khoản) thấy `my_review`; số review +1 | ✔ |
| Web gửi review lần 2 cùng địa điểm → 409; web sửa → app thấy bản sửa + `updated_at` | ✔ |
| Guest gửi review → 401; danh sách review công khai không có email | ✔ |
| Web đánh dấu VNHN → app thấy; app đánh dấu tỉnh chưa mở VNSG → 200, web thấy; app bỏ đánh dấu → web hết | ✔ |
| App gửi liên hệ → admin thấy kèm `user_id`; Guest gửi → `user_id = null`; đánh dấu đã đọc → Dashboard giảm 1 | ✔ |
| Admin thêm / sửa địa điểm → app thấy tên, loại mới; bỏ trống mô tả → `null` | ✔ |
| Admin xoá review → app: `my_review = null`, điểm TB `null` | ✔ |
| Admin tắt Hà Nội → app: danh sách rỗng, chi tiết tỉnh / địa điểm 404, không review được; tỉnh đã đến vẫn tính vào X; admin vẫn thấy địa điểm; không thêm được địa điểm vào tỉnh tắt (`PROVINCE_INACTIVE`); bật lại → hiện lại | ✔ |
| Admin xoá địa điểm → app 404 | ✔ |

## 2. Upload ảnh

| Kịch bản | Kết quả |
|---|---|
| File không phải ảnh → 415; ảnh > 2 MB → 413 | ✔ |
| JPG hợp lệ → 201, URL ảnh mở được; xoá địa điểm → file ảnh bị xoá khỏi đĩa | ✔ |
| Dữ liệu form sai → 400 kèm lỗi từng ô, ảnh vừa upload bị xoá | ✔ |

## 3. Phân quyền & JWT

| Kịch bản | Kết quả |
|---|---|
| Token hết hạn / sai chữ ký / chuỗi rác / header `Bearer` rỗng / cookie hết hạn → 401 | ✔ |
| Token của user không còn tồn tại → 401 | ✔ |
| Token tự ghi `role: admin` nhưng trong DB là user → 403 (quyền luôn đọc từ DB) | ✔ |
| User gọi cả 10 API admin → đều 403; Guest → đều 401; dữ liệu không bị đổi | ✔ |
| Có cả cookie admin và Bearer user → dùng Bearer (đúng thiết kế) | ✔ |
| Cookie `token` có `HttpOnly` + `SameSite=Lax`; đăng xuất → server xoá cookie | ✔ |
| Web: user thường mở `/admin/...` → "Bạn không có quyền truy cập"; Guest → chuyển đăng nhập kèm `?next=` | ✔ |

## 4. Bảo mật

| Kịch bản | Kết quả |
|---|---|
| Review chứa `<script>` và `<img onerror>` → lưu nguyên văn; trên trang chi tiết hiện ra dưới dạng chữ, **không chạy** (kiểm tra ở 390/1024/1440px và trang admin Đánh giá) | ✔ |
| Chuỗi SQL injection ở `q`, `province`, mã tỉnh, id → không lỗi 500, không trả thêm dữ liệu. Rà code: mọi câu SQL dùng tham số `?`, không ghép dữ liệu người dùng | ✔ |
| Quét toàn bộ 91 response của bộ test: không có `password_hash` hay chuỗi bcrypt | ✔ |
| JSON hỏng → 400; API không tồn tại → 404 dạng JSON; `category` sai → 400 | ✔ |
| Đăng nhập sai quá 5 lần / 15 phút → 429; gửi liên hệ quá 3 lần / 10 phút → 429 | ✔ |

## 5. Giao diện web

- **13 trang người dùng** (trang chủ, 3 trang tỉnh, tỉnh chưa mở, 2 trang địa điểm, địa điểm không tồn tại, liên hệ, đăng nhập, đăng ký, Travel Map)
  ở **390 / 1024 / 1440px**, vai Guest và User: không tràn ngang, không ảnh vỡ, không lỗi JavaScript.
- **Ngưỡng responsive** đúng 800px và 1200px: nút ☰ chỉ hiện dưới 800px; lưới địa điểm 1 cột (< 800) → 2 cột (800–1199) → 4 cột (≥ 1200).
- **Admin** 7 trang ở 1440px và 1200px: không lỗi.
- **Popup** (giả lập đồng hồ): 59 giây chưa hiện, 61 giây hiện; bấm ✕ → cookie `ts_popup_closed`, mở lại trang chủ không hiện nữa; `/?demo=1` hiện sau 5 giây.
- **Đếm lượt truy cập**: lần đầu mở trang +1 và có cookie `ts_visit`; F5 / mở trang khác cùng ngày không tăng; CSS, JS, ảnh, `provinces/*.html`, `/api` không đếm; trình duyệt khác +1.

## 6. Đối chiếu đề bài (`docs/Yeu cau.pdf`)

| Yêu cầu | Đáp ứng ở đâu | |
|---|---|---|
| Lưu trữ bằng database | SQLite, 7 bảng | ✔ |
| Đăng nhập / đăng xuất, phân biệt admin / user | JWT; dùng **email** làm tên đăng nhập (ghi rõ trong báo cáo) | ✔ |
| Trang nội dung theo mã | `province.html?code=`, `place.html?id=` | ✔ |
| Form bình luận + đánh giá: tên, email, nội dung, điểm | Trang địa điểm: tên + email tài khoản (chỉ đọc), 1–5 sao, nội dung | ✔ |
| Bình luận hiển thị công khai | Guest xem được danh sách review | ✔ |
| Popup quảng cáo sau 1 phút ở trang chủ, đóng → cookie, không hiện lại | `js/popup.js` | ✔ |
| Trang giới thiệu + thông tin liên hệ + form ý kiến | Giới thiệu ở trang chủ, `contact.html` | ✔ |
| Admin: số view của **toàn bộ** website | Dashboard ô "Tổng lượt truy cập" (**sửa 10/12**, xem mục 7) | ✔ |
| Admin: cập nhật thông tin trang nội dung | Thêm / sửa / xoá địa điểm, bật / tắt tỉnh | ✔ |
| Admin: danh sách + xoá bình luận | Trang Đánh giá | ✔ |
| Responsive 3 ngưỡng 800px, 1200px | Mục 5 | ✔ |
| Không dùng thư viện dựng sẵn | Web HTML/CSS/JS thuần; thư viện hạ tầng đã được GV cho phép (10/11) | ✔ |
| App: giao tiếp với website bằng API | Cùng backend, Bearer token | ✔ |
| App: màn chính, đăng nhập, hiển thị nội dung, bình luận / đánh giá, ý kiến và liên hệ | Khám phá, Đăng nhập / Đăng ký, Tỉnh, Địa điểm (+ review), Liên hệ | ✔ |

## 7. Lỗi phát hiện và đã sửa

| # | Lỗi | Sửa |
|---|---|---|
| 1 | Dashboard (rút gọn 01/12) chỉ có "lượt truy cập **hôm nay**", thiếu số view **toàn bộ** website mà đề yêu cầu | Thêm ô "Tổng lượt truy cập" (`total_views`, API sẵn có) — `admin/index.html`, `dashboard.js`, `admin.css` (6 cột); sửa `frontend-guide.md` A1 |
| 2 | `npm run db:check` báo lỗi khi DB đã dùng thử (số review khác seed) | Các kiểm tra "dữ liệu seed" chuyển thành cảnh báo ⚠, ràng buộc vẫn là lỗi |
| 3 | App mobile tên `mobile` | Đổi `TravelSpot` (`app.json`), `travelspot-mobile` (`package.json`) |

Ghi nhận, không sửa (đồ án quy mô nhỏ, đã có trong mục 8 "Nâng cấp sau" hoặc chỉ admin dùng):
- Upload chỉ kiểm tra loại file theo thông tin trình duyệt gửi (MIME), không đọc nội dung file — chỉ admin upload được.
- Trang không tồn tại (vd `/abc`) vẫn tính 1 lượt truy cập.
- Rate limit lưu trong bộ nhớ, tính theo IP — khởi động lại server là đếm lại (xem README "Trước khi demo").

## 8. Chạy lại

```bash
cd backend
npm run seed && npm run db:check      # 24/24
npm run dev
# Postman → Import docs/postman/TravelSpot.postman_collection.json → Run (55/55)
```
Phần test chéo và giao diện chạy bằng script tạm ngoài repo; các kịch bản đã liệt kê đầy đủ ở trên để nhóm kiểm tra tay khi cần.
