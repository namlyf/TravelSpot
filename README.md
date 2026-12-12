# TravelSpot

Website và ứng dụng mobile khám phá, đánh giá địa điểm du lịch Việt Nam qua bản đồ.
Đồ án môn Lập trình Web/App.

Người dùng chọn tỉnh trên bản đồ SVG → xem thông tin tỉnh → xem địa điểm theo loại
(Ăn uống / Du lịch / Chỗ ở) → xem chi tiết, đánh giá, đánh dấu tỉnh đã đến (Travel Map).

## Vai trò

| Vai trò | Mô tả | Nền tảng |
|---|---|---|
| Guest | Chưa đăng nhập: xem bản đồ, tỉnh, địa điểm, review, gửi liên hệ | Chỉ web (app bắt buộc đăng nhập) |
| User | Đã đăng nhập: thêm đánh giá, Travel Map, gửi liên hệ (điền sẵn) | Web, mobile |
| Admin | Quản trị: dashboard, CRUD địa điểm, bật/tắt tỉnh, xoá review, xem phản hồi liên hệ | Web (`/admin`), chỉ desktop |

## Công nghệ

| Phần | Công nghệ |
|---|---|
| Backend | Node.js 26 (tối thiểu 22) + Express |
| Database | SQLite (better-sqlite3) |
| Xác thực | JWT (jsonwebtoken), bcryptjs, cookie-parser — cookie httpOnly cho web, Bearer cho mobile |
| Upload ảnh | multer, lưu file trong `backend/uploads/`, DB chỉ lưu đường dẫn tương đối |
| Web | HTML + CSS + JavaScript thuần (không dùng thư viện UI), Express phục vụ trực tiếp |
| Mobile | Expo + TypeScript, expo-secure-store |

## Cấu trúc thư mục

```
TravelSpot/
├── README.md
├── CLAUDE.md                # theo dõi tiến độ công việc
├── .gitignore
├── docs/                    # yêu cầu đề, tài liệu dự án, ERD, use case, wireframe, Postman
├── backend/
│   ├── src/
│   │   ├── config/          # đọc biến môi trường
│   │   ├── db/              # kết nối, schema.sql, seed.js, check.js
│   │   ├── routes/          # xxxRoute.js: khai báo URL → hàm controller
│   │   ├── controllers/     # xxxController.js: xử lý + truy vấn DB
│   │   ├── middlewares/     # xxxMiddleware.js: auth, phân quyền, rate limit, đếm lượt truy cập, upload
│   │   └── utils/           # image.js (ghép URL ảnh, xoá file ảnh), date.js
│   ├── seed/                # provinces.json, places.json, samples.json
│   ├── seed-images/         # ảnh mẫu (có commit)
│   ├── uploads/             # ảnh khi chạy (không commit)
│   └── data/                # file SQLite .db (không commit)
├── web/
│   ├── index.html, contact.html, ...   # trang chủ (bản đồ + giới thiệu), liên hệ, ...
│   ├── provinces/           # bài giới thiệu từng tỉnh (HTML tĩnh)
│   ├── admin/               # trang quản trị
│   ├── css/  js/
│   └── assets/              # vn-63-hoangsa-truongsa.svg, ảnh popup, ảnh mặc định
└── mobile/                  # app Expo + TypeScript (src/screens, src/components, src/api)
```

## Cài đặt và chạy

> Yêu cầu **Node.js 22 trở lên, khuyên dùng 26** (cả backend và mobile dùng chung một bản; file `backend/.node-version`).
> Đã cài `node_modules` bằng Node cũ thì xoá `backend/node_modules` rồi `npm install` lại (`better-sqlite3` phải cài đúng bản Node).
> Trên Windows (cmd) dùng `copy .env.example .env` thay cho `cp`.

```bash
# Backend + web
cd backend
npm install
cp .env.example .env      # điền JWT_SECRET, PORT, PUBLIC_BASE_URL
npm run seed              # tạo DB + dữ liệu mẫu (chạy lại được)
npm run db:check          # kiểm tra DB: 63 tỉnh khớp bản đồ, ràng buộc
npm run dev               # http://localhost:3000

# Test 25 API: Postman → Import docs/postman/TravelSpot.postman_collection.json → Run (xem docs/postman/README.md)

# Mobile (terminal thứ 2, từ thư mục gốc)
cd mobile
npm install
npx expo start -c         # quét mã QR bằng Expo Go (điện thoại cùng Wi-Fi với máy)
```

App tự lấy IP LAN của máy đang chạy `expo start` để gọi API (cổng 3000). Nếu không dò được
(vd chạy chế độ tunnel) thì điền `MANUAL_SERVER_URL` trong `mobile/src/config.ts`.

Tài liệu: đặc tả API `docs/api.md`, hướng dẫn giao diện `docs/frontend-guide.md`,
biên bản kiểm thử `docs/test-report.md`, báo cáo `docs/TravelSpot.docx`.

## Tài khoản demo

| Vai trò | Email | Mật khẩu |
|---|---|---|
| Admin | `admin@travelspot.local` | `Admin@123` |
| User | `an@travelspot.local`, `binh@travelspot.local`, `chau@travelspot.local` | `User@123` |

## Trước khi demo

1. **Kiểm tra IP LAN của máy chạy backend** (`ipconfig` trên Windows), sửa `PUBLIC_BASE_URL` trong `backend/.env`
   thành `http://<IP-LAN>:3000`. Đổi mạng Wi-Fi là IP đổi → ảnh trên **cả web và app** sẽ không hiện nếu quên sửa.
   (App tự dò IP để gọi API, nhưng link ảnh do server ghép từ `PUBLIC_BASE_URL`.)
2. Điện thoại và máy tính dùng **cùng một mạng Wi-Fi**.
3. `npm run seed` để về dữ liệu mẫu sạch (xoá các review / liên hệ / tỉnh đã đến tạo lúc chạy thử), rồi `npm run db:check`.
4. **Khởi động lại server** ngay trước khi trình bày: giới hạn số lần gọi (đăng nhập 5 lần / 15 phút, đăng ký 5 lần / giờ,
   liên hệ 3 lần / 10 phút, tính theo IP) lưu trong bộ nhớ, restart là đếm lại từ đầu → tránh lỗi 429 giữa buổi demo.
5. Popup quảng cáo: mở `/?demo=1` để popup hiện sau 5 giây thay vì 60 giây; xoá cookie bằng link ở footer để hiện lại.

## Quy ước làm việc

- Nhánh `main` + nhánh theo tính năng (`feature/backend`, `feature/web`, `feature/mobile`...), merge qua pull request.
- Không commit `node_modules/`, `.env`, `backend/data/`, `backend/uploads/`.
- Dữ liệu demo đi qua `backend/seed/` + `backend/seed-images/` và `npm run seed`.
- API trả `{ data }` khi thành công, `{ error: { code, message, fields? } }` khi lỗi.
- Tiến độ công việc cập nhật trong [`CLAUDE.md`](CLAUDE.md).

## Nguồn dữ liệu

- Bản đồ: chuyển từ GeoJSON của [nguyenduy1133/Free-GIS-Data](https://github.com/nguyenduy1133/Free-GIS-Data)
  (63 tỉnh trước sáp nhập 2025, gồm quần đảo Hoàng Sa và Trường Sa).
- Ảnh địa điểm: _(ghi nguồn từng ảnh khi thêm)_
