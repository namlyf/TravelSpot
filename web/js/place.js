// W4 — Chi tiết địa điểm + đánh giá (/place.html?id=1)
// Gọi API:
//   GET  /api/places/:id              → thông tin địa điểm (+ my_review khi đã đăng nhập)
//   GET  /api/places/:id/reviews      → danh sách đánh giá + tổng hợp sao
//   POST /api/places/:id/reviews      → viết đánh giá lần đầu
//   PUT  /api/places/:id/reviews/me   → sửa đánh giá của mình
// Chữ người dùng nhập (tên, nội dung đánh giá) luôn gán bằng textContent, không dùng innerHTML.

const placeId = Number(new URLSearchParams(location.search).get('id'));

const statusBox = document.getElementById('place-status');
const page = document.getElementById('place-page');
const reviewBox = document.getElementById('review-box');
const reviewsStatus = document.getElementById('reviews-status');
const reviewList = document.getElementById('review-list');
const summaryBox = document.getElementById('rating-summary');
const moreBtn = document.getElementById('more-reviews');

const PAGE_SIZE = 5; // số đánh giá hiện mỗi lần bấm "Xem thêm"

let place = null;
let currentUser = null;
let reviews = [];
let shownCount = 0;

// ============ Hàm nhỏ ============

// "★★★★☆" theo số sao (làm tròn)
function starText(rating) {
  const n = Math.round(rating || 0);
  return '★'.repeat(n) + '☆'.repeat(5 - n);
}

function makeEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

// ============ Tải trang ============

async function loadPage() {
  if (!Number.isInteger(placeId) || placeId < 1) {
    showState(statusBox, 'empty', 'Không tìm thấy địa điểm');
    return;
  }

  page.classList.add('hidden');
  showState(statusBox, 'loading');

  try {
    // gọi song song: địa điểm, đánh giá, người đang đăng nhập (header đã gọi, dùng lại)
    const [placeData, reviewData, user] = await Promise.all([
      api('GET', '/places/' + placeId),
      api('GET', '/places/' + placeId + '/reviews'),
      getCurrentUser(),
    ]);
    place = placeData;
    currentUser = user;

    statusBox.innerHTML = '';
    renderPlace();
    renderReviews(reviewData);
    renderReviewBox();
    page.classList.remove('hidden');
  } catch (err) {
    if (err.status === 404) {
      showState(statusBox, 'empty', 'Không tìm thấy địa điểm');
    } else {
      showState(statusBox, 'error', err.message, loadPage);
    }
  }
}

// Tải lại sau khi gửi / sửa đánh giá (điểm trung bình, danh sách, my_review đều đổi)
async function reloadAfterReview() {
  const [placeData, reviewData] = await Promise.all([
    api('GET', '/places/' + placeId),
    api('GET', '/places/' + placeId + '/reviews'),
  ]);
  place = placeData;
  renderPlace();
  renderReviews(reviewData);
}

// ============ Thông tin địa điểm ============

function renderPlace() {
  document.title = place.name + ' — TravelSpot';

  // đường dẫn
  const crumbProvince = document.getElementById('crumb-province');
  crumbProvince.textContent = place.province.name;
  crumbProvince.href = '/province.html?code=' + encodeURIComponent(place.province.code);
  document.getElementById('crumb-place').textContent = place.name;

  const cover = document.getElementById('place-cover');
  cover.src = imageOrDefault(place.cover_image);
  cover.alt = 'Ảnh ' + place.name;
  cover.onerror = () => {
    cover.onerror = null;
    cover.src = '/assets/no-image.svg';
  };

  document.getElementById('place-category').textContent = CATEGORY_NAMES[place.category] || place.category;
  document.getElementById('place-name').textContent = place.name;
  document.getElementById('place-address').textContent = '📍 ' + place.address;

  // ★★★★☆ 4.5 (2 đánh giá)
  const rating = document.getElementById('place-rating');
  rating.innerHTML = '';
  if (place.avg_rating === null) {
    rating.append(makeEl('span', 'muted', 'Chưa có đánh giá'));
  } else {
    rating.append(
      makeEl('span', 'stars', starText(place.avg_rating) + ' '),
      makeEl('strong', '', String(place.avg_rating)),
      makeEl('span', 'muted', ` (${place.review_count} đánh giá)`)
    );
  }

  const back = document.getElementById('back-link');
  back.href = '/province.html?code=' + encodeURIComponent(place.province.code) + '#places';
  back.textContent = '‹ Quay lại ' + place.province.name;

  document.getElementById('place-description').textContent = place.description || 'Chưa có mô tả.';
}

// ============ Danh sách đánh giá + tổng hợp ============

function renderReviews(data) {
  reviews = data.items;
  renderSummary(data);

  reviewList.innerHTML = '';
  shownCount = 0;
  if (reviews.length === 0) {
    showState(reviewsStatus, 'empty', 'Chưa có đánh giá nào. Hãy là người đầu tiên!');
    moreBtn.classList.add('hidden');
    return;
  }
  reviewsStatus.innerHTML = '';
  showMoreReviews();
}

// Hiện thêm PAGE_SIZE đánh giá (API trả hết 1 lần, chia trang ngay trên trình duyệt)
function showMoreReviews() {
  const next = reviews.slice(shownCount, shownCount + PAGE_SIZE);
  next.forEach((r) => reviewList.appendChild(createReviewItem(r)));
  shownCount += next.length;
  moreBtn.classList.toggle('hidden', shownCount >= reviews.length);
}

moreBtn.addEventListener('click', showMoreReviews);

function createReviewItem(r) {
  const item = makeEl('article', 'review-item');

  const head = makeEl('div', 'review-head');
  const avatar = makeEl('span', 'avatar', (r.user.name.trim()[0] || '?').toUpperCase());
  avatar.setAttribute('aria-hidden', 'true');
  const name = makeEl('strong', 'review-name', r.user.name);
  let dateText = formatDate(r.created_at);
  if (r.updated_at) dateText += ' (đã sửa)';
  const date = makeEl('span', 'muted review-date', dateText);
  head.append(avatar, name, date);

  const stars = makeEl('div', 'stars review-stars', starText(r.rating));
  stars.setAttribute('aria-label', r.rating + ' sao');

  item.append(head, stars);
  if (r.content) {
    item.appendChild(makeEl('p', 'review-content', r.content)); // textContent → chống chèn mã
  }
  return item;
}

function renderSummary(data) {
  summaryBox.innerHTML = '';

  const top = makeEl('div', 'summary-top');
  top.append(makeEl('span', 'summary-score', data.avg_rating === null ? '–' : String(data.avg_rating)));
  const right = makeEl('div');
  right.append(
    makeEl('div', 'stars', starText(data.avg_rating)),
    makeEl('div', 'muted', `${data.total} đánh giá`)
  );
  top.appendChild(right);
  summaryBox.appendChild(top);

  // thanh 5★ → 1★: độ dài = số lượng ÷ tổng
  for (let star = 5; star >= 1; star--) {
    const count = data.rating_counts[star] || 0;
    const percent = data.total ? Math.round((count / data.total) * 100) : 0;

    const row = makeEl('div', 'summary-row');
    const bar = makeEl('div', 'summary-bar');
    const fill = makeEl('div', 'summary-fill');
    fill.style.width = percent + '%';
    bar.appendChild(fill);
    row.append(makeEl('span', '', star + '★'), bar, makeEl('span', 'muted', String(count)));
    summaryBox.appendChild(row);
  }
}

// ============ Khung viết / sửa đánh giá ============

function renderReviewBox() {
  reviewBox.innerHTML = '';

  // Admin: không viết đánh giá
  if (currentUser && currentUser.role === 'admin') {
    reviewBox.classList.add('hidden');
    return;
  }

  // Guest: nút đăng nhập
  if (!currentUser) {
    reviewBox.append(
      makeEl('h3', '', 'Đánh giá của bạn'),
      makeEl('p', 'muted', 'Đăng nhập để chấm sao và chia sẻ trải nghiệm của bạn.')
    );
    const btn = makeEl('button', 'btn btn-primary', 'Đăng nhập để đánh giá');
    btn.type = 'button';
    btn.addEventListener('click', goToLogin);
    reviewBox.appendChild(btn);
    return;
  }

  // User: form (đã đánh giá rồi thì mở sẵn chế độ sửa)
  reviewBox.innerHTML = `
    <h3 id="review-form-title">Đánh giá của bạn</h3>
    <div id="review-alert" class="hidden" role="status"></div>
    <form id="review-form" novalidate>
      <div class="review-account">
        <input class="input" type="text" id="review-user-name" readonly aria-label="Họ tên">
        <input class="input" type="email" id="review-user-email" readonly aria-label="Email">
      </div>

      <div class="form-group">
        <div class="star-input" id="star-input" role="radiogroup" aria-label="Chọn số sao">
          <button type="button" data-value="1" role="radio" aria-label="1 sao">★</button>
          <button type="button" data-value="2" role="radio" aria-label="2 sao">★</button>
          <button type="button" data-value="3" role="radio" aria-label="3 sao">★</button>
          <button type="button" data-value="4" role="radio" aria-label="4 sao">★</button>
          <button type="button" data-value="5" role="radio" aria-label="5 sao">★</button>
        </div>
        <input type="hidden" name="rating">
        <div class="field-error" data-for="rating"></div>
      </div>

      <div class="form-group">
        <textarea class="input" name="content" id="review-content" rows="4" maxlength="1000"
                  placeholder="Chia sẻ trải nghiệm của bạn (không bắt buộc)…" aria-label="Nội dung đánh giá"></textarea>
        <div class="field-error" data-for="content"></div>
      </div>

      <div class="review-actions">
        <span class="muted" id="char-count">0 / 1000</span>
        <button class="btn btn-primary" type="submit" id="review-submit">Gửi đánh giá</button>
      </div>
    </form>`;

  // tên, email chỉ để xem (không gửi lên server)
  document.getElementById('review-user-name').value = currentUser.name;
  document.getElementById('review-user-email').value = currentUser.email;

  setupStarInput();
  setupCharCount();
  document.getElementById('review-form').addEventListener('submit', submitReview);

  if (place.my_review) fillEditMode(place.my_review);
}

// Chọn sao: bấm ngôi sao thứ n → n sao; rê chuột thì tô tạm
let selectedRating = 0;

function setupStarInput() {
  const buttons = document.querySelectorAll('#star-input button');
  const paint = (n) => buttons.forEach((b) => b.classList.toggle('on', Number(b.dataset.value) <= n));

  buttons.forEach((b) => {
    b.addEventListener('click', () => setRating(Number(b.dataset.value)));
    b.addEventListener('mouseenter', () => paint(Number(b.dataset.value)));
  });
  document.getElementById('star-input').addEventListener('mouseleave', () => paint(selectedRating));
}

function setRating(n) {
  selectedRating = n;
  const form = document.getElementById('review-form');
  form.elements.rating.value = n;
  document.querySelectorAll('#star-input button').forEach((b) => {
    const on = Number(b.dataset.value) <= n;
    b.classList.toggle('on', on);
    b.setAttribute('aria-checked', String(Number(b.dataset.value) === n));
  });
  // chọn sao rồi thì xoá lỗi "chưa chọn sao"
  form.querySelector('.field-error[data-for="rating"]').textContent = '';
}

function setupCharCount() {
  const textarea = document.getElementById('review-content');
  const counter = document.getElementById('char-count');
  const update = () => (counter.textContent = `${textarea.value.length} / 1000`);
  textarea.addEventListener('input', update);
  update();
}

// Đã có đánh giá → điền sẵn, đổi nút thành "Cập nhật đánh giá"
function fillEditMode(review) {
  setRating(review.rating);
  const textarea = document.getElementById('review-content');
  textarea.value = review.content || '';
  textarea.dispatchEvent(new Event('input'));
  document.getElementById('review-form-title').textContent = 'Đánh giá của bạn (đã gửi — có thể sửa)';
  document.getElementById('review-submit').textContent = 'Cập nhật đánh giá';
}

async function submitReview(e) {
  e.preventDefault();
  const form = e.target;
  const alertBox = document.getElementById('review-alert');
  const submitBtn = document.getElementById('review-submit');
  hideAlert(alertBox);

  const rating = selectedRating;
  const content = form.elements.content.value.trim();

  // kiểm tra trên trình duyệt (server vẫn kiểm tra lại)
  const fields = {};
  if (rating < 1 || rating > 5) fields.rating = 'Vui lòng chọn từ 1 đến 5 sao';
  if (content.length > 1000) fields.content = 'Nội dung tối đa 1000 ký tự';
  if (Object.keys(fields).length > 0) {
    showFieldErrors(form, fields);
    return;
  }
  clearFieldErrors(form);

  const isUpdate = !!place.my_review;
  const oldText = submitBtn.textContent;
  submitBtn.disabled = true;
  submitBtn.textContent = 'Đang gửi…';

  try {
    const body = { rating, content };
    if (isUpdate) {
      await api('PUT', `/places/${placeId}/reviews/me`, body);
    } else {
      await api('POST', `/places/${placeId}/reviews`, body);
    }
    await reloadAfterReview();
    fillEditMode(place.my_review);
    showAlert(alertBox, 'success', isUpdate ? 'Đã cập nhật đánh giá.' : 'Cảm ơn bạn đã đánh giá!');
  } catch (err) {
    if (err.status === 401) {
      goToLogin();
      return;
    }
    if (err.code === 'REVIEW_EXISTS') {
      // đã đánh giá ở tab khác → tải lại và chuyển sang chế độ sửa
      await reloadAfterReview().catch(() => {});
      if (place.my_review) fillEditMode(place.my_review);
      showAlert(alertBox, 'error', err.message + '. Bạn có thể sửa đánh giá bên dưới.');
    } else if (err.fields) {
      showFieldErrors(form, err.fields);
    } else {
      showAlert(alertBox, 'error', err.message);
    }
    if (submitBtn.textContent === 'Đang gửi…') submitBtn.textContent = oldText;
  } finally {
    submitBtn.disabled = false;
  }
}

loadPage();
