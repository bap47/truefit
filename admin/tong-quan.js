/* /admin (Sveltia CMS) – tiện ích cho TrueFit:
   1. «Tổng quan»: số sản phẩm / dự án đang hiện – đang ẩn, danh sách mục còn thiếu nội dung, bấm để sửa ngay.
   2. Cột «Thiếu gì» trong danh sách sản phẩm, đối tác (các nhãn cam ở cuối mỗi dòng).
   3. Ô nâng cao (Khung ảnh, Giá từ, Bảng size, Ghi chú nội bộ, Ngày thêm…) gom lại, bấm mới hiện.
   Chỉ đọc dữ liệu từ GitHub bằng tài khoản đang đăng nhập, không sửa gì. */
(function () {
  var REPO = { owner: 'bap47', name: 'truefit' }, NHANH = 'main';
  var BST = {
    sp_dong_phuc: { thu_muc: '_san_pham/dong-phuc', ten: 'Đồng phục', loai: 'sp' },
    sp_qua_tang: { thu_muc: '_san_pham/qua-tang', ten: 'Quà tặng', loai: 'sp' },
    kh_dong_phuc: { thu_muc: '_khach_hang/dong-phuc', ten: 'Đối tác đồng phục', loai: 'kh' },
    kh_qua_tang: { thu_muc: '_khach_hang/qua-tang', ten: 'Đối tác quà tặng', loai: 'kh' }
  };
  var duLieu = null, dangTai = null, luc = 0;

  function token() {
    try { return (JSON.parse(localStorage.getItem('sveltia-cms.user') || '{}') || {}).token || ''; } catch (e) { return ''; }
  }
  function boSuuTap() { var m = location.hash.match(/^#\/collections\/([a-z0-9_]+)/); return m ? m[1] : ''; }

  /* ---------- đọc front matter đơn giản ---------- */
  function docFile(text) {
    var m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/); if (!m) return null;
    var fm = m[1], than = m[2] || '';
    function khoi(k) { var x = fm.match(new RegExp('^' + k + ':(.*)\\n?((?:^(?:[ \\t]+|-).*\\n?)*)', 'm')); return x ? { dong: x[1].trim(), duoi: x[2] || '' } : null; }
    function gt(k) { var b = khoi(k); if (!b) return ''; var v = b.dong; if (/^[>|]/.test(v)) v = b.duoi.trim(); return v.replace(/^["']|["']$/g, '').trim(); }
    function dem(k) { var b = khoi(k); if (!b) return 0; if (/^\[\s*\]$/.test(b.dong)) return 0; var n = (b.duoi.match(/^\s*- /gm) || []).length; return n || (b.dong && b.dong !== '[]' ? 1 : 0); }
    return {
      title: gt('title'), an: /^an:\s*true\s*$/m.test(fm), mo_ta: gt('mo_ta'), dat_tu: gt('dat_tu'),
      anh: dem('thu_vien'), diem: dem('diem_noi_bat'), danh_cho: gt('danh_cho'), ct: gt('mo_ta_chi_tiet'),
      tdb: gt('tieu_de_bai'), sp: dem('san_pham'), da_may: gt('da_may'), than: than.trim()
    };
  }
  function thieu(x, loai) {
    var t = [];
    if (loai === 'sp') {
      if (!x.mo_ta) t.push('Mô tả ngắn');
      if (!x.diem && !x.danh_cho && !x.ct) t.push('Tab mô tả');
      if (!x.dat_tu) t.push('Đặt từ');
      if (!x.anh) t.push('Ảnh');
    } else {
      if (!x.than) t.push('Bài mô tả');
      if (x.anh < 2) t.push(x.anh ? 'Ít ảnh' : 'Ảnh');
      if (!x.sp) t.push('Sản phẩm');
      if (!x.da_may) t.push('Số lượng');
    }
    return t;
  }

  /* ---------- tải 4 thư mục trong 1 lần gọi GitHub ---------- */
  function tai(ep) {
    if (duLieu && !ep && Date.now() - luc < 60000) return Promise.resolve(duLieu);
    if (dangTai) return dangTai;
    var q = 'fragment T on Tree{entries{name object{... on Blob{text}}}} query{repository(owner:"' + REPO.owner + '",name:"' + REPO.name + '"){' +
      Object.keys(BST).map(function (k) { return k + ':object(expression:"' + NHANH + ':' + BST[k].thu_muc + '"){...T}'; }).join(' ') + '}}';
    dangTai = fetch('https://api.github.com/graphql', { method: 'POST', cache: 'no-store',
      headers: { Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json' }, body: JSON.stringify({ query: q }) })
      .then(function (r) { return r.json(); }).then(function (j) {
        var repo = (j.data || {}).repository || {}, kq = {};
        Object.keys(BST).forEach(function (k) {
          kq[k] = ((repo[k] || {}).entries || []).filter(function (e) { return /\.md$/.test(e.name) && e.object; }).map(function (e) {
            var x = docFile(e.object.text || '') || {}; x.slug = e.name.replace(/\.md$/, ''); x.thieu = thieu(x, BST[k].loai); return x;
          });
        });
        duLieu = kq; luc = Date.now(); dangTai = null; return kq;
      }).catch(function (e) { dangTai = null; throw e; });
    return dangTai;
  }
  function chuO(o) { var c = o.cloneNode(true); [].forEach.call(c.querySelectorAll('.tq-nhan'), function (n) { n.remove(); }); return c.textContent.trim(); }
  function khoa(title, tdb) { return (String(title || '').replace(/\s*\|\s*/g, ' ').trim() + '¦' + String(tdb || '').trim()).toLowerCase(); }

  /* ---------- 2. nhãn «Thiếu gì» trong danh sách ---------- */
  function ganNhan() {
    var ten = boSuuTap(); if (!BST[ten] || /\/entries\//.test(location.hash)) return;
    var grid = document.querySelector('[role=grid]'); if (!grid) return;
    var head = grid.querySelector('.grid-head [role=row]'); if (!head) return;
    var cot = [].map.call(head.querySelectorAll('[role=columnheader]'), function (c) { return c.textContent.trim(); });
    var iTen = cot.findIndex(function (t) { return /^Tên/.test(t); });
    var iTdb = cot.findIndex(function (t) { return /thẻ/.test(t); });
    tai().then(function (d) {
      var m = {}, dem = {};
      d[ten].forEach(function (x) { m[khoa(x.title, x.tdb)] = x; var k = khoa(x.title, ''); dem[k] = (dem[k] || 0) + 1; m['1:' + k] = x; });
      [].forEach.call(grid.querySelectorAll('.grid-body [role=row]'), function (r) {
        var o = r.querySelectorAll('[role=gridcell]'); if (!o.length || iTen < 0 || !o[iTen]) return;
        var ttl = chuO(o[iTen]), tdb = iTdb > -1 && o[iTdb] ? o[iTdb].textContent.trim() : '';
        var x = m[khoa(ttl, tdb)] || (dem[khoa(ttl, '')] === 1 ? m['1:' + khoa(ttl, '')] : null); if (!x) return;
        var o2 = o[iTen], cu = o2.querySelector('.tq-nhan'), ma = x.thieu.join('|');
        if (cu && cu.dataset.ma === ma) return;
        if (cu) cu.remove();
        var s = document.createElement('span'); s.className = 'tq-nhan'; s.dataset.ma = ma;
        s.title = x.thieu.length ? 'Còn thiếu: ' + x.thieu.join(', ') : 'Đã đủ nội dung chính';
        s.innerHTML = x.thieu.length ? x.thieu.map(function (t) { return '<b>' + t + '</b>'; }).join('') : '<i>✓ Đủ</i>';
        o2.appendChild(s);
      });
    }).catch(function () {});
  }

  /* ---------- 1. Tổng quan ---------- */
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function moTongQuan() {
    var nen = document.getElementById('tq-nen');
    if (!nen) { nen = document.createElement('div'); nen.id = 'tq-nen'; document.body.appendChild(nen);
      nen.addEventListener('click', function (e) { if (e.target === nen || e.target.closest('[data-dong]')) dong(); if (e.target.closest('a[href^="#/"]')) dong(); }); }
    nen.innerHTML = '<div class="tq-hop"><div class="tq-dau"><h2>Tổng quan nội dung</h2><button type="button" data-dong>✕</button></div><p class="tq-mo">Đang tải…</p></div>';
    nen.hidden = false;
    tai(true).then(function (d) {
      var the = Object.keys(BST).map(function (k) {
        var ds = d[k], an = ds.filter(function (x) { return x.an; }).length, thieu = ds.filter(function (x) { return !x.an && x.thieu.length; }).length;
        return '<a class="tq-the" href="#/collections/' + k + '"><span>' + BST[k].ten + '</span><strong>' + (ds.length - an) + '</strong><em>đang hiện' + (an ? ' · ' + an + ' đang ẩn' : '') + '</em>' +
          (thieu ? '<small>' + thieu + ' mục còn thiếu nội dung</small>' : '<small class="ok">Đã đủ nội dung chính</small>') + '</a>';
      }).join('');
      var ds = Object.keys(BST).map(function (k) {
        var mc = d[k].filter(function (x) { return !x.an && x.thieu.length; });
        if (!mc.length) return '';
        return '<h3>' + BST[k].ten + ' <span>' + mc.length + '</span></h3><ul>' + mc.map(function (x) {
          return '<li><a href="#/collections/' + k + '/entries/' + x.slug + '">' + esc((x.tdb ? x.tdb + ' – ' : '') + x.title.replace(/\s*\|\s*/g, ' ')) + '</a><span class="tq-nhan">' + x.thieu.map(function (t) { return '<b>' + t + '</b>'; }).join('') + '</span></li>';
        }).join('') + '</ul>';
      }).join('');
      nen.querySelector('.tq-hop').innerHTML = '<div class="tq-dau"><h2>Tổng quan nội dung</h2><button type="button" data-dong>✕</button></div>' +
        '<div class="tq-luoi">' + the + '</div>' +
        '<p class="tq-ghi">Chỉ tính mục đang hiện trên web. Bấm tên để mở và bổ sung. <b>Tab mô tả</b> = Điểm nổi bật / Phù hợp với / Bài mô tả sản phẩm; <b>Bài mô tả</b> = bài viết của dự án.</p>' +
        (ds || '<p class="tq-mo">Tất cả đã đủ nội dung chính 🎉</p>');
    }).catch(function () { nen.querySelector('.tq-mo').textContent = 'Chưa tải được dữ liệu. Bạn tải lại trang /admin rồi thử lại nhé.'; });
    try { localStorage.setItem('tq-ngay', new Date().toDateString()); } catch (e) {}
  }
  function dong() { var n = document.getElementById('tq-nen'); if (n) n.hidden = true; }
  function ganNut() {
    if (document.getElementById('tq-nut')) return;
    var b = document.createElement('button'); b.id = 'tq-nut'; b.type = 'button'; b.innerHTML = '<span>📊</span> Tổng quan';
    b.addEventListener('click', moTongQuan); document.body.appendChild(b);
  }

  /* ---------- 3. ô nâng cao ---------- */
  var NANG_CAO = ['Khung ảnh', 'Giá từ', 'Bảng size riêng', 'Ghi chú nội bộ', 'Ngày thêm', 'Sản phẩm liên quan'];
  function moNangCao() { try { return localStorage.getItem('tq-nang-cao') === '1'; } catch (e) { return false; } }
  function ganNangCao() {
    var ten = boSuuTap(); document.body.classList.toggle('tq-mo-nc', moNangCao());
    if (!BST[ten] || !/\/entries\//.test(location.hash)) return;
    var o = [].filter.call(document.querySelectorAll('section.field'), function (s) {
      var a = s.getAttribute('aria-label') || ''; return NANG_CAO.some(function (n) { return a.indexOf(n) > -1; });
    });
    if (!o.length) return;
    var cuoi = [].slice.call(document.querySelectorAll('section.field')).pop(); if (!cuoi || !cuoi.parentNode) return;
    var nut = cuoi.parentNode.querySelector(':scope > .tq-nc');
    if (!nut) {
      nut = document.createElement('button'); nut.type = 'button'; nut.className = 'tq-nc';
      nut.addEventListener('click', function () { try { localStorage.setItem('tq-nang-cao', moNangCao() ? '0' : '1'); } catch (e) {} ganNangCao(); });
      cuoi.parentNode.appendChild(nut);
    } else if (nut !== cuoi.parentNode.lastElementChild) cuoi.parentNode.appendChild(nut);
    var txt = (moNangCao() ? '▲ Ẩn bớt ô nâng cao' : '⚙ Hiện ô nâng cao') + ' (' + o.map(function (s) {
      return NANG_CAO.filter(function (n) { return (s.getAttribute('aria-label') || '').indexOf(n) > -1; })[0];
    }).join(', ') + ')';
    if (nut.textContent !== txt) nut.textContent = txt;
  }

  /* ---------- giao diện ---------- */
  var nc = NANG_CAO.map(function (n) { return 'section.field[aria-label*="' + n + '"]'; }).join(',');
  var st = document.createElement('style');
  st.textContent =
    'body:is([data-bst^="sp_"],[data-bst^="kh_"]):not(.tq-mo-nc) :is(' + nc + '){display:none!important}' +
    '.tq-nc{display:block;width:100%;margin:4px 0 24px;padding:12px;border:1px dashed light-dark(#d5d8dd,#555);border-radius:12px;background:none;font:inherit;font-size:13px;color:light-dark(#666,#bbb);cursor:pointer}' +
    '.tq-nc:hover{border-color:#ef7d22;color:#ef7d22}' +
    '.tq-nhan{display:inline-flex;flex-wrap:wrap;gap:4px;margin-right:8px;vertical-align:middle}[role=gridcell] .tq-nhan{display:flex;margin:5px 0 0}' +
    '.tq-nhan b{font-weight:500;font-size:11px;line-height:1;padding:4px 7px;border-radius:999px;background:light-dark(#fff1e6,#3a2616);color:light-dark(#b4560f,#ffb27a);white-space:nowrap}' +
    '.tq-nhan i{font-style:normal;font-size:11px;color:light-dark(#3a7d2c,#8fd17e)}' +
    '#tq-nen,#tq-nut,.tq-nc{font-family:"Be Vietnam Pro",system-ui,sans-serif}.tq-hop a,.tq-hop a *{text-decoration:none!important}' +
    '#tq-nut{position:fixed;left:12px;bottom:14px;z-index:50;display:flex;align-items:center;gap:6px;padding:9px 14px;border:0;border-radius:999px;background:#ef7d22;color:#fff;font:inherit;font-size:13px;font-weight:600;box-shadow:0 4px 14px rgba(239,125,34,.35);cursor:pointer}' +
    '#tq-nut:hover{filter:brightness(1.05)}body.tq-sua #tq-nut{display:none}' +
    '#tq-nen{position:fixed;inset:0;z-index:100;background:rgba(20,20,20,.45);display:flex;align-items:flex-start;justify-content:center;padding:6vh 16px;overflow:auto}' +
    '#tq-nen[hidden]{display:none}' +
    '.tq-hop{width:min(880px,100%);background:light-dark(#fff,#1e1f22);color:inherit;border-radius:18px;padding:22px 26px 26px;box-shadow:0 20px 60px rgba(0,0,0,.25)}' +
    '.tq-dau{display:flex;align-items:center;justify-content:space-between;margin-bottom:16px}.tq-dau h2{margin:0;font-size:20px}' +
    '.tq-dau button{border:0;background:none;font-size:18px;cursor:pointer;color:inherit;padding:4px 8px}' +
    '.tq-luoi{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin-bottom:14px}' +
    '.tq-the{display:flex;flex-direction:column;gap:2px;padding:14px 16px;border-radius:14px;background:light-dark(#f6f7f9,#2a2b2f);color:inherit;text-decoration:none}' +
    '.tq-the:hover{outline:2px solid #ef7d22}.tq-the span{font-size:13px;color:light-dark(#666,#aaa)}.tq-the strong{font-size:28px;line-height:1.2}' +
    '.tq-the em{font-style:normal;font-size:12px;color:light-dark(#666,#aaa)}.tq-the small{margin-top:6px;font-size:12px;color:#d2691e}.tq-the small.ok{color:light-dark(#3a7d2c,#8fd17e)}' +
    '.tq-ghi{font-size:12px;color:light-dark(#777,#aaa);margin:0 0 6px}.tq-mo{color:light-dark(#777,#aaa)}' +
    '.tq-hop h3{font-size:14px;margin:18px 0 6px}.tq-hop h3 span{font-weight:500;color:#d2691e}' +
    '.tq-hop ul{list-style:none;margin:0;padding:0}.tq-hop li{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:8px 0;border-bottom:1px solid light-dark(#eee,#333)}' +
    '.tq-hop li a{color:inherit;text-decoration:none;font-size:14px}.tq-hop li a:hover{color:#ef7d22}';
  document.head.appendChild(st);

  var hen;
  function chay() { document.body.classList.toggle('tq-sua', /\/entries\//.test(location.hash)); ganNut(); ganNhan(); ganNangCao(); }
  new MutationObserver(function () { if (!hen) hen = setTimeout(function () { hen = null; chay(); }, 300); }).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('hashchange', function () { setTimeout(chay, 400); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') dong(); });
  // Mở Tổng quan tự động lần đầu trong ngày (sau khi đăng nhập xong)
  var cho = setInterval(function () {
    if (!token() || !document.querySelector('[role=grid], section.field, nav')) return;
    clearInterval(cho);
    var hom = ''; try { hom = localStorage.getItem('tq-ngay'); } catch (e) {}
    if (hom !== new Date().toDateString()) moTongQuan();
  }, 1500);
})();
