# Tự đồng bộ danh sách "Sắp xếp thứ tự": bỏ mục đã xoá, thêm mục mới vào cuối.
# Sản phẩm + Đối tác: danh sách "Đang ẩn" (an_dong_phuc / an_qua_tang) đồng bộ hai chiều với ô "Ẩn khỏi web" (an) của từng mục.
#  - Lần đẩy có sửa trang Sắp xếp  -> danh sách quyết định, ghi lại ô "Ẩn khỏi web" trong từng mục.
#  - Lần đẩy chỉ sửa sản phẩm/đối tác     -> ô "Ẩn khỏi web" quyết định, chuyển mục sang/ra khỏi danh sách "Đang ẩn".
import os, re, glob, subprocess

XEP_SP = '_data/sap_xep_san_pham.yml'
XEP_KH = '_data/sap_xep_doi_tac.yml'

def ngay(p):
    try:
        m = re.search(r'^ngay_tao:\s*"?([^"\n]+)', open(p, encoding='utf-8').read(), re.M)
        return m.group(1).strip() if m else ''
    except Exception:
        return ''

def doc(path):
    ds, cur = {}, None
    if os.path.exists(path):
        for line in open(path, encoding='utf-8'):
            m = re.match(r'^([a-z_]+):\s*(\[\])?\s*$', line)
            if m:
                cur = m.group(1); ds[cur] = []; continue
            m = re.match(r'^\s*-\s*(?:muc:\s*)?["\']?([^"\'\n]+?)["\']?\s*$', line)
            if m and cur:
                ds[cur].append(m.group(1))
    return ds

def ghi(path, tieu_de, ds, thu_tu):
    out = ['# ' + tieu_de]
    for k in thu_tu:
        out.append(k + ':' + ('' if ds.get(k) else ' []'))
        out += ['  - ' + x for x in ds.get(k, [])]
    s = '\n'.join(out) + '\n'
    if not os.path.exists(path) or open(path, encoding='utf-8').read() != s:
        open(path, 'w', encoding='utf-8').write(s)
        print('cap nhat', path)

def dang_an(p):
    s = open(p, encoding='utf-8').read()
    m = re.match(r'^---\n(.*?)\n---', s, re.S)
    return bool(m and re.search(r'^an:\s*true\s*$', m.group(1), re.M))

def dat_an(p, an):
    s = open(p, encoding='utf-8').read()
    m = re.match(r'^---\n(.*?)\n---', s, re.S)
    if not m or dang_an(p) == an:
        return
    fm = m.group(1)
    if re.search(r'^an:.*$', fm, re.M):
        fm = re.sub(r'^an:.*$', 'an: ' + ('true' if an else 'false'), fm, count=1, flags=re.M)
    else:
        fm = fm + '\nan: true'
    open(p, 'w', encoding='utf-8').write('---\n' + fm + '\n---' + s[m.end():])
    print('an' if an else 'hien', p)

def file_da_sua():
    truoc, sau = os.environ.get('TRUOC', ''), os.environ.get('SAU', 'HEAD')
    try:
        if truoc and not set(truoc) <= {'0'}:
            r = subprocess.run(['git', 'diff', '--name-only', truoc, sau], capture_output=True, text=True, check=True)
            return set(r.stdout.split())
    except Exception:
        pass
    return None  # không rõ -> coi như chỉ sửa sản phẩm

da_sua = file_da_sua()

for file, goc, thu_tu, co_an in [(XEP_SP, '_san_pham', ['dong_phuc', 'qua_tang'], True),
                                 (XEP_KH, '_khach_hang', ['qua_tang', 'dong_phuc'], True)]:
    ds = doc(file)
    list_quyet = da_sua is not None and file in da_sua
    for k in thu_tu:
        thu_muc = goc + '/' + k.replace('_', '-')
        co = sorted(glob.glob(thu_muc + '/*.md'), key=lambda p: (ngay(p), p))
        cu = [x for x in dict.fromkeys(ds.get(k, [])) if x in co]
        if not co_an:
            ds[k] = cu + [x for x in co if x not in cu]
            continue
        ka = 'an_' + k
        an_cu = [x for x in dict.fromkeys(ds.get(ka, [])) if x in co]
        if list_quyet:
            an = set(an_cu)
        else:
            an = {x for x in co if dang_an(x)}
        ds[ka] = [x for x in an_cu if x in an] + [x for x in co if x in an and x not in an_cu]
        hien = [x for x in cu if x not in an]
        ds[k] = hien + [x for x in co if x not in an and x not in hien]
        for x in co:
            dat_an(x, x in an)
    if co_an:
        thu_tu = thu_tu + ['an_' + k for k in thu_tu]
    ghi(file, 'Thứ tự – kéo ⋮⋮ trong CMS để đổi vị trí. Tự cập nhật khi thêm/xoá mục.', ds, thu_tu)
