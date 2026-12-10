/* ===== Chế độ sửa trực tiếp trên web TrueFit =====
   Bật: thêm #sua vào cuối địa chỉ trang (VD truefituniform.shop/khach-hang/#sua). Tắt: nút «Thoát» trên thanh sửa.
   Ghi thẳng vào repo GitHub (cùng file Pages CMS dùng) bằng mã truy cập lưu trong trình duyệt này.
   Giai đoạn 1: kéo thả thứ tự + ẩn/hiện ở trang Sản phẩm và trang Đối tác. */
(function () {
  'use strict';
  if (window.__tfSua) return; window.__tfSua = true;

  var REPO = 'bap47/truefit', NHANH = 'main', API = 'https://api.github.com/repos/' + REPO;
  var CDN = {
    sortable: 'https://cdn.jsdelivr.net/npm/sortablejs@1.15.2/Sortable.min.js',
    yaml: 'https://cdn.jsdelivr.net/npm/js-yaml@4.1.0/dist/js-yaml.min.js'
  };
  var TRANG = [
    { khop: /^\/khach-hang\/?$/, file: '_data/sap_xep_doi_tac.yml', goc: '/khach-hang/', luoi: '.tf-stories__grid', the: 'a.tf-story',
      nhom: [['qua_tang', '🎁 Đối tác quà tặng'], ['dong_phuc', '👕 Đối tác đồng phục']], loc: '.tf-pfilter, .tf-empty' },
    { khop: /^\/san-pham\/(dong-phuc\/|merchandise\/)?$/, file: '_data/sap_xep_san_pham.yml', goc: '/san-pham/', luoi: '.tf-grid', the: 'a.tf-pcard',
      nhom: [['dong_phuc', '👕 Sản phẩm đồng phục'], ['qua_tang', '🎁 Sản phẩm quà tặng']], loc: 'nav.tf-switch' }
  ];
  var TIEU_DE_FILE = 'Thứ tự – kéo ⋮⋮ để đổi vị trí, tick «Ẩn» để ẩn khỏi web. Tự cập nhật khi thêm/xoá mục.';

  /* ---------- tiện ích ---------- */
  function luu(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function doc(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function el(tag, attrs, html) { var e = document.createElement(tag); for (var k in (attrs || {})) e.setAttribute(k, attrs[k]); if (html != null) e.innerHTML = html; return e; }
  function napScript(src) { return new Promise(function (ok, loi) { var s = el('script', { src: src }); s.onload = ok; s.onerror = function () { loi(new Error('Không tải được ' + src)); }; document.head.appendChild(s); }); }
  function b64ra(s) { var b = atob(s.replace(/\s/g, '')); var u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new TextDecoder().decode(u); }
  function b64vao(s) { var u = new TextEncoder().encode(s), b = ''; for (var i = 0; i < u.length; i += 0x8000) b += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(b); }
  function slugTuUrl(href) { var m = (href || '').replace(/[?#].*$/, '').match(/\/([^\/]+)\/?$/); return m ? decodeURIComponent(m[1]) : ''; }
  function slugTuFile(p) { return p.replace(/^.*\//, '').replace(/\.md$/, ''); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var maTruyCap = function () { return doc('tf_gh_token') || ''; };
  function goiApi(duong, tuyChon) {
    tuyChon = tuyChon || {};
    var h = { 'Accept': 'application/vnd.github+json' };
    var t = maTruyCap(); if (t) h.Authorization = 'Bearer ' + t;
    if (tuyChon.body) h['Content-Type'] = 'application/json';
    return fetch(duong.indexOf('http') === 0 ? duong : API + duong, { method: tuyChon.method || 'GET', headers: h, body: tuyChon.body, cache: 'no-store' })
      .then(function (r) { return r.text().then(function (x) { var j = null; try { j = x ? JSON.parse(x) : null; } catch (e) {} if (!r.ok) { var err = new Error((j && j.message) || ('Lỗi ' + r.status)); err.status = r.status; throw err; } return j; }); });
  }
  function docFile(p) { return goiApi('/contents/' + p.split('/').map(encodeURIComponent).join('/') + '?ref=' + NHANH + '&t=' + Date.now()).then(function (j) { return { text: b64ra(j.content), sha: j.sha }; }); }
  function ghiFile(p, text, sha, loiNhan) {
    return goiApi('/contents/' + p.split('/').map(encodeURIComponent).join('/'), { method: 'PUT', body: JSON.stringify({ message: loiNhan, content: b64vao(text), sha: sha, branch: NHANH }) });
  }
  function frontmatter(text) { var m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/); if (!m) return {}; try { return window.jsyaml.load(m[1], { schema: window.jsyaml.CORE_SCHEMA }) || {}; } catch (e) { return {}; } }

  /* ---------- đọc / ghi file sắp xếp (cùng định dạng với .github/scripts/dong_bo_sap_xep.py) ---------- */
  function docSapXep(text) {
    var d = {}; try { d = window.jsyaml.load(text, { schema: window.jsyaml.CORE_SCHEMA }) || {}; } catch (e) {}
    var kq = {};
    Object.keys(d).forEach(function (k) {
      if (k.indexOf('an_') === 0) return;
      var ds = [], da = {};
      (d[k] || []).forEach(function (m) {
        var f = typeof m === 'string' ? m : (m && m.muc); if (!f || da[f]) return; da[f] = 1;
        ds.push({ muc: String(f).trim(), an: !!(m && typeof m === 'object' && (m.an === true || m.an === 'true')) });
      });
      (d['an_' + k] || []).forEach(function (m) { var f = typeof m === 'string' ? m : (m && m.muc); if (!f) return; if (da[f]) ds.forEach(function (x) { if (x.muc === f) x.an = true; }); else { da[f] = 1; ds.push({ muc: f, an: true }); } });
      kq[k] = ds;
    });
    return kq;
  }
  function ghiSapXep(state, thuTu) {
    var out = ['# ' + TIEU_DE_FILE];
    thuTu.forEach(function (k) {
      var ds = state[k] || [];
      out.push(k + ':' + (ds.length ? '' : ' []'));
      ds.forEach(function (m) { out.push('  - muc: ' + m.muc); out.push('    an: ' + (m.an ? 'true' : 'false')); });
    });
    return out.join('\n') + '\n';
  }

  /* ---------- giao diện ---------- */
  var css = [
    '.sua-bar{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:99999;display:flex;align-items:center;gap:.5rem;flex-wrap:wrap;justify-content:center;background:#1d1d1f;color:#fff;padding:.55rem .6rem .55rem 1rem;border-radius:999px;box-shadow:0 12px 40px rgba(0,0,0,.28);font:500 14px/1.2 Montserrat,system-ui,sans-serif;max-width:calc(100vw - 24px)}',
    '.sua-bar b{font-weight:700;white-space:nowrap}.sua-bar .sua-tt{opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:min(340px,60vw)}',
    '.sua-bar button{font:600 13px Montserrat,system-ui,sans-serif;border:0;border-radius:999px;padding:.5rem .9rem;cursor:pointer;background:#3a3a3c;color:#fff}',
    '.sua-bar button.sua-chinh{background:#f26522}.sua-bar button:disabled{opacity:.4;cursor:default}',
    '.sua-nhom{margin:2rem 0 1rem;font:700 1.1rem Montserrat,system-ui,sans-serif;display:flex;gap:.6rem;align-items:baseline}.sua-nhom small{font-weight:500;color:#888;font-size:.85rem}',
    '.sua-o{position:relative;cursor:grab}.sua-o>a{height:100%}.sua-o:active{cursor:grabbing}',
    '@media (pointer:coarse){.sua-o{cursor:default}.sua-keo{padding:.55rem .7rem!important;font-size:18px!important;touch-action:none}}',
    '.sua-o>a{pointer-events:none;opacity:1!important;transform:none!important}',
    '.sua-o.sua-an>a{opacity:.35!important;filter:grayscale(1)}',
    '.sua-nut{position:absolute;top:10px;right:10px;z-index:3;display:flex;gap:6px}',
    '.sua-nut button,.sua-nut a{font:600 12px Montserrat,system-ui,sans-serif;border:0;border-radius:999px;padding:.4rem .7rem;cursor:pointer;background:rgba(255,255,255,.95);color:#1d1d1f;box-shadow:0 2px 10px rgba(0,0,0,.18);text-decoration:none}',
    '.sua-o.sua-an .sua-an-nut{background:#f26522;color:#fff}',
    '.sua-keo{position:absolute;top:10px;left:10px;z-index:3;background:rgba(255,255,255,.95);border-radius:10px;padding:.3rem .45rem;font:700 14px/1 system-ui;color:#555;box-shadow:0 2px 10px rgba(0,0,0,.18)}',
    '.sua-nhan{position:absolute;left:10px;bottom:10px;z-index:3;background:#1d1d1f;color:#fff;font:600 11px Montserrat,system-ui;padding:.3rem .6rem;border-radius:999px}',
    '.sua-bong{opacity:.25}.sua-chon{outline:3px solid #f26522;outline-offset:2px;border-radius:22px}',
    '.sua-hop{position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.45);display:grid;place-items:center;padding:16px}',
    '.sua-hop>div{background:#fff;color:#1d1d1f;border-radius:18px;max-width:520px;width:100%;padding:1.4rem 1.5rem;font:400 14px/1.55 Montserrat,system-ui,sans-serif;max-height:90vh;overflow:auto}',
    '.sua-hop h3{margin:0 0 .6rem;font-size:1.1rem}.sua-hop ol{padding-left:1.2rem;margin:.5rem 0}.sua-hop input{width:100%;padding:.65rem .8rem;border:1px solid #ccc;border-radius:10px;font:inherit;margin:.4rem 0}',
    '.sua-hop .sua-hang{display:flex;gap:.5rem;justify-content:flex-end;margin-top:.8rem;flex-wrap:wrap}.sua-hop button{font:600 13px Montserrat,system-ui;border:0;border-radius:999px;padding:.55rem 1rem;cursor:pointer;background:#eee}.sua-hop button.sua-chinh{background:#f26522;color:#fff}',
    '.sua-toast{position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:100001;background:#1d1d1f;color:#fff;padding:.7rem 1.1rem;border-radius:12px;font:500 14px Montserrat,system-ui;box-shadow:0 8px 30px rgba(0,0,0,.25);max-width:90vw;text-align:center}',
    '.sua-toast.loi{background:#c62828}',
    '.sua-dang .sua-tai{display:inline-block;width:12px;height:12px;border:2px solid #fff;border-top-color:transparent;border-radius:50%;animation:sua-q .8s linear infinite;vertical-align:-2px;margin-right:6px}@keyframes sua-q{to{transform:rotate(360deg)}}'
  ].join('\n');
  document.head.appendChild(el('style', { id: 'sua-css' }, css));

  function bao(msg, loi, ms) {
    var t = document.querySelector('.sua-toast'); if (t) t.remove();
    t = el('div', { class: 'sua-toast' + (loi ? ' loi' : ''), role: 'status' }, esc(msg)); document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, ms || (loi ? 7000 : 4000));
  }

  function hopMaTruyCap(khiXong) {
    var hop = el('div', { class: 'sua-hop' });
    hop.innerHTML = '<div role="dialog" aria-modal="true" aria-label="Mã truy cập GitHub"><h3>🔑 Mã truy cập GitHub</h3>' +
      '<p>Để bấm <b>Đăng lên web</b>, trình duyệt này cần một mã truy cập vào repo <b>' + REPO + '</b>. Chỉ cần làm một lần:</p>' +
      '<ol><li>Mở <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">trang tạo mã của GitHub</a> (đăng nhập tài khoản bap47).</li>' +
      '<li><b>Token name</b>: gõ <i>TrueFit chế độ sửa</i>. <b>Expiration</b>: chọn thời hạn bạn muốn.</li>' +
      '<li><b>Repository access</b>: chọn <i>Only select repositories</i> → chọn <b>truefit</b>.</li>' +
      '<li><b>Permissions → Repository permissions → Contents</b>: chọn <b>Read and write</b>.</li>' +
      '<li>Bấm <b>Generate token</b>, bấm copy mã (bắt đầu bằng <code>github_pat_</code>) rồi dán vào ô dưới.</li></ol>' +
      '<input type="password" autocomplete="off" placeholder="github_pat_..." aria-label="Mã truy cập">' +
      '<p style="font-size:12px;color:#777;margin:.2rem 0 0">Mã chỉ lưu trong trình duyệt này. Không dán mã vào máy dùng chung.</p>' +
      '<div class="sua-hang">' + (maTruyCap() ? '<button type="button" data-xoa>Xoá mã đã lưu</button>' : '') + '<button type="button" data-huy>Đóng</button><button type="button" class="sua-chinh" data-luu>Lưu mã</button></div></div>';
    document.body.appendChild(hop);
    var o = hop.querySelector('input'); o.focus();
    function dong() { hop.remove(); }
    hop.addEventListener('click', function (e) {
      if (e.target === hop || e.target.hasAttribute('data-huy')) dong();
      if (e.target.hasAttribute('data-xoa')) { luu('tf_gh_token', null); bao('Đã xoá mã khỏi trình duyệt này.'); dong(); }
      if (e.target.hasAttribute('data-luu')) {
        var v = o.value.trim(); if (!v) { o.focus(); return; }
        e.target.disabled = true; e.target.textContent = 'Đang kiểm tra…';
        luu('tf_gh_token', v);
        goiApi('').then(function (j) {
          dong(); bao('Đã lưu mã. Giờ bạn bấm Đăng lên web được rồi.');
          if (khiXong) khiXong();
        }).catch(function (err) {
          luu('tf_gh_token', null); e.target.disabled = false; e.target.textContent = 'Lưu mã';
          bao(err.status === 401 ? 'Mã không đúng hoặc đã hết hạn. Bạn tạo lại mã giúp mình nhé.' : 'Chưa kiểm tra được mã: ' + err.message, true);
        });
      }
    });
    hop.addEventListener('keydown', function (e) { if (e.key === 'Escape') dong(); if (e.key === 'Enter') hop.querySelector('[data-luu]').click(); });
  }

  /* ---------- thanh sửa ---------- */
  var bar = el('div', { class: 'sua-bar', role: 'toolbar', 'aria-label': 'Chế độ sửa' });
  bar.innerHTML = '<b>✏️ Chế độ sửa</b><span class="sua-tt" aria-live="polite">Đang tải…</span>' +
    '<button type="button" data-hoan disabled>Hoàn tác</button>' +
    '<button type="button" class="sua-chinh" data-dang disabled>Đăng lên web</button>' +
    '<button type="button" data-ma title="Mã truy cập GitHub" aria-label="Mã truy cập GitHub">🔑</button>' +
    '<button type="button" data-thoat>Thoát</button>';
  document.body.appendChild(bar);
  var ttEl = bar.querySelector('.sua-tt'), nutHoan = bar.querySelector('[data-hoan]'), nutDang = bar.querySelector('[data-dang]');
  function trangThai(s) { ttEl.textContent = s; }

  luu('tf_sua', '1');
  bar.querySelector('[data-ma]').onclick = function () { hopMaTruyCap(); };
  bar.querySelector('[data-thoat]').onclick = function () {
    if (dangCo() && !confirm('Bạn có thay đổi chưa đăng. Thoát chế độ sửa và bỏ các thay đổi này?')) return;
    luu('tf_sua', null); location.href = location.pathname + location.search;
  };
  window.addEventListener('beforeunload', function (e) { if (dangCo()) { e.preventDefault(); e.returnValue = ''; } });

  var cauHinh = null; TRANG.forEach(function (t) { if (t.khop.test(location.pathname)) cauHinh = t; });
  var dangCo = function () { return false; };

  if (!cauHinh) {
    trangThai('Trang này chưa sửa được. Vào trang Sản phẩm hoặc Đối tác để sắp xếp, ẩn/hiện.');
    return;
  }

  /* ---------- trang danh sách: kéo thả + ẩn/hiện ---------- */
  var luoiGoc = document.querySelector(cauHinh.luoi);
  if (!luoiGoc) { trangThai('Không tìm thấy danh sách trên trang này.'); return; }

  var goc = null, hienTai = null, fileSha = null;   // goc = bản đã đăng, hienTai = bản đang sửa
  var theTheoSlug = {};
  document.querySelectorAll(cauHinh.the).forEach(function (a) { var s = slugTuUrl(a.getAttribute('href')); if (s && !theTheoSlug[s]) theTheoSlug[s] = a; });

  function chuoi(st) { return JSON.stringify(st); }
  dangCo = function () { return goc && hienTai && chuoi(goc) !== chuoi(hienTai); };
  function capNhatNut() {
    var co = dangCo(), n = 0;
    if (co) Object.keys(hienTai).forEach(function (k) { var a = goc[k] || []; hienTai[k].forEach(function (m, i) { var cu = a[i]; if (!cu || cu.muc !== m.muc || cu.an !== m.an) n++; }); });
    nutHoan.disabled = !co; nutDang.disabled = !co;
    trangThai(co ? n + ' chỗ thay đổi chưa đăng' : 'Kéo để đổi thứ tự · bấm «Ẩn» để ẩn');
  }

  Promise.all([napScript(CDN.yaml), napScript(CDN.sortable)]).then(function () {
    return docFile(cauHinh.file);
  }).then(function (f) {
    fileSha = f.sha;
    goc = docSapXep(f.text);
    hienTai = JSON.parse(chuoi(goc));
    return dungGiaoDien();
  }).then(capNhatNut).catch(function (err) {
    trangThai('Không tải được dữ liệu: ' + err.message);
  });

  var vung = null;
  function dungGiaoDien() {
    // Nhóm nào có mặt trên trang này
    var nhomCo = cauHinh.nhom.filter(function (n) { return (hienTai[n[0]] || []).some(function (m) { return theTheoSlug[slugTuFile(m.muc)]; }); });
    if (!nhomCo.length) nhomCo = cauHinh.nhom;
    var canDoc = [];
    nhomCo.forEach(function (n) { (hienTai[n[0]] || []).forEach(function (m) { if (!theTheoSlug[slugTuFile(m.muc)]) canDoc.push(m.muc); }); });
    var duLieuPhu = {};
    return Promise.all(canDoc.map(function (p) { return docFile(p).then(function (f) { duLieuPhu[p] = frontmatter(f.text); }).catch(function () { duLieuPhu[p] = {}; }); })).then(function () {
      luoiGoc.style.display = 'none';
      document.querySelectorAll(cauHinh.loc).forEach(function (x) { x.style.display = 'none'; });
      vung = el('div', { class: 'sua-vung' });
      luoiGoc.parentNode.insertBefore(vung, luoiGoc.nextSibling);
      nhomCo.forEach(function (n) {
        var k = n[0], ds = hienTai[k] || [];
        var tieuDe = el('h2', { class: 'sua-nhom' }, esc(n[1]) + ' <small>' + ds.length + ' mục</small>');
        var luoi = el('div', { class: luoiGoc.className, 'data-nhom': k });
        ds.forEach(function (m) { luoi.appendChild(taoO(k, m, duLieuPhu[m.muc])); });
        vung.appendChild(tieuDe); vung.appendChild(luoi);
        window.Sortable.create(luoi, {
          animation: 160, handle: matchMedia('(pointer:coarse)').matches ? '.sua-keo' : null, ghostClass: 'sua-bong', chosenClass: 'sua-chon', filter: '.sua-nut', preventOnFilter: false,
          onEnd: function () {
            var thuTu = Array.prototype.map.call(luoi.children, function (o) { return o.getAttribute('data-muc'); });
            var theoMuc = {}; hienTai[k].forEach(function (m) { theoMuc[m.muc] = m; });
            hienTai[k] = thuTu.map(function (f) { return theoMuc[f]; }).filter(Boolean);
            capNhatNut();
          }
        });
      });
    });
  }

  function taoO(k, m, fm) {
    var o = el('div', { class: 'sua-o' + (m.an ? ' sua-an' : ''), 'data-muc': m.muc });
    var the = theTheoSlug[slugTuFile(m.muc)], url;
    if (the) {
      the = the.cloneNode(true); the.hidden = false; the.classList.remove('reveal'); the.classList.add('is-in'); url = the.getAttribute('href');
    } else {
      fm = fm || {};
      var anh = (fm.thu_vien && fm.thu_vien[0]) || fm.anh || fm.anh_bia || fm.logo || '/assets/img/ph.svg';
      var ten = String(fm.title || slugTuFile(m.muc)).replace(/\s*\|\s*/g, ' ');
      if (fm.tieu_de_bai && k === 'qua_tang' && cauHinh.goc === '/khach-hang/') ten = fm.tieu_de_bai + ' - ' + ten;
      url = cauHinh.goc + slugTuFile(m.muc) + '/';
      the = el('a', { class: 'tf-story' + (cauHinh.goc === '/san-pham/' ? ' tf-pcard' : '') + ' is-in', href: url });
      the.innerHTML = '<span class="tf-story__img"><img src="' + esc(anh) + '" alt="" loading="lazy" width="800" height="600"></span><span class="tf-story__body"><strong>' + esc(ten) + '</strong><em>' + (m.an ? 'Đang ẩn khỏi web' : 'Chưa có trên web (đang cập nhật)') + '</em></span>';
    }
    o.appendChild(the);
    o.appendChild(el('span', { class: 'sua-keo', 'aria-hidden': 'true' }, '⋮⋮'));
    var nut = el('div', { class: 'sua-nut' });
    var nutAn = el('button', { type: 'button', class: 'sua-an-nut', 'aria-pressed': m.an ? 'true' : 'false' }, m.an ? '🙈 Đang ẩn' : '👁 Ẩn');
    var nutMo = el('a', { href: url, target: '_blank', rel: 'noopener', title: 'Mở trang trong tab mới' }, '↗');
    nut.appendChild(nutAn); nut.appendChild(nutMo); o.appendChild(nut);
    var nhan = el('span', { class: 'sua-nhan' }, 'Đang ẩn khỏi web'); nhan.hidden = !m.an; o.appendChild(nhan);
    nutAn.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      var muc = (hienTai[k] || []).filter(function (x) { return x.muc === m.muc; })[0]; if (!muc) return;
      muc.an = !muc.an;
      o.classList.toggle('sua-an', muc.an); nutAn.textContent = muc.an ? '🙈 Đang ẩn' : '👁 Ẩn'; nutAn.setAttribute('aria-pressed', muc.an); nhan.hidden = !muc.an;
      capNhatNut();
    });
    return o;
  }

  nutHoan.onclick = function () {
    if (!dangCo() || !confirm('Bỏ hết các thay đổi chưa đăng?')) return;
    hienTai = JSON.parse(chuoi(goc)); if (vung) vung.remove(); dungGiaoDien().then(capNhatNut);
  };

  nutDang.onclick = function dang() {
    if (!dangCo()) return;
    if (!maTruyCap()) { hopMaTruyCap(dang); return; }
    nutDang.disabled = true; nutHoan.disabled = true; bar.classList.add('sua-dang');
    trangThai(''); ttEl.innerHTML = '<span class="sua-tai"></span>Đang đăng…';
    var thuTuKhoa = cauHinh.nhom.map(function (n) { return n[0]; });
    function thu(lan) {
      return docFile(cauHinh.file).then(function (f) {
        // Gộp với bản mới nhất trên GitHub: giữ mục mới thêm, bỏ mục đã xoá
        var moiNhat = docSapXep(f.text), ketQua = {};
        Object.keys(moiNhat).concat(thuTuKhoa).forEach(function (k) {
          if (ketQua[k]) return;
          var co = {}; (moiNhat[k] || []).forEach(function (m) { co[m.muc] = m; });
          var ds = (hienTai[k] || []).filter(function (m) { return co[m.muc]; }).map(function (m) { return { muc: m.muc, an: m.an }; });
          var da = {}; ds.forEach(function (m) { da[m.muc] = 1; });
          (moiNhat[k] || []).forEach(function (m) { if (!da[m.muc]) ds.push(m); });
          ketQua[k] = ds;
        });
        var khoa = thuTuKhoa.concat(Object.keys(ketQua).filter(function (k) { return thuTuKhoa.indexOf(k) < 0; }));
        var text = ghiSapXep(ketQua, khoa);
        if (text === f.text) return { khongDoi: true, ketQua: ketQua };
        return ghiFile(cauHinh.file, text, f.sha, 'Sắp xếp / ẩn hiện từ chế độ sửa trên web').then(function () { return { ketQua: ketQua }; });
      }).catch(function (err) { if ((err.status === 409 || err.status === 422) && lan < 2) return thu(lan + 1); throw err; });
    }
    thu(0).then(function (r) {
      goc = JSON.parse(chuoi(r.ketQua)); hienTai = JSON.parse(chuoi(r.ketQua));
      bar.classList.remove('sua-dang'); capNhatNut();
      bao('Đã đăng! Khoảng 1–2 phút nữa web sẽ hiện thứ tự mới.', false, 6000);
    }).catch(function (err) {
      bar.classList.remove('sua-dang'); capNhatNut();
      if (err.status === 401) { luu('tf_gh_token', null); bao('Mã truy cập không còn dùng được. Bạn tạo mã mới rồi bấm Đăng lại nhé.', true); hopMaTruyCap(); }
      else if (err.status === 403 || err.status === 404) bao('Mã truy cập chưa có quyền ghi vào repo truefit. Kiểm tra lại mục Contents: Read and write.', true, 9000);
      else bao('Chưa đăng được: ' + err.message, true);
    });
  };
})();
