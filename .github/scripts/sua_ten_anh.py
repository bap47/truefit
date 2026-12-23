# Khi đổi tên ảnh trong assets/uploads (Pages CMS), tự thay tên cũ -> tên mới ở mọi nơi đang dùng.
# Nhận diện đổi tên: file bị xoá trong lần đẩy này mà nội dung (blob) vẫn còn trong repo dưới tên khác.
import os, subprocess

# Đổi tên hàng loạt theo danh sách .github/doi-ten-anh.txt (nếu có), rồi dừng
if os.path.exists('.github/doi-ten-anh.txt'):
    import runpy
    runpy.run_path('.github/scripts/doi_ten_anh.py')
    raise SystemExit(0)

def git(*a):
    return subprocess.run(['git', *a], capture_output=True, text=True, check=True).stdout

truoc, sau = os.environ.get('TRUOC', ''), os.environ.get('SAU', 'HEAD')
if not truoc or set(truoc) <= {'0'}:
    raise SystemExit(0)

xoa = []
for dong in git('diff', '--name-status', '--no-renames', truoc, sau, '--', 'assets/uploads').splitlines():
    p = dong.split('\t')
    if p[0] == 'D':
        xoa.append(p[1])
if not xoa:
    raise SystemExit(0)

hien_co = {}
for dong in git('ls-tree', '-r', 'HEAD', '--', 'assets/uploads').splitlines():
    meta, ten = dong.split('\t', 1)
    hien_co.setdefault(meta.split()[2], []).append(ten)

doi = {}
for f in xoa:
    try:
        blob = git('rev-parse', truoc + ':' + f).strip()
    except subprocess.CalledProcessError:
        continue
    moi = [x for x in hien_co.get(blob, []) if x != f]
    if moi:
        doi['/' + f] = '/' + moi[0]
if not doi:
    raise SystemExit(0)

for goc, _, files in os.walk('.'):
    if goc.startswith('./.git') or goc.startswith('./assets') or goc.startswith('./_site'):
        continue
    for ten in files:
        if not ten.endswith(('.md', '.yml', '.yaml', '.html', '.json')):
            continue
        p = os.path.join(goc, ten)
        try:
            s = open(p, encoding='utf-8').read()
        except Exception:
            continue
        s2 = s
        for cu, moi in doi.items():
            s2 = s2.replace(cu, moi)
        if s2 != s:
            open(p, 'w', encoding='utf-8').write(s2)
            print('sua', p)
