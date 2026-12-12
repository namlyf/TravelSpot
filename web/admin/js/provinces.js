// A4 — Quản lý tỉnh (/admin/provinces.html)
// Gọi API: GET /api/provinces (63 tỉnh), PATCH /api/admin/provinces/:id { is_active }
// Tắt tỉnh: hỏi trước (địa điểm bị ẩn khỏi web, không bị xoá). Lỗi → công tắc trả về như cũ.

const statusBox = document.getElementById('provinces-status');
const table = document.getElementById('provinces-table');
const tbody = document.getElementById('provinces-body');
const qInput = document.getElementById('filter-q');
const statusSelect = document.getElementById('filter-status');

let provinces = [];

async function loadProvinces() {
  showState(statusBox, 'loading');
  table.classList.add('hidden');
  try {
    const data = await api('GET', '/provinces');
    provinces = data.items;
    statusBox.innerHTML = '';
    table.classList.remove('hidden');
    render();
  } catch (err) {
    showState(statusBox, 'error', err.message, loadProvinces);
  }
}

function render() {
  const activeCount = provinces.filter((p) => p.is_active).length;
  document.getElementById('active-count').textContent = `Đang mở ${activeCount} / ${provinces.length} tỉnh`;

  const q = qInput.value.trim().toLowerCase();
  const status = statusSelect.value;
  const list = provinces.filter(
    (p) =>
      (!q || p.name.toLowerCase().includes(q)) &&
      (!status || (status === 'on' ? p.is_active : !p.is_active))
  );

  tbody.innerHTML = '';
  if (list.length === 0) {
    const td = tbody.insertRow().insertCell();
    td.colSpan = 4;
    td.className = 'muted';
    td.textContent = 'Không có tỉnh phù hợp.';
    return;
  }

  list.forEach((p) => {
    const tr = tbody.insertRow();
    tr.insertCell().textContent = p.name;
    tr.insertCell().textContent = p.code;

    const count = tr.insertCell();
    count.className = 'num';
    count.textContent = p.place_count;

    // công tắc bật / tắt
    const cell = tr.insertCell();
    cell.className = 'actions';
    const label = document.createElement('label');
    label.className = 'switch';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.setAttribute('role', 'switch');
    input.checked = p.is_active;
    input.setAttribute('aria-label', 'Mở ' + p.name + ' trên web');
    input.addEventListener('change', () => toggleProvince(p, input));
    const slider = document.createElement('span');
    slider.className = 'switch-slider';
    label.append(input, slider);
    cell.appendChild(label);
  });
}

async function toggleProvince(p, input) {
  const turnOn = input.checked;

  // tắt thì hỏi trước
  if (!turnOn) {
    const ok = await confirmDialog({
      title: `Tắt ${p.name}?`,
      message: `${p.place_count} địa điểm của tỉnh này sẽ bị ẩn khỏi trang web (không bị xoá). Bật lại thì hiện lại như cũ.`,
      confirmText: 'Tắt tỉnh',
      danger: true,
    });
    if (!ok) {
      input.checked = true; // huỷ → trả công tắc về
      return;
    }
  }

  input.disabled = true;
  try {
    const updated = await api('PATCH', '/admin/provinces/' + p.id, { is_active: turnOn });
    p.is_active = updated.is_active;
    render();
    toast(p.is_active ? `Đã mở ${p.name}` : `Đã tắt ${p.name}`);
  } catch (err) {
    input.checked = !turnOn; // lỗi → trả công tắc về
    input.disabled = false;
    toast(err.message, 'error');
  }
}

qInput.addEventListener('input', render);
statusSelect.addEventListener('change', render);

initAdmin('provinces').then((admin) => {
  if (admin) loadProvinces();
});
