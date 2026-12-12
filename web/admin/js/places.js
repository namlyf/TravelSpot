// A2 — Quản lý địa điểm (/admin/places.html)
// Gọi API: GET /api/admin/places (lấy hết 1 lần, gồm cả tỉnh đang tắt), DELETE /api/admin/places/:id
// Lọc theo tên / tỉnh / loại ngay trên trình duyệt.
// Địa điểm thuộc tỉnh đang tắt: nút Sửa mờ (form sửa dùng GET /api/places/:id → tỉnh tắt trả 404, chốt 01/12).

const statusBox = document.getElementById('places-status');
const table = document.getElementById('places-table');
const tbody = document.getElementById('places-body');
const qInput = document.getElementById('filter-q');
const provinceSelect = document.getElementById('filter-province');
const categorySelect = document.getElementById('filter-category');

let places = [];

async function loadPlaces() {
  showState(statusBox, 'loading');
  table.classList.add('hidden');
  try {
    const data = await api('GET', '/admin/places');
    places = data.items;
    statusBox.innerHTML = '';
    table.classList.remove('hidden');
    fillProvinceOptions();
    render();
  } catch (err) {
    showState(statusBox, 'error', err.message, loadPlaces);
  }
}

// Ô chọn tỉnh: chỉ các tỉnh đang có địa điểm
function fillProvinceOptions() {
  const seen = {};
  places.forEach((p) => (seen[p.province.code] = p.province.name));
  provinceSelect.length = 1; // giữ lại "Tất cả tỉnh"
  Object.entries(seen)
    .sort((a, b) => a[1].localeCompare(b[1], 'vi'))
    .forEach(([code, name]) => provinceSelect.add(new Option(name, code)));
}

function render() {
  const q = qInput.value.trim().toLowerCase();
  const province = provinceSelect.value;
  const category = categorySelect.value;

  const list = places.filter(
    (p) =>
      (!q || p.name.toLowerCase().includes(q)) &&
      (!province || p.province.code === province) &&
      (!category || p.category === category)
  );

  document.getElementById('places-count').textContent = `${list.length} / ${places.length} địa điểm`;
  tbody.innerHTML = '';

  if (list.length === 0) {
    const tr = tbody.insertRow();
    const td = tr.insertCell();
    td.colSpan = 6;
    td.className = 'muted';
    td.textContent = places.length ? 'Không có địa điểm phù hợp.' : 'Chưa có địa điểm nào.';
    return;
  }

  list.forEach((p) => tbody.appendChild(createRow(p)));
}

function createRow(p) {
  const tr = document.createElement('tr');

  // ảnh nhỏ
  const img = document.createElement('img');
  img.className = 'thumb';
  img.src = imageOrDefault(p.cover_image);
  img.alt = '';
  tr.insertCell().appendChild(img);

  // tên (bấm → xem trên web, chỉ khi tỉnh đang mở)
  const nameCell = tr.insertCell();
  if (p.province.is_active) {
    const link = document.createElement('a');
    link.href = '/place.html?id=' + p.id;
    link.target = '_blank';
    link.textContent = p.name;
    nameCell.appendChild(link);
  } else {
    nameCell.textContent = p.name;
  }

  tr.insertCell().textContent = CATEGORY_NAMES[p.category];

  // tỉnh + nhãn "Tỉnh đang tắt"
  const provinceCell = tr.insertCell();
  provinceCell.textContent = p.province.name + ' ';
  if (!p.province.is_active) {
    const tag = document.createElement('span');
    tag.className = 'tag-muted';
    tag.textContent = 'Tỉnh đang tắt';
    provinceCell.appendChild(tag);
  }

  const ratingCell = tr.insertCell();
  ratingCell.className = 'num';
  ratingCell.textContent = p.avg_rating === null ? '–' : `★ ${p.avg_rating} (${p.review_count})`;

  // Sửa / Xoá
  const actions = tr.insertCell();
  actions.className = 'actions';

  const editBtn = document.createElement('a');
  editBtn.className = 'btn btn-sm';
  editBtn.textContent = 'Sửa';
  if (p.province.is_active) {
    editBtn.href = '/admin/place-form.html?id=' + p.id;
  } else {
    editBtn.classList.add('is-disabled');
    editBtn.title = 'Bật tỉnh để sửa';
    editBtn.setAttribute('aria-disabled', 'true');
  }

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'btn btn-sm btn-danger';
  deleteBtn.textContent = 'Xoá';
  deleteBtn.addEventListener('click', () => deletePlace(p));

  actions.append(editBtn, ' ', deleteBtn);
  return tr;
}

async function deletePlace(p) {
  const ok = await confirmDialog({
    title: `Xoá "${p.name}"?`,
    message: `Toàn bộ ${p.review_count} đánh giá và ảnh bìa sẽ bị xoá vĩnh viễn.`,
    confirmText: 'Xoá vĩnh viễn',
    danger: true,
  });
  if (!ok) return;

  try {
    await api('DELETE', '/admin/places/' + p.id);
    places = places.filter((x) => x.id !== p.id);
    fillProvinceOptions();
    render();
    toast('Đã xoá ' + p.name);
  } catch (err) {
    toast(err.message, 'error');
  }
}

qInput.addEventListener('input', render);
provinceSelect.addEventListener('change', render);
categorySelect.addEventListener('change', render);

initAdmin('places').then((admin) => {
  if (admin) loadPlaces();
});
