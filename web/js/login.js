// W5 — Trang đăng nhập (/login.html?next=<trang quay lại>)
// Gọi API: GET /api/auth/me (qua getCurrentUser), POST /api/auth/login

const form = document.getElementById('login-form');
const alertBox = document.getElementById('login-alert');
const submitBtn = document.getElementById('login-submit');

// 1. Khi mở trang: đã đăng nhập rồi thì về trang chủ (admin → trang quản trị)
getCurrentUser().then((user) => {
  if (user) location.href = user.role === 'admin' ? adminNextUrl() : getNextUrl();
});

// Admin chỉ quay lại trang trong /admin/, còn lại về /admin/
function adminNextUrl() {
  const next = getNextUrl();
  return next.startsWith('/admin/') ? next : '/admin/';
}

// link "Đăng ký" giữ nguyên trang quay lại
document.getElementById('register-link').href = '/register.html?next=' + encodeURIComponent(getNextUrl());

// 2. Khi bấm Đăng nhập
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  hideAlert(alertBox);

  const email = form.elements.email.value.trim();
  const password = form.elements.password.value;

  // kiểm tra nhanh trên trình duyệt (server vẫn kiểm tra lại)
  const fields = {};
  if (!email) fields.email = 'Vui lòng nhập email';
  if (!password) fields.password = 'Vui lòng nhập mật khẩu';
  if (Object.keys(fields).length > 0) {
    showFieldErrors(form, fields);
    return;
  }
  clearFieldErrors(form);

  // gửi lên server; khoá nút để không bấm 2 lần
  submitBtn.disabled = true;
  submitBtn.textContent = 'Đang đăng nhập…';

  try {
    const data = await api('POST', '/auth/login', { email, password });

    // thành công: người dùng thường → trang ở ?next= (không có thì trang chủ)
    // admin → trang quản trị ở ?next= (vd /admin/places.html), không có thì /admin/
    location.href = data.user.role === 'admin' ? adminNextUrl() : getNextUrl();
  } catch (err) {
    // 401: sai email / mật khẩu · 429: sai quá 5 lần, chờ 15 phút · 0: mất kết nối
    showAlert(alertBox, 'error', err.message);
    showFieldErrors(form, err.fields);
    form.elements.password.value = '';
    form.elements.password.focus();

    submitBtn.disabled = false;
    submitBtn.textContent = 'Đăng nhập';
  }
});
