// Khung chung trang quản trị (/admin/*) — nạp sau /js/api.js
//
// Mỗi trang admin có:
//   <body class="admin">
//     <div class="admin-layout">
//       <aside id="admin-sidebar" class="admin-sidebar"></aside>
//       <main id="admin-main" class="admin-main"> ...nội dung... </main>
//     </div>
// rồi gọi:  const admin = await initAdmin('places');   // khoá menu đang mở
//           if (!admin) return;                         // không phải admin → dừng
//
// Hàm dùng chung: initAdmin, confirmDialog, toast, flashAfterRedirect

const ADMIN_MENU = [
  {
    key: 'dashboard',
    href: '/admin/',
    text: 'Dashboard',
    icon: '<rect x="3.5" y="3.5" width="7" height="8" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="5" rx="1.5"/><rect x="13.5" y="11.5" width="7" height="9" rx="1.5"/><rect x="3.5" y="14.5" width="7" height="6" rx="1.5"/>',
  },
  {
    key: 'places',
    href: '/admin/places.html',
    text: 'Địa điểm',
    icon: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/>',
  },
  {
    key: 'provinces',
    href: '/admin/provinces.html',
    text: 'Tỉnh thành',
    icon: '<path d="M3.5 6.5 9 4l6 2.5 5.5-2.5v13.5L15 20l-6-2.5-5.5 2.5Z"/><path d="M9 4v13.5M15 6.5V20"/>',
  },
  {
    key: 'reviews',
    href: '/admin/reviews.html',
    text: 'Đánh giá',
    icon: '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9Z"/>',
  },
  {
    key: 'contacts',
    href: '/admin/contacts.html',
    text: 'Phản hồi',
    icon: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5"/>',
  },
];

const ICON_HOME = '<path d="M4 11 12 4l8 7"/><path d="M6 9.5V20h12V9.5"/>';
const ICON_LOGOUT = '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/><path d="M9 8l-4 4 4 4M5 12h10"/>';

function svgIcon(paths) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
}

// Kiểm tra quyền + vẽ menu. Trả về user admin, hoặc null nếu không được vào
async function initAdmin(activeKey) {
  let user = null;
  try {
    const data = await api('GET', '/auth/me');
    user = data.user;
  } catch (err) {
    if (err.status === 401) {
      // chưa đăng nhập → đăng nhập xong quay lại đúng trang admin này
      goToLogin();
      return null;
    }
    showAdminError('Không kết nối được máy chủ', err.message);
    return null;
  }

  if (user.role !== 'admin') {
    showAdminError('Bạn không có quyền truy cập', 'Trang này chỉ dành cho quản trị viên.');
    return null;
  }

  renderSidebar(activeKey, user);
  flashAfterRedirect();
  return user;
}

// Thay cả trang bằng thông báo (không có quyền / lỗi kết nối)
function showAdminError(title, message) {
  document.body.innerHTML = '';
  const box = document.createElement('div');
  box.className = 'admin-denied';
  const h1 = document.createElement('h1');
  h1.textContent = title;
  const p = document.createElement('p');
  p.className = 'muted';
  p.textContent = message;
  const a = document.createElement('a');
  a.className = 'btn btn-primary';
  a.href = '/';
  a.textContent = 'Về trang chủ';
  box.append(h1, p, a);
  document.body.appendChild(box);
}

function renderSidebar(activeKey, user) {
  const sidebar = document.getElementById('admin-sidebar');
  sidebar.innerHTML = `
    <a class="admin-logo" href="/admin/">TravelSpot</a>
    <div class="admin-logo-sub">Trang quản trị</div>
    <nav class="admin-nav" aria-label="Menu quản trị"></nav>
    <div class="admin-sidebar-bottom">
      <div class="admin-user"><strong></strong><span></span></div>
      <nav class="admin-nav">
        <a href="/">${svgIcon(ICON_HOME)}<span>Về trang web</span></a>
        <a href="#" class="admin-logout">${svgIcon(ICON_LOGOUT)}<span>Đăng xuất</span></a>
      </nav>
    </div>`;

  const nav = sidebar.querySelector('.admin-nav');
  for (const item of ADMIN_MENU) {
    const a = document.createElement('a');
    a.href = item.href;
    a.dataset.key = item.key;
    a.innerHTML = svgIcon(item.icon); // icon viết sẵn
    const text = document.createElement('span');
    text.textContent = item.text;
    a.appendChild(text);
    if (item.key === activeKey) {
      a.classList.add('active');
      a.setAttribute('aria-current', 'page');
    }
    nav.appendChild(a);
  }

  // tên, email admin (textContent)
  sidebar.querySelector('.admin-user strong').textContent = user.name;
  sidebar.querySelector('.admin-user span').textContent = user.email;

  sidebar.querySelector('.admin-logout').addEventListener('click', async (e) => {
    e.preventDefault();
    try {
      await api('POST', '/auth/logout');
    } catch {
      // lỗi cũng về trang chủ
    }
    location.href = '/';
  });
}

// Số nhỏ cạnh 1 mục menu, vd setNavCount('contacts', 3); 0 thì ẩn
function setNavCount(key, count) {
  const link = document.querySelector(`.admin-nav a[data-key="${key}"]`);
  if (!link) return;
  let badge = link.querySelector('.nav-count');
  if (!count) {
    if (badge) badge.remove();
    return;
  }
  if (!badge) {
    badge = document.createElement('span');
    badge.className = 'nav-count';
    link.appendChild(badge);
  }
  badge.textContent = count;
}

// Hộp xác nhận tự làm (không dùng confirm() của trình duyệt)
// const ok = await confirmDialog({ title, message, confirmText: 'Xoá vĩnh viễn', danger: true });
function confirmDialog({ title, message, confirmText = 'Đồng ý', cancelText = 'Huỷ', danger = false }) {
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.className = 'dialog-overlay';
    overlay.innerHTML = `
      <div class="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dialog-title">
        <h2 id="dialog-title"></h2>
        <p></p>
        <div class="dialog-actions">
          <button type="button" class="btn" data-act="cancel"></button>
          <button type="button" class="btn" data-act="ok"></button>
        </div>
      </div>`;
    overlay.querySelector('h2').textContent = title;
    overlay.querySelector('p').textContent = message; // có thể chứa tên do người dùng nhập
    const cancelBtn = overlay.querySelector('[data-act="cancel"]');
    const okBtn = overlay.querySelector('[data-act="ok"]');
    cancelBtn.textContent = cancelText;
    okBtn.textContent = confirmText;
    okBtn.classList.add(danger ? 'btn-danger-fill' : 'btn-primary');

    const close = (result) => {
      overlay.remove();
      document.removeEventListener('keydown', onKey);
      resolve(result);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') close(false);
    };

    cancelBtn.addEventListener('click', () => close(false));
    okBtn.addEventListener('click', () => close(true));
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) close(false); // bấm ra ngoài = huỷ
    });
    document.addEventListener('keydown', onKey);

    document.body.appendChild(overlay);
    cancelBtn.focus(); // mặc định chọn Huỷ cho an toàn
  });
}

// Thông báo nhỏ góc dưới, tự ẩn sau 3 giây
function toast(message, type = 'success') {
  document.querySelectorAll('.toast').forEach((t) => t.remove());
  const el = document.createElement('div');
  el.className = 'toast' + (type === 'error' ? ' toast-error' : '');
  el.setAttribute('role', 'status');
  el.textContent = message;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

// Hiện thông báo sau khi chuyển trang (vd lưu form xong về danh sách)
// Trang trước gọi: sessionStorage.setItem('admin-flash', 'Đã lưu địa điểm');
function flashAfterRedirect() {
  const message = sessionStorage.getItem('admin-flash');
  if (message) {
    sessionStorage.removeItem('admin-flash');
    toast(message);
  }
}
