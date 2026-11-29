// W8 — Travel Map (/travel-map.html) — phải đăng nhập, admin không dùng
// Gọi API: GET /api/provinces (có is_visited vì đã đăng nhập), GET /api/me/visited,
//          PUT / DELETE /api/me/visited/:code
// Màu: đã đến (đỏ) · đang mở chưa đến (hồng) · chưa mở (xám)

const statusBox = document.getElementById('tm-status');
const pageBox = document.getElementById('tm-page');
const alertBox = document.getElementById('tm-alert');

let map = null;
let provinces = []; // 63 tỉnh từ API, is_visited được cập nhật sau mỗi lần bấm
let busy = new Set(); // mã tỉnh đang gửi yêu cầu, tránh bấm 2 lần liên tiếp

async function loadTravelMap() {
  showState(statusBox, 'loading');
  pageBox.classList.add('hidden');

  // phải đăng nhập; admin không có Travel Map
  const user = await getCurrentUser();
  if (!user) {
    goToLogin();
    return;
  }
  if (user.role === 'admin') {
    showState(statusBox, 'empty', 'Tài khoản quản trị không dùng Travel Map.');
    return;
  }

  try {
    if (!map) map = await loadMap(document.getElementById('map'));
    const [provinceData, visitedData] = await Promise.all([
      api('GET', '/provinces'),
      api('GET', '/me/visited'),
    ]);
    provinces = provinceData.items;

    statusBox.innerHTML = '';
    pageBox.classList.remove('hidden');
    renderAll(visitedData.visited_count, visitedData.total);
  } catch (err) {
    if (err.status === 401) {
      goToLogin();
      return;
    }
    showState(statusBox, 'error', 'Không tải được dữ liệu. ' + err.message, loadTravelMap);
  }
}

// Bấm được: tỉnh đang mở, hoặc tỉnh đã đến nhưng sau đó bị tắt (vẫn cho bỏ đánh dấu)
function canToggle(p) {
  return p.is_active || p.is_visited;
}

function renderAll(visitedCount, total) {
  // bản đồ
  paintMap(map, provinces, {
    getState: (p) => (p.is_visited ? 'visited' : p.is_active ? 'active' : 'inactive'),
    canClick: canToggle,
    getTooltip: (p) => {
      if (p.is_visited) return `${p.name} — Đã đến (bấm để bỏ)`;
      if (p.is_active) return `${p.name} — Bấm để đánh dấu đã đến`;
      return `${p.name} — Chưa mở`;
    },
    onClick: toggleVisited,
  });

  // số liệu + thanh tiến độ
  document.getElementById('visited-count').textContent = visitedCount;
  document.getElementById('total-count').textContent = total;
  const percent = total ? Math.round((visitedCount / total) * 100) : 0;
  document.getElementById('progress-fill').style.width = percent + '%';
  const bar = document.getElementById('progress');
  bar.setAttribute('aria-valuemax', String(total));
  bar.setAttribute('aria-valuenow', String(visitedCount));
  document.getElementById('visited-percent').textContent = `Bạn đã khám phá ${percent}% Việt Nam`;

}

// Bấm tỉnh: chưa đến → PUT, đã đến → DELETE
async function toggleVisited(p) {
  if (busy.has(p.code)) return;
  busy.add(p.code);
  hideAlert(alertBox);

  try {
    const method = p.is_visited ? 'DELETE' : 'PUT';
    const data = await api(method, '/me/visited/' + encodeURIComponent(p.code));
    p.is_visited = data.is_visited;
    busy.delete(p.code);
    renderAll(data.visited_count, data.total);
  } catch (err) {
    busy.delete(p.code);
    if (err.status === 401) {
      goToLogin();
      return;
    }
    showAlert(alertBox, 'error', err.message);
  }
}

loadTravelMap();
