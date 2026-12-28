# Tự đặt tên ảnh mới tải lên qua /admin cho đúng với mục đang dùng ảnh.
#   Dự án (_khach_hang/.../<slug>.md):  kh-<slug>-<số>.<đuôi>   · logo: logo-<slug>.<đuôi>
#   Sản phẩm (_san_pham/.../<slug>.md): sp-<slug>-<số>.<đuôi>
#   Tin tức  (_posts/<ngày>-<slug>.md): tt-<slug>-<số>.<đuôi>
# Ảnh đã đúng tên, hoặc chưa được bài nào dùng, thì giữ nguyên.
# Đổi tên xong thì sửa luôn mọi đường dẫn /assets/uploads/<tên cũ> trong nội dung web.
import os, re, subprocess
from urllib.parse import quote

UP = 'assets/uploads'
DUOI = ('.md', '.yml', '.yaml', '.html', '.json', '.js', '.css', '.txt', '.xml')
NHOM = [('_khach_hang', 'kh'), ('_san_pham', 'sp'), ('_posts', 'tt')]


def git(*a):
    return subprocess.run(['git', *a], capture_output=True, text=True, check=True).stdout


truoc, sau = os.environ.get('TRUOC', ''), os.environ.get('SAU', 'HEAD')
if not truoc or set(truoc) <= {'0'}:
    raise SystemExit(0)

moi_them = []
for dong in git('diff', '--name-status', '--no-renames', truoc, sau, '--', UP).splitlines():
    p = dong.split('\t')
    if p[0] == 'A' and os.path.isfile(p[1]):
        moi_them.append(os.path.basename(p[1]))
if not moi_them:
    raise SystemExit(0)

da_co = set(os.listdir(UP))


def so_tiep(goc):
    lon = 0
    for t in da_co:
        m = re.match(re.escape(goc) + r'-(\d+)\.[^.]+$', t)
        if m:
            lon = max(lon, int(m.group(1)))
    return lon + 1


def ten_trong(s, ten):
    for dang in (ten, quote(ten)):
        i = s.find('/assets/uploads/' + dang)
        if i >= 0:
            return i
    return -1


# Tìm bài đang dùng từng ảnh mới, theo thứ tự ảnh xuất hiện trong bài
viec = []  # (vị trí, bài, ten_cu, goc, la_logo)
for thu_muc, tien_to in NHOM:
    for goc_dir, _, files in os.walk(thu_muc):
        for f in sorted(files):
            if not f.endswith('.md'):
                continue
            duong = os.path.join(goc_dir, f)
            s = open(duong, encoding='utf-8').read()
            slug = re.sub(r'^\d{4}-\d{2}-\d{2}-', '', f[:-3])
            for ten in moi_them:
                i = ten_trong(s, ten)
                if i < 0:
                    continue
                dau_dong = s.rfind('\n', 0, i) + 1
                la_logo = re.match(r'\s*logo\s*:', s[dau_dong:i]) is not None
                goc = ('logo-' + slug) if la_logo else (tien_to + '-' + slug)
                viec.append((duong, i, ten, goc, la_logo))

doi, xong = [], set()
for duong, i, ten, goc, la_logo in sorted(viec):
    if ten in xong:
        continue  # ảnh dùng ở nhiều bài: theo bài đầu tiên
    xong.add(ten)
    duoi = os.path.splitext(ten)[1].lower() or '.jpg'
    if la_logo:
        if re.fullmatch(re.escape(goc) + r'(-\d+)?\.[^.]+', ten):
            continue
        moi = goc + duoi
        if moi in da_co:
            moi = goc + '-' + str(so_tiep(goc)) + duoi
    else:
        if re.fullmatch(re.escape(goc) + r'-\d+\.[^.]+', ten):
            continue
        moi = goc + '-' + str(so_tiep(goc)) + duoi
    da_co.add(moi)
    doi.append((ten, moi))

if not doi:
    raise SystemExit(0)

for cu, moi in doi:
    subprocess.run(['git', 'mv', os.path.join(UP, cu), os.path.join(UP, moi)], check=True)
    print('doi ten', cu, '->', moi)

for p in git('ls-files').splitlines():
    if not p.endswith(DUOI) or p.startswith(UP) or not os.path.isfile(p):
        continue
    try:
        s = open(p, encoding='utf-8').read()
    except UnicodeDecodeError:
        continue
    t = s
    for cu, moi in doi:
        for dang in {cu, quote(cu)}:
            t = t.replace('/assets/uploads/' + dang, '/assets/uploads/' + moi)
    if t != s:
        open(p, 'w', encoding='utf-8').write(t)
        print('sua', p)
