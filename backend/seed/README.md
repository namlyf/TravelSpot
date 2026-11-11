# Dữ liệu seed

`npm run seed` xoá DB cũ, tạo lại bảng và nạp toàn bộ dữ liệu trong thư mục này. Chạy lại bao nhiêu lần cũng được.
Sau đó chạy `npm run db:check` để kiểm tra.

| File | Nội dung |
|---|---|
| `provinces.json` | 63 tỉnh. `code` = id path trong `web/assets/vn-63-hoangsa-truongsa.svg`. 5 tỉnh `is_active: true` |
| `places.json` | Địa điểm của 5 tỉnh active |
| `samples.json` | 3 user mẫu, review, yêu thích, tỉnh đã đến, liên hệ |

## Thêm địa điểm (`places.json`)

```json
{
  "province": "VNHN",
  "category": "EAT",
  "slug": "pho-thin-lo-duc",
  "name": "Phở Thìn Lò Đúc",
  "address": "13 Lò Đúc, Hai Bà Trưng, Hà Nội",
  "description": "2–4 câu giới thiệu…"
}
```

- `province`: mã tỉnh — `VNHN` Hà Nội · `VNDN` Đà Nẵng · `VNSG` TP.HCM · `VNHP` Hải Phòng · `VN34` Khánh Hòa.
- `category`: `EAT` (Ăn uống: quán ăn, nhà hàng, cafe) · `VISIT` (Du lịch: tham quan, check-in) · `STAY` (Chỗ ở).
- `slug`: tên ngắn không dấu, nối bằng gạch ngang, **không trùng**. Dùng để đặt tên ảnh và để `samples.json` tham chiếu.
- Mục tiêu: mỗi tỉnh 10–15 địa điểm (≈5 EAT, 4–5 VISIT, 2–3 STAY). Hiện có **27 địa điểm mẫu** — nhóm kiểm tra lại địa chỉ và bổ sung thêm.

## Ảnh (`backend/seed-images/`, có commit)

```
seed-images/
├── provinces/vnhn.jpg                 ← ảnh bìa tỉnh (tên = mã tỉnh viết thường)
└── places/vnhn/pho-thin-lo-duc-1.jpg  ← ảnh 1 = ảnh bìa địa điểm
                pho-thin-lo-duc-2.jpg  ← ảnh 2, 3… = thêm vào bộ ảnh trang chi tiết
```

- Đuôi `.jpg`, `.jpeg`, `.png` hoặc `.webp`; đánh số liên tục từ 1 (thiếu số 2 thì bỏ qua 3, 4…).
- Nén trước khi commit: cạnh dài ~1600px, dung lượng ~150–300 KB.
- Dùng ảnh tự chụp hoặc nguồn miễn phí bản quyền (Unsplash, Pexels, Wikimedia Commons) và **ghi nguồn** vào báo cáo.
- Chưa có ảnh vẫn seed được (chỉ hiện cảnh báo); web/app sẽ hiện ảnh mặc định.

## Tài khoản tạo sẵn

| Vai trò | Email | Mật khẩu |
|---|---|---|
| Admin | `admin@travelspot.local` | `Admin@123` |
| User | `an@travelspot.local`, `binh@travelspot.local`, `chau@travelspot.local` | `User@123` |

Đổi được trong `backend/.env` (`SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_USER_PASSWORD`).
