// Thẻ địa điểm: dùng ở trang tỉnh (W2)
// place: PlaceCard trong docs/api.md
//   { id, name, category, address, cover_image, province: { code, name }, avg_rating, review_count }
// options.showProvince: hiện tên tỉnh trên thẻ (khi không lọc theo tỉnh)

function createPlaceCard(place, options = {}) {
  const card = document.createElement('a');
  card.className = 'card';
  card.href = '/place.html?id=' + encodeURIComponent(place.id);

  const img = document.createElement('img');
  img.className = 'card-img';
  img.src = imageOrDefault(place.cover_image);
  img.alt = '';
  img.loading = 'lazy';
  img.onerror = () => {
    img.onerror = null;
    img.src = '/assets/no-image.svg';
  };

  const body = document.createElement('div');
  body.className = 'card-body';

  const badge = document.createElement('span');
  badge.className = 'badge';
  badge.textContent = CATEGORY_NAMES[place.category] || place.category;

  const title = document.createElement('p');
  title.className = 'card-title';
  title.textContent = place.name;

  const address = document.createElement('span');
  address.className = 'muted card-address';
  address.textContent = '📍 ' + place.address;

  const rating = document.createElement('span');
  rating.className = 'card-rating';
  if (place.avg_rating === null) {
    rating.classList.add('muted');
    rating.textContent = 'Chưa có đánh giá';
  } else {
    const stars = document.createElement('span');
    stars.className = 'stars';
    stars.textContent = '★ ' + place.avg_rating;
    const count = document.createElement('span');
    count.className = 'muted';
    count.textContent = ` (${place.review_count} đánh giá)`;
    rating.append(stars, count);
  }

  body.append(badge, title, address);
  if (options.showProvince && place.province) {
    const province = document.createElement('span');
    province.className = 'muted';
    province.textContent = place.province.name;
    body.appendChild(province);
  }
  body.appendChild(rating);

  card.append(img, body);
  return card;
}
