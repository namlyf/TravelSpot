// W6 — Trang đăng ký (/register.html?next=<trang quay lại>)
// Gọi API: GET /api/auth/me (qua getCurrentUser), POST /api/auth/register

const form = document.getElementById('register-form');
const alertBox = document.getElementById('register-alert');
const submitBtn = document.getElementById('register-submit');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// 1. Khi mở trang: đã đăng nhập rồi thì không cần đăng ký nữa
getCurrentUser().then((user) => {
  if (user) location.href = user.role === 'admin' ? '/admin/' : getNextUrl();
});

// link "Đăng nhập" giữ nguyên trang quay lại
document.getElementById('login-link').href = '/login.html?next=' + encodeURIComponent(getNextUrl());

// Kiểm tra dữ liệu trên trình duyệt (cùng điều kiện với server), trả về lỗi từng ô
function checkInput(values) {
  const fields = {};
  if (values.name.length < 2 || values.name.length > 50) fields.name = 'Họ tên phải từ 2 đến 50 ký tự';
  if (!EMAIL_REGEX.test(values.email) || values.email.length > 100) fields.email = 'Email không hợp lệ';
  if (values.password.length < 6 || values.password.length > 72) fields.password = 'Mật khẩu phải từ 6 đến 72 ký tự';
  if (values.password2 !== values.password) fields.password2 = 'Mật khẩu nhập lại không khớp';
  return fields;
}

// 2. Khi bấm Đăng ký
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  hideAlert(alertBox);

  const values = {
    name: form.elements.name.value.trim(),
    email: form.elements.email.value.trim(),
    password: form.elements.password.value,
    password2: form.elements.password2.value,
  };

  const fields = checkInput(values);
  if (Object.keys(fields).length > 0) {
    showFieldErrors(form, fields);
    return;
  }
  clearFieldErrors(form);

  submitBtn.disabled = true;
  submitBtn.textContent = 'Đang đăng ký…';

  try {
    // ô "Nhập lại mật khẩu" chỉ kiểm tra ở trình duyệt, không gửi lên server
    await api('POST', '/auth/register', {
      name: values.name,
      email: values.email,
      password: values.password,
    });

    // đăng ký xong server đã đăng nhập luôn (set cookie) → về trang ở ?next= hoặc trang chủ
    location.href = getNextUrl();
  } catch (err) {
    if (err.code === 'EMAIL_EXISTS') {
      // 409: server không gửi kèm tên ô → tự hiện dưới ô email
      showFieldErrors(form, { email: err.message });
      form.elements.email.focus();
    } else if (err.fields) {
      // 400: lỗi từng ô
      showFieldErrors(form, err.fields);
    } else {
      // 429 (đăng ký quá 5 lần / giờ), mất kết nối, lỗi server
      showAlert(alertBox, 'error', err.message);
    }

    submitBtn.disabled = false;
    submitBtn.textContent = 'Đăng ký';
  }
});
