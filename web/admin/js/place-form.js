// A3 — Thêm / sửa địa điểm (/admin/place-form.html, sửa: ?id=<id>)
// Gọi API:
//   GET  /api/provinces?active=1   → ô chọn tỉnh (chỉ tỉnh đang mở)
//   GET  /api/places/:id           → điền sẵn khi sửa (tỉnh tắt trả 404 → nút Sửa ở A2 đã khoá)
//   POST /api/admin/places         → thêm (multipart/form-data)
//   PUT  /api/admin/places/:id     → sửa (gửi đủ các ô; không chọn ảnh mới thì giữ ảnh cũ)

const placeId = new URLSearchParams(location.search).get('id');
const isEdit = !!placeId;

const form = document.getElementById('place-form');
const statusBox = document.getElementById('form-status');
const alertBox = document.getElementById('form-alert');
const saveBtn = document.getElementById('save-btn');
const coverInput = document.getElementById('cover');
const coverPreview = document.getElementById('cover-preview');
const coverNote = document.getElementById('cover-note');

const MAX_SIZE = 2 * 1024 * 1024; // 2 MB
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

async function loadForm() {
  showState(statusBox, 'loading');

  try {
    // ô chọn tỉnh
    const provinceData = await api('GET', '/provinces?active=1');
    const select = form.elements.province_id;
    provinceData.items.forEach((p) => select.add(new Option(p.name, p.id)));

    if (isEdit) {
      document.getElementById('form-title').textContent = 'Sửa địa điểm';
      document.title = 'Sửa địa điểm — Quản trị TravelSpot';

      const place = await api('GET', '/places/' + encodeURIComponent(placeId));
      // API chi tiết chỉ có mã tỉnh → tìm id tỉnh
      const province = provinceData.items.find((p) => p.code === place.province.code);
      select.value = province ? province.id : '';
      form.elements.category.value = place.category;
      form.elements.name.value = place.name;
      form.elements.address.value = place.address;
      form.elements.description.value = place.description || '';
      if (place.cover_image) {
        coverPreview.src = place.cover_image;
        coverNote.textContent = 'Đang dùng ảnh hiện tại. Chọn file mới để thay.';
      }
    }

    statusBox.innerHTML = '';
    form.classList.remove('hidden');
  } catch (err) {
    if (err.status === 404) {
      showState(statusBox, 'empty', 'Không tìm thấy địa điểm (hoặc tỉnh của địa điểm đang tắt).');
    } else {
      showState(statusBox, 'error', err.message, () => location.reload());
    }
  }
}

// Sửa ô nào thì xoá lỗi của ô đó
form.addEventListener('input', (e) => clearOneError(e.target.name));
form.addEventListener('change', (e) => {
  if (e.target.name !== 'cover') clearOneError(e.target.name);
});

function clearOneError(name) {
  if (!name) return;
  const box = form.querySelector(`.field-error[data-for="${name}"]`);
  if (box) box.textContent = '';
  form.elements[name].classList.remove('is-invalid');
}

// Chọn ảnh: kiểm tra loại + dung lượng, xem trước
coverInput.addEventListener('change', () => {
  const box = form.querySelector('.field-error[data-for="cover"]');
  box.textContent = '';
  coverInput.classList.remove('is-invalid');

  const file = coverInput.files[0];
  if (!file) return;

  const error = checkImage(file);
  if (error) {
    box.textContent = error;
    coverInput.classList.add('is-invalid');
    coverInput.value = ''; // bỏ file sai
    return;
  }

  coverPreview.src = URL.createObjectURL(file);
  coverNote.textContent = `${file.name} · ${(file.size / 1024 / 1024).toFixed(2)} MB`;
});

function checkImage(file) {
  if (!IMAGE_TYPES.includes(file.type)) return 'Chỉ nhận ảnh JPG, PNG hoặc WebP';
  if (file.size > MAX_SIZE) return 'Ảnh vượt quá 2 MB';
  return '';
}

// Kiểm tra các ô (cùng điều kiện với server)
function checkInput(v) {
  const fields = {};
  if (!v.province_id) fields.province_id = 'Vui lòng chọn tỉnh';
  if (!v.category) fields.category = 'Vui lòng chọn loại';
  if (v.name.length < 2 || v.name.length > 150) fields.name = 'Tên phải từ 2 đến 150 ký tự';
  if (!v.address || v.address.length > 255) fields.address = 'Địa chỉ là bắt buộc, tối đa 255 ký tự';
  if (v.description.length > 5000) fields.description = 'Mô tả tối đa 5000 ký tự';
  return fields;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  hideAlert(alertBox);

  const values = {
    province_id: form.elements.province_id.value,
    category: form.elements.category.value,
    name: form.elements.name.value.trim(),
    address: form.elements.address.value.trim(),
    description: form.elements.description.value.trim(),
  };

  const fields = checkInput(values);
  if (Object.keys(fields).length > 0) {
    showFieldErrors(form, fields);
    return;
  }
  clearFieldErrors(form);

  // gom vào FormData; ảnh chỉ gửi khi có chọn file
  const body = new FormData();
  for (const [key, value] of Object.entries(values)) body.append(key, value);
  if (coverInput.files[0]) body.append('cover', coverInput.files[0]);

  saveBtn.disabled = true;
  saveBtn.textContent = 'Đang lưu…';

  try {
    if (isEdit) {
      await api('PUT', '/admin/places/' + encodeURIComponent(placeId), body);
    } else {
      await api('POST', '/admin/places', body);
    }
    sessionStorage.setItem('admin-flash', `Đã lưu "${values.name}"`);
    location.href = '/admin/places.html';
  } catch (err) {
    if (err.code === 'FILE_TOO_LARGE' || err.code === 'UNSUPPORTED_FILE') {
      showFieldErrors(form, { cover: err.message });
    } else if (err.code === 'PROVINCE_INACTIVE') {
      showFieldErrors(form, { province_id: err.message });
    } else if (err.fields) {
      showFieldErrors(form, err.fields);
    } else {
      showAlert(alertBox, 'error', err.message);
    }
    saveBtn.disabled = false;
    saveBtn.textContent = 'Lưu địa điểm';
  }
});

initAdmin('places').then((admin) => {
  if (admin) loadForm();
});
