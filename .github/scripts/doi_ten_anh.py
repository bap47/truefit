# Đổi tên hàng loạt ảnh trong assets/uploads theo .github/doi-ten-anh.txt
# và sửa mọi đường dẫn /assets/uploads/<tên cũ> trong nội dung web.
import os, subprocess

UP = 'assets/uploads'
MAP = '.github/doi-ten-anh.txt'
DUOI = ('.md', '.yml', '.yaml', '.html', '.json', '.js', '.css', '.txt', '.xml')

doi = []
for dong in open(MAP, encoding='utf-8'):
    dong = dong.rstrip('\n')
    if not dong.strip() or dong.startswith('#') or ' => ' not in dong:
        continue
    cu, moi = (x.strip() for x in dong.split(' => ', 1))
    if cu == moi or not os.path.exists(os.path.join(UP, cu)):
        continue
    if os.path.exists(os.path.join(UP, moi)):
        raise SystemExit(f'Trùng tên: {moi} đã có, dừng lại.')
    doi.append((cu, moi))

for cu, moi in doi:
    subprocess.run(['git', 'mv', os.path.join(UP, cu), os.path.join(UP, moi)], check=True)

files = subprocess.run(['git', 'ls-files'], capture_output=True, text=True, check=True).stdout.splitlines()
sua = 0
for p in files:
    if not p.endswith(DUOI) or p.startswith(UP) or p == MAP or not os.path.isfile(p):
        continue
    try:
        s = open(p, encoding='utf-8').read()
    except UnicodeDecodeError:
        continue
    t = s
    for cu, moi in doi:
        t = t.replace('/assets/uploads/' + cu, '/assets/uploads/' + moi)
    if t != s:
        open(p, 'w', encoding='utf-8').write(t)
        sua += 1

os.remove(MAP)
print(f'Đã đổi tên {len(doi)} ảnh, sửa {sua} tệp nội dung.')
