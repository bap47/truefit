# Tự điền alt cho ảnh chèn trong thân bài Tin tức (_posts) khi alt đang để trống.
#   ![](/assets/uploads/x.webp)  ->  ![<tiêu đề bài> – ảnh <số>](/assets/uploads/x.webp)
# Ảnh đã có alt thì giữ nguyên. Số ảnh đếm theo thứ tự ảnh trong bài.
import os, re

THU_MUC = '_posts'
ANH = re.compile(r'!\[([^\]]*)\]\(([^)\s]+)([^)]*)\)')

for f in sorted(os.listdir(THU_MUC)):
    if not f.endswith('.md'):
        continue
    p = os.path.join(THU_MUC, f)
    s = open(p, encoding='utf-8').read()
    m = re.match(r'---\n(.*?)\n---\n', s, re.S)
    if not m:
        continue
    t = re.search(r'(?m)^title:\s*(.+?)\s*$', m.group(1))
    if not t:
        continue
    tieu_de = t.group(1).strip().strip('"\'')
    dau, than = s[:m.end()], s[m.end():]
    dem = [0]

    def sua(x):
        dem[0] += 1
        if x.group(1).strip():
            return x.group(0)
        return '![%s – ảnh %d](%s%s)' % (tieu_de, dem[0], x.group(2), x.group(3))

    moi = ANH.sub(sua, than)
    if moi != than:
        open(p, 'w', encoding='utf-8').write(dau + moi)
        print('dien alt', p)
