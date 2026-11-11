"""Sinh HTML wireframe cho web người dùng (W1–W9) và admin (A1–A6)."""
import re, os, sys
D = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(D, 'html'); os.makedirs(OUT, exist_ok=True)
SVG = open(sys.argv[1], encoding='utf-8').read().split('?>', 1)[1]
SVG = re.sub(r'<!--.*?-->', '', SVG, flags=re.S)
ACTIVE = ['VNHN', 'VNDN', 'VNSG', 'VNHP', 'VN34']

def vnmap(visited=(), tip=None, zoom=False, label_islands=True):
    s = SVG
    for c in ACTIVE:
        cls = 'visited' if c in visited else 'on'
        s = s.replace(f'id="{c}"', f'id="{c}" class="{cls}"')
    extra = ''
    if tip: extra += f'<div class="tip" style="{tip[1]}">{tip[0]}</div>'
    if zoom: extra += '<div class="zoom"><b>+</b><b>−</b></div>'
    return f'<div class="map">{s}{extra}</div>'

def page(code, title, body, admin=False):
    html = f'''<!doctype html><html lang="vi"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>{code} {title}</title>
<link rel="stylesheet" href="../wf.css"></head><body>
<div class="wf-label">{code} · {title} <span id="bp"></span></div>
{body}
<script>const w=innerWidth;document.getElementById('bp').textContent='· '+(w>=1200?'Desktop ≥1200':w>=800?'Tablet 800–1199':'Mobile <800')+' ('+w+'px)';</script>
</body></html>'''
    open(os.path.join(OUT, f'{code}.html'), 'w', encoding='utf-8').write(html)

def header(on='', user=False):
    items = [('home', 'Trang chủ'), ('map', 'Travel Map'), ('fav', 'Yêu thích'), ('contact', 'Liên hệ')]
    nav = ''.join(f'<a class="{"on" if k == on else ""}">{t}</a>' for k, t in items)
    act = ('<div class="act row"><span class="avatar"></span><b>Nguyễn Văn A ▾</b></div>' if user
           else '<div class="act row"><a class="btn ghost">Đăng ký</a><a class="btn dark">Đăng nhập</a></div>')
    return f'<header class="hdr"><div class="container"><div class="logo"><i></i>TravelSpot</div><nav class="nav">{nav}</nav>{act}<div class="burger">☰</div></div></header>'

FOOTER = '''<footer class="ftr"><div class="container"><div class="cols">
<div><div class="logo"><i></i>TravelSpot</div><div class="line w80"></div><div class="line w60"></div></div>
<div><b>Khám phá</b><div class="line w60"></div><div class="line w50"></div><div class="line w40"></div></div>
<div><b>Liên hệ</b><div class="line w70"></div><div class="line w50"></div></div></div>
<div class="bottom"><span>© 2026 TravelSpot — Đồ án môn học</span><a><u>Xoá cookie popup (demo)</u></a></div></div></footer>'''

CAT = {'EAT': 'Ăn uống', 'VISIT': 'Du lịch', 'STAY': 'Chỗ ở'}
def card(name='Tên địa điểm', cat='EAT', fav=False, rating='★ 4.5 (8)'):
    return f'''<div class="card"><div class="top"><div class="img"><span>ảnh bìa</span></div>
<span class="badge cat">{CAT[cat]}</span><span class="fav">{"♥" if fav else "♡"}</span></div>
<div class="body"><b>{name}</b><div class="small muted">Địa chỉ, quận/huyện</div>
<div class="row between small" style="margin-top:6px"><span class="stars">{rating}</span></div></div></div>'''

CARDS = [('Phở Thìn Lò Đúc', 'EAT'), ('Văn Miếu – Quốc Tử Giám', 'VISIT'), ('Cafe Giảng', 'EAT'), ('Hồ Hoàn Kiếm', 'VISIT'),
         ('Khách sạn Phố Cổ', 'STAY'), ('Bún chả Hương Liên', 'EAT'), ('Lăng Bác', 'VISIT'), ('Homestay Tây Hồ', 'STAY')]

# ---------------- W1 Trang chủ ----------------
intro = '''<div class="box pad stack"><h2>Giới thiệu TravelSpot</h2>
<div class="line w90"></div><div class="line w80"></div><div class="line w90"></div><div class="line w60"></div>
<div class="row wrap"><span class="chip">5 tỉnh đã mở</span><span class="chip">63 địa điểm</span><span class="chip">120 đánh giá</span></div>
<div class="line w80"></div><div class="line w70"></div>
<a class="btn">Liên hệ với chúng tôi →</a></div>
<div class="box pad"><h3>Tỉnh đã mở</h3><div class="row wrap" style="margin-top:8px">
<span class="chip">Hà Nội</span><span class="chip">Hải Phòng</span><span class="chip">Đà Nẵng</span><span class="chip">Khánh Hòa</span><span class="chip">TP. Hồ Chí Minh</span></div></div>'''
w1 = header('home') + f'''<main class="container section">
<div class="row between wrap" style="margin-bottom:14px"><div><h1>Khám phá Việt Nam qua bản đồ</h1>
<div class="muted">Chọn một tỉnh để xem địa điểm ăn uống, du lịch và chỗ ở</div></div>
<div class="only-m" style="width:100%"><div class="row"><span class="chip on">Bản đồ</span><span class="chip">Danh sách tỉnh</span></div></div></div>
<div class="split"><div>{vnmap(tip=("Hà Nội · 14 địa điểm", "left:22%;top:13%"), zoom=True)}
<div class="legend"><span><i style="background:#7a7a7a"></i>Đã mở (click được)</span><span><i style="background:#d6d6d6"></i>Chưa mở</span><span><i style="background:#bdbdbd"></i>Quần đảo (chỉ hiển thị)</span></div></div>
<div class="stack">{intro}</div></div>
<div class="note" style="margin-top:16px">Hover tỉnh → tooltip tên + số địa điểm · Click tỉnh đã mở → W2 · Tỉnh chưa mở: tooltip "Chưa mở" · Mobile: nút +/− thu phóng hoặc chuyển tab "Danh sách tỉnh" · Sau 60s hiện popup quảng cáo (W1-popup)</div>
</main>''' + FOOTER
page('W1', 'Trang chủ', w1)

popup = '''<div class="overlay"><div class="modal"><div class="x">✕</div>
<div class="img" style="height:240px;border:0;border-radius:0"><span>ảnh quảng cáo</span></div>
<div class="pad stack"><span class="badge">Gợi ý hôm nay</span><h2>Vịnh Nha Trang – Khánh Hòa</h2>
<div class="line w90"></div><div class="line w70"></div>
<div class="row"><a class="btn dark">Xem ngay</a><a class="btn ghost">Để sau</a></div>
<div class="note">Bấm ✕ / "Để sau" / ra ngoài → set cookie ts_popup_closed (30 ngày), lần sau không hiện. "Xem ngay" → mở trang địa điểm, không set cookie.</div></div></div></div>'''
page('W1-popup', 'Trang chủ – popup quảng cáo sau 60 giây', w1 + popup)

# ---------------- W2 Trang tỉnh ----------------
w2 = header('', user=True) + '''<div class="img" style="height:300px;border-radius:0;border-left:0;border-right:0"><span>ảnh bìa tỉnh (cover_image)</span></div>
<main class="container section">
<div class="small muted">Trang chủ › Hà Nội</div>
<div class="row between wrap" style="margin:8px 0 20px"><h1>Hà Nội</h1><a class="btn dark">✓ Đã đến</a></div>
<div class="split-21 t-stack"><article class="stack">
<div class="note">Bài giới thiệu = HTML tĩnh web/provinces/VNHN.html (fetch rồi chèn vào). Không lấy từ DB.</div>
<h2>Thủ đô ngàn năm văn hiến</h2><div class="line w90"></div><div class="line w80"></div><div class="line w90"></div><div class="line w50"></div>
<div class="img" style="height:240px"><span>ảnh trong bài</span></div>
<h2>Ẩm thực đường phố</h2><div class="line w90"></div><div class="line w70"></div><div class="line w80"></div>
<h2>Thời điểm nên đến</h2><div class="line w90"></div><div class="line w60"></div></article>
<aside class="stack"><div class="box pad stack"><h3>Khám phá Hà Nội</h3>
<div class="grid t-g3" style="gap:10px">
<div class="box pad row between"><b>🍜 Ăn uống</b><span class="badge">5</span></div>
<div class="box pad row between"><b>📸 Du lịch</b><span class="badge">6</span></div>
<div class="box pad row between"><b>🛏 Chỗ ở</b><span class="badge">3</span></div></div>
<a class="btn dark" style="width:100%">Xem tất cả 14 địa điểm →</a></div>
<div class="box pad small muted">Guest bấm "Đánh dấu đã đến" → chuyển sang Đăng nhập</div></aside></div></main>''' + FOOTER
page('W2', 'Trang tỉnh', w2)

# ---------------- W3 Danh sách địa điểm ----------------
cards = ''.join(card(n, c, fav=(i == 2)) for i, (n, c) in enumerate(CARDS))
w3 = header('') + f'''<main class="container section">
<div class="small muted">Trang chủ › Hà Nội › Địa điểm</div><h1 style="margin-top:8px">Địa điểm ở Hà Nội</h1>
<div class="row between wrap" style="margin:16px 0">
<div class="row wrap"><span class="chip on">Tất cả (14)</span><span class="chip">Ăn uống (5)</span><span class="chip">Du lịch (6)</span><span class="chip">Chỗ ở (3)</span></div>
<div class="row wrap" style="flex:1;justify-content:flex-end;min-width:260px"><div class="input" style="flex:1;max-width:320px">🔍 Tìm theo tên…</div><div class="input">Điểm cao nhất ▾</div></div></div>
<div class="grid g4 t-g2">{cards}</div>
<div class="row" style="justify-content:center;margin-top:24px"><span class="btn sm ghost">‹</span><span class="btn sm dark">1</span><span class="btn sm">2</span><span class="btn sm ghost">›</span></div>
<div class="note" style="margin-top:16px">Grid: 4 cột (desktop) · 2 cột (tablet) · 1 cột (mobile). Không có kết quả → ô trống "Không tìm thấy địa điểm phù hợp" + nút xoá bộ lọc. Đang tải → 4 thẻ khung xám.</div>
</main>''' + FOOTER
page('W3', 'Danh sách địa điểm của tỉnh', w3)

# ---------------- W4 Chi tiết địa điểm ----------------
def reviews():
    one = '''<div class="box pad"><div class="row between"><div class="row"><span class="avatar"></span><b>Trần Thị B</b></div><span class="small muted">10/11/2026</span></div>
<div class="stars" style="margin:6px 0">★★★★★</div><div class="line w90"></div><div class="line w60"></div></div>'''
    return one * 3
def detail(user=True):
    if user:
        form = '''<div class="box pad stack"><h3>Đánh giá của bạn</h3>
<div class="grid g2" style="gap:10px"><div class="input ro">Nguyễn Văn A</div><div class="input ro">a@example.com</div></div>
<div class="stars" style="font-size:24px">★★★★☆</div>
<div class="input" style="height:90px">Chia sẻ trải nghiệm của bạn (không bắt buộc)…</div>
<div class="row between"><span class="small muted">0 / 1000</span><a class="btn dark">Gửi đánh giá</a></div>
<div class="note">Đã review rồi → form mở sẵn ở chế độ sửa, nút "Cập nhật đánh giá"</div></div>'''
    else:
        form = '''<div class="box pad stack" style="text-align:center"><h3>Bạn đã đến đây?</h3><div class="muted">Đăng nhập để chấm sao và chia sẻ trải nghiệm</div>
<div><a class="btn dark">Đăng nhập để đánh giá</a></div></div>'''
    return header('', user=user) + f'''<main class="container section">
<div class="small muted">Trang chủ › Hà Nội › Ăn uống › Phở Thìn Lò Đúc</div>
<div class="split-73" style="margin-top:14px">
<div><div class="img" style="height:380px"><span>ảnh bìa / ảnh đang xem</span></div>
<div class="grid thumbs" style="margin-top:10px;gap:10px">{''.join('<div class="img" style="height:70px"><span>ảnh</span></div>' for _ in range(4))}</div></div>
<div class="stack"><span class="badge">Ăn uống</span><h1>Phở Thìn Lò Đúc</h1>
<div class="row"><span class="stars">★★★★☆</span><b>4.5</b><span class="muted">(8 đánh giá)</span></div>
<div class="muted">📍 13 Lò Đúc, Hai Bà Trưng, Hà Nội</div>
<div class="row"><a class="btn">{"♥ Đã lưu" if user else "♡ Lưu yêu thích"}</a><a class="btn ghost">‹ Quay lại danh sách</a></div>
<h3 style="margin-top:8px">Giới thiệu</h3><div class="line w90"></div><div class="line w80"></div><div class="line w90"></div><div class="line w70"></div><div class="line w50"></div></div></div>
<section class="section"><h2>Đánh giá</h2>
<div class="split-21 t-stack"><div class="stack">{form}{reviews()}<div style="text-align:center"><a class="btn ghost">Xem thêm đánh giá</a></div></div>
<aside class="box pad stack t-first" style="align-self:start"><div class="row"><span style="font-size:40px;font-weight:bold">4.5</span><div><div class="stars">★★★★☆</div><div class="small muted">8 đánh giá</div></div></div>
{''.join(f'<div class="row small"><span style="width:28px">{n}★</span><div class="bar" style="flex:1"><i style="width:{w}%"></i></div><span style="width:20px">{c}</span></div>' for n, w, c in [(5,62,5),(4,25,2),(3,12,1),(2,0,0),(1,0,0)])}
</aside></div></section></main>''' + FOOTER
page('W4', 'Chi tiết địa điểm – User đã đăng nhập', detail(True))
page('W4-guest', 'Chi tiết địa điểm – Guest', detail(False))

# ---------------- W5 / W6 ----------------
def auth(title, fields, btn, foot):
    f = ''.join(f'<div class="field"><label>{l}</label><div class="input">{p}</div></div>' for l, p in fields)
    return header('') + f'''<main class="container section"><div class="box pad" style="max-width:420px;margin:30px auto;padding:28px">
<h1 style="text-align:center">{title}</h1><div class="muted" style="text-align:center;margin-bottom:20px">Chào mừng đến TravelSpot</div>
{f}<a class="btn dark" style="width:100%">{btn}</a><div class="small" style="text-align:center;margin-top:14px">{foot}</div>
<div class="note" style="margin-top:14px">Lỗi hiện ngay dưới ô nhập. Sai email/mật khẩu → "Email hoặc mật khẩu không đúng". Admin đăng nhập → /admin/</div></div></main>''' + FOOTER
page('W5', 'Đăng nhập', auth('Đăng nhập', [('Email', 'a@example.com'), ('Mật khẩu', '••••••••')], 'Đăng nhập', 'Chưa có tài khoản? <b><u>Đăng ký</u></b>'))
page('W6', 'Đăng ký', auth('Tạo tài khoản', [('Họ tên', 'Nguyễn Văn A'), ('Email', 'a@example.com'), ('Mật khẩu', 'Tối thiểu 6 ký tự'), ('Nhập lại mật khẩu', '••••••••')], 'Đăng ký', 'Đã có tài khoản? <b><u>Đăng nhập</u></b>'))

# ---------------- W7 Yêu thích ----------------
favs = ''.join(card(n, c, fav=True) for n, c in CARDS[:6])
w7 = header('fav', user=True) + f'''<main class="container section"><h1>Địa điểm yêu thích</h1><div class="muted">6 địa điểm đã lưu</div>
<div class="row wrap" style="margin:16px 0"><span class="chip on">Tất cả</span><span class="chip">Ăn uống</span><span class="chip">Du lịch</span><span class="chip">Chỗ ở</span></div>
<div class="grid g4 t-g2">{favs}</div>
<div class="note" style="margin-top:16px">Bấm ♥ → bỏ lưu, thẻ biến mất. Rỗng → "Bạn chưa lưu địa điểm nào" + nút "Khám phá bản đồ".</div></main>''' + FOOTER
page('W7', 'Yêu thích', w7)

# ---------------- W8 Travel Map ----------------
w8 = header('map', user=True) + f'''<main class="container section">
<div class="row between wrap"><div><h1>Travel Map của bạn</h1><div class="muted">Đánh dấu những tỉnh bạn đã đặt chân đến</div></div>
<div class="box pad" style="min-width:260px"><div class="row between"><b>Đã đến</b><b style="font-size:22px">3 / 63</b></div><div class="bar" style="margin-top:8px"><i style="width:5%"></i></div></div></div>
<div class="split" style="margin-top:20px"><div>{vnmap(visited=('VNHN', 'VNDN', 'VN34'), zoom=True)}
<div class="legend"><span><i style="background:#3d3d3d"></i>Đã đến</span><span><i style="background:#7a7a7a"></i>Đã mở, chưa đến</span><span><i style="background:#d6d6d6"></i>Chưa mở</span></div></div>
<div class="stack"><div class="box pad stack"><h3>Tỉnh đã đến (3)</h3>
{''.join(f'<div class="row between"><b>✓ {n}</b><span class="small muted">{d}</span></div>' for n, d in [('Hà Nội', '02/11/2026'), ('Đà Nẵng', '05/11/2026'), ('Khánh Hòa', '09/11/2026')])}</div>
<div class="note">Click tỉnh đã mở → bật/tắt "đã đến" (tô màu ngay). Tỉnh chưa mở → tooltip "Chưa mở". Tỉnh bị tắt sau khi đánh dấu vẫn tính vào X.</div></div></div></main>''' + FOOTER
page('W8', 'Travel Map cá nhân', w8)

# ---------------- W9 Liên hệ ----------------
w9 = header('contact') + '''<main class="container section"><h1>Liên hệ</h1><div class="muted">Góp ý, đề xuất địa điểm mới hoặc báo lỗi — chúng tôi luôn lắng nghe</div>
<div class="split-21 t-stack" style="margin-top:20px;grid-template-columns:1fr 1.4fr">
<div class="box pad stack"><h3>Thông tin liên hệ</h3>
<div class="row"><b>✉</b><span>travelspot.team@example.com</span></div><div class="row"><b>☎</b><span>0123 456 789</span></div>
<div class="row"><b>📍</b><span>Trường Đại học …, Hà Nội</span></div><div class="row"><b>🕘</b><span>Thứ 2 – Thứ 6, 8:00 – 17:00</span></div>
<div class="img" style="height:150px"><span>ảnh / bản đồ vị trí</span></div></div>
<div class="box pad"><h3>Gửi ý kiến</h3>
<div class="grid g2" style="gap:12px;margin-top:10px"><div class="field"><label>Họ tên</label><div class="input">Nguyễn Văn A</div></div><div class="field"><label>Email</label><div class="input">a@example.com</div></div></div>
<div class="field"><label>Nội dung</label><div class="input" style="height:150px">Nội dung góp ý (10–2000 ký tự)…</div></div>
<div class="row between"><span class="small muted">0 / 2000</span><a class="btn dark">Gửi ý kiến</a></div>
<div class="note" style="margin-top:12px">User đã đăng nhập: họ tên + email điền sẵn. Gửi xong → "Cảm ơn bạn…" và xoá nội dung.</div></div></div></main>''' + FOOTER
page('W9', 'Liên hệ', w9)

# ================= ADMIN =================
def admin(code, title, active, content):
    menu = [('dash', '▦', 'Dashboard', ''), ('places', '⌖', 'Địa điểm', ''), ('prov', '◫', 'Tỉnh', ''),
            ('rev', '★', 'Review', ''), ('contact', '✉', 'Phản hồi', '<span class="badge cnt">2</span>')]
    links = ''.join(f'<a class="{"on" if k == active else ""}"><span>{ic} <span class="lbl">{t}</span></span>{b}</a>' for k, ic, t, b in menu)
    body = f'''<div class="adm"><aside class="side"><div class="logo" style="margin:0 8px 18px"><i></i><span class="lbl">Admin</span></div>
<div class="t">QUẢN TRỊ</div>{links}<div class="t">KHÁC</div><a><span>↗ <span class="lbl">Xem website</span></span></a><a><span>⎋ <span class="lbl">Đăng xuất</span></span></a></aside>
<div><div class="topbar"><div class="row"><b style="font-size:18px">{title}</b></div><div class="row"><span class="avatar"></span><b>Admin</b></div></div>
<div class="main">{content}</div></div></div>'''
    page(code, 'Admin – ' + title + ' (chỉ desktop)', body, admin=True)

stats = [('Lượt truy cập hôm nay', '34', 'Tổng: 1.520'), ('Người dùng', '12', ''), ('Địa điểm', '63', ''), ('Đánh giá', '41', ''),
         ('Tỉnh đã mở', '5 / 63', ''), ('Phản hồi chưa đọc', '2', 'Xem →')]
bars = ''.join(f'<i style="flex:1;background:#888;height:{h}%;border-radius:2px 2px 0 0"></i>' for h in [30,45,40,60,55,70,50,65,80,75,60,85,90,70,95])
a1 = f'''<div class="grid g3">{''.join(f'<div class="box pad stat"><div class="small muted">{a}</div><div class="num">{b}</div><div class="small muted">{c}</div></div>' for a, b, c in stats)}</div>
<div class="split-21 t-stack" style="margin-top:18px"><div class="box pad"><div class="row between"><h3>Lượt truy cập theo ngày</h3><div class="input">30 ngày ▾</div></div>
<div style="height:220px;display:flex;align-items:flex-end;gap:6px;border-left:1.5px solid #999;border-bottom:1.5px solid #999;padding:8px;margin-top:10px">{bars}</div>
<div class="small muted" style="margin-top:4px">Biểu đồ tự vẽ bằng canvas/SVG</div></div>
<div class="box pad"><h3>Top 5 địa điểm</h3><table><tr><th>#</th><th>Địa điểm</th><th>★</th></tr>
{''.join(f'<tr><td>{i}</td><td>{n}</td><td>{r}</td></tr>' for i, (n, r) in enumerate([('Phở Thìn Lò Đúc', '4.8'), ('Bà Nà Hills', '4.7'), ('Vinpearl Nha Trang', '4.6'), ('Hồ Hoàn Kiếm', '4.6'), ('Chợ Bến Thành', '4.5')], 1))}</table></div></div>'''
admin('A1', 'Dashboard', 'dash', a1)

rows = [('Phở Thìn Lò Đúc', 'Hà Nội', 'Ăn uống', '4.5', '8'), ('Bà Nà Hills', 'Đà Nẵng', 'Du lịch', '4.7', '12'),
        ('Vinpearl Resort', 'Khánh Hòa', 'Chỗ ở', '4.6', '5'), ('Cafe Giảng', 'Hà Nội', 'Ăn uống', '4.3', '6'), ('Chợ Bến Thành', 'TP. HCM', 'Du lịch', '4.5', '9')]
tbl = '<table><tr><th>Ảnh</th><th>Tên</th><th>Tỉnh</th><th>Loại</th><th>★</th><th>Review</th><th></th></tr>' + ''.join(
    f'<tr><td><div class="img" style="width:56px;height:40px;min-height:0"></div></td><td><b>{n}</b></td><td>{p}</td><td><span class="badge">{c}</span></td><td>{r}</td><td>{v}</td><td><span class="btn sm">Sửa</span> <span class="btn sm">Xoá</span></td></tr>' for n, p, c, r, v in rows) + '</table>'
mlist = '<div class="only-m stack">' + ''.join(f'<div class="box pad row"><div class="img" style="width:64px;height:52px;min-height:0;flex:none"></div><div style="flex:1"><b>{n}</b><div class="small muted">{p} · {c} · ★ {r}</div></div><span>⋮</span></div>' for n, p, c, r, v in rows) + '</div>'
toolbar = '''<div class="row between wrap" style="margin-bottom:16px"><div class="row wrap"><div class="input" style="min-width:220px">🔍 Tìm theo tên…</div><div class="input">Tất cả tỉnh ▾</div><div class="input">Tất cả loại ▾</div></div><a class="btn dark">+ Thêm địa điểm</a></div>'''
a2 = toolbar + f'<div class="box" style="overflow:hidden">{tbl}</div>' + '''<div class="row" style="justify-content:center;margin-top:16px"><span class="btn sm dark">1</span><span class="btn sm">2</span><span class="btn sm">3</span></div>
<div class="note" style="margin-top:12px">Bảng có phân trang. Địa điểm thuộc tỉnh đang tắt hiện nhãn "Tỉnh đang tắt".</div>'''
admin('A2', 'Quản lý địa điểm', 'places', a2)
confirm = '''<div class="overlay"><div class="modal pad stack" style="width:440px;padding:24px"><h2>Xoá địa điểm?</h2>
<div>Xoá <b>Phở Thìn Lò Đúc</b>? Toàn bộ <b>8 review</b>, <b>15 lượt yêu thích</b> và <b>5 ảnh</b> sẽ bị xoá vĩnh viễn.</div>
<div class="row" style="justify-content:flex-end"><a class="btn ghost">Huỷ</a><a class="btn dark">Xoá vĩnh viễn</a></div>
<div class="note">Hộp xác nhận tự làm bằng HTML, không dùng confirm() của trình duyệt</div></div></div>'''
admin('A2-delete', 'Quản lý địa điểm – xác nhận xoá', 'places', a2 + confirm)

a3 = '''<div class="small muted">Địa điểm › Thêm mới</div><div class="split-21 t-stack" style="margin-top:12px">
<div class="box pad"><div class="grid g2" style="gap:12px"><div class="field"><label>Tỉnh *</label><div class="input">Hà Nội ▾ (chỉ tỉnh đã mở)</div></div>
<div class="field"><label>Loại *</label><div class="row"><span class="chip on">Ăn uống</span><span class="chip">Du lịch</span><span class="chip">Chỗ ở</span></div></div></div>
<div class="field"><label>Tên địa điểm *</label><div class="input">2–150 ký tự</div></div>
<div class="field"><label>Địa chỉ *</label><div class="input">Số nhà, đường, quận/huyện</div></div>
<div class="field"><label>Mô tả</label><div class="input" style="height:180px">Giới thiệu địa điểm (≤ 5000 ký tự)…</div></div></div>
<div class="stack"><div class="box pad stack"><b>Ảnh bìa</b><div class="img" style="height:150px"><span>kéo thả / chọn ảnh</span></div><div class="small muted">JPG, PNG, WebP · ≤ 2 MB</div></div>
<div class="box pad stack"><b>Bộ ảnh (tối đa 10)</b><div class="grid g3" style="gap:8px">
<div class="img" style="height:64px"><span>✕</span></div><div class="img" style="height:64px"><span>✕</span></div><div class="box" style="height:64px;display:flex;align-items:center;justify-content:center;border-style:dashed">+</div></div></div></div></div>
<div class="row" style="justify-content:flex-end;margin-top:16px"><a class="btn ghost">Huỷ</a><a class="btn dark">Lưu địa điểm</a></div>
<div class="note" style="margin-top:12px">Dùng chung cho Thêm và Sửa (Sửa: điền sẵn dữ liệu, tiêu đề "Sửa địa điểm"). Lỗi validate hiện dưới từng ô.</div>'''
admin('A3', 'Thêm / sửa địa điểm', 'places', a3)

provs = [('VNHN', 'Hà Nội', 14, True), ('VNHP', 'Hải Phòng', 12, True), ('VNDN', 'Đà Nẵng', 13, True), ('VN34', 'Khánh Hòa', 11, True),
         ('VNSG', 'TP. Hồ Chí Minh', 13, True), ('VN44', 'An Giang', 0, False), ('VN43', 'Bà Rịa - Vũng Tàu', 0, False), ('VN54', 'Bắc Giang', 0, False)]
a4 = '''<div class="row between wrap" style="margin-bottom:16px"><div class="row wrap"><div class="input" style="min-width:220px">🔍 Tìm tỉnh…</div>
<span class="chip on">Tất cả (63)</span><span class="chip">Đã mở (5)</span><span class="chip">Chưa mở (58)</span></div></div>
<div class="box" style="overflow:hidden"><table><tr><th>Mã</th><th>Tỉnh</th><th>Số địa điểm</th><th>Đang mở</th></tr>''' + ''.join(
    f'<tr><td class="small muted">{c}</td><td><b>{n}</b></td><td>{k}</td><td><span class="switch {"on" if a else ""}"></span></td></tr>' for c, n, k, a in provs) + '''</table></div>
<div class="note" style="margin-top:12px">Chỉ bật/tắt, không sửa nội dung tỉnh. Tắt tỉnh có địa điểm → hỏi xác nhận "Địa điểm của tỉnh sẽ bị ẩn khỏi website".</div>'''
admin('A4', 'Quản lý tỉnh', 'prov', a4)

revs = [('Phở Thìn Lò Đúc', 'Trần Thị B', '★★★★★', 'Nước dùng đậm, thịt mềm…'), ('Bà Nà Hills', 'Lê Văn C', '★★★☆☆', 'Đông người, nên đi sớm…'),
        ('Cafe Giảng', 'Phạm D', '★★★★☆', '(không có nội dung)')]
a5 = '''<div class="row wrap" style="margin-bottom:16px"><div class="input" style="min-width:240px">🔍 Tìm nội dung / người viết…</div><div class="input">Tất cả địa điểm ▾</div></div>
<div class="box" style="overflow:hidden"><table><tr><th>Địa điểm</th><th>Người viết</th><th>Sao</th><th>Nội dung</th><th>Ngày</th><th></th></tr>''' + ''.join(
    f'<tr><td><b>{p}</b></td><td>{u}<div class="small muted">email@example.com</div></td><td class="stars">{s}</td><td>{c}</td><td class="small">10/11/2026</td><td><span class="btn sm">Xoá</span></td></tr>' for p, u, s, c in revs) + '''</table></div>
<div class="note" style="margin-top:12px">Xoá → hộp xác nhận giống A2. Nội dung dài cắt ngắn, bấm dòng để xem đầy đủ.</div>'''
admin('A5', 'Quản lý review', 'rev', a5)

msgs = [('Trần Thị B', 'b@example.com', 'Mình muốn góp ý thêm địa điểm ở Huế…', True), ('Guest – Lê C', 'c@example.com', 'Trang chi tiết bị lỗi ảnh trên điện thoại…', True),
        ('Nguyễn Văn A', 'a@example.com', 'Cảm ơn nhóm, web rất dễ dùng!', False)]
a6 = '''<div class="row wrap" style="margin-bottom:16px"><span class="chip">Tất cả (3)</span><span class="chip on">Chưa đọc (2)</span></div><div class="stack">''' + ''.join(
    f'''<div class="box pad" style="{"border-left:5px solid #333" if u else ""}"><div class="row between wrap"><div><b>{"● " if u else ""}{n}</b> <span class="small muted">{e}</span></div><span class="small muted">10/11/2026 21:30</span></div>
<div style="margin:8px 0;{"font-weight:bold" if u else "color:#777"}">{m}</div><div class="row"><a class="btn sm">{"Đánh dấu đã đọc" if u else "Đánh dấu chưa đọc"}</a><a class="btn sm ghost">Trả lời qua email</a></div></div>''' for n, e, m, u in msgs) + '''</div>
<div class="note" style="margin-top:12px">Chưa đọc: in đậm + vạch trái. Số "Phản hồi 2" trên menu và Dashboard cập nhật khi đánh dấu.</div>'''
admin('A6', 'Phản hồi liên hệ', 'contact', a6)
print('ok')
