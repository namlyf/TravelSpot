// Header + footer dùng chung cho mọi trang web người dùng
// Trang HTML chỉ cần có: <header id="site-header"></header> ... <footer id="site-footer"></footer>
// và nạp js/api.js trước file này.
//
// Trang khác muốn biết ai đang đăng nhập thì gọi: const user = await getCurrentUser();
// (null = chưa đăng nhập). Header đã gọi /api/auth/me rồi nên không gọi lại lần 2.

let currentUserPromise = null;

// Lấy user đang đăng nhập (gọi API 1 lần, các lần sau dùng lại kết quả)
function getCurrentUser() {
  if (!currentUserPromise) {
    currentUserPromise = api('GET', '/auth/me')
      .then((data) => data.user)
      .catch(() => null); // 401 hoặc lỗi mạng → coi như chưa đăng nhập
  }
  return currentUserPromise;
}

// Tạo 1 thẻ <a>
function makeLink(href, text, className) {
  const a = document.createElement('a');
  a.href = href;
  a.textContent = text;
  if (className) a.className = className;
  return a;
}

// Vẽ header theo trạng thái đăng nhập
async function renderHeader() {
  const header = document.getElementById('site-header');
  if (!header) return;

  header.className = 'site-header';
  header.innerHTML = `
    <div class="container">
      <a class="logo" href="/">TravelSpot</a>
      <button class="menu-toggle" type="button" aria-label="Mở menu">☰</button>
      <nav class="nav"></nav>
      <div class="header-user"></div>
    </div>`;

  const nav = header.querySelector('.nav');
  const userBox = header.querySelector('.header-user');

  // nút ☰ trên màn nhỏ: bật/tắt menu
  header.querySelector('.menu-toggle').addEventListener('click', () => {
    header.classList.toggle('menu-open');
  });

  const user = await getCurrentUser();
  const isAdmin = user && user.role === 'admin';

  // menu: admin không có Travel Map (admin không đánh dấu tỉnh)
  const links = isAdmin
    ? [['/', 'Trang chủ'], ['/contact', 'Liên hệ'], ['/admin/', 'Quản trị']]
    : [['/', 'Trang chủ'], ['/travel-map.html', 'Travel Map'], ['/contact', 'Liên hệ']];

  for (const [href, text] of links) {
    const a = makeLink(href, text);
    if (isCurrentPage(href)) a.classList.add('active');
    nav.appendChild(a);
  }

  // góc phải
  if (user) {
    const name = document.createElement('span');
    name.className = 'user-name';
    name.textContent = user.name; // tên do người dùng nhập → textContent

    const logoutBtn = document.createElement('button');
    logoutBtn.type = 'button';
    logoutBtn.className = 'btn';
    logoutBtn.textContent = 'Đăng xuất';
    logoutBtn.addEventListener('click', logout);

    userBox.append(name, logoutBtn);
  } else {
    // đang ở trang đăng nhập / đăng ký thì giữ nguyên ?next=, trang khác thì quay lại trang đang đứng
    const onAuthPage = /^\/(login|register)(\.html)?$/.test(location.pathname);
    const next = encodeURIComponent(onAuthPage ? getNextUrl() : location.pathname + location.search);
    userBox.append(
      makeLink('/login.html?next=' + next, 'Đăng nhập', 'btn'),
      makeLink('/register.html?next=' + next, 'Đăng ký', 'btn btn-white')
    );
  }
}

// Trang hiện tại có phải trang của link không (để tô đậm menu)
function isCurrentPage(href) {
  const path = location.pathname;
  if (href === '/') return path === '/' || path === '/index.html';
  if (href === '/contact') return path === '/contact' || path === '/contact.html';
  return path.startsWith(href);
}

// Đăng xuất: xoá cookie ở server rồi về trang chủ
async function logout() {
  try {
    await api('POST', '/auth/logout');
  } catch {
    // lỗi cũng về trang chủ; cookie hết hạn thì coi như đã đăng xuất
  }
  location.href = '/';
}

// Vẽ footer
function renderFooter() {
  const footer = document.getElementById('site-footer');
  if (!footer) return;

  footer.className = 'site-footer';
  footer.innerHTML = `
    <div class="container">
      <div class="footer-grid">
        <div>
          <h3>TravelSpot</h3>
          <p>Khám phá và đánh giá địa điểm du lịch Việt Nam qua bản đồ.</p>
        </div>
        <div>
          <h3>Liên hệ</h3>
          <p>Email: lienhe@travelspot.local</p>
          <p>Điện thoại: 0123 456 789</p>
          <p><a href="/contact">Gửi ý kiến cho chúng tôi</a></p>
        </div>
        <div>
          <h3>Khám phá</h3>
          <p><a href="/">Bản đồ Việt Nam</a></p>
          <p><a href="/travel-map.html">Travel Map của bạn</a></p>
        </div>
      </div>
      <div class="footer-bottom">
        <span>© 2026 TravelSpot — Đồ án môn học</span>
        <a href="#" id="clear-popup-cookie">Xoá cookie popup (demo)</a>
      </div>
    </div>`;

  // link demo: xoá cookie popup để popup quảng cáo hiện lại (xem W1-popup)
  footer.querySelector('#clear-popup-cookie').addEventListener('click', (e) => {
    e.preventDefault();
    document.cookie = 'ts_popup_closed=; max-age=0; path=/';
    location.href = '/';
  });
}

renderHeader();
renderFooter();
