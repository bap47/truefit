# Cập nhật hàng loạt ô «Mô tả ngắn» (mo_ta) của sản phẩm theo .github/mo-ta-moi.yml (nếu có), rồi xoá file đó.
import os, glob, json, subprocess, yaml
F = '.github/mo-ta-moi.yml'
if os.path.exists(F):
    moi = yaml.safe_load(open(F, encoding='utf-8')) or {}
    n = 0
    for slug, mo_ta in moi.items():
        ds = glob.glob('_san_pham/*/%s.md' % slug)
        if not ds:
            print('Không thấy sản phẩm:', slug); continue
        p = ds[0]
        t = open(p, encoding='utf-8').read()
        dau, fm, than = t.split('---', 2)
        dong = fm.split('\n')
        ra, bo = [], False
        for d in dong:
            if bo:
                if d.startswith('  ') or d.startswith('\t'):
                    continue
                bo = False
            if d.startswith('mo_ta:'):
                ra.append('mo_ta: ' + json.dumps(str(mo_ta).strip(), ensure_ascii=False)); bo = True; continue
            ra.append(d)
        if not any(d.startswith('mo_ta:') for d in ra):
            ra.insert(len(ra) - 1 if ra and ra[-1] == '' else len(ra), 'mo_ta: ' + json.dumps(str(mo_ta).strip(), ensure_ascii=False))
        open(p, 'w', encoding='utf-8').write(dau + '---' + '\n'.join(ra) + '---' + than)
        n += 1
    subprocess.run(['git', 'rm', '-q', F], check=False)
    print('Đã cập nhật mô tả', n, 'sản phẩm')
