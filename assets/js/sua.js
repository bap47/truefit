/* ===== Chế độ sửa trực tiếp trên web TrueFit =====
   Bật: thêm #sua vào cuối địa chỉ trang (VD truefituniform.shop/khach-hang/#sua). Tắt: nút «Thoát» trên thanh sửa.
   Ghi thẳng vào repo GitHub (cùng file Pages CMS dùng, cùng định dạng) bằng mã truy cập lưu trong trình duyệt này.
   - Trang Sản phẩm / Đối tác: kéo thả thứ tự, ẩn/hiện, bấm ✏ trên thẻ để sửa, «+ Thêm» để thêm món mới.
   - Trang chi tiết sản phẩm / đối tác: bảng sửa chữ, ảnh, thông tin.
   Mọi thay đổi gom lại, bấm «Đăng lên web» là thành 1 lần lưu trên GitHub. */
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
      nhom: [['qua_tang', '🎁 Đối tác quà tặng', 'kh_qua_tang'], ['dong_phuc', '👕 Đối tác đồng phục', 'kh_dong_phuc']], loc: '.tf-pfilter, .tf-empty' },
    { khop: /^\/san-pham\/(dong-phuc\/|merchandise\/)?$/, file: '_data/sap_xep_san_pham.yml', goc: '/san-pham/', luoi: '.tf-grid', the: 'a.tf-pcard',
      nhom: [['dong_phuc', '👕 Sản phẩm đồng phục', 'sp_dong_phuc'], ['qua_tang', '🎁 Sản phẩm quà tặng', 'sp_qua_tang']], loc: 'nav.tf-switch' }
  ];
  var BO_SUU_TAP = ['sp_dong_phuc', 'sp_qua_tang', 'kh_dong_phuc', 'kh_qua_tang'];
  var TIEU_DE_FILE = 'Thứ tự – kéo ⋮⋮ để đổi vị trí, tick «Ẩn» để ẩn khỏi web. Tự cập nhật khi thêm/xoá mục.';
  var THU_MUC_ANH = 'assets/uploads';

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
  function boDau(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D'); }
  function taoSlug(s) { return boDau(s).toLowerCase().replace(/\|/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'muc-moi'; }
  function sao(x) { return JSON.parse(JSON.stringify(x)); }
  function bayGio() { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes()); }
  function rong(v) { return v == null || v === '' || (Array.isArray(v) && !v.length); }

  var maTruyCap = function () { return doc('tf_gh_token') || ''; };
  function goiApi(duong, tuyChon) {
    tuyChon = tuyChon || {};
    var h = { 'Accept': 'application/vnd.github+json' };
    var t = maTruyCap(); if (t) h.Authorization = 'Bearer ' + t;
    if (tuyChon.body) h['Content-Type'] = 'application/json';
    return fetch(duong.indexOf('http') === 0 ? duong : API + duong, { method: tuyChon.method || 'GET', headers: h, body: tuyChon.body, cache: 'no-store' })
      .then(function (r) { return r.text().then(function (x) { var j = null; try { j = x ? JSON.parse(x) : null; } catch (e) {} if (!r.ok) { var err = new Error((j && j.message) || ('Lỗi ' + r.status)); err.status = r.status; throw err; } return j; }); });
  }
  function duongApi(p) { return p.split('/').map(encodeURIComponent).join('/'); }
  // Đọc: lấy ảnh chụp repo (2 lần gọi API) rồi đọc file qua raw.githubusercontent.com theo đúng commit
  // -> không tốn lượt gọi API (GitHub giới hạn 60 lượt/giờ khi chưa có mã). Lúc đăng thì đọc bản mới nhất qua API.
  var cay = null;
  function napCay() {
    if (cay) return cay;
    cay = goiApi('/commits/' + NHANH + '?t=' + Date.now()).then(function (c) {
      return goiApi('/git/trees/' + c.commit.tree.sha + '?recursive=1').then(function (t) {
        var theoDuong = {};
        (t.tree || []).forEach(function (x) { if (x.type === 'blob') theoDuong[x.path] = x.sha; });
        return { commit: c.sha, file: theoDuong };
      });
    });
    cay.catch(function () { cay = null; });
    return cay;
  }
  function docFile(p) {
    return napCay().then(function (c) {
      if (!c.file[p]) { var e = new Error('Không tìm thấy ' + p); e.status = 404; throw e; }
      return fetch('https://raw.githubusercontent.com/' + REPO + '/' + c.commit + '/' + duongApi(p)).then(function (r) {
        if (!r.ok) { var e2 = new Error('Lỗi ' + r.status + ' khi đọc ' + p); e2.status = r.status; throw e2; }
        return r.text().then(function (text) { return { text: text, sha: c.file[p] }; });
      });
    });
  }
  function docFileMoiNhat(p) { return goiApi('/contents/' + duongApi(p) + '?ref=' + NHANH + '&t=' + Date.now()).then(function (j) { return { text: b64ra(j.content), sha: j.sha }; }); }
  function docFileHoacRong(p) { return docFileMoiNhat(p).catch(function (e) { if (e.status === 404) return null; throw e; }); }
  function lietKe(thuMuc) {
    return napCay().then(function (c) {
      var goc = thuMuc.replace(/\/$/, '') + '/';
      return Object.keys(c.file).filter(function (p) { return p.indexOf(goc) === 0 && p.slice(goc.length).indexOf('/') < 0; }).sort()
        .map(function (p) { return { type: 'file', name: p.slice(goc.length), path: p, sha: c.file[p] }; });
    });
  }

  var Y = function () { return window.jsyaml; };
  function tachFile(text) {
    var m = (text || '').match(/^---\r?\n([\s\S]*?)\r?\n---[^\n]*\n?([\s\S]*)$/);
    if (!m) return { fm: {}, than: text || '' };
    var fm = {}; try { fm = Y().load(m[1], { schema: Y().CORE_SCHEMA }) || {}; } catch (e) {}
    return { fm: fm, than: m[2] };
  }
  function ghepFile(fm, than) {
    var y = Y().dump(fm, { schema: Y().CORE_SCHEMA, lineWidth: -1, noRefs: true, quotingType: '"' });
    return '---\n' + y + '---\n' + (than || '');
  }
  function frontmatter(text) { return tachFile(text).fm; }

  /* ---------- cấu hình trường (đọc từ .pages.yml, luôn khớp Pages CMS) ---------- */
  var cauHinhCms = null;
  function napCauHinhCms() {
    if (cauHinhCms) return Promise.resolve(cauHinhCms);
    return docFile('.pages.yml').then(function (f) {
      var c = Y().load(f.text) || {}, kq = {};
      (function duyet(ds) { (ds || []).forEach(function (it) { if (it.type === 'group') duyet(it.items); else kq[it.name] = it; }); })(c.content);
      cauHinhCms = kq; return kq;
    });
  }
  function boSuuTapTuDuong(p) {
    var kq = null; BO_SUU_TAP.forEach(function (n) { var c = cauHinhCms[n]; if (c && p.indexOf(c.path.replace(/\/$/, '') + '/') === 0 && p.slice(c.path.length + 1).indexOf('/') < 0) kq = n; });
    return kq;
  }

  /* ---------- danh sách thay đổi chờ đăng ---------- */
  // Mỗi thay đổi: { duong, ap: function(textMoiNhatHoacNull) -> textMoi, nhan }
  var choDang = {};       // theo đường dẫn file
  var anhMoi = {};        // duong -> { b64, url }
  var nghe = [];
  function baoDoi() { nghe.forEach(function (f) { f(); }); }
  function soThayDoi() { return Object.keys(choDang).length; }
  function datThayDoi(duong, tt) { if (tt) choDang[duong] = tt; else delete choDang[duong]; baoDoi(); }

  function dangTatCa(loiNhan) {
    var ds = Object.keys(choDang).map(function (k) { return choDang[k]; });
    var anh = Object.keys(anhMoi).filter(function (p) { return anhMoi[p].dung; });
    if (!ds.length && !anh.length) return Promise.resolve(null);
    var ref, commitGoc;
    return goiApi('/git/ref/heads/' + NHANH).then(function (r) {
      ref = r.object.sha; return goiApi('/git/commits/' + ref);
    }).then(function (c) {
      commitGoc = c;
      return Promise.all(ds.map(function (t) {
        return docFileHoacRong(t.duong).then(function (f) { var moi = t.ap(f ? f.text : null); return moi == null || (f && moi === f.text) ? null : { path: t.duong, text: moi }; });
      }));
    }).then(function (thay) {
      thay = thay.filter(Boolean);
      // chỉ gửi ảnh mới còn được dùng ở đâu đó
      anh = anh.filter(function (p) { return thay.some(function (t) { return t.text.indexOf('/' + p) >= 0; }); });
      var blobAnh = anh.map(function (p) { return goiApi('/git/blobs', { method: 'POST', body: JSON.stringify({ content: anhMoi[p].b64, encoding: 'base64' }) }).then(function (b) { return { path: p, mode: '100644', type: 'blob', sha: b.sha }; }); });
      var blobChu = thay.map(function (t) { return goiApi('/git/blobs', { method: 'POST', body: JSON.stringify({ content: b64vao(t.text), encoding: 'base64' }) }).then(function (b) { return { path: t.path, mode: '100644', type: 'blob', sha: b.sha }; }); });
      return Promise.all(blobAnh.concat(blobChu));
    }).then(function (cay) {
      if (!cay.length) return null;
      return goiApi('/git/trees', { method: 'POST', body: JSON.stringify({ base_tree: commitGoc.tree.sha, tree: cay }) }).then(function (t) {
        return goiApi('/git/commits', { method: 'POST', body: JSON.stringify({ message: loiNhan, tree: t.sha, parents: [ref] }) });
      }).then(function (c) {
        return goiApi('/git/refs/heads/' + NHANH, { method: 'PATCH', body: JSON.stringify({ sha: c.sha, force: false }) });
      });
    });
  }

  /* ---------- giao diện chung ---------- */
  var css = [
    '.sua-bar{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:99999;display:flex;align-items:center;gap:.5rem;flex-wrap:wrap;justify-content:center;background:#1d1d1f;color:#fff;padding:.55rem .6rem .55rem 1rem;border-radius:999px;box-shadow:0 12px 40px rgba(0,0,0,.28);font:500 14px/1.2 Montserrat,system-ui,sans-serif;max-width:calc(100vw - 24px)}',
    '.sua-bar b{font-weight:700;white-space:nowrap}.sua-bar .sua-tt{opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:min(340px,60vw)}',
    '.sua-bar button{font:600 13px Montserrat,system-ui,sans-serif;border:0;border-radius:999px;padding:.5rem .9rem;cursor:pointer;background:#3a3a3c;color:#fff}',
    '.sua-bar button.sua-chinh{background:#f26522}.sua-bar button:disabled{opacity:.4;cursor:default}',
    'body.sua-mo-bang .sua-bar{left:calc((100vw - 420px) / 2);max-width:calc(100vw - 444px)}',
    '.sua-nhom{margin:2rem 0 1rem;font:700 1.1rem Montserrat,system-ui,sans-serif;display:flex;gap:.6rem;align-items:center;flex-wrap:wrap}.sua-nhom small{font-weight:500;color:#888;font-size:.85rem}',
    '.sua-nhom button{margin-left:auto;font:600 13px Montserrat,system-ui;border:1.5px dashed #f26522;background:#fff7f2;color:#d4500f;border-radius:999px;padding:.45rem .9rem;cursor:pointer}',
    '.sua-o{position:relative;cursor:grab}.sua-o>a{height:100%}.sua-o:active{cursor:grabbing}',
    '@media (pointer:coarse){.sua-o{cursor:default}.sua-keo{padding:.55rem .7rem!important;font-size:18px!important;touch-action:none}}',
    '.sua-o>a{pointer-events:none;opacity:1!important;transform:none!important}',
    '.sua-o.sua-an>a{opacity:.35!important;filter:grayscale(1)}',
    '.sua-o.sua-da-sua>a{box-shadow:0 0 0 3px #f26522}',
    '.sua-nut{position:absolute;top:10px;right:10px;z-index:3;display:flex;gap:6px}',
    '.sua-nut button,.sua-nut a{font:600 12px Montserrat,system-ui,sans-serif;border:0;border-radius:999px;padding:.4rem .7rem;cursor:pointer;background:rgba(255,255,255,.95);color:#1d1d1f;box-shadow:0 2px 10px rgba(0,0,0,.18);text-decoration:none}',
    '.sua-o.sua-an .sua-an-nut{background:#f26522;color:#fff}',
    '.sua-keo{position:absolute;top:10px;left:10px;z-index:3;background:rgba(255,255,255,.95);border-radius:10px;padding:.3rem .45rem;font:700 14px/1 system-ui;color:#555;box-shadow:0 2px 10px rgba(0,0,0,.18)}',
    '.sua-nhan{position:absolute;left:10px;bottom:10px;z-index:3;background:#1d1d1f;color:#fff;font:600 11px Montserrat,system-ui;padding:.3rem .6rem;border-radius:999px}',
    '.sua-bong{opacity:.25}.sua-chon{outline:3px solid #f26522;outline-offset:2px;border-radius:22px}',
    '.sua-hop{position:fixed;inset:0;z-index:100002;background:rgba(0,0,0,.45);display:grid;place-items:center;padding:16px}',
    '.sua-hop>div{background:#fff;color:#1d1d1f;border-radius:18px;max-width:520px;width:100%;padding:1.4rem 1.5rem;font:400 14px/1.55 Montserrat,system-ui,sans-serif;max-height:90vh;overflow:auto}',
    '.sua-hop h3{margin:0 0 .6rem;font-size:1.1rem}.sua-hop ol{padding-left:1.2rem;margin:.5rem 0}.sua-hop input[type=text],.sua-hop input[type=password]{width:100%;padding:.65rem .8rem;border:1px solid #ccc;border-radius:10px;font:inherit;margin:.4rem 0}',
    '.sua-hang{display:flex;gap:.5rem;justify-content:flex-end;margin-top:.8rem;flex-wrap:wrap}.sua-hop button,.sua-bang button{font:600 13px Montserrat,system-ui;border:0;border-radius:999px;padding:.55rem 1rem;cursor:pointer;background:#eee;color:#1d1d1f}.sua-hop button.sua-chinh,.sua-bang button.sua-chinh{background:#f26522;color:#fff}',
    '.sua-thu-vien{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px;margin:.6rem 0}.sua-thu-vien button{padding:0!important;border-radius:10px!important;overflow:hidden;background:#f3f3f3!important;aspect-ratio:1;border:2px solid transparent!important}.sua-thu-vien button:hover{border-color:#f26522!important}.sua-thu-vien img{width:100%;height:100%;object-fit:cover;display:block}.sua-thu-vien span{display:block;font-size:10px;padding:2px 4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.sua-toast{position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:100003;background:#1d1d1f;color:#fff;padding:.7rem 1.1rem;border-radius:12px;font:500 14px Montserrat,system-ui;box-shadow:0 8px 30px rgba(0,0,0,.25);max-width:90vw;text-align:center}',
    '.sua-toast.loi{background:#c62828}',
    '.sua-dang .sua-tai{display:inline-block;width:12px;height:12px;border:2px solid #fff;border-top-color:transparent;border-radius:50%;animation:sua-q .8s linear infinite;vertical-align:-2px;margin-right:6px}@keyframes sua-q{to{transform:rotate(360deg)}}',
    /* bảng sửa bên phải */
    '.sua-bang{position:fixed;top:0;right:0;bottom:0;width:420px;max-width:100vw;z-index:100001;background:#fff;box-shadow:-10px 0 40px rgba(0,0,0,.18);display:flex;flex-direction:column;font:400 14px/1.5 Montserrat,system-ui,sans-serif;color:#1d1d1f}',
    'body.sua-mo-bang{margin-right:420px}@media (max-width:900px){body.sua-mo-bang{margin-right:0}.sua-bang{width:100vw}body.sua-mo-bang .sua-bar{left:50%;max-width:calc(100vw - 24px)}}',
    '.sua-bang header{display:flex;align-items:center;gap:.6rem;padding:1rem 1.1rem;border-bottom:1px solid #eee}.sua-bang header h3{margin:0;font-size:1rem;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.sua-bang .sua-than{overflow:auto;padding:1rem 1.1rem 7rem;flex:1}',
    '.sua-truong{margin:0 0 1.1rem}.sua-truong>label,.sua-truong>.sua-nhan-truong{display:block;font-weight:700;font-size:13px;margin-bottom:.35rem}.sua-truong>label .sua-bb{color:#f26522}',
    '.sua-truong input[type=text],.sua-truong textarea,.sua-truong select{width:100%;padding:.55rem .7rem;border:1px solid #d6d6d6;border-radius:10px;font:inherit;background:#fff;color:inherit;box-sizing:border-box}.sua-truong textarea{min-height:84px;resize:vertical}',
    '.sua-truong input:focus,.sua-truong textarea:focus,.sua-truong select:focus{outline:2px solid #f26522;border-color:transparent}',
    '.sua-truong .sua-mo{font-size:12px;color:#777;margin:.3rem 0 0}',
    '.sua-truong.sua-doi>label,.sua-truong.sua-doi>.sua-nhan-truong{color:#d4500f}.sua-truong.sua-doi>label:after,.sua-truong.sua-doi>.sua-nhan-truong:after{content:" • đã sửa";font-weight:500}',
    '.sua-anh{display:flex;flex-wrap:wrap;gap:8px}.sua-anh .sua-a{position:relative;width:88px;height:88px;border-radius:10px;overflow:hidden;background:#f3f3f3;cursor:grab}.sua-anh .sua-a img{width:100%;height:100%;object-fit:cover}',
    '.sua-anh .sua-a button{position:absolute;top:4px;right:4px;width:22px;height:22px;padding:0!important;border-radius:50%!important;background:rgba(0,0,0,.65)!important;color:#fff!important;font-size:13px!important;line-height:22px}',
    '.sua-anh .sua-a:first-child:after{content:"Bìa";position:absolute;left:4px;bottom:4px;background:#f26522;color:#fff;font-size:10px;font-weight:700;padding:1px 6px;border-radius:999px}',
    '.sua-anh-nut{display:flex;gap:6px;margin-top:6px;flex-wrap:wrap}.sua-anh-nut button{padding:.4rem .8rem!important;font-size:12px!important}',
    '.sua-chip{display:flex;flex-wrap:wrap;gap:6px}.sua-chip label{display:inline-flex;align-items:center;gap:4px;border:1px solid #ddd;border-radius:999px;padding:.25rem .65rem;font-size:12px;cursor:pointer}.sua-chip input{margin:0}.sua-chip label:has(input:checked){background:#fff1e8;border-color:#f26522;color:#c4470c}',
    '.sua-cong-tac{display:flex;align-items:center;gap:.5rem;cursor:pointer}',
    '.sua-sua-trang{position:fixed;right:18px;top:120px;z-index:99998}'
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
        goiApi('').then(function () {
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
  bar.innerHTML = '<b>✏ Chế độ sửa</b><span class="sua-tt" aria-live="polite">Đang tải…</span>' +
    '<button type="button" data-hoan disabled>Hoàn tác</button>' +
    '<button type="button" class="sua-chinh" data-dang disabled>Đăng lên web</button>' +
    '<button type="button" data-ma title="Mã truy cập GitHub" aria-label="Mã truy cập GitHub">🔑</button>' +
    '<button type="button" data-thoat>Thoát</button>';
  document.body.appendChild(bar);
  var ttEl = bar.querySelector('.sua-tt'), nutHoan = bar.querySelector('[data-hoan]'), nutDang = bar.querySelector('[data-dang]');
  var goiY = 'Đang tải…';
  function trangThai(s) { goiY = s; capNhatThanh(); }
  function capNhatThanh() {
    var n = soThayDoi();
    nutHoan.disabled = !n; nutDang.disabled = !n;
    if (!bar.classList.contains('sua-dang')) ttEl.textContent = n ? n + ' mục thay đổi chưa đăng' : goiY;
  }
  nghe.push(capNhatThanh);

  luu('tf_sua', '1');
  bar.querySelector('[data-ma]').onclick = function () { hopMaTruyCap(); };
  bar.querySelector('[data-thoat]').onclick = function () {
    if (soThayDoi() && !confirm('Bạn có thay đổi chưa đăng. Thoát chế độ sửa và bỏ các thay đổi này?')) return;
    choDang = {}; luu('tf_sua', null); location.href = location.pathname + location.search;
  };
  window.addEventListener('beforeunload', function (e) { if (soThayDoi()) { e.preventDefault(); e.returnValue = ''; } });

  var khiHoanTac = [];
  nutHoan.onclick = function () {
    if (!soThayDoi() || !confirm('Bỏ hết các thay đổi chưa đăng?')) return;
    choDang = {}; anhMoi = {}; khiHoanTac.forEach(function (f) { f(); }); baoDoi();
  };
  var khiDaDang = [];
  nutDang.onclick = function dang() {
    if (!soThayDoi()) return;
    if (!maTruyCap()) { hopMaTruyCap(dang); return; }
    if (bangHienTai && !bangHienTai.kiemTra()) return;
    nutDang.disabled = true; nutHoan.disabled = true; bar.classList.add('sua-dang');
    ttEl.innerHTML = '<span class="sua-tai"></span>Đang đăng…';
    var nhan = Object.keys(choDang).map(function (k) { return choDang[k].nhan; }).filter(Boolean);
    var loiNhan = 'Sửa trên web: ' + (nhan.length ? nhan.slice(0, 4).join(', ') + (nhan.length > 4 ? '…' : '') : 'cập nhật');
    function thu(lan) { return dangTatCa(loiNhan).catch(function (err) { if ((err.status === 409 || err.status === 422) && lan < 2) return thu(lan + 1); throw err; }); }
    thu(0).then(function () {
      choDang = {}; anhMoi = {}; cay = null; dsAnhCo = null; tenTheoBst = {}; bar.classList.remove('sua-dang');
      khiDaDang.forEach(function (f) { f(); }); baoDoi();
      bao('Đã đăng! Khoảng 1–2 phút nữa web sẽ cập nhật.', false, 6000);
    }).catch(function (err) {
      bar.classList.remove('sua-dang'); baoDoi();
      if (err.status === 401) { luu('tf_gh_token', null); bao('Mã truy cập không còn dùng được. Bạn tạo mã mới rồi bấm Đăng lại nhé.', true); hopMaTruyCap(); }
      else if (err.status === 403 || err.status === 404) bao('Mã truy cập chưa có quyền ghi vào repo truefit. Kiểm tra lại mục Contents: Read and write.', true, 9000);
      else bao('Chưa đăng được: ' + err.message, true);
    });
  };

  /* ---------- ảnh: tải lên + thư viện ---------- */
  var dsAnhCo = null;
  function napDsAnh() { if (dsAnhCo) return Promise.resolve(dsAnhCo); return lietKe(THU_MUC_ANH).then(function (ds) { dsAnhCo = ds.map(function (x) { return x.path; }); return dsAnhCo; }); }
  function tenAnhMoi(ten) {
    var m = ten.match(/^(.*?)(\.[a-z0-9]+)?$/i), goc = taoSlug(m[1]) || 'anh', duoi = (m[2] || '.jpg').toLowerCase();
    var p = THU_MUC_ANH + '/' + goc + duoi, i = 2;
    while (dsAnhCo.indexOf(p) >= 0 || anhMoi[p]) { p = THU_MUC_ANH + '/' + goc + '-' + i + duoi; i++; }
    return p;
  }
  function nenAnh(file) {
    // Ảnh JPG/WebP lớn hơn 600KB: thu về cạnh dài 1800px, JPG 85% cho web nhẹ. PNG/GIF/SVG giữ nguyên.
    return new Promise(function (ok) {
      var docDl = new FileReader();
      docDl.onload = function () {
        var dataUrl = docDl.result, ten = file.name;
        if (!/^image\/(jpeg|webp|heic|heif)$/.test(file.type) || file.size < 600 * 1024) return ok({ dataUrl: dataUrl, ten: ten });
        var img = new Image();
        img.onload = function () {
          var s = Math.min(1, 1800 / Math.max(img.width, img.height)), c = document.createElement('canvas');
          c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          ok({ dataUrl: c.toDataURL('image/jpeg', 0.85), ten: ten.replace(/\.[a-z0-9]+$/i, '') + '.jpg' });
        };
        img.onerror = function () { ok({ dataUrl: dataUrl, ten: ten }); };
        img.src = dataUrl;
      };
      docDl.readAsDataURL(file);
    });
  }
  function chonTaiLen(nhieu) {
    return new Promise(function (ok) {
      var o = el('input', { type: 'file', accept: 'image/*' }); if (nhieu) o.multiple = true;
      o.onchange = function () {
        var files = Array.prototype.slice.call(o.files || []); if (!files.length) return ok([]);
        napDsAnh().then(function () { return Promise.all(files.map(nenAnh)); }).then(function (ds) {
          ok(ds.map(function (a) {
            var p = tenAnhMoi(a.ten);
            anhMoi[p] = { b64: a.dataUrl.split(',')[1], url: a.dataUrl, dung: true };
            return '/' + p;
          }));
        }).catch(function (e) { bao('Không tải được ảnh: ' + e.message, true); ok([]); });
      };
      o.click();
    });
  }
  function urlAnh(v) { if (!v) return ''; var p = String(v).replace(/^\//, ''); return anhMoi[p] ? anhMoi[p].url : encodeURI(v); }
  function hopThuVien(nhieu) {
    return new Promise(function (ok) {
      var hop = el('div', { class: 'sua-hop' }), chon = [];
      hop.innerHTML = '<div role="dialog" aria-modal="true" aria-label="Thư viện ảnh" style="max-width:760px"><h3>🖼 Chọn ảnh có sẵn</h3><input type="text" placeholder="Tìm theo tên file…" aria-label="Tìm ảnh"><div class="sua-thu-vien">Đang tải…</div><div class="sua-hang"><button type="button" data-huy>Đóng</button>' + (nhieu ? '<button type="button" class="sua-chinh" data-xong>Thêm ảnh đã chọn</button>' : '') + '</div></div>';
      document.body.appendChild(hop);
      var luoi = hop.querySelector('.sua-thu-vien'), tim = hop.querySelector('input');
      function dong(kq) { hop.remove(); ok(kq || []); }
      function ve() {
        var q = boDau(tim.value).toLowerCase();
        var ds = dsAnhCo.filter(function (p) { return /\.(png|jpe?g|webp|gif|svg)$/i.test(p) && boDau(p).toLowerCase().indexOf(q) >= 0; }).slice().reverse();
        luoi.innerHTML = '';
        ds.forEach(function (p) {
          var b = el('button', { type: 'button', title: p.replace(/^.*\//, '') }, '<img loading="lazy" src="/' + esc(encodeURI(p)) + '" alt=""><span>' + esc(p.replace(/^.*\//, '')) + '</span>');
          if (chon.indexOf('/' + p) >= 0) b.style.borderColor = '#f26522';
          b.onclick = function () {
            if (!nhieu) return dong(['/' + p]);
            var i = chon.indexOf('/' + p); if (i >= 0) chon.splice(i, 1); else chon.push('/' + p); ve();
          };
          luoi.appendChild(b);
        });
        if (!ds.length) luoi.textContent = 'Không có ảnh nào khớp.';
      }
      napDsAnh().then(ve).catch(function (e) { luoi.textContent = 'Không tải được thư viện: ' + e.message; });
      tim.oninput = function () { if (dsAnhCo) ve(); };
      hop.addEventListener('click', function (e) { if (e.target === hop || e.target.hasAttribute('data-huy')) dong(); if (e.target.hasAttribute('data-xong')) dong(chon); });
    });
  }

  /* ---------- tên các mục để chọn (sản phẩm đã làm, liên quan) ---------- */
  var tenTheoBst = {};
  function napTenBst(bst) {
    // Giá trị lưu = tên gốc của mục (giữ cả dấu |) để khớp với web; chỉ phần hiển thị bỏ dấu |
    if (tenTheoBst[bst]) return Promise.resolve(tenTheoBst[bst]);
    var c = cauHinhCms[bst], kho = {};
    try { kho = JSON.parse(sessionStorage.getItem('tf_ten_' + bst) || '{}'); } catch (e) {}
    return lietKe(c.path).then(function (ds) {
      ds = ds.filter(function (f) { return /\.md$/.test(f.name); });
      return Promise.all(ds.map(function (f) {
        if (kho[f.path] && kho[f.path].sha === f.sha) return kho[f.path].ten;
        return docFile(f.path).then(function (x) { var t = String(frontmatter(x.text).title || slugTuFile(f.path)); kho[f.path] = { sha: f.sha, ten: t }; return t; }).catch(function () { return slugTuFile(f.path); });
      }));
    }).then(function (ten) {
      try { sessionStorage.setItem('tf_ten_' + bst, JSON.stringify(kho)); } catch (e) {}
      tenTheoBst[bst] = ten.filter(Boolean).sort(function (a, b) { return a.localeCompare(b, 'vi'); });
      return tenTheoBst[bst];
    });
  }

  /* ---------- bảng sửa một mục ---------- */
  var bangHienTai = null;
  // moBang({ duong, bst, moi: bool, duLieu? , khiDoi(fm) })
  function moBang(tuyChon) {
    if (bangHienTai) bangHienTai.dong();
    var bst = cauHinhCms[tuyChon.bst], truong = (bst.fields || []).filter(function (f) { return f.name !== 'ngay_tao' && !(tuyChon.boAn && f.name === 'an'); });
    var duong = tuyChon.duong, ban = { fm: {}, than: '' }, sua = {}, thanSua = null;
    var bang = el('aside', { class: 'sua-bang', role: 'dialog', 'aria-label': 'Bảng sửa' });
    bang.innerHTML = '<header><h3>Đang tải…</h3><button type="button" data-dong aria-label="Đóng bảng sửa">✕</button></header><div class="sua-than"></div>';
    document.body.appendChild(bang); document.body.classList.add('sua-mo-bang');
    var than = bang.querySelector('.sua-than'), tieuDe = bang.querySelector('h3');
    var api = {
      dong: function () { bang.remove(); document.body.classList.remove('sua-mo-bang'); bangHienTai = null; },
      kiemTra: function () {
        var thieu = truong.filter(function (f) { return f.required && f.type !== 'image' && rong(giaTri(f.name)); });
        if (thieu.length && (tuyChon.moi || Object.keys(sua).length)) { bao('Bạn điền giúp mục: ' + thieu.map(function (f) { return f.label || f.name; }).join(', '), true); return false; }
        return true;
      }
    };
    bangHienTai = api;
    bang.querySelector('[data-dong]').onclick = api.dong;

    function giaTri(k) { return Object.prototype.hasOwnProperty.call(sua, k) ? sua[k] : ban.fm[k]; }
    function ghiNhan() {
      var khoa = Object.keys(sua).filter(function (k) { return JSON.stringify(sua[k]) !== JSON.stringify(ban.fm[k] === undefined ? (rong(sua[k]) ? sua[k] : undefined) : ban.fm[k]); });
      var coDoi = khoa.length || thanSua !== null || tuyChon.moi;
      bang.querySelectorAll('.sua-truong').forEach(function (d) { d.classList.toggle('sua-doi', khoa.indexOf(d.getAttribute('data-k')) >= 0 || (d.getAttribute('data-k') === 'body' && thanSua !== null)); });
      if (!coDoi) { datThayDoi(duong, null); }
      else {
        var suaChot = sao(khoa.reduce(function (o, k) { o[k] = sua[k]; return o; }, {})), thanChot = thanSua, moi = tuyChon.moi, fmMoi = moi ? sao(ban.fm) : null;
        var ten = String(giaTri('title') || slugTuFile(duong)).replace(/\s*\|\s*/g, ' ');
        datThayDoi(duong, {
          duong: duong, nhan: (moi ? 'thêm ' : '') + ten,
          ap: function (cu) {
            var t;
            if (cu == null) { if (!moi) throw new Error('Không tìm thấy file ' + duong + ' (có thể đã bị xoá).'); t = { fm: fmMoi, than: '' }; }
            else { if (moi) throw new Error('Đã có mục trùng tên đường dẫn ' + duong + '. Bạn đổi tên giúp mình nhé.'); t = tachFile(cu); }
            Object.keys(suaChot).forEach(function (k) { if (rong(suaChot[k]) && t.fm[k] === undefined) return; if (rong(suaChot[k]) && !moi) { delete t.fm[k]; return; } t.fm[k] = suaChot[k]; });
            if (moi && !t.fm.ngay_tao) t.fm.ngay_tao = bayGio();
            if (thanChot !== null) t.than = thanChot;
            return ghepFile(t.fm, t.than);
          }
        });
      }
      if (tuyChon.khiDoi) tuyChon.khiDoi(function (k) { return giaTri(k); }, khoa);
    }
    function dat(k, v) { sua[k] = v; ghiNhan(); }

    function veTruong(f) {
      var k = f.name, d = el('div', { class: 'sua-truong', 'data-k': k }), id = 'sua-' + k;
      var nhanHtml = esc(f.label || k) + (f.required ? ' <span class="sua-bb">*</span>' : '');
      var moTa = f.description ? '<p class="sua-mo">' + esc(f.description) + '</p>' : '';
      var v = giaTri(k), o = f.options || {};
      if (f.readonly) return null;
      if (f.type === 'boolean') {
        d.innerHTML = '<label class="sua-cong-tac"><input type="checkbox" id="' + id + '"> ' + nhanHtml + '</label>' + moTa;
        var cb = d.querySelector('input'); cb.checked = v === true || v === 'true'; cb.onchange = function () { dat(k, cb.checked); };
      } else if (f.type === 'select') {
        var vals = (o.values || []).map(function (x) { return typeof x === 'object' ? x : { value: x, label: x }; });
        d.innerHTML = '<label for="' + id + '">' + nhanHtml + '</label><select id="' + id + '"><option value="">— Mặc định —</option>' + vals.map(function (x) { return '<option value="' + esc(x.value) + '">' + esc(x.label) + '</option>'; }).join('') + '</select>' + moTa;
        var s = d.querySelector('select'); s.value = v == null ? '' : String(v); s.onchange = function () { dat(k, s.value === '' ? '' : s.value); };
      } else if (f.type === 'image') {
        var nhieu = !!o.multiple;
        d.innerHTML = '<span class="sua-nhan-truong">' + nhanHtml + '</span><div class="sua-anh"></div><div class="sua-anh-nut"><button type="button" data-tai>⬆ Tải ảnh lên</button><button type="button" data-tv>🖼 Chọn ảnh có sẵn</button></div>' + moTa;
        var khung = d.querySelector('.sua-anh');
        var ds = function () { var x = giaTri(k); return nhieu ? (Array.isArray(x) ? x.slice() : (x ? [x] : [])) : (x ? [x] : []); };
        var ve = function () {
          khung.innerHTML = '';
          ds().forEach(function (a, i) {
            var o2 = el('div', { class: 'sua-a', 'data-v': a }, '<img src="' + esc(urlAnh(a)) + '" alt=""><button type="button" aria-label="Bỏ ảnh">✕</button>');
            o2.querySelector('button').onclick = function () { var x = ds(); x.splice(i, 1); dat(k, nhieu ? x : ''); ve(); };
            khung.appendChild(o2);
          });
        };
        var them = function (moiDs) { if (!moiDs.length) return; var x = nhieu ? ds().concat(moiDs) : [moiDs[0]]; dat(k, nhieu ? x : x[0]); ve(); };
        d.querySelector('[data-tai]').onclick = function () { chonTaiLen(nhieu).then(them); };
        d.querySelector('[data-tv]').onclick = function () { hopThuVien(nhieu).then(them); };
        ve();
        if (nhieu && window.Sortable) window.Sortable.create(khung, { animation: 150, filter: 'button', preventOnFilter: false, onEnd: function () { dat(k, Array.prototype.map.call(khung.children, function (x) { return x.getAttribute('data-v'); })); ve(); } });
      } else if (f.type === 'reference') {
        d.innerHTML = '<span class="sua-nhan-truong">' + nhanHtml + '</span><div class="sua-chip">Đang tải danh sách…</div>' + moTa;
        var chip = d.querySelector('.sua-chip');
        napTenBst(o.collection).then(function (ten) {
          var chon = function () { var x = giaTri(k); return Array.isArray(x) ? x : (x ? [x] : []); };
          var hien = ten.slice(); chon().forEach(function (t) { if (hien.indexOf(t) < 0) hien.push(t); });
          chip.innerHTML = '';
          hien.forEach(function (t) {
            var l = el('label', {}, '<input type="checkbox"> ' + esc(String(t).replace(/\s*\|\s*/g, ' '))), cb = l.querySelector('input');
            cb.checked = chon().indexOf(t) >= 0;
            cb.onchange = function () { var x = chon().filter(function (y) { return y !== t; }); if (cb.checked) x.push(t); dat(k, o.multiple ? x : (x[x.length - 1] || '')); };
            chip.appendChild(l);
          });
        }).catch(function (e) { chip.textContent = 'Không tải được danh sách: ' + e.message; });
      } else if ((f.type === 'string' && f.list) || (f.list && f.type !== 'object')) {
        d.innerHTML = '<label for="' + id + '">' + nhanHtml + '</label><textarea id="' + id + '" rows="3" placeholder="Mỗi dòng một ý"></textarea><p class="sua-mo">Mỗi dòng một ý.' + (f.description ? ' ' + esc(f.description) : '') + '</p>';
        var ta = d.querySelector('textarea'); ta.value = (Array.isArray(v) ? v : (v ? [v] : [])).join('\n');
        ta.oninput = function () { dat(k, ta.value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean)); };
      } else if (f.type === 'text' || f.type === 'rich-text' || f.type === 'code') {
        d.innerHTML = '<label for="' + id + '">' + nhanHtml + '</label><textarea id="' + id + '" rows="4"></textarea>' + moTa;
        var t2 = d.querySelector('textarea'); t2.value = v == null ? '' : String(v);
        t2.oninput = function () { dat(k, t2.value); };
      } else if (f.type === 'string' || f.type === 'number' || f.type === 'date') {
        d.innerHTML = '<label for="' + id + '">' + nhanHtml + '</label><input type="text" id="' + id + '">' + moTa;
        var i2 = d.querySelector('input'); i2.value = v == null ? '' : String(v);
        i2.oninput = function () { dat(k, i2.value); };
      } else return null;
      return d;
    }

    function veBang() {
      tieuDe.textContent = (tuyChon.moi ? '➕ Thêm: ' : '✏ ') + (bst.label || tuyChon.bst).replace(/^\S+\s/, '') + (tuyChon.moi ? '' : ' – ' + String(giaTri('title') || '').replace(/\s*\|\s*/g, ' '));
      than.innerHTML = '';
      if (tuyChon.moi) than.appendChild(el('p', { class: 'sua-mo', style: 'margin:0 0 1rem;color:#777;font-size:12px' }, 'Điền tên rồi bấm <b>Đăng lên web</b>. Mục mới sẽ nằm cuối danh sách, bạn kéo lên vị trí muốn sau.'));
      truong.forEach(function (f) {
        if (f.name === 'body') {
          var d = el('div', { class: 'sua-truong', 'data-k': 'body' }, '<label for="sua-body">' + esc(f.label || 'Nội dung thêm') + '</label><textarea id="sua-body" rows="6"></textarea><p class="sua-mo">Viết kiểu Markdown: xuống dòng 2 lần để tách đoạn, **chữ** để in đậm.</p>');
          var ta = d.querySelector('textarea'); ta.value = thanSua !== null ? thanSua : ban.than;
          ta.oninput = function () { thanSua = ta.value === ban.than ? null : ta.value; ghiNhan(); };
          than.appendChild(d); return;
        }
        var d2 = veTruong(f); if (d2) than.appendChild(d2);
      });
      if (!tuyChon.moi) than.appendChild(el('p', { class: 'sua-mo', style: 'font-size:12px;color:#999' }, 'File: ' + esc(duong) + ' · <a href="https://app.pagescms.org/github/' + REPO + '/' + NHANH + '" target="_blank" rel="noopener">mở Pages CMS</a>'));
    }

    var nap = tuyChon.moi ? Promise.resolve(null) : docFile(duong);
    return nap.then(function (f) {
      if (f) ban = tachFile(f.text);
      else { ban = { fm: tuyChon.duLieu || {}, than: '' }; }
      // khôi phục phần đang sửa dở (nếu có) khi mở lại cùng mục
      var dangDo = moBang.nho && moBang.nho[duong]; if (dangDo) { sua = dangDo.sua; thanSua = dangDo.than; }
      moBang.nho = moBang.nho || {};
      moBang.nho[duong] = { get sua() { return sua; }, get than() { return thanSua; } };
      veBang(); if (tuyChon.moi || dangDo) ghiNhan();
      return api;
    }).catch(function (e) { than.innerHTML = '<p>Không tải được: ' + esc(e.message) + '</p>'; return api; });
  }
  khiHoanTac.push(function () { moBang.nho = {}; if (bangHienTai) bangHienTai.dong(); });
  khiDaDang.push(function () { moBang.nho = {}; if (bangHienTai) bangHienTai.dong(); });

  /* ---------- khởi động ---------- */
  var cauHinh = null; TRANG.forEach(function (t) { if (t.khop.test(location.pathname)) cauHinh = t; });
  var nguon = (document.querySelector('meta[name="tf-nguon"]') || {}).content || '';

  Promise.all([napScript(CDN.yaml), napScript(CDN.sortable)]).then(napCauHinhCms).then(function () {
    if (cauHinh) return trangDanhSach();
    var bst = nguon && boSuuTapTuDuong(nguon);
    if (bst) return trangChiTiet(bst);
    trangThai('Trang này chưa sửa được. Vào trang Sản phẩm, Đối tác hoặc trang chi tiết của từng món.');
  }).catch(function (err) { trangThai('Không tải được dữ liệu: ' + err.message); });

  /* ---------- trang chi tiết: mở bảng sửa + xem trước ---------- */
  function trangChiTiet(bst) {
    trangThai('Sửa ở bảng bên phải · bấm Đăng khi xong');
    var h1 = document.querySelector('.tf-pd__info h1'), h1Goc = h1 ? h1.innerHTML : '';
    var anhChinh = document.querySelector('[data-gallery-main]'), anhGoc = anhChinh ? anhChinh.getAttribute('src') : '';
    var nut = el('button', { type: 'button', class: 'sua-sua-trang', style: 'font:600 13px Montserrat,system-ui;border:0;border-radius:999px;padding:.6rem 1rem;background:#f26522;color:#fff;box-shadow:0 6px 20px rgba(0,0,0,.2);cursor:pointer' }, '✏ Sửa trang này');
    function mo() {
      moBang({ duong: nguon, bst: bst, khiDoi: function (g) {
        var ten = String(g('title') || '').replace(/\s*\|\s*/g, ' ');
        if (h1) {
          if (bst.indexOf('kh_') === 0) {
            var tdb = g('tieu_de_bai'), sp = g('san_pham');
            h1.textContent = bst === 'kh_qua_tang' ? ((tdb ? tdb + ' - ' : (sp && sp.length ? [].concat(sp).join(' + ') + ' - ' : '')) + ten) : (tdb || ten);
          } else h1.textContent = ten;
        }
        var tv = g('thu_vien'); var a0 = Array.isArray(tv) ? tv[0] : tv;
        if (anhChinh && a0) anhChinh.src = urlAnh(a0);
      } });
    }
    nut.onclick = mo; document.body.appendChild(nut); mo();
    khiHoanTac.push(function () { if (h1) h1.innerHTML = h1Goc; if (anhChinh) anhChinh.src = anhGoc; });
  }

  /* ---------- trang danh sách: kéo thả + ẩn/hiện + sửa + thêm ---------- */
  function trangDanhSach() {
    var luoiGoc = document.querySelector(cauHinh.luoi);
    if (!luoiGoc) { trangThai('Không tìm thấy danh sách trên trang này.'); return; }
    var goc = null, hienTai = null, vung = null;
    var theTheoSlug = {};
    document.querySelectorAll(cauHinh.the).forEach(function (a) { var s = slugTuUrl(a.getAttribute('href')); if (s && !theTheoSlug[s]) theTheoSlug[s] = a; });
    var chuoi = JSON.stringify;
    var moiThem = {}; // nhóm -> [duong] mục mới chưa đăng

    function ghiThuTu() {
      var co = chuoi(goc) !== chuoi(hienTai);
      if (!co) return datThayDoi(cauHinh.file, null);
      var st = sao(hienTai), thuTuKhoa = cauHinh.nhom.map(function (n) { return n[0]; });
      datThayDoi(cauHinh.file, {
        duong: cauHinh.file, nhan: 'sắp xếp/ẩn hiện',
        ap: function (cu) {
          var moiNhat = docSapXep(cu || ''), kq = {};
          Object.keys(moiNhat).concat(thuTuKhoa).forEach(function (k) {
            if (kq[k]) return;
            var co2 = {}; (moiNhat[k] || []).forEach(function (m) { co2[m.muc] = m; });
            var ds = (st[k] || []).filter(function (m) { return co2[m.muc]; }).map(function (m) { return { muc: m.muc, an: m.an }; });
            var da = {}; ds.forEach(function (m) { da[m.muc] = 1; });
            (moiNhat[k] || []).forEach(function (m) { if (!da[m.muc]) ds.push(m); });
            kq[k] = ds;
          });
          return ghiSapXep(kq, thuTuKhoa.concat(Object.keys(kq).filter(function (k) { return thuTuKhoa.indexOf(k) < 0; })));
        }
      });
    }

    function batDau() {
      return docFile(cauHinh.file).then(function (f) {
        goc = docSapXep(f.text); hienTai = sao(goc); moiThem = {};
        return dungGiaoDien();
      }).then(function () { trangThai('Kéo để đổi thứ tự · 👁 ẩn · ✏ sửa · + thêm'); });
    }
    khiHoanTac.push(function () { if (vung) vung.remove(); batDau(); });
    khiDaDang.push(function () { setTimeout(function () { if (vung) vung.remove(); batDau(); }, 300); });
    batDau().catch(function (err) { trangThai('Không tải được dữ liệu: ' + err.message); });

    function dungGiaoDien() {
      var nhomCo = cauHinh.nhom.filter(function (n) { return (hienTai[n[0]] || []).some(function (m) { return theTheoSlug[slugTuFile(m.muc)]; }); });
      if (!nhomCo.length) nhomCo = cauHinh.nhom;
      var canDoc = [];
      nhomCo.forEach(function (n) { (hienTai[n[0]] || []).forEach(function (m) { if (!theTheoSlug[slugTuFile(m.muc)]) canDoc.push(m.muc); }); });
      var duLieuPhu = {};
      return Promise.all(canDoc.map(function (p) { return docFile(p).then(function (f) { duLieuPhu[p] = frontmatter(f.text); }).catch(function () { duLieuPhu[p] = {}; }); })).then(function () {
        if (vung) vung.remove();
        luoiGoc.style.display = 'none';
        document.querySelectorAll(cauHinh.loc).forEach(function (x) { x.style.display = 'none'; });
        vung = el('div', { class: 'sua-vung' });
        luoiGoc.parentNode.insertBefore(vung, luoiGoc.nextSibling);
        nhomCo.forEach(function (n) {
          var k = n[0], ds = hienTai[k] || [];
          var tieuDe = el('h2', { class: 'sua-nhom' }, esc(n[1]) + ' <small>' + ds.length + ' mục</small><button type="button">+ Thêm ' + (cauHinh.goc === '/khach-hang/' ? 'đối tác' : 'sản phẩm') + '</button>');
          var luoi = el('div', { class: luoiGoc.className, 'data-nhom': k });
          ds.forEach(function (m) { luoi.appendChild(taoO(k, n[2], m, duLieuPhu[m.muc])); });
          tieuDe.querySelector('button').onclick = function () { themMoi(k, n[2], luoi); };
          vung.appendChild(tieuDe); vung.appendChild(luoi);
          window.Sortable.create(luoi, {
            animation: 160, handle: matchMedia('(pointer:coarse)').matches ? '.sua-keo' : null, ghostClass: 'sua-bong', chosenClass: 'sua-chon', filter: '.sua-nut', preventOnFilter: false,
            onEnd: function () {
              var thuTu = Array.prototype.map.call(luoi.children, function (o) { return o.getAttribute('data-muc'); });
              var theoMuc = {}; hienTai[k].forEach(function (m) { theoMuc[m.muc] = m; });
              hienTai[k] = thuTu.map(function (f) { return theoMuc[f]; }).filter(Boolean);
              ghiThuTu();
            }
          });
        });
      });
    }

    function veThe(the, k, fm, ghiChu) {
      var anh = (fm.thu_vien && [].concat(fm.thu_vien)[0]) || fm.anh || fm.anh_bia || fm.logo || '/assets/img/ph.svg';
      var ten = String(fm.title || 'Chưa đặt tên').replace(/\s*\|\s*/g, ' ');
      if (cauHinh.goc === '/khach-hang/' && k === 'qua_tang') ten = (fm.tieu_de_bai || ([].concat(fm.san_pham || []).join(' + '))) ? (fm.tieu_de_bai || [].concat(fm.san_pham).join(' + ')) + ' - ' + ten : ten;
      else if (cauHinh.goc === '/khach-hang/' && fm.tieu_de_bai) ten = fm.tieu_de_bai;
      the.innerHTML = '<span class="tf-story__img"><img src="' + esc(urlAnh(anh)) + '" alt="" loading="lazy" width="800" height="600"></span><span class="tf-story__body"><strong>' + esc(ten) + '</strong><em>' + esc(ghiChu || 'Xem chi tiết →') + '</em></span>';
    }

    function taoO(k, bst, m, fm) {
      var o = el('div', { class: 'sua-o' + (m.an ? ' sua-an' : ''), 'data-muc': m.muc });
      var the = theTheoSlug[slugTuFile(m.muc)], url = cauHinh.goc + slugTuFile(m.muc) + '/';
      if (the) { the = the.cloneNode(true); the.hidden = false; the.classList.remove('reveal'); the.classList.add('is-in'); }
      else {
        the = el('a', { class: 'tf-story' + (cauHinh.goc === '/san-pham/' ? ' tf-pcard' : '') + ' is-in', href: url });
        veThe(the, k, fm || {}, m.an ? 'Đang ẩn khỏi web' : 'Chưa có trên web (đang cập nhật)');
      }
      o.appendChild(the);
      o.appendChild(el('span', { class: 'sua-keo', 'aria-hidden': 'true' }, '⋮⋮'));
      var nut = el('div', { class: 'sua-nut' });
      var nutSua = el('button', { type: 'button', title: 'Sửa chữ, ảnh, thông tin' }, '✏ Sửa');
      var nutAn = el('button', { type: 'button', class: 'sua-an-nut', 'aria-pressed': m.an ? 'true' : 'false' }, m.an ? '🙈 Đang ẩn' : '👁 Ẩn');
      var nutMo = el('a', { href: url, target: '_blank', rel: 'noopener', title: 'Mở trang trong tab mới' }, '↗');
      nut.appendChild(nutSua); nut.appendChild(nutAn); nut.appendChild(nutMo); o.appendChild(nut);
      var nhan = el('span', { class: 'sua-nhan' }, 'Đang ẩn khỏi web'); nhan.hidden = !m.an; o.appendChild(nhan);
      nutAn.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        var muc = (hienTai[k] || []).filter(function (x) { return x.muc === m.muc; })[0]; if (!muc) return;
        muc.an = !muc.an;
        o.classList.toggle('sua-an', muc.an); nutAn.textContent = muc.an ? '🙈 Đang ẩn' : '👁 Ẩn'; nutAn.setAttribute('aria-pressed', muc.an); nhan.hidden = !muc.an;
        ghiThuTu();
      });
      nutSua.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        moBang({ duong: m.muc, bst: bst, boAn: true, khiDoi: function (g, khoa) {
          o.classList.toggle('sua-da-sua', !!choDang[m.muc]);
          if (!khoa.length) return;
          var fm2 = {}; ['title', 'tieu_de_bai', 'san_pham', 'thu_vien', 'anh', 'logo'].forEach(function (x) { fm2[x] = g(x); });
          veThe(the, k, fm2, 'Đã sửa, chưa đăng');
        } });
      });
      return o;
    }

    function themMoi(k, bst, luoi) {
      var c = cauHinhCms[bst];
      var hop = el('div', { class: 'sua-hop' });
      hop.innerHTML = '<div role="dialog" aria-modal="true" aria-label="Thêm mới"><h3>➕ Thêm ' + esc((c.label || '').replace(/^\S+\s/, '')) + '</h3>' +
        '<label style="font-weight:700;font-size:13px">' + esc((c.fields.filter(function (f) { return f.name === 'title'; })[0] || {}).label || 'Tên') + '</label><input type="text" autocomplete="off">' +
        '<p class="sua-mo" style="font-size:12px;color:#777;margin:.2rem 0 0">Địa chỉ trang sẽ là: <b data-url></b></p>' +
        '<div class="sua-hang"><button type="button" data-huy>Huỷ</button><button type="button" class="sua-chinh" data-ok>Tiếp tục</button></div></div>';
      document.body.appendChild(hop);
      var o = hop.querySelector('input'), u = hop.querySelector('[data-url]');
      var slug = '';
      function tinh() {
        var goc2 = taoSlug(o.value), dsCo = (hienTai[k] || []).map(function (m) { return slugTuFile(m.muc); }).concat(Object.keys(theTheoSlug)).concat((moiThem[k] || []).map(slugTuFile));
        slug = goc2; var i = 2; while (dsCo.indexOf(slug) >= 0) { slug = goc2 + '-' + i; i++; }
        u.textContent = cauHinh.goc + slug + '/';
      }
      o.oninput = tinh; tinh(); o.focus();
      function dong() { hop.remove(); }
      hop.addEventListener('keydown', function (e) { if (e.key === 'Escape') dong(); if (e.key === 'Enter') hop.querySelector('[data-ok]').click(); });
      hop.addEventListener('click', function (e) {
        if (e.target === hop || e.target.hasAttribute('data-huy')) dong();
        if (e.target.hasAttribute('data-ok')) {
          if (!o.value.trim()) { o.focus(); return; }
          var duong = c.path.replace(/\/$/, '') + '/' + slug + '.md', ten = o.value.trim();
          dong();
          // thẻ tạm ở cuối nhóm
          var m = { muc: duong, an: false };
          (moiThem[k] = moiThem[k] || []).push(duong);
          var the = el('div', { class: 'sua-o sua-da-sua', 'data-muc': duong });
          var a = el('a', { class: 'tf-story' + (cauHinh.goc === '/san-pham/' ? ' tf-pcard' : '') + ' is-in', href: '#' });
          veThe(a, k, { title: ten }, 'Mục mới, chưa đăng'); the.appendChild(a);
          var nut = el('div', { class: 'sua-nut' }), nutSua = el('button', { type: 'button' }, '✏ Sửa'), nutBo = el('button', { type: 'button' }, '✕ Bỏ');
          nut.appendChild(nutSua); nut.appendChild(nutBo); the.appendChild(nut);
          luoi.appendChild(the); the.scrollIntoView({ behavior: 'smooth', block: 'center' });
          var duLieu = { title: ten };
          var moBangMoi = function () {
            moBang({ duong: duong, bst: bst, moi: true, boAn: true, duLieu: duLieu, khiDoi: function (g) {
              var fm2 = {}; ['title', 'tieu_de_bai', 'san_pham', 'thu_vien', 'anh', 'logo'].forEach(function (x) { fm2[x] = g(x); });
              veThe(a, k, fm2, 'Mục mới, chưa đăng');
            } });
          };
          nutSua.onclick = function (e) { e.stopPropagation(); moBangMoi(); };
          nutBo.onclick = function (e) { e.stopPropagation(); datThayDoi(duong, null); if (moBang.nho) delete moBang.nho[duong]; if (bangHienTai) bangHienTai.dong(); the.remove(); moiThem[k] = (moiThem[k] || []).filter(function (x) { return x !== duong; }); };
          moBangMoi();
        }
      });
    }
  }

  /* ---------- đọc / ghi file sắp xếp (cùng định dạng với .github/scripts/dong_bo_sap_xep.py) ---------- */
  function docSapXep(text) {
    var d = {}; try { d = Y().load(text, { schema: Y().CORE_SCHEMA }) || {}; } catch (e) {}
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
})();
