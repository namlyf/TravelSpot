// W9 — Liên hệ (/contact)
// Gọi API: GET /api/auth/me (qua getCurrentUser), POST /api/contacts
// Guest tự nhập; User được điền sẵn họ tên + email (vẫn sửa được); admin không gửi.

const form = document.getElementById('contact-form');
const alertBox = document.getElementById('contact-alert');
const submitBtn = document.getElementById('contact-submit');
const messageInput = document.getElementById('message');
const counter = document.getElementById('char-count');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// 1. Khi mở trang: điền sẵn nếu đã đăng nhập; admin thì ẩn form
getCurrentUser().then((user) => {
  if (!user) return;
  if (user.role === 'admin') {
    form.classList.add('hidden');
    document.getElementById('admin-note').classList.remove('hidden');
    return;
  }
  form.elements.name.value = user.name;
  form.elements.email.value = user.email;
});

// đếm ký tự nội dung
function updateCounter() {
  counter.textContent = `${messageInput.value.length} / 2000`;
}
messageInput.addEventListener('input', updateCounter);

// Kiểm tra trên trình duyệt (cùng điều kiện với server)
function checkInput(v) {
  const fields = {};
  if (v.name.length < 2 || v.name.length > 50) fields.name = 'Họ tên phải từ 2 đến 50 ký tự';
  if (!EMAIL_REGEX.test(v.email) || v.email.length > 100) fields.email = 'Email không hợp lệ';
  if (v.message.length < 10 || v.message.length > 2000) fields.message = 'Nội dung phải từ 10 đến 2000 ký tự';
  return fields;
}

// 2. Khi bấm Gửi
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  hideAlert(alertBox);

  const values = {
    name: form.elements.name.value.trim(),
    email: form.elements.email.value.trim(),
    message: messageInput.value.trim(),
  };

  const fields = checkInput(values);
  if (Object.keys(fields).length > 0) {
    showFieldErrors(form, fields);
    return;
  }
  clearFieldErrors(form);

  submitBtn.disabled = true;
  submitBtn.textContent = 'Đang gửi…';

  try {
    await api('POST', '/contacts', values);
    showAlert(alertBox, 'success', 'Cảm ơn bạn đã góp ý! Chúng tôi sẽ phản hồi qua email sớm nhất.');
    messageInput.value = ''; // giữ họ tên, email để gửi tiếp nếu cần
    updateCounter();
  } catch (err) {
    if (err.fields) {
      showFieldErrors(form, err.fields);
    } else {
      // 429: gửi quá 3 lần trong 10 phút · mất kết nối · lỗi server
      showAlert(alertBox, 'error', err.message);
    }
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Gửi ý kiến';
  }
});
