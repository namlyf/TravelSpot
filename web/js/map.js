// Bản đồ Việt Nam 63 tỉnh — dùng chung cho Trang chủ (W1) và Travel Map (W8)
// File bản đồ: /assets/vn-63-hoangsa-truongsa.svg
//   - Tỉnh: <path id="<mã tỉnh>" data-name="<tên>"> trong nhóm #provinces (mã khớp provinces.code)
//   - Quần đảo: #island-HS (thuộc VNDN), #island-TS (thuộc VN34) trong nhóm #islands — chỉ hiển thị
//
// Cách dùng:
//   const map = await loadMap(document.getElementById('map'));
//   paintMap(map, provinces, {
//     getState: (p) => (p.is_active ? 'active' : 'inactive'), // 'visited' | 'active' | 'inactive'
//     getTooltip: (p) => p.name,
//     onClick: (p) => { ... },          // chỉ gọi với tỉnh có canClick(p) = true
//     canClick: (p) => p.is_active,
//   });

// Tải file SVG rồi chèn vào khung (file của nhóm nên được dùng innerHTML)
async function loadMap(container) {
  const res = await fetch('/assets/vn-63-hoangsa-truongsa.svg');
  if (!res.ok) throw new Error('Không tải được bản đồ');
  const text = await res.text();

  container.innerHTML = text;
  const svg = container.querySelector('svg');
  svg.removeAttribute('width');
  svg.removeAttribute('height');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Bản đồ Việt Nam 63 tỉnh thành');
  svg.classList.add('vn-map');

  // khung chữ hiện khi rê chuột (dùng chung cho cả bản đồ)
  const tooltip = document.createElement('div');
  tooltip.className = 'map-tooltip hidden';
  container.appendChild(tooltip);

  return { container, svg, tooltip };
}

// Tô màu + gắn sự kiện cho từng tỉnh. Gọi lại được nhiều lần (vd sau khi đánh dấu tỉnh)
function paintMap(map, provinces, options) {
  const { svg, tooltip, container } = map;
  const byCode = {};
  for (const p of provinces) byCode[p.code] = p;

  // tỉnh
  svg.querySelectorAll('#provinces path').forEach((path) => {
    const province = byCode[path.id];
    const state = province ? options.getState(province) : 'inactive';
    const clickable = province && options.canClick ? options.canClick(province) : false;

    path.classList.remove('is-visited', 'is-active', 'is-inactive', 'is-clickable');
    path.classList.add('is-' + state);
    if (clickable) path.classList.add('is-clickable');

    // bấm được thì cho phép dùng phím Tab + Enter
    if (clickable) {
      path.setAttribute('tabindex', '0');
      path.setAttribute('role', 'link');
    } else {
      path.removeAttribute('tabindex');
      path.removeAttribute('role');
    }
    path.setAttribute('aria-label', province ? options.getTooltip(province) : path.dataset.name);

    // SVG không có z-index: đưa tỉnh lên cuối nhóm để khi phóng to nằm đè lên tỉnh bên cạnh
    path.onmouseenter = clickable ? () => bringToFront(path) : null;
    path.onfocus = clickable ? () => bringToFront(path) : null;
    path.onmousemove = (e) => {
      showTooltip(container, tooltip, province ? options.getTooltip(province) : path.dataset.name, e);
    };
    path.onmouseleave = () => tooltip.classList.add('hidden');
    path.onclick = clickable ? () => options.onClick(province) : null;
    path.onkeydown = clickable
      ? (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            options.onClick(province);
          }
        }
      : null;
  });

  // quần đảo: tô cùng màu với tỉnh quản lý, không bấm được
  svg.querySelectorAll('#islands path').forEach((path) => {
    const owner = byCode[path.dataset.province];
    const state = owner ? options.getState(owner) : 'inactive';
    path.classList.remove('is-visited', 'is-active', 'is-inactive');
    path.classList.add('is-' + state, 'is-island');
    path.onmousemove = (e) => showTooltip(container, tooltip, path.dataset.name, e);
    path.onmouseleave = () => tooltip.classList.add('hidden');
  });
}

// Đưa 1 tỉnh lên trên cùng (vẽ sau cùng) nếu chưa ở cuối nhóm
function bringToFront(path) {
  const group = path.parentNode;
  if (group.lastElementChild !== path) group.appendChild(path);
}

// Đặt khung chữ cạnh con trỏ chuột (tính theo khung bản đồ)
function showTooltip(container, tooltip, text, e) {
  tooltip.textContent = text;
  tooltip.classList.remove('hidden');

  const box = container.getBoundingClientRect();
  let x = e.clientX - box.left + 14;
  let y = e.clientY - box.top + 14;

  // sát mép phải thì đưa sang trái con trỏ
  if (x + tooltip.offsetWidth > box.width) x = e.clientX - box.left - tooltip.offsetWidth - 14;
  tooltip.style.left = x + 'px';
  tooltip.style.top = y + 'px';
}
