/* Bật/tắt «Ẩn khỏi web» ngay trong danh sách sản phẩm / đối tác của /admin (Sveltia CMS),
   không cần mở từng mục. Bấm công tắc → lưu thẳng lên GitHub bằng tài khoản đang đăng nhập → tải lại danh sách. */
(function () {
  var REPO = 'bap47/truefit', NHANH = 'main';
  var THU_MUC = { sp_dong_phuc: '_san_pham/dong-phuc', sp_qua_tang: '_san_pham/qua-tang', kh_dong_phuc: '_khach_hang/dong-phuc', kh_qua_tang: '_khach_hang/qua-tang' };
  var kho = {};      // tên bộ sưu tập -> { khoá: {path, sha, an} }
  var dangLam = false;

  function token() {
    try { return (JSON.parse(localStorage.getItem('sveltia-cms.user') || '{}') || {}).token || ''; } catch (e) { return ''; }
  }
  function api(duong, tuyChon) {
    tuyChon = tuyChon || {};
    tuyChon.headers = Object.assign({ Authorization: 'Bearer ' + token(), Accept: 'application/vnd.github+json' }, tuyChon.headers || {});
    tuyChon.cache = 'no-store';
    return fetch('https://api.github.com/repos/' + REPO + duong, tuyChon).then(function (r) {
      if (!r.ok) throw new Error('GitHub trả lỗi ' + r.status);
      return r.json();
    });
  }
  function b64Doc(s) { return decodeURIComponent(escape(atob(s.replace(/\n/g, '')))); }
  function b64Ghi(s) { return btoa(unescape(encodeURIComponent(s))); }
  function docFM(t) {
    var m = t.match(/^---\r?\n([\s\S]*?)\r?\n---/); var fm = m ? m[1] : '';
    function lay(k) { var x = fm.match(new RegExp('^' + k + ':\\s*(.*)$', 'm')); return x ? x[1].trim().replace(/^["']|["']$/g, '') : ''; }
    return { title: lay('title'), tieu_de_bai: lay('tieu_de_bai'), an: /^an:\s*true\s*$/m.test(fm) };
  }
  function khoa(title, tdb) { return (String(title || '').replace(/\s*\|\s*/g, ' ').trim() + '¦' + String(tdb || '').trim()).toLowerCase(); }
  function boSuuTap() { var m = location.hash.match(/^#\/collections\/([a-z_]+)\/?$/); return m && THU_MUC[m[1]] ? m[1] : ''; }

  function taiBo(ten) {
    if (kho[ten]) return Promise.resolve(kho[ten]);
    return api('/contents/' + THU_MUC[ten] + '?ref=' + NHANH).then(function (ds) {
      return Promise.all(ds.filter(function (f) { return /\.md$/.test(f.name); }).map(function (f) {
        return api('/contents/' + f.path + '?ref=' + NHANH).then(function (j) {
          var t = b64Doc(j.content), d = docFM(t);
          return { path: f.path, sha: j.sha, an: d.an, title: d.title, tdb: d.tieu_de_bai };
        });
      }));
    }).then(function (list) {
      var m = {}, theoTen = {};
      list.forEach(function (x) { m[khoa(x.title, x.tdb)] = x; (theoTen[khoa(x.title, '')] = theoTen[khoa(x.title, '')] || []).push(x); });
      Object.keys(theoTen).forEach(function (k) { if (theoTen[k].length === 1) m[k] = theoTen[k][0]; });
      kho[ten] = m; return m;
    });
  }

  function doiAn(muc, anMoi, nut) {
    if (dangLam) return; dangLam = true;
    nut.disabled = true; nut.textContent = 'Đang lưu…';
    api('/contents/' + muc.path + '?ref=' + NHANH).then(function (j) {
      var t = b64Doc(j.content), m = t.match(/^(---\r?\n)([\s\S]*?)(\r?\n---)/);
      var fm = m[2];
      if (/^an:.*$/m.test(fm)) fm = fm.replace(/^an:.*$/m, 'an: ' + anMoi);
      else fm = fm + '\nan: ' + anMoi;
      var moi = t.replace(m[0], m[1] + fm + m[3]);
      return api('/contents/' + muc.path, { method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: (anMoi ? 'Ẩn' : 'Hiện') + ' «' + (muc.title + (muc.tdb ? ' – ' + muc.tdb : '')).replace(/\s*\|\s*/g, ' ') + '» (bật/tắt nhanh trong /admin)', content: b64Ghi(moi), sha: j.sha, branch: NHANH }) });
    }).then(function () {
      nut.textContent = 'Đã lưu ✓ – đang tải lại…';
      setTimeout(function () { location.reload(); }, 900);
    }).catch(function (e) {
      dangLam = false; nut.disabled = false; nut.textContent = 'Lỗi, thử lại';
      alert('Chưa lưu được: ' + e.message + '. Bạn mở mục đó và bật/tắt «Ẩn khỏi web» như bình thường nhé.');
    });
  }

  function veNut(o, muc, an) {
    if (o.dataset.anNhanh === String(an) && o.querySelector('.an-nhanh')) return;
    o.dataset.anNhanh = String(an);
    o.textContent = '';
    var nut = document.createElement('button');
    nut.type = 'button'; nut.className = 'an-nhanh' + (an ? ' is-an' : '');
    nut.title = an ? 'Đang ẩn – bấm để hiện lại trên web' : 'Đang hiện – bấm để ẩn khỏi web';
    nut.innerHTML = '<span class="an-nhanh__k"><span></span></span><span class="an-nhanh__c">' + (an ? 'Đang ẩn' : 'Đang hiện') + '</span>';
    ['click', 'pointerdown', 'mousedown', 'keydown'].forEach(function (ev) { nut.addEventListener(ev, function (e) { e.stopPropagation(); if (ev === 'click') { e.preventDefault(); doiAn(muc, !an, nut); } }); });
    o.appendChild(nut);
  }

  function gan() {
    var ten = boSuuTap(); if (!ten) return;
    var grid = document.querySelector('[role=grid]'); if (!grid) return;
    var head = grid.querySelector('.grid-head [role=row]'); if (!head) return;
    var cot = [].map.call(head.querySelectorAll('[role=columnheader]'), function (c) { return c.textContent.trim(); });
    var iAn = cot.findIndex(function (t) { return /Ẩn khỏi web/.test(t); }); if (iAn < 0) return;
    var iTen = cot.findIndex(function (t) { return /^Tên/.test(t); });
    var iTdb = cot.findIndex(function (t) { return /Tên dự án|thẻ/.test(t); });
    taiBo(ten).then(function (m) {
      [].forEach.call(grid.querySelectorAll('.grid-body [role=row]'), function (r) {
        var o = r.querySelectorAll('[role=gridcell]'); if (!o.length || !o[iAn]) return;
        var ttl = o[iTen] ? (function (c) { c = c.cloneNode(true); [].forEach.call(c.querySelectorAll('.tq-nhan'), function (n) { n.remove(); }); return c.textContent.trim(); })(o[iTen]) : '', tdb = iTdb > -1 && o[iTdb] ? o[iTdb].textContent.trim() : '';
        var muc = m[khoa(ttl, tdb)] || m[khoa(ttl, '')]; if (!muc) return;
        // Trạng thái lấy đúng theo danh sách của CMS (ô gốc có dấu check = đang ẩn), để công tắc luôn khớp với nhóm
        var cell = o[iAn], an = cell.querySelector('.an-nhanh') ? cell.dataset.anNhanh === 'true' : /check/.test(cell.textContent);
        veNut(cell, muc, an);
      });
    }).catch(function () {});
  }

  /* Danh sách dạng bảng: các cột chia đều bề ngang (cách nhau đều). Nếu đủ chỗ thì Sắp xếp/Lọc/Nhóm nằm chung
     hàng tiêu đề cột (body.xep-chung), không thì để ở hàng riêng phía trên; ô chọn tất cả luôn cùng hàng tiêu đề. */
  function xepHang() {
    var main = document.querySelector('.main-inner-main');
    var tb = main && main.querySelector(':scope > .sui.toolbar.secondary');
    var grid = main && main.querySelector('.sui.grid'), head = grid && grid.querySelector('.grid-head');
    if (!tb || !head) { document.body.classList.remove('xep-chung'); return; }
    var cot = [].slice.call(head.querySelectorAll('.grid-col-header.column')), n = cot.length; if (!n) return;
    var nut = [].filter.call(tb.querySelectorAll('button'), function (b) { return b.getAttribute('role') !== 'checkbox' && b.getBoundingClientRect().width > 0; });
    var kieu = document.getElementById('an-nhanh-cot') || document.head.appendChild(Object.assign(document.createElement('style'), { id: 'an-nhanh-cot' }));
    kieu.textContent = '';
    grid.style.setProperty('width', 'max-content', 'important');
    var can = Math.max.apply(null, cot.map(function (c) { return c.getBoundingClientRect().width; }));   // cột rộng nhất cần bao nhiêu
    grid.style.removeProperty('width');
    var dau = cot[0].getBoundingClientRect().left, phai = grid.getBoundingClientRect().right;
    var trai = nut.length ? Math.min.apply(null, nut.map(function (b) { return b.getBoundingClientRect().left; })) : 0;
    var choChung = trai - 16 - dau, chung = nut.length > 0 && can * n <= choChung;
    document.body.classList.toggle('xep-chung', chung);
    var moi = Math.floor((chung ? choChung : phai - 64 - dau) / n);
    kieu.textContent = '.main-inner-main .sui.grid .grid-row > .column{width:' + moi + 'px!important;min-width:' + moi + 'px!important}';
  }

  // Gắn tên bộ sưu tập đang mở vào <body data-bst="..."> để CSS chỉ áp dụng đúng chỗ (VD tiêu đề nhóm 1–4 chỉ ở sản phẩm, đối tác)
  function ganBst() { var m = location.hash.match(/^#\/collections\/([a-z0-9_]+)/); document.body.dataset.bst = m ? m[1] : ''; }
  ganBst(); window.addEventListener('hashchange', ganBst);

  var st = document.createElement('style');
  st.textContent = '.an-nhanh{display:inline-flex;align-items:center;gap:8px;border:0;background:none;padding:4px 2px;cursor:pointer;font:inherit;font-size:13px;color:light-dark(#3a7d2c,#8fd17e)}' +
    '.an-nhanh.is-an{color:light-dark(#9a3b0b,#ffb27a)}' +
    '.an-nhanh__k{position:relative;width:36px;height:20px;border-radius:20px;background:light-dark(#43a047,#3f8f43);transition:background .15s}' +
    '.an-nhanh.is-an .an-nhanh__k{background:light-dark(#c9ccd2,#4a4f56)}' +
    '.an-nhanh__k span{position:absolute;top:2px;left:18px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.25);transition:left .15s}' +
    '.an-nhanh.is-an .an-nhanh__k span{left:2px}' +
    '.an-nhanh:disabled{opacity:.6;cursor:wait}';
  document.head.appendChild(st);

  var hen;
  new MutationObserver(function () { clearTimeout(hen); hen = setTimeout(function () { gan(); xepHang(); setTimeout(xepHang, 1500); }, 250); }).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('hashchange', function () { setTimeout(gan, 400); });
  window.addEventListener('resize', function () { setTimeout(xepHang, 100); });
})();
