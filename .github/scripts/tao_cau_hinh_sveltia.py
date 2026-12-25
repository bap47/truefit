# Tạo admin/config.yml (Sveltia CMS) từ .github/cms-nguon.yml (file nguồn cấu hình) – để 2 CMS luôn có cùng các ô nhập liệu.
# Chạy tự động bằng workflow khi .github/cms-nguon.yml hoặc sản phẩm/đối tác thay đổi. Không sửa tay admin/config.yml.
import glob, os, re, yaml

GOC = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.chdir(GOC)
cms = yaml.safe_load(open('.github/cms-nguon.yml', encoding='utf-8'))

# các bộ sưu tập (để làm danh sách chọn cho ô tham chiếu lưu đường dẫn file)
bst = {}
def gom(ds):
    for it in ds or []:
        if it.get('type') == 'group': gom(it.get('items'))
        else: bst[it['name']] = it
gom(cms.get('content'))

def doc_fm(p):
    s = open(p, encoding='utf-8').read()
    m = re.match(r'^---\r?\n(.*?)\r?\n---', s, re.S)
    try: return yaml.safe_load(m.group(1)) or {} if m else {}
    except Exception: return {}

def nhan_tu_mau(mau, fm):
    out = re.sub(r'\{(\w+)\}', lambda m: str(fm.get(m.group(1)) or '').replace(' | ', ' ').replace('|', ''), mau)
    return re.sub(r'\s*–\s*$', '', out).strip()

def lua_chon_duong_dan(ten_bst, mau_nhan):
    c = bst[ten_bst]; ds = []
    for p in sorted(glob.glob(c['path'].rstrip('/') + '/*.md')):
        fm = doc_fm(p)
        ds.append({'label': nhan_tu_mau(mau_nhan or '{title}', fm) or os.path.basename(p), 'value': p})
    return sorted(ds, key=lambda x: x['label'].lower())

def mau_sveltia(mau):  # '{title} – {tieu_de_bai}' -> '{{title}} – {{tieu_de_bai}}'
    return re.sub(r'\{(?:fields\.)?(\w+)\}', r'{{\1}}', mau or '{title}')

def doi_truong(f):
    t, o = f.get('type'), f.get('options') or {}
    out = {'name': f['name'], 'label': f.get('label') or f['name']}
    if f.get('description'): out['hint'] = f['description']
    out['required'] = bool(f.get('required'))
    if f.get('readonly'): out['readonly'] = True
    if 'default' in f: out['default'] = f['default']
    for k in ('maxlength', 'minlength'):
        if f.get(k): out[k] = f[k]   # Sveltia hiện bộ đếm ký tự, báo khi quá dài
    lst = f.get('list')
    if t == 'string':
        if lst: out.update(widget='list'); out.pop('default', None)
        else: out['widget'] = 'string'
    elif t in ('text',): out['widget'] = 'text'
    elif t in ('rich-text', 'code'): out['widget'] = 'markdown'
    elif t == 'number': out['widget'] = 'number'; out['value_type'] = 'int'
    elif t == 'boolean': out['widget'] = 'boolean'; out.setdefault('default', False)
    elif t == 'date':
        out['widget'] = 'datetime'
        if o.get('time'): out['format'] = 'YYYY-MM-DDTHH:mm'
        else: out['type'] = 'date'; out['format'] = 'YYYY-MM-DD'
        if f.get('readonly'): out['default'] = '{{now}}'
    elif t == 'image':
        out['widget'] = 'image'
        if o.get('multiple'): out['multiple'] = True
    elif t == 'file': out['widget'] = 'file'
    elif t == 'select':
        out['widget'] = 'select'
        out['options'] = [({'label': str(v.get('label', v.get('value'))), 'value': v.get('value')} if isinstance(v, dict) else {'label': str(v), 'value': v}) for v in (o.get('values') or [])]
        if o.get('multiple'): out['multiple'] = True
        if out.get('default') is not None and str(out['default']) not in [str(x['value']) for x in out['options']]: out.pop('default')
    elif t == 'reference':
        if o.get('value', '{path}') == '{path}':
            out['widget'] = 'select'
            out['options'] = lua_chon_duong_dan(o['collection'], o.get('label'))
            out['dropdown_threshold'] = 0
        else:
            m = re.fullmatch(r'\{(\w+)\}', o.get('value', ''));
            out.update(widget='relation', collection=o['collection'], value_field=m.group(1) if m else 'title',
                       search_fields=[o.get('search') or 'title'], display_fields=[mau_sveltia(o.get('label'))])
        if o.get('multiple'): out['multiple'] = True
    elif t == 'object':
        out['fields'] = [x for x in (doi_truong(y) for y in f.get('fields') or []) if x]
        if lst:
            out['widget'] = 'list'
            if isinstance(lst, dict):
                if lst.get('max'): out['max'] = lst['max']
                if lst.get('min'): out['min'] = lst['min']
                cl = lst.get('collapsible') or {}
                if cl.get('collapsed'): out['collapsed'] = True
            tom_tat = ((lst.get('collapsible') or {}).get('summary') if isinstance(lst, dict) else None)
            out['summary'] = mau_sveltia(tom_tat or '{' + out['fields'][0]['name'] + '}') if out['fields'] else ''
            out.pop('default', None)
        else: out['widget'] = 'object'
    else:
        return None
    if f['name'] == 'diem_anh':   # ô kéo chọn vùng ảnh (admin/diem-anh.js) – thay cho 2 ô «phần muốn thấy» & «phóng to»
        out['widget'] = 'diem_anh'
        out['hint'] = 'Mỗi ảnh chọn vùng hiện riêng trong khung 4:3 / 1:1: bấm vào ảnh ở đây hoặc nút cam «Chọn vùng hiện» cạnh từng ảnh ở trên. Tick «Hiện đủ ảnh» nếu không muốn cắt.'
    if f['name'] in ('can_anh', 'phong_to'):   # đã có ô kéo chọn -> ẩn ở trang sửa mới, giữ nguyên dữ liệu cũ
        return {'name': f['name'], 'label': f.get('label') or f['name'], 'widget': 'hidden'}
    if lst and t not in ('object', 'string'):
        out = {'name': out['name'], 'label': out['label'], 'widget': 'list', 'required': out['required'], 'field': dict(out, name='muc', label=out['label'])}
    return out

def doi_bst(it):
    o = {'name': it['name'], 'label': it.get('label') or it['name'], 'folder': it['path'].rstrip('/'), 'extension': 'md', 'format': 'frontmatter', 'create': True, 'delete': True}
    fn = it.get('filename') or '{primary}.md'
    o['slug'] = '{{year}}-{{month}}-{{day}}-{{slug}}' if fn.startswith('{year}') else '{{slug}}'
    truong = [x for x in (doi_truong(f) for f in it.get('fields') or [] if f['name'] != 'thu_tu') if x]
    for x in truong:
        if x['name'] == 'body': x['widget'] = 'markdown'
    o['fields'] = truong
    v = it.get('view') or {}
    if v.get('fields'): o['table_columns'] = v['fields']
    ten = [x['name'] for x in truong]
    if 'tieu_de_bai' in ten and 'title' in ten: o['summary'] = '{{tieu_de_bai}} – {{title}}'
    if it['name'] in ('sp_dong_phuc', 'sp_qua_tang', 'kh_dong_phuc', 'kh_qua_tang'):
        o['reorder'] = {'key': 'thu_tu'}            # kéo thả thứ tự ngay trong danh sách
        o['description'] = 'Kéo thả để đổi thứ tự (nút sắp xếp trên danh sách). Bấm công tắc ở cột «Ẩn khỏi web» để ẩn/hiện ngay, không cần mở từng mục.'
        o['table_columns'] = ['title'] + (['san_pham'] if it['name'].startswith('kh_') and 'san_pham' in ten else []) + (['tieu_de_bai'] if 'tieu_de_bai' in ten and it['name'] != 'kh_dong_phuc' else []) + ['an']
        # nhìn tổng quát: chia nhóm Đang hiện / Đang ẩn + bộ lọc
        o['view_groups'] = {'groups': [{'name': 'trang_thai', 'label': 'Đang ẩn khỏi web', 'field': 'an', 'eq': True}], 'default': 'trang_thai'}
        o['view_filters'] = {'filters': [{'name': 'dang_hien', 'label': 'Đang hiện', 'field': 'an', 'ne': True},
                                         {'name': 'dang_an', 'label': 'Đang ẩn', 'field': 'an', 'eq': True}]}
    duong_web = {'_san_pham': 'san-pham', '_khach_hang': 'khach-hang', '_chinh_sach': 'chinh-sach', '_quy_trinh': 'quy-trinh'}
    goc_web = duong_web.get(it['path'].split('/')[0])
    if goc_web: o['preview_path'] = goc_web + '/{{slug}}/'   # nút «Xem trên web»
    if 'thu_vien' in ten: o['thumbnail'] = ['thu_vien.*', 'logo'] if 'logo' in ten else ['thu_vien.*']
    elif 'anh' in ten: o['thumbnail'] = 'anh'
    return o

def doi_file(it):
    o = {'name': it['name'], 'label': it.get('label') or it['name'], 'file': it['path'],
         'fields': [x for x in (doi_truong(f) for f in it.get('fields') or []) if x]}
    if it['path'].startswith('_data/trang_chu/'): o['preview_path'] = '/'
    elif it['path'] == '_data/sap_xep_san_pham.yml': o['preview_path'] = 'san-pham/'
    elif it['path'] == '_data/sap_xep_doi_tac.yml': o['preview_path'] = 'khach-hang/'
    return o

def bo_bieu_tuong(s):
    return re.sub(r'^\W+\s*', '', s or '').strip()

collections, singletons = [], []
for g in cms.get('content') or []:
    if g.get('type') == 'group':
        xep = [x for x in g['items'] if x.get('type') == 'file' and x['name'].startswith('xep_')]
        files = [doi_file(x) for x in g['items'] if x.get('type') == 'file' and not x['name'].startswith('xep_')]
        cols = [doi_bst(x) for x in g['items'] if x.get('type') == 'collection']
        if collections: collections.append({'divider': True})
        # trang «Sắp xếp thứ tự» không đưa vào Sveltia: đã kéo thả ngay trong từng danh sách (nút «Sắp xếp lại»)
        collections.extend(cols)
        if files:
            collections.append({'name': g['name'], 'label': g.get('label') or g['name'], 'files': files})
    elif g.get('type') == 'collection': collections.append(doi_bst(g))
    elif g.get('type') == 'file':
        collections.append({'name': g['name'], 'label': g.get('label') or g['name'], 'files': [doi_file(g)]})

# Menu Sveltia: tên ngắn + biểu tượng gọn (chỉ đổi hiển thị trong Sveltia, không ảnh hưởng Pages CMS)
MENU = {
    'sp_dong_phuc': ('Đồng phục', 'checkroom'), 'sp_qua_tang': ('Quà tặng', 'redeem'),
    'kh_dong_phuc': ('Đối tác đồng phục', 'handshake'), 'kh_qua_tang': ('Đối tác quà tặng', 'handshake'),
    'g_trang_chu': ('Trang chủ', 'home'), 'quy_trinh': ('Quy trình', 'route'), 'chinh_sach': ('Chính sách', 'policy'),
    'tin_tuc': ('Tin tức', 'newspaper'), 'g_cai_dat': ('Cài đặt chung', 'settings'),
}
for c in collections:
    if c.get('name') in MENU:
        c['label'], c['icon'] = MENU[c['name']]

# Khung «Xem trước» chỉ để cho sản phẩm và đối tác (đã làm giống trang thật – admin/xem-truoc.js).
# Các mục khác (trang chủ, cài đặt, quy trình…) xem trước chỉ là chữ thô, rối mắt → tắt, ô nhập liệu rộng hết màn hình.
CO_XEM_TRUOC = {'sp_dong_phuc', 'sp_qua_tang', 'kh_dong_phuc', 'kh_qua_tang'}
for c in collections:
    if c.get('name') and c['name'] not in CO_XEM_TRUOC:
        c['editor'] = {'preview': False}

media = cms.get('media') or {}
cfg = {
    'backend': {'name': 'github', 'repo': 'bap47/truefit', 'branch': 'main', 'auth_methods': ['token'],
                'commit_messages': {'create': 'Thêm {{collection}} “{{slug}}” (Sveltia CMS)', 'update': 'Sửa {{collection}} “{{slug}}” (Sveltia CMS)',
                                    'delete': 'Xoá {{collection}} “{{slug}}” (Sveltia CMS)', 'uploadMedia': 'Tải ảnh “{{path}}” (Sveltia CMS)', 'deleteMedia': 'Xoá ảnh “{{path}}” (Sveltia CMS)'}},
    'app_title': 'TrueFit – Quản lý nội dung',
    'site_url': 'https://truefituniform.shop',
    'show_preview_links': True,
    'media_folder': media.get('input', 'assets/uploads'),
    'public_folder': media.get('output', '/assets/uploads'),
    'slug': {'encoding': 'ascii', 'clean_accents': True, 'sanitize_replacement': '-'},
    # Ảnh tải lên tự thu nhỏ (cạnh dài tối đa 1600px) và nén sang WebP → web nhẹ, không cần nén tay
    'media_libraries': {'default': {'config': {'transformations': {'raster_image': {'format': 'webp', 'quality': 85, 'width': 1600, 'height': 1600}}}}},
    'collections': collections,
}
hdr = '# TỰ TẠO từ .github/cms-nguon.yml bởi .github/scripts/tao_cau_hinh_sveltia.py – đừng sửa tay file này.\n'
moi = hdr + yaml.safe_dump(cfg, allow_unicode=True, sort_keys=False, width=1000)
p = 'admin/config.yml'
os.makedirs('admin', exist_ok=True)
if not os.path.exists(p) or open(p, encoding='utf-8').read() != moi:
    open(p, 'w', encoding='utf-8').write(moi); print('cap nhat', p)
