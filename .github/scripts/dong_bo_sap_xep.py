# Tự đồng bộ trang "Sắp xếp thứ tự" (sản phẩm + đối tác).
# Mỗi dòng: muc (đường dẫn file) + an (ô tick "Ẩn"). Bỏ mục đã xoá, thêm mục mới vào cuối.
# Ô tick "Ẩn" đồng bộ hai chiều với ô "Ẩn khỏi web" (an) trong từng mục; thứ tự đồng bộ với ô thu_tu (Sveltia CMS):
#  - Lần đẩy có sửa trang Sắp xếp -> ô tick trong trang Sắp xếp quyết định.
#  - Lần đẩy khác                 -> ô "Ẩn khỏi web" trong từng mục quyết định.
import os, re, glob, subprocess

def ngay(p):
    try:
        m = re.search(r'^ngay_tao:\s*"?([^"\n]+)', open(p, encoding='utf-8').read(), re.M)
        return m.group(1).strip() if m else ''
    except Exception:
        return ''

def bo_ngoac(v):
    return v.strip().strip('"\'').strip()

def doc(path):
    """Trả về {nhom: [[file, an_hoac_None], ...]}; đọc cả kiểu cũ (- file, an_nhom:)."""
    ds, cur, cuoi = {}, None, None
    if not os.path.exists(path):
        return ds
    for line in open(path, encoding='utf-8'):
        m = re.match(r'^([a-z_]+):\s*(\[\])?\s*$', line)
        if m:
            cur = m.group(1); ds[cur] = []; cuoi = None; continue
        if cur is None:
            continue
        m = re.match(r'^\s*-\s*muc:\s*(.+?)\s*$', line)
        if m:
            cuoi = [bo_ngoac(m.group(1)), None]; ds[cur].append(cuoi); continue
        m = re.match(r'^\s+an:\s*(\S+)\s*$', line)
        if m and cuoi is not None:
            cuoi[1] = bo_ngoac(m.group(1)).lower() == 'true'; continue
        m = re.match(r'^\s*-\s*(an:\s*\S+)\s*$', line)
        if m:  # "- an: x" đứng trước "muc:"
            cuoi = ['', bo_ngoac(m.group(1)[3:]).lower() == 'true']; ds[cur].append(cuoi); continue
        m = re.match(r'^\s+muc:\s*(.+?)\s*$', line)
        if m and cuoi is not None and not cuoi[0]:
            cuoi[0] = bo_ngoac(m.group(1)); continue
        m = re.match(r'^\s*-\s*(.+?)\s*$', line)
        if m:
            cuoi = [bo_ngoac(m.group(1)), None]; ds[cur].append(cuoi)
    return ds

def ghi(path, tieu_de, ds, thu_tu):
    out = ['# ' + tieu_de]
    for k in thu_tu:
        out.append(k + ':' + ('' if ds[k] else ' []'))
        for f, an in ds[k]:
            out += ['  - muc: ' + f, '    an: ' + ('true' if an else 'false')]
    s = '\n'.join(out) + '\n'
    if not os.path.exists(path) or open(path, encoding='utf-8').read() != s:
        open(path, 'w', encoding='utf-8').write(s)
        print('cap nhat', path)

def dang_an(p):
    s = open(p, encoding='utf-8').read()
    m = re.match(r'^---\n(.*?)\n---', s, re.S)
    return bool(m and re.search(r'^an:\s*true\s*$', m.group(1), re.M))

def doc_so(p, khoa):
    s = open(p, encoding='utf-8').read()
    m = re.match(r'^---\n(.*?)\n---', s, re.S)
    k = m and re.search(r'^' + khoa + r':\s*"?(\d+)"?\s*$', m.group(1), re.M)
    return int(k.group(1)) if k else None

def dat_truong(p, gia_tri):
    """Ghi các dòng 'khoa: gia_tri' vào front matter (sửa dòng có sẵn hoặc thêm mới), chỉ ghi khi khác."""
    s = open(p, encoding='utf-8').read()
    m = re.match(r'^---\n(.*?)\n---', s, re.S)
    if not m:
        return
    fm = m.group(1)
    for khoa, gt in gia_tri.items():
        dong = khoa + ': ' + gt
        if re.search(r'^' + khoa + r':.*$', fm, re.M):
            fm = re.sub(r'^' + khoa + r':.*$', dong, fm, count=1, flags=re.M)
        else:
            fm = fm + '\n' + dong
    moi = '---\n' + fm + '\n---' + s[m.end():]
    if moi != s:
        open(p, 'w', encoding='utf-8').write(moi)
        print('sua', p, gia_tri)

def dat_an(p, an):
    dat_truong(p, {'an': 'true' if an else 'false'})

def file_da_sua():
    truoc, sau = os.environ.get('TRUOC', ''), os.environ.get('SAU', 'HEAD')
    try:
        if truoc and not set(truoc) <= {'0'}:
            r = subprocess.run(['git', 'diff', '--name-only', truoc, sau], capture_output=True, text=True, check=True)
            return set(r.stdout.split())
    except Exception:
        pass
    return None

da_sua = file_da_sua()

for file, goc, thu_tu in [('_data/sap_xep_san_pham.yml', '_san_pham', ['dong_phuc', 'qua_tang']),
                          ('_data/sap_xep_doi_tac.yml', '_khach_hang', ['qua_tang', 'dong_phuc'])]:
    ds = doc(file)
    list_quyet = da_sua is not None and file in da_sua
    moi = {}
    for k in thu_tu:
        thu_muc = goc + '/' + k.replace('_', '-')
        co = sorted(glob.glob(thu_muc + '/*.md'), key=lambda p: (ngay(p), p))
        dong = [d for d in ds.get(k, []) + [[f, True] for f, _ in ds.get('an_' + k, [])] if d[0] in co]
        thu, tick = [], {}
        for f, an in dong:
            if f not in tick:
                thu.append(f); tick[f] = bool(an)
            elif an:
                tick[f] = True  # kiểu cũ: có trong danh sách "đang ẩn"
        thu += [f for f in co if f not in tick]
        # Thứ tự kéo thả trong Sveltia CMS lưu ở ô thu_tu của từng mục:
        # lần đẩy chỉ sửa mục (không sửa trang Sắp xếp) -> xếp lại theo thu_tu
        if not list_quyet and da_sua is not None and any(f in da_sua for f in co):
            so = {f: doc_so(f, 'thu_tu') for f in thu}
            if any(so[f] is not None for f in thu):
                vi_tri = {f: i for i, f in enumerate(thu)}
                thu = sorted(thu, key=lambda f: (so[f] if so[f] is not None else 10 ** 6, vi_tri[f]))
        moi[k] = []
        for i, f in enumerate(thu):
            an = tick.get(f, False) if (list_quyet and f in tick) else dang_an(f)
            dat_truong(f, {'an': 'true' if an else 'false', 'thu_tu': str(i + 1)})
            moi[k].append([f, an])
    ghi(file, 'Thứ tự – kéo ⋮⋮ để đổi vị trí, tick «Ẩn» để ẩn khỏi web. Tự cập nhật khi thêm/xoá mục.', moi, thu_tu)
