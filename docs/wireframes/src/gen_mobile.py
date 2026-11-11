"""Sinh HTML wireframe cho app mobile (M1–M9), khung 390x844."""
import os
D = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(D, 'html'); os.makedirs(OUT, exist_ok=True)

CSS = '''<style>
body{height:844px;overflow:hidden;display:flex;flex-direction:column;background:#fff}
.sb{height:26px;display:flex;justify-content:space-between;align-items:center;padding:0 18px;font-size:12px;font-weight:bold}
.ah{height:52px;display:flex;align-items:center;gap:12px;padding:0 16px;border-bottom:1.5px solid #9a9a9a}
.ah b{font-size:18px;flex:1}.ah .ic{font-size:20px;width:24px;text-align:center}
.ct{flex:1;overflow:hidden;padding:14px 16px}
.tb{height:64px;border-top:1.5px solid #9a9a9a;display:flex;background:#fafafa}
.tb a{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:11px;color:#888;gap:2px}
.tb a i{font-style:normal;font-size:20px}.tb a.on{color:#222;font-weight:bold}
.tile{border:1.5px solid #9a9a9a;border-radius:8px;overflow:hidden;background:#fff}
.tile .img{border:0;border-radius:0;height:86px;border-bottom:1.5px solid #9a9a9a}
.tile .b{padding:6px 8px}.tile.off{opacity:.45}
.prow{display:flex;gap:10px;align-items:center;border-bottom:1px solid #ddd;padding:10px 0}
.prow .img{width:72px;height:60px;min-height:0;flex:none}
.seg{display:flex;border:1.5px solid #9a9a9a;border-radius:8px;overflow:hidden}.seg span{flex:1;text-align:center;padding:7px 0;font-size:12px;font-weight:bold;color:#777}.seg span.on{background:#333;color:#fff}
.menu a{display:flex;justify-content:space-between;padding:14px 4px;border-bottom:1px solid #ddd;font-weight:bold}
.vt{border:1.5px solid #9a9a9a;border-radius:8px;padding:8px 4px;text-align:center;font-size:11px;font-weight:bold;height:54px;display:flex;flex-direction:column;justify-content:center}
.vt.v{background:#333;color:#fff;border-color:#333}.vt.off{opacity:.4;border-style:dashed}
.ct .g2{grid-template-columns:repeat(2,1fr)!important}.ct .g3{grid-template-columns:repeat(3,1fr)!important}
</style>'''

def screen(code, title, header, content, tab=None, tabbar=True):
    tabs = [('home', '⌂', 'Khám phá'), ('fav', '♡', 'Yêu thích'), ('map', '◎', 'Travel Map'), ('me', '☺', 'Tài khoản')]
    tb = '<nav class="tb">' + ''.join(f'<a class="{"on" if k == tab else ""}"><i>{i}</i>{t}</a>' for k, i, t in tabs) + '</nav>' if tabbar else ''
    html = f'''<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{code}</title><link rel="stylesheet" href="../wf.css">{CSS}</head><body>
<div class="wf-label">{code} · {title} · App mobile (Expo)</div>
<div class="sb"><span>9:41</span><span>▂▄▆ ◔ ▮</span></div>{header}<main class="ct">{content}</main>{tb}</body></html>'''
    open(os.path.join(OUT, f'{code}.html'), 'w', encoding='utf-8').write(html)

def ah(title, left='', right=''):
    return f'<div class="ah">{f"<span class=ic>{left}</span>" if left else ""}<b>{title}</b>{f"<span class=ic>{right}</span>" if right else ""}</div>'

# M1 Lưới tỉnh
tiles = [('Hà Nội', '14 địa điểm', 1), ('Hải Phòng', '12 địa điểm', 1), ('Đà Nẵng', '13 địa điểm', 1), ('Khánh Hòa', '11 địa điểm', 1),
         ('TP. Hồ Chí Minh', '13 địa điểm', 1), ('An Giang', 'Chưa mở', 0)]
g = ''.join(f'<div class="tile {"" if a else "off"}"><div class="img"><span>{"ảnh bìa" if a else "🔒"}</span></div><div class="b"><b>{n}</b><div class="small muted">{c}</div></div></div>' for n, c, a in tiles)
screen('M1', 'Màn chính – lưới tỉnh', ah('TravelSpot', right='☺'), f'''
<div class="input" style="margin-bottom:10px">🔍 Tìm tỉnh…</div>
<div class="row" style="margin-bottom:12px"><span class="chip on">Đã mở (5)</span><span class="chip">Tất cả (63)</span></div>
<div class="grid g2" style="gap:10px">{g}</div>
<div class="note" style="margin-top:10px">Không làm bản đồ tương tác trên app. Chạm tỉnh đã mở → M4. Tỉnh chưa mở làm mờ, không chạm được.</div>''', 'home')

# M2 / M3
def auth(code, title, fields, btn, foot):
    f = ''.join(f'<div class="field"><label>{l}</label><div class="input">{p}</div></div>' for l, p in fields)
    screen(code, title, ah('', left='‹'), f'''<div style="padding-top:20px"><div class="logo" style="justify-content:center;font-size:24px"><i></i>TravelSpot</div>
<h1 style="text-align:center;margin:24px 0 18px">{title}</h1>{f}<a class="btn dark" style="width:100%;padding:12px">{btn}</a>
<div class="small" style="text-align:center;margin-top:16px">{foot}</div>
<div class="note" style="margin-top:16px">Token lưu bằng expo-secure-store; mở lại app tự đăng nhập (gọi /api/auth/me).</div></div>''', tabbar=False)
auth('M2', 'Đăng nhập', [('Email', 'a@example.com'), ('Mật khẩu', '••••••••')], 'Đăng nhập', 'Chưa có tài khoản? <b><u>Đăng ký</u></b>')
auth('M3', 'Đăng ký', [('Họ tên', 'Nguyễn Văn A'), ('Email', 'a@example.com'), ('Mật khẩu', 'Tối thiểu 6 ký tự'), ('Nhập lại mật khẩu', '••••••••')], 'Tạo tài khoản', 'Đã có tài khoản? <b><u>Đăng nhập</u></b>')

# M4 Tỉnh + danh sách địa điểm
rows = [('Phở Thìn Lò Đúc', 'Ăn uống', '4.5'), ('Cafe Giảng', 'Ăn uống', '4.3'), ('Bún chả Hương Liên', 'Ăn uống', '4.6'), ('Chả cá Lã Vọng', 'Ăn uống', '4.2')]
pr = ''.join(f'<div class="prow"><div class="img"></div><div style="flex:1"><b>{n}</b><div class="small muted">Địa chỉ, quận/huyện</div><div class="small">★ {r} · <span class="badge">{c}</span></div></div><span>♡</span></div>' for n, c, r in rows)
screen('M4', 'Tỉnh + danh sách địa điểm', '', f'''<div style="margin:-14px -16px 0"><div class="img" style="height:170px;border-radius:0;border:0;border-bottom:1.5px solid #9a9a9a"><span>ảnh bìa tỉnh</span></div></div>
<div class="row between" style="margin:12px 0"><h1 style="margin:0">Hà Nội</h1><a class="btn sm dark">✓ Đã đến</a></div>
<div class="seg" style="margin-bottom:6px"><span>Tất cả</span><span class="on">Ăn uống</span><span>Du lịch</span><span>Chỗ ở</span></div>
<div class="input" style="margin:8px 0">🔍 Tìm theo tên…</div>{pr}
<div class="small muted" style="text-align:center;margin-top:6px">Kéo xuống để tải thêm</div>''', 'home')

# M5 Chi tiết
screen('M5', 'Chi tiết địa điểm + đánh giá', '', '''<div style="margin:-14px -16px 0;position:relative"><div class="img" style="height:210px;border-radius:0;border:0;border-bottom:1.5px solid #9a9a9a"><span>ảnh (vuốt ngang) ● ○ ○ ○</span></div>
<span class="btn sm" style="position:absolute;left:12px;top:12px;z-index:2">‹</span><span class="btn sm" style="position:absolute;right:12px;top:12px;z-index:2">♥</span></div>
<div style="margin-top:12px"><span class="badge">Ăn uống</span><h2 style="margin:6px 0 2px">Phở Thìn Lò Đúc</h2>
<div class="small"><span class="stars">★★★★☆</span> <b>4.5</b> <span class="muted">(8)</span></div><div class="small muted">📍 13 Lò Đúc, Hai Bà Trưng</div>
<div class="line w90"></div><div class="line w70"></div></div>
<div class="box pad" style="margin-top:12px"><b>Đánh giá của bạn</b><div class="stars" style="font-size:26px;margin:6px 0">★★★★☆</div>
<div class="input" style="height:64px">Chia sẻ trải nghiệm (không bắt buộc)…</div><a class="btn dark" style="width:100%;margin-top:8px">Gửi đánh giá</a></div>
<div class="note" style="margin-top:8px">Guest: thay khung trên bằng nút "Đăng nhập để đánh giá". Đã review → chế độ sửa.</div>
<div class="prow"><span class="avatar"></span><div style="flex:1"><b>Trần Thị B</b> <span class="stars small">★★★★★</span><div class="line w80"></div></div></div>''', 'home')

# M6 Yêu thích
fr = ''.join(f'<div class="prow"><div class="img"></div><div style="flex:1"><b>{n}</b><div class="small muted">{p}</div><div class="small">★ {r}</div></div><span>♥</span></div>' for n, p, r in
             [('Phở Thìn Lò Đúc', 'Hà Nội · Ăn uống', '4.5'), ('Bà Nà Hills', 'Đà Nẵng · Du lịch', '4.7'), ('Vinpearl Resort', 'Khánh Hòa · Chỗ ở', '4.6'), ('Chợ Bến Thành', 'TP. HCM · Du lịch', '4.5')])
screen('M6', 'Yêu thích', ah('Yêu thích'), f'''<div class="seg" style="margin-bottom:8px"><span class="on">Tất cả</span><span>Ăn uống</span><span>Du lịch</span><span>Chỗ ở</span></div>{fr}
<div class="note" style="margin-top:10px">Chạm ♥ để bỏ lưu. Chưa đăng nhập → màn nhắc đăng nhập. Rỗng → "Bạn chưa lưu địa điểm nào".</div>''', 'fav')

# M7 Travel Map
names = ['Hà Nội', 'Hải Phòng', 'Đà Nẵng', 'Khánh Hòa', 'TP.HCM', 'An Giang', 'Bắc Giang', 'Bắc Kạn', 'Bạc Liêu', 'Bắc Ninh', 'Bến Tre', 'Bình Định']
st = ['v', '', 'v', 'v', '', 'off', 'off', 'off', 'off', 'off', 'off', 'off']
vg = ''.join(f'<div class="vt {s}">{"✓ " if s == "v" else ("🔒 " if s == "off" else "")}{n}</div>' for n, s in zip(names, st))
screen('M7', 'Travel Map cá nhân', ah('Travel Map'), f'''<div class="box pad row" style="margin-bottom:12px"><div style="width:74px;height:74px;border-radius:50%;border:8px solid #ddd;border-top-color:#333;display:flex;align-items:center;justify-content:center;font-weight:bold">3/63</div>
<div><b>Bạn đã đến 3 tỉnh</b><div class="small muted">Chạm vào tỉnh đã mở để đánh dấu</div></div></div>
<div class="row" style="margin-bottom:10px"><span class="chip on">Tất cả</span><span class="chip">Đã đến</span><span class="chip">Chưa đến</span></div>
<div class="grid g3" style="gap:8px">{vg}</div>''', 'map')

# M8 Liên hệ
screen('M8', 'Liên hệ', ah('Liên hệ', left='‹'), '''<div class="box pad stack small"><div><b>✉</b> travelspot.team@example.com</div><div><b>☎</b> 0123 456 789</div><div><b>📍</b> Trường Đại học …, Hà Nội</div><div><b>🕘</b> T2 – T6, 8:00 – 17:00</div></div>
<h3 style="margin:16px 0 8px">Gửi ý kiến</h3>
<div class="field"><label>Họ tên</label><div class="input ro">Nguyễn Văn A</div></div>
<div class="field"><label>Email</label><div class="input ro">a@example.com</div></div>
<div class="field"><label>Nội dung</label><div class="input" style="height:110px">10–2000 ký tự…</div></div>
<a class="btn dark" style="width:100%;padding:12px">Gửi ý kiến</a>
<div class="note" style="margin-top:10px">Đã đăng nhập: điền sẵn tên + email. Guest: ô trống, tự nhập.</div>''', 'me')

# M9 Hồ sơ
screen('M9', 'Tài khoản / hồ sơ', ah('Tài khoản'), '''<div style="text-align:center;padding:16px 0"><span class="avatar" style="width:84px;height:84px"></span>
<h2 style="margin:10px 0 2px">Nguyễn Văn A</h2><div class="muted">a@example.com</div><div class="small muted">Thành viên từ 11/2026</div></div>
<div class="grid g2" style="gap:10px;margin-bottom:10px"><div class="box pad" style="text-align:center"><b style="font-size:22px">6</b><div class="small muted">Yêu thích</div></div>
<div class="box pad" style="text-align:center"><b style="font-size:22px">3/63</b><div class="small muted">Tỉnh đã đến</div></div></div>
<div class="menu"><a>♡ Địa điểm yêu thích <span>›</span></a><a>◎ Travel Map <span>›</span></a><a>✉ Liên hệ & góp ý <span>›</span></a><a>⎋ Đăng xuất <span>›</span></a></div>
<div class="note" style="margin-top:12px">Guest mở tab này → nút "Đăng nhập" / "Đăng ký" + mục "Liên hệ & góp ý".</div>''', 'me')
print('ok')
