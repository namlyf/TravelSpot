// Gọi API dùng chung cho mọi trang (theo docs/frontend-guide.md)
// Thành công: trả về data. Lỗi: ném lỗi có err.status, err.code, err.fields, err.message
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

  // server luôn trả JSON; phòng trường hợp lỗi lạ không phải JSON
  let json;
  try {
    json = await res.json();
  } catch {
    const err = new Error('Máy chủ trả dữ liệu không hợp lệ');
    err.status = res.status;
    throw err;
  }

  if (!res.ok) {
    const err = new Error(json.error.message);
    err.status = res.status;
    err.code = json.error.code;
    err.fields = json.error.fields;
    throw err;
  }
  return json.data;
}

// Chuyển sang trang đăng nhập, đăng nhập xong quay lại trang đang đứng
function goToLogin() {
  const next = location.pathname + location.search;
  location.href = '/login.html?next=' + encodeURIComponent(next);
}

// Đọc ?next= trên địa chỉ trang (trang quay lại sau khi đăng nhập / đăng ký)
// Chỉ nhận đường dẫn trong web mình ("/..."), không nhận "//trang-la.com" hay "https://..."
function getNextUrl() {
  const next = new URLSearchParams(location.search).get('next');
  if (next && next.startsWith('/') && !next.startsWith('//')) return next;
  return '/';
}

// Hiện lỗi từng ô của form (err.fields), vd { email: 'Email không hợp lệ' }
// Mỗi ô cần có <div class="field-error" data-for="<tên ô>"></div> ngay bên dưới
function showFieldErrors(form, fields) {
  clearFieldErrors(form);
  if (!fields) return;
  for (const [name, message] of Object.entries(fields)) {
    const input = form.elements[name];
    const box = form.querySelector(`.field-error[data-for="${name}"]`);
    if (input) input.classList.add('is-invalid');
    if (box) box.textContent = message;
  }
}

function clearFieldErrors(form) {
  form.querySelectorAll('.is-invalid').forEach((el) => el.classList.remove('is-invalid'));
  form.querySelectorAll('.field-error').forEach((el) => (el.textContent = ''));
}

// Hiện / ẩn hộp thông báo (class "alert alert-error" hoặc "alert alert-success")
function showAlert(el, type, message) {
  el.className = 'alert alert-' + type;
  el.textContent = message;
}

function hideAlert(el) {
  el.className = 'hidden';
  el.textContent = '';
}

// Tên loại địa điểm
const CATEGORY_NAMES = { EAT: 'Ăn uống', VISIT: 'Du lịch', STAY: 'Chỗ ở' };

// Ảnh trống → ảnh mặc định
function imageOrDefault(url) {
  return url || '/assets/no-image.svg';
}

// Ngày giờ server (giờ quốc tế) → ngày Việt Nam, vd 28/11/2026
function formatDate(iso) {
  return new Date(iso).toLocaleDateString('vi-VN');
}

// Hiện trạng thái đang tải / lỗi / rỗng trong 1 khối
// type: 'loading' | 'error' | 'empty'; onRetry: hàm chạy khi bấm "Thử lại" (chỉ dùng khi lỗi)
function showState(el, type, message, onRetry) {
  el.innerHTML = '';
  const box = document.createElement('div');
  box.className = 'state' + (type === 'error' ? ' state-error' : '');

  const text = document.createElement('p');
  text.textContent = message || (type === 'loading' ? 'Đang tải…' : '');
  box.appendChild(text);

  if (type === 'error' && onRetry) {
    const btn = document.createElement('button');
    btn.className = 'btn';
    btn.textContent = 'Thử lại';
    btn.addEventListener('click', onRetry);
    box.appendChild(btn);
  }
  el.appendChild(box);
}
