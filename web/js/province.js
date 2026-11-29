// W2 — Trang tỉnh (/province.html?code=VNHN)
// Gọi API: GET /api/provinces/:code, GET /api/places?province=<MÃ>
// Nội dung tỉnh: fetch(content_url) — file HTML tĩnh của nhóm trong web/provinces/<MÃ>.html
//   <p data-slot="lead">      → đoạn mô tả ngắn trên ảnh bìa
//   <div data-slot="facts">   → khung 3 thông tin (thời điểm tốt nhất, khí hậu, di chuyển)
//   phần còn lại              → bài giới thiệu chi tiết bên dưới

// Icon nét mảnh tự vẽ (SVG) cho khung 3 thông tin — dùng qua data-icon trong file nội dung
const FACT_ICONS = {
  calendar:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2"/>' +
    '<path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
  weather:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0Z"/>' +
    '<path d="M9 17.5v-6M15 6h4M15 10h3"/></svg>',
  transport:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3" width="14" height="14" rx="3"/>' +
    '<path d="M5 10.5h14M8.5 21l2-4M15.5 21l-2-4"/><circle cx="9" cy="13.8" r="0.6"/><circle cx="15" cy="13.8" r="0.6"/></svg>',
};

const code = (new URLSearchParams(location.search).get('code') || '').trim().toUpperCase();

const statusBox = document.getElementById('province-status');
const page = document.getElementById('province-page');
const crumb = document.getElementById('province-crumb');
const leadBox = document.getElementById('province-lead');
const factsBox = document.getElementById('province-facts');
const contentBox = document.getElementById('province-content');

async function loadProvince() {
  if (!code) {
    showState(statusBox, 'empty', 'Không tìm thấy tỉnh');
    return;
  }

  page.classList.add('hidden');
  showState(statusBox, 'loading');

  try {
    const province = await api('GET', '/provinces/' + encodeURIComponent(code));
    statusBox.innerHTML = '';
    renderProvince(province);
    page.classList.remove('hidden');

    loadContent(province.content_url);
    loadPlaces(province);
  } catch (err) {
    if (err.status === 404) {
      showState(statusBox, 'empty', 'Không tìm thấy tỉnh');
    } else {
      showState(statusBox, 'error', err.message, loadProvince);
    }
  }
}

// Điền thông tin tỉnh từ API
function renderProvince(p) {
  document.title = p.name + ' — TravelSpot';
  document.getElementById('province-name').textContent = p.name;
  crumb.textContent = p.name;

  const cover = document.getElementById('province-cover');
  cover.src = imageOrDefault(p.cover_image);
  cover.alt = 'Ảnh ' + p.name;

  document.getElementById('places-title').textContent = 'Địa điểm ở ' + p.name;
}

// Tải file nội dung tỉnh rồi chia vào 3 chỗ: mô tả ngắn, khung thông tin, bài chi tiết
async function loadContent(url) {
  contentBox.innerHTML = '<p class="muted">Đang tải bài giới thiệu…</p>';
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error('not found');

    // file của nhóm, không phải chữ người dùng nhập → được dùng innerHTML
    const temp = document.createElement('div');
    temp.innerHTML = await res.text();

    const lead = temp.querySelector('[data-slot="lead"]');
    if (lead) {
      leadBox.innerHTML = '';
      leadBox.appendChild(lead);
    }

    const facts = temp.querySelector('[data-slot="facts"]');
    if (facts) {
      factsBox.innerHTML = facts.innerHTML;
      factsBox.querySelectorAll('.fact-icon[data-icon]').forEach((el) => {
        el.innerHTML = FACT_ICONS[el.dataset.icon] || '';
      });
      factsBox.classList.remove('hidden');
      facts.remove();
    }

    contentBox.innerHTML = temp.innerHTML.trim() ? temp.innerHTML : '';
  } catch {
    contentBox.innerHTML = '';
    const p = document.createElement('p');
    p.className = 'muted';
    p.textContent = 'Chưa có bài giới thiệu.';
    contentBox.appendChild(p);
  }
}

// ============ Địa điểm của tỉnh ============
const placesStatus = document.getElementById('places-status');
const placesGrid = document.getElementById('places-grid');
const chips = document.querySelectorAll('#category-chips .chip');
let allPlaces = [];
let currentCategory = '';

// Lấy hết địa điểm của tỉnh 1 lần (mỗi tỉnh ít địa điểm), lọc theo loại ngay trên trình duyệt
async function loadPlaces(province) {
  placesGrid.innerHTML = '';
  showState(placesStatus, 'loading', 'Đang tải địa điểm…');
  try {
    const data = await api('GET', '/places?province=' + encodeURIComponent(province.code));
    allPlaces = data.items;
    placesStatus.innerHTML = '';
    updateChipCounts();
    renderPlaces();
  } catch (err) {
    showState(placesStatus, 'error', err.message, () => loadPlaces(province));
  }
}

// Số lượng trên từng chip, vd "Ăn uống (1)"
function updateChipCounts() {
  chips.forEach((chip) => {
    const cat = chip.dataset.category;
    const n = cat ? allPlaces.filter((p) => p.category === cat).length : allPlaces.length;
    const label = cat ? CATEGORY_NAMES[cat] : 'Tất cả';
    chip.textContent = `${label} (${n})`;
  });
}

function renderPlaces() {
  const list = currentCategory ? allPlaces.filter((p) => p.category === currentCategory) : allPlaces;
  placesGrid.innerHTML = '';
  if (list.length === 0) {
    showState(placesStatus, 'empty', 'Chưa có địa điểm nào trong mục này.');
    return;
  }
  placesStatus.innerHTML = '';
  list.forEach((place) => placesGrid.appendChild(createPlaceCard(place)));
}

chips.forEach((chip) => {
  chip.addEventListener('click', () => {
    currentCategory = chip.dataset.category;
    chips.forEach((c) => c.classList.toggle('active', c === chip));
    renderPlaces();
  });
});

loadProvince();
