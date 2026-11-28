// W1 — Trang chủ: bản đồ 63 tỉnh + danh sách tỉnh đang mở (màn nhỏ) + Giới thiệu
// Gọi API: GET /api/provinces

const mapBox = document.getElementById('map');
const mapStatus = document.getElementById('map-status');
const activeList = document.getElementById('active-provinces');

let map = null; // { container, svg, tooltip } sau khi tải bản đồ

async function loadHome() {
  showState(mapStatus, 'loading', 'Đang tải bản đồ…');
  activeList.innerHTML = '';

  try {
    // 1. tải file bản đồ (chỉ tải 1 lần)
    if (!map) map = await loadMap(mapBox);

    // 2. lấy 63 tỉnh
    const data = await api('GET', '/provinces');
    mapStatus.innerHTML = '';

    // 3. tô màu: tỉnh đang mở đậm + bấm được, tỉnh chưa mở xám
    paintMap(map, data.items, {
      getState: (p) => (p.is_active ? 'active' : 'inactive'),
      canClick: (p) => p.is_active,
      getTooltip: (p) => (p.is_active ? `${p.name} — ${p.place_count} địa điểm` : `${p.name} — Chưa mở`),
      onClick: (p) => {
        location.href = '/province.html?code=' + encodeURIComponent(p.code);
      },
    });

    // 4. danh sách tỉnh đang mở (hiện dưới bản đồ trên màn nhỏ)
    renderActiveList(data.items.filter((p) => p.is_active));
  } catch (err) {
    // lỗi: bản đồ (nếu đã tải được) để xám hết + nút Thử lại
    if (map) {
      paintMap(map, [], { getState: () => 'inactive', getTooltip: () => '' });
    }
    showState(mapStatus, 'error', 'Không tải được dữ liệu. ' + err.message, loadHome);
  }
}

// Thẻ tỉnh: ảnh bìa, tên, số địa điểm
function renderActiveList(provinces) {
  activeList.innerHTML = '';
  for (const p of provinces) {
    const card = document.createElement('a');
    card.className = 'province-item';
    card.href = '/province.html?code=' + encodeURIComponent(p.code);

    const img = document.createElement('img');
    img.src = imageOrDefault(p.cover_image);
    img.alt = '';
    img.loading = 'lazy';

    const info = document.createElement('div');
    const name = document.createElement('strong');
    name.textContent = p.name;
    const count = document.createElement('span');
    count.className = 'muted';
    count.textContent = `${p.place_count} địa điểm`;
    info.append(name, count);

    card.append(img, info);
    activeList.appendChild(card);
  }
}

loadHome();
