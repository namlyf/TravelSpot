// A1 — Dashboard (/admin/)
// Gọi API: GET /api/admin/stats → điền 6 ô số liệu

const statusBox = document.getElementById('dash-status');
const content = document.getElementById('dash-content');

async function loadDashboard() {
  showState(statusBox, 'loading');
  content.classList.add('hidden');

  try {
    const s = await api('GET', '/admin/stats');

    document.getElementById('s-total-views').textContent = s.total_views; // đề: số view của toàn bộ website
    document.getElementById('s-today-views').textContent = s.today_views;
    document.getElementById('s-users').textContent = s.users;
    document.getElementById('s-places').textContent = s.places;
    document.getElementById('s-provinces').textContent = `${s.active_provinces} / ${s.total_provinces}`;
    document.getElementById('s-unread').textContent = s.unread_contacts;
    setNavCount('contacts', s.unread_contacts); // số cạnh menu Phản hồi

    statusBox.innerHTML = '';
    content.classList.remove('hidden');
  } catch (err) {
    showState(statusBox, 'error', 'Không tải được số liệu. ' + err.message, loadDashboard);
  }
}

initAdmin('dashboard').then((admin) => {
  if (!admin) return;
  document.getElementById('refresh-btn').addEventListener('click', loadDashboard);
  loadDashboard();
});
