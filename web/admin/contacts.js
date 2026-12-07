// A6 — Phản hồi liên hệ (/admin/contacts.html)
// Gọi API: GET /api/admin/contacts (lấy hết 1 lần, mới nhất trước),
//          PATCH /api/admin/contacts/:id/read { is_read }
// "Chỉ xem chưa đọc" lọc ngay trên trình duyệt. Chữ người dùng gửi luôn gán bằng textContent.

const statusBox = document.getElementById('contacts-status');
const listBox = document.getElementById('contact-list');
const onlyUnread = document.getElementById('only-unread');

let contacts = [];

async function loadContacts() {
  showState(statusBox, 'loading');
  try {
    const data = await api('GET', '/admin/contacts');
    contacts = data.items;
    statusBox.innerHTML = '';
    render();
  } catch (err) {
    showState(statusBox, 'error', err.message, loadContacts);
  }
}

function render() {
  const unread = contacts.filter((c) => !c.is_read).length;
  document.getElementById('contacts-count').textContent = `${contacts.length} phản hồi · ${unread} chưa đọc`;
  setNavCount('contacts', unread);

  const list = onlyUnread.checked ? contacts.filter((c) => !c.is_read) : contacts;
  listBox.innerHTML = '';

  if (list.length === 0) {
    showState(statusBox, 'empty', onlyUnread.checked ? 'Không còn phản hồi chưa đọc.' : 'Chưa có phản hồi nào.');
    return;
  }
  statusBox.innerHTML = '';
  list.forEach((c) => listBox.appendChild(createItem(c)));
}

function createItem(c) {
  const item = document.createElement('article');
  item.className = 'contact-msg' + (c.is_read ? '' : ' is-unread');

  // dòng đầu: tên, nhãn, email, ngày
  const head = document.createElement('div');
  head.className = 'contact-msg-head';

  const name = document.createElement('strong');
  name.textContent = c.name;

  const tag = document.createElement('span');
  tag.className = c.user_id ? 'badge' : 'tag-muted';
  tag.textContent = c.user_id ? 'Thành viên' : 'Khách';

  const email = document.createElement('a');
  email.href = 'mailto:' + c.email;
  email.textContent = c.email;

  const date = document.createElement('span');
  date.className = 'muted small contact-msg-date';
  date.textContent = new Date(c.created_at).toLocaleString('vi-VN');

  head.append(name, tag, email, date);

  // nội dung
  const message = document.createElement('p');
  message.className = 'contact-msg-text';
  message.textContent = c.message;

  // nút đánh dấu
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'btn btn-sm' + (c.is_read ? '' : ' btn-primary');
  btn.textContent = c.is_read ? 'Đánh dấu chưa đọc' : 'Đánh dấu đã đọc';
  btn.addEventListener('click', () => toggleRead(c, btn));

  item.append(head, message, btn);
  return item;
}

async function toggleRead(c, btn) {
  btn.disabled = true;
  try {
    const data = await api('PATCH', `/admin/contacts/${c.id}/read`, { is_read: !c.is_read });
    c.is_read = data.is_read;
    render();
  } catch (err) {
    btn.disabled = false;
    toast(err.message, 'error');
  }
}

onlyUnread.addEventListener('change', render);

initAdmin('contacts').then((admin) => {
  if (admin) loadContacts();
});
