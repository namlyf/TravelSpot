// A5 — Quản lý đánh giá (/admin/reviews.html)
// Gọi API: GET /api/admin/reviews (lấy hết 1 lần, mới nhất trước), DELETE /api/admin/reviews/:id
// Lọc theo địa điểm ngay trên trình duyệt. Nội dung đánh giá luôn gán bằng textContent.

const statusBox = document.getElementById('reviews-status');
const table = document.getElementById('reviews-table');
const tbody = document.getElementById('reviews-body');
const placeSelect = document.getElementById('filter-place');

let reviews = [];

async function loadReviews() {
  showState(statusBox, 'loading');
  table.classList.add('hidden');
  try {
    const data = await api('GET', '/admin/reviews');
    reviews = data.items;
    statusBox.innerHTML = '';
    table.classList.remove('hidden');
    fillPlaceOptions();
    render();
  } catch (err) {
    showState(statusBox, 'error', err.message, loadReviews);
  }
}

// Ô lọc: các địa điểm đang có đánh giá (giữ lựa chọn cũ nếu còn)
function fillPlaceOptions() {
  const current = placeSelect.value;
  const seen = {};
  reviews.forEach((r) => (seen[r.place.id] = r.place.name));
  placeSelect.length = 1; // giữ "Tất cả địa điểm"
  Object.entries(seen)
    .sort((a, b) => a[1].localeCompare(b[1], 'vi'))
    .forEach(([id, name]) => placeSelect.add(new Option(name, id)));
  placeSelect.value = seen[current] ? current : '';
}

function render() {
  const placeId = Number(placeSelect.value);
  const list = placeId ? reviews.filter((r) => r.place.id === placeId) : reviews;

  document.getElementById('reviews-count').textContent = `${list.length} / ${reviews.length} đánh giá`;
  tbody.innerHTML = '';

  if (list.length === 0) {
    const td = tbody.insertRow().insertCell();
    td.colSpan = 6;
    td.className = 'muted';
    td.textContent = 'Chưa có đánh giá nào.';
    return;
  }

  list.forEach((r) => {
    const tr = tbody.insertRow();

    tr.insertCell().textContent = formatDate(r.created_at);

    // người viết: tên + email
    const userCell = tr.insertCell();
    const name = document.createElement('div');
    name.textContent = r.user.name;
    const email = document.createElement('div');
    email.className = 'muted small';
    email.textContent = r.user.email;
    userCell.append(name, email);

    // địa điểm (bấm → xem trên web)
    const placeCell = tr.insertCell();
    const link = document.createElement('a');
    link.href = '/place.html?id=' + r.place.id;
    link.target = '_blank';
    link.textContent = r.place.name;
    placeCell.appendChild(link);

    const stars = tr.insertCell();
    stars.className = 'stars nowrap';
    stars.textContent = '★'.repeat(r.rating) + '☆'.repeat(5 - r.rating);

    // nội dung (rút gọn 3 dòng, rê chuột xem đủ)
    const contentCell = tr.insertCell();
    const content = document.createElement('div');
    content.className = 'review-text';
    content.textContent = r.content || '(không có nội dung)';
    if (!r.content) content.classList.add('muted');
    content.title = r.content || '';
    contentCell.appendChild(content);

    const actions = tr.insertCell();
    actions.className = 'actions';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-sm btn-danger';
    btn.textContent = 'Xoá';
    btn.addEventListener('click', () => deleteReview(r));
    actions.appendChild(btn);
  });
}

async function deleteReview(r) {
  const ok = await confirmDialog({
    title: 'Xoá đánh giá này?',
    message: `Đánh giá ${r.rating} sao của ${r.user.name} cho "${r.place.name}" sẽ bị xoá vĩnh viễn.`,
    confirmText: 'Xoá đánh giá',
    danger: true,
  });
  if (!ok) return;

  try {
    await api('DELETE', '/admin/reviews/' + r.id);
    reviews = reviews.filter((x) => x.id !== r.id);
    fillPlaceOptions();
    render();
    toast('Đã xoá đánh giá');
  } catch (err) {
    toast(err.message, 'error');
  }
}

placeSelect.addEventListener('change', render);

initAdmin('reviews').then((admin) => {
  if (admin) loadReviews();
});
