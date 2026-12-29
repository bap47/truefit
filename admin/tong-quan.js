/* /admin (Sveltia CMS) – tiện ích cho TrueFit:
   1. «Tổng quan»: số sản phẩm / dự án đang hiện – đang ẩn, danh sách mục còn thiếu nội dung, bấm để sửa ngay.
   2. Cột «Thiếu gì» trong danh sách sản phẩm, đối tác (các nhãn cam ở cuối mỗi dòng).
   3. Ô nâng cao (Giá từ, Bảng size, Ghi chú nội bộ, Ngày thêm…) gom lại, bấm mới hiện.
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
  var BAO_CAO = 'https://datastudio.google.com/u/2/reporting/03fb7699-6a6d-4e55-a1e7-a50b72b9e171/page/vN6FG';
  var BAO_CAO_NHUNG = 'https://datastudio.google.com/embed/u/2/reporting/03fb7699-6a6d-4e55-a1e7-a50b72b9e171/page/vN6FG';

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

  /* ---------- 1. Tổng quan (trang dashboard toàn màn hình) ---------- */
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  var locThieu = 'Tất cả', locNhom = '';
  function tenMuc(x) { return (x.tdb ? x.tdb + ' – ' : '') + String(x.title || x.slug).replace(/\s*\|\s*/g, ' '); }
  function luc2(iso) {
    var s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (s < 60) return 'vừa xong'; if (s < 3600) return Math.floor(s / 60) + ' phút trước';
    if (s < 86400) return Math.floor(s / 3600) + ' giờ trước'; if (s < 86400 * 7) return Math.floor(s / 86400) + ' ngày trước';
    return new Date(iso).toLocaleDateString('vi-VN');
  }
  function taiThayDoi() {
    var q = String.fromCharCode(63);
    return fetch('https://api.github.com/repos/' + REPO.owner + '/' + REPO.name + '/commits' + q + 'per_page=30&sha=' + NHANH,
      { cache: 'no-store', headers: { Authorization: 'Bearer ' + token() } }).then(function (r) { return r.json(); })
      .then(function (ds) { return (Array.isArray(ds) ? ds : []).filter(function (c) { return !/^Tự /.test((c.commit || {}).message || ''); }).slice(0, 10); })
      .catch(function () { return []; });
  }
  function veTrang(d, cm) {
    var tong = 0, du = 0, hien = 0, an = 0, viec = [], dsAn = [];
    var the = Object.keys(BST).map(function (k) {
      var ds = d[k], h = ds.filter(function (x) { return !x.an; }), a = ds.length - h.length, ok = h.filter(function (x) { return !x.thieu.length; }).length;
      var pt = h.length ? Math.round(ok * 100 / h.length) : 100;
      tong += h.length; du += ok; hien += h.length; an += a;
      h.forEach(function (x) { if (x.thieu.length) viec.push({ k: k, x: x }); });
      ds.forEach(function (x) { if (x.an) dsAn.push({ k: k, x: x }); });
      return '<a class="tq-the" href="#/collections/' + k + '"><span>' + BST[k].ten + '</span><strong>' + h.length + '</strong>' +
        '<em>đang hiện' + (a ? ' · ' + a + ' đang ẩn' : '') + '</em>' +
        '<div class="tq-thanh"><i style="width:' + pt + '%"></i></div><small' + (pt === 100 ? ' class="ok"' : '') + '>' + ok + '/' + h.length + ' mục đủ nội dung · ' + pt + '%</small></a>';
    }).join('');
    var ptChung = tong ? Math.round(du * 100 / tong) : 100;
    var tongViec = viec.length;
    var nhomChip = '<div class="tq-chips tq-nhom"><span class="tq-lbl">Nhóm</span>' + [''].concat(Object.keys(BST)).map(function (k) {
      var n = viec.filter(function (v) { return !k || v.k === k; }).length;
      return '<button type="button" class="tq-chip' + (k === locNhom ? ' on' : '') + '" data-nhom="' + k + '">' + (k ? BST[k].ten : 'Tất cả') + ' <span>' + n + '</span></button>';
    }).join('') + '</div>';
    viec = viec.filter(function (v) { return !locNhom || v.k === locNhom; });
    var loai = {}; viec.forEach(function (v) { v.x.thieu.forEach(function (t) { loai[t] = (loai[t] || 0) + 1; }); });
    var chip = ['Tất cả'].concat(Object.keys(loai).sort(function (p, q) { return loai[q] - loai[p]; })).map(function (t) {
      return '<button type="button" class="tq-chip' + (t === locThieu ? ' on' : '') + '" data-loc="' + esc(t) + '">' + esc(t) + ' <span>' + (t === 'Tất cả' ? viec.length : loai[t]) + '</span></button>';
    }).join('');
    var loc = viec.filter(function (v) { return locThieu === 'Tất cả' || v.x.thieu.indexOf(locThieu) > -1; });
    var bang = loc.length ? '<table class="tq-bang"><thead><tr><th>Mục</th><th>Nhóm</th><th>Còn thiếu</th><th></th></tr></thead><tbody>' + loc.map(function (v) {
      var url = '#/collections/' + v.k + '/entries/' + v.x.slug;
      return '<tr><td><a href="' + url + '">' + esc(tenMuc(v.x)) + '</a></td><td>' + BST[v.k].ten + '</td><td><span class="tq-nhan">' +
        v.x.thieu.map(function (t) { return '<b>' + t + '</b>'; }).join('') + '</span></td><td><a class="tq-sua" href="' + url + '">Bổ sung →</a></td></tr>';
    }).join('') + '</tbody></table>' : '<p class="tq-mo">Không còn mục nào thiếu ' + (locThieu === 'Tất cả' ? 'nội dung' : '«' + esc(locThieu) + '»') + ' 🎉</p>';
    var anHtml = dsAn.length ? '<ul class="tq-ds">' + dsAn.map(function (v) {
      return '<li><a href="#/collections/' + v.k + '/entries/' + v.x.slug + '">' + esc(tenMuc(v.x)) + '</a><span>' + BST[v.k].ten + '</span></li>';
    }).join('') + '</ul>' : '<p class="tq-mo">Không có mục nào đang ẩn.</p>';
    var cmHtml = cm.length ? '<ul class="tq-ds">' + cm.map(function (c) {
      var m = ((c.commit || {}).message || '').split('\n')[0].replace(/\s*\(Sveltia CMS\)/, '');
      return '<li><span class="tq-cm">' + esc(m) + '</span><span>' + luc2(((c.commit || {}).author || {}).date) + '</span></li>';
    }).join('') + '</ul>' : '<p class="tq-mo">Chưa tải được lịch sử thay đổi.</p>';
    return '<div class="tq-trang">' +
      '<header class="tq-dau"><div><h1>Tổng quan website</h1><p>Cập nhật ' + new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) + ' · chỉ tính mục đang hiện trên web</p></div>' +
      '<div class="tq-nuts"><a class="tq-btn" href="/" target="_blank" rel="noopener">Xem website ↗</a><button type="button" class="tq-btn" data-lam-moi>↻ Làm mới</button><button type="button" class="tq-btn tq-chinh" data-dong>Đóng tổng quan</button></div></header>' +
      '<section class="tq-tren"><div class="tq-tong"><span>Mức đầy đủ nội dung</span><strong>' + ptChung + '%</strong><div class="tq-thanh to"><i style="width:' + ptChung + '%"></i></div>' +
      '<small>' + du + '/' + tong + ' mục đã đủ · ' + tongViec + ' mục cần bổ sung · ' + an + ' mục đang ẩn</small></div><div class="tq-luoi">' + the + '</div></section>' +
      '<div class="tq-hai"><section class="tq-o tq-viec"><h2>Việc cần làm <span>' + viec.length + '</span></h2>' + nhomChip + '<div class="tq-chips"><span class="tq-lbl">Còn thiếu</span>' + chip + '</div>' + bang +
      '<p class="tq-ghi"><b>Tab mô tả</b> = Điểm nổi bật / Phù hợp với / Bài mô tả sản phẩm · <b>Bài mô tả</b> = bài viết của dự án · <b>Ít ảnh</b> = dưới 2 ảnh.</p></section>' +
      '<div class="tq-cot"><section class="tq-o"><h2>Thay đổi gần đây</h2>' + cmHtml + '</section>' +
      '<section class="tq-o"><h2>Đang ẩn khỏi web <span>' + dsAn.length + '</span></h2>' + anHtml + '</section></div></div>' +
      '</div>';
  }
  var duLieuCm = [];
  function trangSoLieu() {
    return '<div class="tq-trang tq-trang-so">' +
      '<header class="tq-dau"><div><h1>Số liệu website</h1><p>Search Console + Google Analytics · số liệu Google chậm khoảng 2 ngày</p></div>' +
      '<div class="tq-nuts"><a class="tq-btn" href="' + BAO_CAO + '" target="_blank" rel="noopener">Mở báo cáo đầy đủ ↗</a><button type="button" class="tq-btn tq-chinh" data-dong>Đóng</button></div></header>' +
      '<p class="tq-ghi">Báo cáo tự mở bằng tài khoản Google truefit.hello. Nếu khung báo «Không thể truy cập», chị đăng nhập lại truefit.hello trên trình duyệt này.</p>' +
      '<div class="tq-khung"><iframe src="' + BAO_CAO_NHUNG + '" title="Số liệu website" allowfullscreen ' +
      'sandbox="allow-storage-access-by-user-activation allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"></iframe></div></div>';
  }
  function taoNen() {
    var nen = document.getElementById('tq-nen');
    if (!nen) {
      nen = document.createElement('div'); nen.id = 'tq-nen'; document.body.appendChild(nen);
      nen.addEventListener('click', function (e) {
        var c = e.target.closest('[data-loc]');
        if (c) { locThieu = c.getAttribute('data-loc'); nen.innerHTML = veTrang(duLieu, duLieuCm); return; }
        var g = e.target.closest('[data-nhom]');
        if (g) { locNhom = g.getAttribute('data-nhom'); locThieu = 'Tất cả'; nen.innerHTML = veTrang(duLieu, duLieuCm); return; }
        if (e.target.closest('[data-lam-moi]')) { moTongQuan(true); return; }
        if (e.target.closest('[data-dong]') || e.target.closest('a[href^="#/"]')) dong();
      });
    }
    return nen;
  }
  function moSoLieu() {
    var nen = taoNen();
    if (nen.dataset.trang !== 'so') { nen.innerHTML = trangSoLieu(); nen.dataset.trang = 'so'; }
    nen.hidden = false; document.body.classList.add('tq-dang-mo'); document.body.dataset.tqTrang = 'so'; viTri();
  }
  function moTongQuan(epTai) {
    var nen = taoNen();
    if (nen.dataset.trang !== 'tq') { nen.innerHTML = ''; nen.dataset.trang = 'tq'; }
    document.body.dataset.tqTrang = 'tq';
    if (!nen.innerHTML || epTai) nen.innerHTML = '<div class="tq-trang"><header class="tq-dau"><div><h1>Tổng quan website</h1><p>Đang tải…</p></div></header></div>';
    nen.hidden = false; document.body.classList.add('tq-dang-mo'); viTri();
    Promise.all([tai(true), taiThayDoi()]).then(function (r) { duLieuCm = r[1]; nen.innerHTML = veTrang(r[0], r[1]); })
      .catch(function () { var p = nen.querySelector('.tq-dau p'); if (p) p.textContent = 'Chưa tải được dữ liệu. Chị tải lại trang /admin rồi thử lại nhé.'; });
    try { localStorage.setItem('tq-ngay', new Date().toDateString()); } catch (e) {}
  }
  // Hiện trong khung nội dung bên phải, giữ nguyên thanh bên và thanh trên của admin
  function viTri() {
    var nen = document.getElementById('tq-nen'); if (!nen || nen.hidden) return;
    var nav = document.querySelector('nav.primary-sidebar'), pane = nav && nav.closest('.resizable-pane'), g = pane && pane.parentElement;
    if (!g || !pane.offsetWidth) { nen.style.cssText = ''; return; }
    var a = pane.getBoundingClientRect(), b = g.getBoundingClientRect();
    nen.style.left = Math.round(a.right + 4) + 'px'; nen.style.top = Math.round(b.top) + 'px';
    nen.style.width = Math.max(0, Math.round(b.right - a.right - 4)) + 'px'; nen.style.height = Math.round(b.height) + 'px';
  }
  window.addEventListener('resize', viTri);
  document.addEventListener('click', function (e) {
    var n = document.getElementById('tq-nen'); if (!n || n.hidden) return;
    if (e.target.closest('nav.primary-sidebar [role=treeitem], nav.primary-sidebar a')) dong();
  }, true);
  function dong() { var n = document.getElementById('tq-nen'); if (n) n.hidden = true; document.body.classList.remove('tq-dang-mo'); }
  function ganMenu() {
    if (document.getElementById('tq-menu')) return;
    var tree = document.querySelector('[role=tree]'); if (!tree || !tree.parentNode) return;
    var b = document.createElement('button'); b.id = 'tq-menu'; b.type = 'button';
    b.innerHTML = '<span>📊</span><span>Tổng quan website</span>';
    b.addEventListener('click', function () { moTongQuan(); }); tree.parentNode.insertBefore(b, tree);
  }
  function ganMenuSo() {
    if (document.getElementById('tq-menu-so')) return;
    var tq = document.getElementById('tq-menu'); if (!tq || !tq.parentNode) return;
    var b = document.createElement('button'); b.id = 'tq-menu-so'; b.type = 'button';
    b.innerHTML = '<span>📈</span><span>Số liệu website</span>';
    b.addEventListener('click', function () { moSoLieu(); }); tq.parentNode.insertBefore(b, tq.nextSibling);
  }
  function ganNut() {
    if (document.getElementById('tq-nut')) return;
    var b = document.createElement('button'); b.id = 'tq-nut'; b.type = 'button'; b.innerHTML = '<span>📊</span> Tổng quan';
    b.addEventListener('click', function () { moTongQuan(); }); document.body.appendChild(b);
  }

  /* ---------- 3. ô nâng cao ---------- */
  var NANG_CAO = ['Giá từ', 'Bảng size riêng', 'Ghi chú nội bộ', 'Ngày thêm', 'Sản phẩm liên quan'];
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
    '#tq-nen{position:fixed;inset:0;z-index:100;border-top-left-radius:12px;background:light-dark(#f4f5f7,#141517);overflow:auto;color:light-dark(#1d1d1f,#eee)}#tq-nen[hidden]{display:none}body.tq-dang-mo #tq-nut{display:none}' +
    '.tq-trang{max-width:1240px;margin:0 auto;padding:28px 28px 48px}.tq-trang a,.tq-trang a *{text-decoration:none!important}' +
    '.tq-dau{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-bottom:22px}.tq-dau>div:first-child{flex:1 1 320px;min-width:0}.tq-dau .tq-nuts{flex:0 0 auto}.tq-dau h1{margin:0;font-size:26px}.tq-dau p{margin:4px 0 0;font-size:13px;color:light-dark(#777,#aaa)}' +
    '.tq-nuts{display:flex;gap:8px;flex-wrap:wrap}.tq-btn{display:inline-flex;align-items:center;padding:9px 16px;border-radius:999px;border:1px solid light-dark(#dcdfe4,#3a3b40);background:light-dark(#fff,#1e1f22);color:inherit;font:inherit;font-size:13px;font-weight:600;cursor:pointer}' +
    '.tq-btn:hover{border-color:#ef7d22;color:#ef7d22}.tq-btn.tq-chinh{background:#ef7d22;border-color:#ef7d22;color:#fff}.tq-btn.tq-chinh:hover{filter:brightness(1.05);color:#fff}' +
    '.tq-tren{display:grid;grid-template-columns:260px 1fr;gap:14px;margin-bottom:16px}@media(max-width:900px){.tq-tren,.tq-hai{grid-template-columns:1fr!important}}' +
    '.tq-tong,.tq-the,.tq-o{background:light-dark(#fff,#1e1f22);border-radius:16px;box-shadow:0 1px 2px rgba(0,0,0,.05)}' +
    '.tq-tong{padding:20px;display:flex;flex-direction:column;gap:6px;justify-content:center}.tq-tong span{font-size:13px;color:light-dark(#666,#aaa)}.tq-tong strong{font-size:44px;line-height:1.1;color:#ef7d22}.tq-tong small{font-size:12px;color:light-dark(#666,#aaa)}' +
    '.tq-luoi{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px}' +
    '.tq-the{display:flex;flex-direction:column;gap:3px;padding:16px 18px;color:inherit}.tq-the:hover{outline:2px solid #ef7d22}' +
    '.tq-the span{font-size:13px;color:light-dark(#666,#aaa)}.tq-the strong{font-size:30px;line-height:1.2}.tq-the em{font-style:normal;font-size:12px;color:light-dark(#666,#aaa)}' +
    '.tq-the small{font-size:12px;color:#d2691e}.tq-the small.ok,.tq-mo{color:light-dark(#3a7d2c,#8fd17e)}' +
    '.tq-thanh{height:6px;border-radius:99px;background:light-dark(#eef0f3,#2e2f34);overflow:hidden;margin:8px 0 2px}.tq-thanh.to{height:8px}.tq-thanh i{display:block;height:100%;background:#ef7d22;border-radius:99px}' +
    '.tq-hai{display:grid;grid-template-columns:1fr 340px;gap:16px;align-items:start}.tq-cot{display:flex;flex-direction:column;gap:16px}' +
    '.tq-trang-so .tq-ghi{margin:0 0 12px}.tq-khung{position:relative;width:100%;max-width:1200px;aspect-ratio:1200/1400;background:#fff;border-radius:12px;overflow:hidden}.tq-khung iframe{position:absolute;inset:0;width:100%;height:100%;border:0}' +
    '.tq-o{padding:18px 20px}.tq-o h2{margin:0 0 12px;font-size:16px}.tq-o h2 span{font-weight:500;color:#d2691e;margin-left:4px}' +
    '.tq-chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}.tq-chip{border:1px solid light-dark(#dcdfe4,#3a3b40);background:none;border-radius:999px;padding:5px 11px;font:inherit;font-size:12px;color:inherit;cursor:pointer}' +
    '.tq-lbl{align-self:center;font-size:12px;color:light-dark(#888,#999);min-width:62px}.tq-nhom{margin-bottom:6px}' +
    '.tq-chip span{color:light-dark(#888,#999)}.tq-chip.on{background:#ef7d22;border-color:#ef7d22;color:#fff}.tq-chip.on span{color:#fff}' +
    '.tq-bang{width:100%;border-collapse:collapse;font-size:14px}.tq-bang th{text-align:left;font-size:12px;font-weight:500;color:light-dark(#888,#999);padding:6px 8px;border-bottom:1px solid light-dark(#eee,#333)}' +
    '.tq-bang td{padding:9px 8px;border-bottom:1px solid light-dark(#f0f0f0,#2c2d31);vertical-align:middle}.tq-bang td:nth-child(2){font-size:12px;color:light-dark(#777,#aaa);white-space:nowrap}' +
    '.tq-bang a{color:inherit}.tq-bang a:hover{color:#ef7d22}.tq-sua{font-size:12px;font-weight:600;color:#ef7d22!important;white-space:nowrap}' +
    '.tq-ds{list-style:none;margin:0;padding:0}.tq-ds li{display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid light-dark(#f0f0f0,#2c2d31);font-size:13px}' +
    '.tq-ds li span:last-child{flex:none;font-size:12px;color:light-dark(#888,#999)}.tq-ds a{color:inherit}.tq-ds a:hover{color:#ef7d22}.tq-cm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.tq-ghi{font-size:12px;color:light-dark(#777,#aaa);margin:12px 0 0}' +
    '#tq-menu,#tq-menu-so{display:flex;align-items:center;gap:10px;width:calc(100% - 8px);margin:2px 4px 8px;padding:9px 10px;border:0;border-radius:8px;background:light-dark(#fff1e6,#3a2616);color:light-dark(#b4560f,#ffb27a);font:inherit;font-size:13px;font-weight:600;cursor:pointer;text-align:left}' +
    '#tq-menu-so{margin-top:-4px}#tq-menu:hover,#tq-menu-so:hover{filter:brightness(.96)}body.tq-dang-mo[data-tq-trang=tq] #tq-menu,body.tq-dang-mo[data-tq-trang=so] #tq-menu-so{background:#ef7d22;color:#fff}body.tq-dang-mo nav.primary-sidebar [role=treeitem][aria-selected=true]{background:none!important}'+
    'body:has(#tq-menu) #tq-nut{display:none}';
  document.head.appendChild(st);

  var hen;
  function chay() { document.body.classList.toggle('tq-sua', /\/entries\//.test(location.hash)); ganNut(); ganMenu(); ganMenuSo(); ganNhan(); ganNangCao(); viTri(); }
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
