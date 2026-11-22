# Postman — TravelSpot API

File `TravelSpot.postman_collection.json`: **54 request** trong 10 thư mục, phủ đủ **28 API** của `docs/api.md`,
gồm cả các ca lỗi (400, 401, 403, 404, 409). Mỗi request có sẵn test kiểm tra mã trạng thái.

## Cách dùng

1. Chạy backend với dữ liệu mẫu:
   ```bash
   cd backend
   npm run seed
   npm run dev
   ```
2. Postman → **Import** → chọn file `docs/postman/TravelSpot.postman_collection.json`.
3. Bấm vào collection **TravelSpot API** → **Run** → **Run TravelSpot API** (chạy từ trên xuống, giữ đúng thứ tự).
   Hoặc bấm **Send** từng request, cũng theo thứ tự từ trên xuống.

Kết quả mong đợi: tất cả test đạt (đã chạy thử 59/59 ngày 22/11/2026).

## Thứ tự và biến

| Thư mục | Làm gì | Lưu biến |
|---|---|---|
| 1. Auth | Đăng ký user mới, đăng nhập admin, ca sai mật khẩu / không token / token sai | `userToken`, `adminToken` |
| 2. Tỉnh | 63 tỉnh, chi tiết, admin bật/tắt TP.HCM rồi tắt lại | `hnId`, `sgId` |
| 3. Địa điểm | Danh sách, lọc, tìm, chi tiết | |
| 4. Admin địa điểm | Thêm, sửa **địa điểm test** | `newPlaceId` |
| 5. Review | Viết / sửa review trên địa điểm test, admin xem và xoá | `reviewId` |
| 6. Yêu thích | Thêm, xem, bỏ yêu thích địa điểm test | |
| 7. Travel Map | Đánh dấu / bỏ đánh dấu VNHN, thử tỉnh đang tắt | |
| 8. Liên hệ | Gửi liên hệ, admin xem, đánh dấu đã đọc | `contactId` |
| 9. Thống kê | Số liệu Dashboard, ca 401 / 403 | |
| 10. Dọn dẹp | Xoá địa điểm test, đăng xuất | |

- `baseUrl` mặc định `http://localhost:3000`. Test trên điện thoại / máy khác thì sửa ở tab **Variables** của collection.
- Token gửi bằng header `Authorization: Bearer {{...}}`. Mọi request đã **tắt cookie**, để Postman không tự gửi cookie đăng nhập làm sai các ca "không token".
- Dữ liệu seed không bị đổi: chỉ thêm 1 user mới và 1 liên hệ mỗi lần chạy; địa điểm test, review, yêu thích được xoá ở cuối.

## Lưu ý

- **Rate limit:** đăng nhập 5 lần / 15 phút, đăng ký 5 lần / giờ, liên hệ 3 lần / 10 phút (tính theo máy).
  Chạy lại collection trong vòng 10 phút → thư mục 8 báo `429`. Cách xử lý: tắt server (Ctrl+C) rồi `npm run dev` lại, bộ đếm về 0.
- **Upload ảnh:** 2 request "Thêm" và "Sửa địa điểm test" có ô `cover` kiểu File để trống (ảnh không bắt buộc).
  Muốn thử upload: vào tab **Body** của request, ở ô `cover` bấm **Select Files**, chọn 1 ảnh JPG / PNG / WebP ≤ 2 MB.
  Thử ảnh > 2 MB → `413`, file PDF → `415`.
- Chạy từng request lẻ: phải chạy các request lưu biến ở trên trước (vd muốn chạy thư mục 5 thì chạy thư mục 1 và 4 trước).
