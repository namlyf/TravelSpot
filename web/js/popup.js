// W1-popup — Popup quảng cáo ở trang chủ (yêu cầu của đề, không cần API)
// - Mở trang chủ 60 giây thì hiện popup (thêm ?demo=1 vào địa chỉ → 5 giây, để demo cho nhanh)
// - Đã có cookie ts_popup_closed → không hiện
// - Bấm ✕ (hoặc phím Esc): đóng + lưu cookie 30 ngày · Bấm "Xem ngay": sang trang địa điểm, KHÔNG lưu cookie
// - Link "Xoá cookie popup (demo)" ở chân trang (header.js) xoá cookie để popup hiện lại

const POPUP_COOKIE = 'ts_popup_closed';
const POPUP_DELAY = new URLSearchParams(location.search).get('demo') === '1' ? 5000 : 60000;

// Nội dung quảng cáo viết sẵn (đổi ở đây)
const POPUP_AD = {
  label: 'Gợi ý cho bạn',
  title: 'Sun World Ba Na Hills',
  text: 'Dạo bước trên Cầu Vàng giữa mây trời, khám phá Làng Pháp và cáp treo kỷ lục ở Đà Nẵng.',
  image: '/assets/popup-ba-na-hills.jpg',
  link: '/place.html?id=5',
};

function hasPopupCookie() {
  return document.cookie.split('; ').some((c) => c.startsWith(POPUP_COOKIE + '='));
}

function showPopup() {
  if (hasPopupCookie()) return; // có thể người dùng vừa đóng ở tab khác

  const overlay = document.createElement('div');
  overlay.className = 'popup-overlay';
  overlay.innerHTML = `
    <div class="popup" role="dialog" aria-modal="true" aria-labelledby="popup-title">
      <button class="popup-close" type="button" aria-label="Đóng quảng cáo">✕</button>
      <img class="popup-img" alt="">
      <div class="popup-body">
        <span class="badge popup-label"></span>
        <h2 id="popup-title"></h2>
        <p class="muted popup-text"></p>
        <a class="btn btn-primary" id="popup-go">Xem ngay</a>
      </div>
    </div>`;

  const img = overlay.querySelector('.popup-img');
  img.src = POPUP_AD.image;
  img.onerror = () => {
    img.onerror = null;
    img.src = '/assets/no-image.svg';
  };
  overlay.querySelector('.popup-label').textContent = POPUP_AD.label;
  overlay.querySelector('#popup-title').textContent = POPUP_AD.title;
  overlay.querySelector('.popup-text').textContent = POPUP_AD.text;
  overlay.querySelector('#popup-go').href = POPUP_AD.link; // không lưu cookie

  const closeBtn = overlay.querySelector('.popup-close');

  // ✕ / Esc: đóng + nhớ 30 ngày
  const closeAndRemember = () => {
    document.cookie = `${POPUP_COOKIE}=1; max-age=2592000; path=/`;
    overlay.remove();
    document.removeEventListener('keydown', onKey);
  };
  const onKey = (e) => {
    if (e.key === 'Escape') closeAndRemember();
  };

  closeBtn.addEventListener('click', closeAndRemember);
  document.addEventListener('keydown', onKey);

  document.body.appendChild(overlay);
  closeBtn.focus();
}

if (!hasPopupCookie()) {
  setTimeout(showPopup, POPUP_DELAY);
}
