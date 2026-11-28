# TravelSpot — Hướng dẫn làm giao diện

Dành cho người làm **web (GĐ4)**, **trang quản trị (GĐ5)** và **app (GĐ6)**.

**Cách dùng tài liệu:**
- Nhìn **wireframe** (`docs/wireframes/`) để biết trang trông thế nào.
- Đọc **tài liệu này** để biết trang lấy dữ liệu ở đâu, bấm nút thì gọi gì.
- Muốn xem dữ liệu thật: mở **Postman** (`docs/postman/`), bấm Send.
- Muốn xem chi tiết 1 API: `docs/api.md`.

Mỗi màn hình có 5 phần: **Khi mở trang** → **Hiện ở đâu ← lấy từ đâu** → **Khi người dùng bấm** → **Khi có lỗi** → **Kiểm tra xong chưa**.

---

## Phần 0. Chuẩn bị

### 5 điều phải nhớ (áp dụng cho mọi trang)

1. **Gọi API bằng hàm `api()` chung** (code ở dưới). Không tự viết `fetch` ở từng trang.
2. **Web không cần lưu token.** Đăng nhập xong, trình duyệt tự nhớ (cookie). Muốn biết người xem đã đăng nhập chưa thì gọi `GET /api/auth/me`: trả về `user` là đã đăng nhập, lỗi 401 là chưa.
3. **Chữ do người dùng nhập** (tên, đánh giá, liên hệ…) phải gán bằng **`textContent`**, **không dùng `innerHTML`**. Nếu không, người xấu có thể chèn mã vào trang.
4. **Lỗi chung:**
   - 401 (chưa đăng nhập) → chuyển sang `/login.html?next=<trang đang đứng>`, đăng nhập xong quay lại.
   - Lỗi khác → hiện câu báo lỗi server gửi về (`err.message`, đã là tiếng Việt).
   - Lỗi form → server gửi kèm lỗi từng ô (`err.fields`), hiện ngay dưới ô đó.
5. **Mỗi trang có 4 trạng thái:** đang tải ("Đang tải…"), lỗi (câu báo + nút "Thử lại"), rỗng (câu thông báo), có dữ liệu.

**Quy ước hiển thị nhỏ:**
- Ảnh trống (`null`) → dùng ảnh mặc định `/assets/no-image.jpg`.
- Loại địa điểm: `EAT` = Ăn uống, `VISIT` = Du lịch, `STAY` = Chỗ ở.
- Điểm trống (`avg_rating` = `null`) → "Chưa có đánh giá".
- Ngày giờ server trả theo giờ quốc tế → đổi sang giờ Việt Nam: `new Date(x).toLocaleDateString('vi-VN')`.
- Không dùng thư viện giao diện / icon / biểu đồ (bị trừ 10 điểm). Icon dùng emoji (⭐ 📍).

### Hàm `api()` — file `web/js/api.js`

```js
// Gọi API. Thành công: trả về data. Lỗi: ném lỗi có err.status, err.code, err.fields, err.message
async function api(method, url, body) {
  const options = { method, headers: {} };
  if (body instanceof FormData) {
    options.body = body; // gửi ảnh
  } else if (body) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch('/api' + url, options);
  } catch {
    const err = new Error('Không kết nối được máy chủ');
    err.status = 0;
    throw err;
  }

  const json = await res.json();
  if (!res.ok) {
    const err = new Error(json.error.message);
    err.status = res.status;
    err.code = json.error.code;
    err.fields = json.error.fields;
    throw err;
  }
  return json.data;
}
```

Cách dùng:
```js
const place = await api('GET', '/places/1');
await api('POST', '/places/1/reviews', { rating: 5, content: 'Ngon' });
```

### Phần đầu trang (header) — file `web/js/header.js`, dùng ở mọi trang

Khi mở trang: gọi `GET /api/auth/me`.
- **Chưa đăng nhập:** menu Trang chủ · Travel Map · Liên hệ, góc phải nút Đăng nhập, Đăng ký.
- **Đã đăng nhập:** menu như trên, góc phải tên người dùng + Đăng xuất.
- **Admin:** menu Trang chủ · Liên hệ · **Quản trị**, góc phải tên + Đăng xuất.

Bấm **Đăng xuất:** gọi `POST /api/auth/logout` rồi về trang chủ.

Chân trang (footer): tên nhóm, thông tin liên hệ, link **"Xoá cookie popup (demo)"** (xem W1-popup).

### Dữ liệu để thử (sau khi chạy `npm run seed`)

| Tài khoản | Mật khẩu | Ghi chú |
|---|---|---|
| `admin@travelspot.local` | `Admin@123` | Quản trị |
| `an@travelspot.local` | `User@123` | Đã đến Hà Nội, Đà Nẵng, Hải Phòng |
| `chau@travelspot.local` | `User@123` | **Chưa đánh giá Phở Thìn** → dùng để thử viết đánh giá |

Địa điểm có sẵn: **1** Phở Thìn · **2** Văn Miếu · **3** Sofitel · **4** Mì Quảng · **5** Bà Nà Hills · **6** InterContinental · **7** Bánh đa cua · **8** Nhà hát Lớn HP · **9** Pullman HP.

Tỉnh đang mở: **VNHN** (Hà Nội), **VNDN** (Đà Nẵng), **VNHP** (Hải Phòng). Tỉnh đang tắt để thử lỗi: **VNSG** (TP.HCM).

---

## Phần 1. Web người dùng

Mỗi trang gồm: `web/<tên>.html` (bố cục) + `web/js/<tên>.js` (gọi API, điền dữ liệu). CSS chung: `web/css/style.css`.
Giao diện phải đổi theo 3 cỡ màn hình: **dưới 800px**, **800–1199px**, **từ 1200px** (so với 3 thư mục ảnh `mobile/`, `tablet/`, `desktop/`).

### W1. Trang chủ

**Trang này để làm gì:** xem bản đồ Việt Nam, bấm vào tỉnh để khám phá; đọc giới thiệu TravelSpot.
**Địa chỉ:** `/` (file `index.html`) · **Wireframe:** `W1.png`

**1. Khi mở trang**
1. Tải file bản đồ `/assets/vn-63-hoangsa-truongsa.svg` bằng `fetch`, chèn vào trang (file của nhóm nên được dùng `innerHTML`).
2. Gọi `GET /api/provinces` → danh sách 63 tỉnh.
3. Với mỗi tỉnh, tìm hình trên bản đồ có `id` trùng mã tỉnh (vd `<path id="VNHN">`), rồi tô màu.

**2. Hiện ở đâu ← lấy từ đâu**

| Trên trang | Lấy từ |
|---|---|
| Tỉnh màu đậm, bấm được | `is_active` = true |
| Tỉnh màu xám, không bấm được | `is_active` = false |
| Chữ hiện khi rê chuột | `name`, `place_count` → "Hà Nội — 3 địa điểm" |
| Đoạn Giới thiệu | Viết sẵn trong `index.html` |

Hoàng Sa, Trường Sa: chỉ hiển thị kèm nhãn, không bấm được.

**3. Khi người dùng bấm**
- Bấm tỉnh màu đậm → sang `/province.html?code=VNHN`.
- Bấm nút Liên hệ ở phần Giới thiệu → sang `/contact`.

**Màn hình dưới 800px:** bản đồ nhỏ lại, bên dưới thêm **danh sách các tỉnh đang mở** (ảnh, tên, số địa điểm) để bấm cho dễ.

**4. Khi có lỗi:** không lấy được danh sách tỉnh → bản đồ để xám hết + "Không tải được dữ liệu" + nút Thử lại.

**5. Kiểm tra xong chưa**
- [ ] Hà Nội, Đà Nẵng, Hải Phòng màu đậm, bấm được; các tỉnh khác xám.
- [ ] Rê chuột thấy tên tỉnh.
- [ ] Vào trang quản trị bật TP.HCM → tải lại trang chủ, TP.HCM màu đậm.

### W1-popup. Popup quảng cáo

**Để làm gì:** sau 1 phút ở trang chủ, hiện quảng cáo 1 địa điểm (yêu cầu của đề). **Không cần API**, nội dung viết sẵn.
**Wireframe:** `W1-popup.png`

**Cách hoạt động**
1. Mở trang chủ → đếm 60 giây (`setTimeout(..., 60000)`) → hiện popup.
2. Nếu trình duyệt đã có cookie `ts_popup_closed` → **không hiện**.
3. Nội dung: ảnh, tên địa điểm, 1–2 câu giới thiệu, nút **"Xem ngay"** (đề xuất Bà Nà Hills → `/place.html?id=5`).

**Khi người dùng bấm**
- **✕ (đóng):** đóng popup và lưu cookie để lần sau không hiện nữa:
  `document.cookie = 'ts_popup_closed=1; max-age=2592000; path=/'` (nhớ 30 ngày).
- **Xem ngay:** sang trang địa điểm, **không** lưu cookie.
- **Link "Xoá cookie popup (demo)" ở chân trang:** xoá cookie để demo lại cho thầy:
  `document.cookie = 'ts_popup_closed=; max-age=0; path=/'` rồi tải lại trang.

**Kiểm tra xong chưa**
- [ ] Chờ 60 giây → popup hiện. Bấm ✕ → tải lại, chờ 60 giây không hiện nữa.
- [ ] Bấm "Xoá cookie popup (demo)" → chờ 60 giây, popup hiện lại.

### W2. Trang tỉnh

**Trang này để làm gì:** xem giới thiệu một tỉnh, đánh dấu "đã đến", đi tới danh sách địa điểm của tỉnh.
**Địa chỉ:** `/province.html?code=VNHN` · **Wireframe:** `W2.png`

**1. Khi mở trang**
1. Lấy `code` trên địa chỉ trang.
2. Gọi `GET /api/provinces/:code` → thông tin tỉnh.
3. Tải bài giới thiệu: `fetch(content_url)` → chèn vào khối nội dung (file của nhóm nên được dùng `innerHTML`).

**2. Hiện ở đâu ← lấy từ đâu**

| Trên trang | Lấy từ |
|---|---|
| Ảnh bìa, tên tỉnh | `cover_image`, `name` |
| Nút "Đánh dấu đã đến" / "✓ Đã đến" | `is_visited` (false / true) |
| Bài giới thiệu | File ở `content_url` (vd `/provinces/VNHN.html`) |
| 3 ô "Ăn uống (1)", "Du lịch (1)", "Chỗ ở (1)" | `category_counts.EAT`, `.VISIT`, `.STAY` |

Chưa đăng nhập: nút "Đánh dấu đã đến" vẫn hiện, bấm thì sang đăng nhập. Admin: ẩn nút.

**3. Khi người dùng bấm**
- **Đánh dấu đã đến:** `PUT /api/me/visited/:code` → nút đổi thành "✓ Đã đến", báo "Bạn đã đến 4/63 tỉnh" (lấy `visited_count`, `total` trong kết quả).
- **✓ Đã đến (bỏ đánh dấu):** `DELETE /api/me/visited/:code` → nút đổi lại.
- **Ô "Ăn uống (1)":** sang `/places.html?province=VNHN&category=EAT` (tương tự 2 ô kia).

**4. Khi có lỗi**
- Tỉnh không có hoặc đang tắt → "Không tìm thấy tỉnh".
- Chưa có bài giới thiệu → "Chưa có bài giới thiệu".

**5. Kiểm tra xong chưa**
- [ ] `?code=VNHN` hiện đủ ảnh, tên, bài viết, 3 ô số lượng.
- [ ] `?code=VNSG` → "Không tìm thấy tỉnh".
- [ ] Đánh dấu đã đến → tải lại vẫn "✓ Đã đến".

### W3. Danh sách địa điểm

**Trang này để làm gì:** xem các địa điểm, lọc theo loại, tìm theo tên.
**Địa chỉ:** `/places.html?province=VNHN&category=EAT&q=phở` (3 tham số đều không bắt buộc) · **Wireframe:** `W3.png`

**1. Khi mở trang**
1. Gọi `GET /api/places` kèm đúng các tham số đang có trên địa chỉ trang → danh sách địa điểm (đã xếp điểm cao trước).
2. Nếu có `province`: gọi thêm `GET /api/provinces/:code` để hiện tiêu đề "Địa điểm ở Hà Nội".

**2. Hiện ở đâu ← lấy từ đâu** (mỗi thẻ địa điểm)

| Trên thẻ | Lấy từ |
|---|---|
| Ảnh | `cover_image` |
| Nhãn loại | `category` |
| Tên, địa chỉ | `name`, `address` |
| Tỉnh (chỉ hiện khi không lọc theo tỉnh) | `province.name` |
| ⭐ điểm (số đánh giá) | `avg_rating`, `review_count` |
| "9 địa điểm" | `total` |

Số cột: **4** (từ 1200px) · **2** (800–1199px) · **1** (dưới 800px).

**3. Khi người dùng bấm**
- **Chip loại** (Tất cả · Ăn uống · Du lịch · Chỗ ở) hoặc **tìm kiếm** → đổi tham số trên địa chỉ trang (`history.replaceState`) rồi gọi lại `GET /api/places`. Nhờ vậy tải lại trang vẫn giữ bộ lọc.
- **Bấm thẻ** → sang `/place.html?id=<id>`.

Không có sắp xếp, không chia trang (đã chốt cho đơn giản).

**4. Khi có lỗi / rỗng:** không có kết quả → "Không có địa điểm phù hợp" + nút "Xoá bộ lọc".

**5. Kiểm tra xong chưa**
- [ ] `/places.html` hiện 9 địa điểm, điểm cao đứng đầu.
- [ ] `?province=VNHP&category=STAY` → chỉ còn Pullman.
- [ ] Tìm "phở" hay "PHỞ" đều ra Phở Thìn. Tìm "xyz" → "Không có địa điểm phù hợp".

### W4. Chi tiết địa điểm

**Trang này để làm gì:** xem thông tin một địa điểm, đọc đánh giá, viết đánh giá.
**Địa chỉ:** `/place.html?id=1` · **Wireframe:** `W4.png` (đã đăng nhập), `W4-guest.png` (chưa đăng nhập)

**1. Khi mở trang**
1. Lấy `id` trên địa chỉ trang.
2. Gọi 3 API cùng lúc:
   - `GET /api/places/:id` → thông tin địa điểm
   - `GET /api/places/:id/reviews` → danh sách đánh giá
   - `GET /api/auth/me` → biết người xem đã đăng nhập chưa (header đã gọi, dùng lại)
3. Điền dữ liệu vào trang (bảng dưới).
4. Chọn phần dưới cùng:
   - **Chưa đăng nhập:** nút "Đăng nhập để đánh giá".
   - **Đã đăng nhập:** form đánh giá. Nếu người này **đã từng đánh giá** (`my_review` có dữ liệu) → điền sẵn sao và nội dung cũ, nút đổi thành "Cập nhật".
   - **Admin:** không có form.

**2. Hiện ở đâu ← lấy từ đâu**

| Trên trang | Lấy từ |
|---|---|
| Ảnh lớn (mỗi địa điểm **chỉ 1 ảnh** — bỏ 4 ảnh nhỏ trong wireframe) | `cover_image` |
| Tên, địa chỉ, mô tả | `name`, `address`, `description` |
| Loại | `category` |
| ⭐ 4.5 (2 đánh giá) | `avg_rating`, `review_count` |
| Các thanh 5 sao → 1 sao | `rating_counts` (API đánh giá); độ dài thanh = số lượng ÷ `total` |
| Mỗi đánh giá | `user.name`, `rating`, `content`, `created_at`; có `updated_at` → thêm "(đã sửa)" |
| Tên, email trong form (chỉ đọc, không gửi lên) | `user.name`, `user.email` của `/api/auth/me` |

**3. Khi người dùng bấm**
- **Gửi đánh giá lần đầu:** `POST /api/places/:id/reviews` với `{ rating, content }` (sao bắt buộc, nội dung tối đa 1000 ký tự). Xong thì tải lại thông tin và đánh giá.
- **Cập nhật đánh giá:** `PUT /api/places/:id/reviews/me`, dữ liệu như trên.
- **Chưa đăng nhập mà bấm "Đăng nhập để đánh giá":** sang `/login.html?next=/place.html?id=1`.

**4. Khi có lỗi**
- Không tìm thấy địa điểm → "Không tìm thấy địa điểm".
- Quên chọn sao → lỗi dưới ô chọn sao.
- Báo "đã đánh giá rồi" (409) → chuyển form sang chế độ Cập nhật.

**5. Kiểm tra xong chưa**
- [ ] Chưa đăng nhập: đủ thông tin, đánh giá, nút "Đăng nhập để đánh giá".
- [ ] Đăng nhập `chau`, gửi 4 sao cho Phở Thìn → đánh giá hiện đầu tiên, điểm trung bình đổi.
- [ ] Tải lại → form điền sẵn 4 sao, nút là "Cập nhật".
- [ ] Đánh giá có chữ `<script>alert(1)</script>` → hiện như chữ thường, không bật hộp thoại.

### W5. Đăng nhập

**Trang này để làm gì:** đăng nhập bằng email và mật khẩu.
**Địa chỉ:** `/login.html?next=<trang quay lại>` · **Wireframe:** `W5.png`

**1. Khi mở trang:** gọi `GET /api/auth/me`. Nếu đã đăng nhập rồi → về trang chủ.

**2. Trên trang:** ô Email, ô Mật khẩu, nút Đăng nhập, link "Chưa có tài khoản? Đăng ký".

**3. Khi người dùng bấm Đăng nhập**
- Gọi `POST /api/auth/login` với `{ email, password }`.
- Thành công: là **admin** (`user.role` = "admin") → sang `/admin/`. Người dùng thường → về trang ghi ở `next`, không có thì về trang chủ.

**4. Khi có lỗi:** hiện `err.message` dưới form (sai email/mật khẩu, hoặc sai quá 5 lần thì phải chờ 15 phút).

**5. Kiểm tra xong chưa**
- [ ] Đăng nhập `an` → về trang chủ, header hiện tên. Đăng nhập admin → vào `/admin/`.
- [ ] Sai mật khẩu → "Email hoặc mật khẩu không đúng".
- [ ] Từ trang chi tiết bấm "Đăng nhập để đánh giá" → đăng nhập xong quay lại đúng trang đó.

### W6. Đăng ký

**Trang này để làm gì:** tạo tài khoản mới.
**Địa chỉ:** `/register.html` · **Wireframe:** `W6.png`

**1. Trên trang:** Họ tên (2–50 ký tự), Email, Mật khẩu (6–72 ký tự), Nhập lại mật khẩu, nút Đăng ký.

**2. Khi người dùng bấm Đăng ký**
- Kiểm tra "Nhập lại mật khẩu" ngay trên trình duyệt (không gửi ô này lên server).
- Gọi `POST /api/auth/register` với `{ name, email, password }`.
- Thành công: **đã tự đăng nhập luôn** → về trang chủ (hoặc `next`).

**3. Khi có lỗi**
- Sai dữ liệu → hiện lỗi dưới từng ô (`err.fields`).
- Email đã có người dùng → "Email đã được sử dụng" dưới ô email.

**4. Kiểm tra xong chưa**
- [ ] Đăng ký mới → vào trang chủ, đã đăng nhập.
- [ ] Đăng ký bằng `an@travelspot.local` → báo email đã được sử dụng.

### W7. Yêu thích — đã bỏ (chốt 28/11)

Không làm trang này (ảnh `W7.png` đã xoá).

### W8. Travel Map

**Trang này để làm gì:** tô màu các tỉnh mình đã đến, xem "đã đến X / 63".
**Địa chỉ:** `/travel-map.html` · **Wireframe:** `W8.png` · **Phải đăng nhập**

**1. Khi mở trang**
1. Tải bản đồ (giống W1).
2. Gọi `GET /api/provinces` → 63 tỉnh, mỗi tỉnh có `is_visited` (vì đã đăng nhập).
3. Gọi `GET /api/me/visited` → số đã đến (`visited_count`), tổng số tỉnh (`total`), danh sách tỉnh đã đến.

**2. Tô màu**
- **Đã đến** (`is_visited` = true): màu nổi, vd xanh lá.
- **Đã mở, chưa đến** (`is_active` = true): màu nhạt — bấm được.
- **Chưa mở** (`is_active` = false): xám — không bấm được.

Dòng "**3 / 63 tỉnh**" + thanh tiến độ, lấy từ `visited_count` và `total`.

**3. Khi người dùng bấm tỉnh đã mở**
- Chưa đến → `PUT /api/me/visited/:code`; đã đến → `DELETE /api/me/visited/:code`.
- Kết quả trả về có `visited_count`, `total` → cập nhật màu và dòng "3 / 63".

**4. Kiểm tra xong chưa**
- [ ] `an` thấy 3 tỉnh màu "đã đến", "3 / 63".
- [ ] Bấm Hà Nội → "2 / 63"; tải lại vẫn vậy. Bấm lại → "3 / 63".

### W9. Liên hệ

**Trang này để làm gì:** xem thông tin liên hệ, gửi ý kiến cho nhóm (yêu cầu của đề).
**Địa chỉ:** `/contact` (file `contact.html`) · **Wireframe:** `W9.png`

**1. Khi mở trang:** nếu đã đăng nhập (`/api/auth/me`) → **điền sẵn** họ tên và email vào form (vẫn sửa được).

**2. Trên trang:** thông tin liên hệ viết sẵn (email, điện thoại, địa chỉ, giờ hỗ trợ) + form Họ tên, Email, Nội dung (10–2000 ký tự).

**3. Khi người dùng bấm Gửi:** `POST /api/contacts` với `{ name, email, message }` → "Cảm ơn bạn đã góp ý!", xoá ô nội dung.

**4. Khi có lỗi:** lỗi từng ô hiện dưới ô đó. Gửi quá 3 lần trong 10 phút → hiện `err.message`.

**5. Kiểm tra xong chưa**
- [ ] Chưa đăng nhập vẫn gửi được. Đăng nhập `an` → tên và email tự điền sẵn.
- [ ] Gửi xong → trang quản trị (A6) thấy góp ý mới.

---

## Phần 2. Trang quản trị (chỉ làm cho màn hình máy tính, từ 1200px)

Các file nằm trong `web/admin/`. Bố cục chung: **menu bên trái** (Dashboard · Địa điểm · Tỉnh · Đánh giá · Phản hồi · Về trang web · Đăng xuất) + nội dung bên phải. **Không cần làm cho điện thoại.**

**Đầu mọi trang quản trị** gọi `GET /api/auth/me`:
- Chưa đăng nhập → sang `/login.html?next=/admin/`.
- Không phải admin → hiện "Bạn không có quyền truy cập".
- Là admin → hiện trang.

Hộp hỏi "Bạn có chắc muốn xoá?" **tự làm bằng HTML**, không dùng `confirm()` của trình duyệt.

### A1. Dashboard — `admin/index.html` · Wireframe `A1.png`

**Khi mở trang:** gọi `GET /api/admin/stats`.

| Trên trang | Lấy từ |
|---|---|
| Tổng lượt truy cập · Hôm nay | `total_views`, `today_views` |
| Người dùng · Địa điểm · Đánh giá | `users`, `places`, `reviews` |
| Tỉnh đã mở "3 / 63" | `active_provinces`, `total_provinces` |
| Phản hồi chưa đọc (bấm → A6) | `unread_contacts` |
| Bảng 5 địa điểm điểm cao nhất | `top_places`: `name`, `province_code`, `avg_rating`, `review_count` |
| Biểu đồ lượt truy cập 30 ngày | `views_by_day`: `date`, `count` — **tự vẽ** bằng SVG hoặc `<canvas>` |

**Kiểm tra:** mở trang chủ bằng trình duyệt khác → tải lại Dashboard, "Hôm nay" tăng 1; tải lại trang chủ nhiều lần không tăng thêm.

### A2. Quản lý địa điểm — `admin/places.html` · Wireframe `A2.png`, `A2-delete.png`

**Khi mở trang:** gọi `GET /api/admin/places` → bảng địa điểm (có cả địa điểm của tỉnh đang tắt). Có ô lọc tỉnh / loại / tên giống W3.

| Cột | Lấy từ |
|---|---|
| Ảnh nhỏ, tên, loại, điểm | `cover_image`, `name`, `category`, `avg_rating` |
| Tỉnh (+ nhãn xám "Tỉnh đang tắt") | `province.name`, `province.is_active` |
| Nút Sửa, Xoá | `id` |

**Khi bấm**
- **Thêm địa điểm** → `place-form.html`. **Sửa** → `place-form.html?id=<id>`.
- **Xoá** → hiện hộp hỏi "Xoá [tên]? Toàn bộ đánh giá và ảnh sẽ bị xoá vĩnh viễn." → bấm "Xoá vĩnh viễn" → `DELETE /api/admin/places/:id` → bỏ dòng khỏi bảng.

**Kiểm tra:** xoá 1 địa điểm → mất khỏi bảng và khỏi trang web người dùng. Bấm Huỷ → không xoá.

### A3. Thêm / sửa địa điểm — `admin/place-form.html` · Wireframe `A3.png`

**Khi mở trang**
1. Gọi `GET /api/provinces` → ô chọn tỉnh (chỉ hiện tỉnh đang mở).
2. Nếu có `?id=` (đang **sửa**): gọi `GET /api/places/:id` → điền sẵn form, hiện ảnh hiện tại.

**Form:** Tỉnh (`province_id`), Loại (`category`), Tên (2–150), Địa chỉ (bắt buộc), Mô tả (không bắt buộc), Ảnh bìa (`cover`: JPG / PNG / WebP, tối đa 2 MB, không bắt buộc). Mỗi địa điểm **chỉ 1 ảnh**.

**Khi bấm Lưu**
- Gom dữ liệu vào `FormData`; ảnh chỉ thêm vào khi người dùng **có chọn file**.
- Thêm mới → `POST /api/admin/places`. Sửa → `PUT /api/admin/places/:id` (**gửi đủ các ô**; không chọn ảnh mới thì giữ ảnh cũ).
- Xong → về `places.html`, báo "Đã lưu".

**Khi có lỗi:** lỗi từng ô hiện dưới ô đó; ảnh quá 2 MB hoặc sai loại → hiện dưới ô ảnh.

**Kiểm tra:** thêm địa điểm có ảnh → hiện trên web. Sửa tên không chọn ảnh → ảnh giữ nguyên. Chọn ảnh 3 MB → báo lỗi.

### A4. Quản lý tỉnh — `admin/provinces.html` · Wireframe `A4.png`

**Khi mở trang:** gọi `GET /api/provinces` → bảng 63 tỉnh: tên, mã, số địa điểm, **công tắc bật / tắt** (`is_active`). Có ô lọc theo tên (lọc ngay trên trang).

**Khi gạt công tắc:** `PATCH /api/admin/provinces/:id` với `{ "is_active": true }` hoặc `false`. Lỗi → gạt công tắc về như cũ.
Trước khi tắt nên hỏi: "Địa điểm của tỉnh này sẽ bị ẩn khỏi trang web (không bị xoá)".

**Kiểm tra:** bật TP.HCM → trang chủ thấy TP.HCM màu đậm; tắt lại → xám.

### A5. Quản lý đánh giá — `admin/reviews.html` · Wireframe `A5.png`

**Khi mở trang:** gọi `GET /api/admin/reviews` → bảng đánh giá (mới nhất trước). Ô "Lọc theo địa điểm" lấy danh sách từ `GET /api/admin/places`; chọn thì gọi lại với `?place_id=<id>`.

| Cột | Lấy từ |
|---|---|
| Ngày | `created_at` |
| Người viết | `user.name`, `user.email` |
| Địa điểm | `place.name` |
| Sao, nội dung | `rating`, `content` (dùng `textContent`) |

**Khi bấm Xoá:** hộp hỏi → `DELETE /api/admin/reviews/:id` → bỏ dòng.

**Kiểm tra:** có 18 đánh giá mẫu; lọc Phở Thìn → còn 2; xoá 1 → trang chi tiết Phở Thìn đổi điểm.

### A6. Phản hồi liên hệ — `admin/contacts.html` · Wireframe `A6.png`

**Khi mở trang:** gọi `GET /api/admin/contacts` → danh sách góp ý (mới nhất trước) + số chưa đọc (`unread_count`). Có nút bật / tắt "Chỉ xem chưa đọc" → gọi lại với `?unread=1`.

| Trên trang | Lấy từ |
|---|---|
| Họ tên, email, nội dung, ngày | `name`, `email`, `message`, `created_at` (dùng `textContent`) |
| "Khách" hoặc "Thành viên" | `user_id` trống → Khách |
| Dòng in đậm (chưa đọc) | `is_read` = false |

**Khi bấm "Đánh dấu đã đọc" / "chưa đọc":** `PATCH /api/admin/contacts/:id/read` với `{ "is_read": true }` hoặc `false` → cập nhật dòng và số chưa đọc.

**Kiểm tra:** gửi góp ý ở trang Liên hệ (W9) → tải lại A6 thấy góp ý mới, in đậm.

---

## Phần 3. App mobile (Expo)

App dùng **đúng các API như web**. Màn nào giống web thì làm theo màn web đó. Dưới đây chỉ ghi **chỗ khác**.

### Khác web ở đâu

1. **Địa chỉ API:** `http://<IP máy chạy backend>:3000/api` (xem IP bằng lệnh `ipconfig` trên Windows, dòng IPv4). Điện thoại và máy tính phải cùng Wi-Fi.
2. **Phải tự lưu token:** đăng nhập / đăng ký xong lấy `token` trong kết quả, lưu bằng `expo-secure-store`. Mỗi lần gọi API gửi kèm header `Authorization: Bearer <token>`. Gặp lỗi 401 → xoá token, mở màn Đăng nhập.
3. **Ảnh:** trong `backend/.env` phải đặt `PUBLIC_BASE_URL=http://<IP máy>:3000` rồi chạy lại backend. Để `localhost` thì ảnh trên điện thoại **không hiện**.
4. **Tự làm giao diện** bằng `View`, `Text`, `Pressable`, `Image`, `FlatList` — không dùng thư viện giao diện.
5. **Admin không dùng app:** tài khoản admin đăng nhập → báo "Tài khoản quản trị dùng trang web".
6. **App bắt buộc đăng nhập** (chốt 23/11): mở app mà chưa có token (hoặc token hết hạn) → chỉ hiện màn **Đăng nhập** (có link sang Đăng ký). Đăng nhập xong mới vào các tab. App **không có chế độ Guest**.

Thanh tab dưới (chỉ hiện sau khi đăng nhập): **Khám phá · Travel Map · Tài khoản**.

### Các màn hình

| Màn | Làm theo | Chỗ khác |
|---|---|---|
| M1. Lưới tỉnh (màn chính) | — | Gọi `GET /api/provinces?active=1` → lưới thẻ tỉnh (ảnh, tên, số địa điểm). Ô tìm lọc theo tên ngay trong app. Bấm thẻ → M4 |
| M2. Đăng nhập | W5 | **Màn đầu tiên khi chưa đăng nhập.** Thành công → lưu token → vào tab Khám phá |
| M3. Đăng ký | W6 | Mở từ link trên M2. Thành công → lưu token → vào tab Khám phá |
| M4. Tỉnh + địa điểm | W2 + W3 | Gộp 1 màn: thông tin tỉnh + nút Đã đến + chip loại + danh sách địa điểm (`GET /api/places?province=<code>`). **Không hiện bài giới thiệu HTML** |
| M5. Chi tiết + đánh giá | W4 | Giống hệt bản đã đăng nhập (app không có bản Guest) |
| ~~M6. Yêu thích~~ | — | **Đã bỏ (chốt 28/11)** |
| M7. Travel Map | W8 | **Không vẽ bản đồ**: lưới / danh sách 63 tỉnh, tô 3 màu như W8 |
| M8. Liên hệ | W9 | Thông tin liên hệ viết sẵn trong app; tên, email luôn điền sẵn |
| M9. Tài khoản | — | Gọi `GET /api/auth/me` → tên, email. Nút Liên hệ (M8), Đăng xuất (xoá token → về màn Đăng nhập) |

**Kiểm tra xong chưa (cả app)**
- [ ] Mở app lần đầu (chưa đăng nhập) → chỉ thấy màn Đăng nhập. Đăng xuất → quay về màn Đăng nhập.
- [ ] Chạy trên điện thoại thật bằng Expo Go; ảnh hiện đủ.
- [ ] Đánh giá / đã đến trên app → mở web thấy ngay (và ngược lại).
- [ ] Tắt Wi-Fi → báo "Không tải được dữ liệu", app không bị treo.

---

## Phần 4. Còn chờ chốt

| # | Việc | Đề xuất |
|---|---|---|
| 1 | Admin **không mở được form sửa** địa điểm của tỉnh đang tắt (vì `GET /api/places/:id` báo không tìm thấy) | Sửa backend: admin xem được cả tỉnh đang tắt |
| 2 | Bản đồ trên màn dưới 800px | Bản đồ nhỏ + danh sách tỉnh đang mở bên dưới (bỏ nút phóng to / thu nhỏ) |
| 3 | Menu trên màn dưới 800px | Nút ☰ bấm thì hiện / ẩn danh sách menu (không làm hiệu ứng trượt) |
| 4 | Popup quảng cáo địa điểm nào | Bà Nà Hills (id 5) |
| 5 | Màu, font | Chưa chốt |
| 6 | Cần tạo / viết | Ảnh mặc định `web/assets/no-image.jpg`; bài giới thiệu 3 tỉnh `web/provinces/VNHN.html`, `VNDN.html`, `VNHP.html`; đoạn Giới thiệu, thông tin liên hệ, chân trang |
