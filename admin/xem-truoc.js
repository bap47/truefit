/* Khung «Xem trước» trong /admin (Sveltia CMS): hiện sản phẩm và dự án giống trang thật trên web.
   Lấy luôn các khối chung (ưu đãi, freeship, nút liên hệ, quy trình đặt hàng, dự án đã làm…) từ trang đang chạy,
   còn phần đang soạn (tên, ảnh, mô tả, đặt từ, điểm nổi bật…) thì hiện theo nội dung vừa gõ. Không ảnh hưởng tới web. */
(function () {
  if (!window.CMS || !window.h || !window.createClass) return;
  var h = window.h, CMS = window.CMS;
  var GOC = location.origin.indexOf('truefituniform') > -1 ? location.origin : 'https://truefituniform.shop';
  var VER = Date.now();
  var MAU = { sp_dong_phuc: '/san-pham/ao-polo/', sp_qua_tang: '/san-pham/notebook/', kh_dong_phuc: '/khach-hang/cao-phat/', kh_qua_tang: '/khach-hang/pgi/' };
  var kho = {};

  function taiTrang(duong, xong) {
    if (kho[duong]) { xong(kho[duong]); return; }
    fetch(GOC + duong, { credentials: 'omit' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) {
      if (!t) return;
      kho[duong] = new DOMParser().parseFromString(t, 'text/html');
      xong(kho[duong]);
    }).catch(function () {});
  }
  function lay(entry, k) {
    try {
      var v = entry.getIn ? entry.getIn(['data', k]) : (entry.data || {})[k];
      if (v && v.toJS) v = v.toJS();
      return v;
    } catch (e) { return; }
  }
  function laySlug(entry) {
    try { return (entry.get ? entry.get('slug') : entry.slug) || ''; } catch (e) { return ''; }
  }
  function ds(v) { return (Array.isArray(v) ? v : v ? [v] : []).map(function (x) { return x && typeof x === 'object' ? (x.muc || x.src || '') : x; }).filter(Boolean); }
  function anh(props, p) {
    if (!p) return '';
    try { var a = props.getAsset && props.getAsset(p); var s = a ? String(a.url || a.toString()) : ''; if (s && s !== '[object Object]') return s; } catch (e) {}
    return /^(https?:|blob:|data:)/.test(p) ? p : GOC + encodeURI(p);
  }
  function chu(v) { return String(v || '').trim(); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function html(s) { return s ? h('div', { dangerouslySetInnerHTML: { __html: s } }) : null; }
  function tuyetDoi(el) {
    if (!el) return '';
    el.querySelectorAll('[src]').forEach(function (n) { var v = n.getAttribute('src'); if (v && v.charAt(0) === '/') n.setAttribute('src', GOC + v); });
    el.querySelectorAll('[href]').forEach(function (n) { var v = n.getAttribute('href'); if (v && v.charAt(0) === '/') n.setAttribute('href', GOC + v); });
    [el].concat([].slice.call(el.querySelectorAll('.reveal,.rise'))).forEach(function (n) { n.classList.remove('reveal'); n.classList.remove('rise'); });
    return el.outerHTML;
  }
  function q(doc, s) { var n = doc && doc.querySelector(s); return n ? tuyetDoi(n.cloneNode(true)) : ''; }
  var css = [
    h('link', { key: 'f', rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Montserrat:ital,wght@0,400;0,500;0,600;0,700;0,800;1,500&display=swap' }),
    h('link', { key: 'c', rel: 'stylesheet', href: GOC + '/assets/css/main.css?v=' + VER }),
    h('style', { key: 's' }, 'body{background:#fff} .xt-tab{font:inherit;font-size:var(--fs-md);font-weight:700;text-transform:uppercase;background:none;border:0;padding:.25rem 0 .85rem;border-bottom:2px solid transparent;margin-bottom:-1px;color:var(--ink-soft);cursor:pointer} .xt-tab.on{color:var(--ink);border-bottom-color:var(--orange)} .xt-mo{color:#999;font-style:italic;margin:0}')
  ];
  function nutTab(ten, on, bam, ma) { return h('button', { key: ten, type: 'button', 'data-tab': ma || '', className: 'xt-tab' + (on ? ' on' : ''), onClick: bam }, ten); }

  /* Khung xem: «Máy tính» vẽ trang rộng 1280px rồi thu nhỏ cho vừa ô xem trước (giống hệt web trên máy tính),
     «Điện thoại» hiện khổ 390px. Có cả đầu trang (menu) và chân trang như web thật. */
  var CSS_TRONG = 'body{margin:0;background:#fff}.reveal,.rise{opacity:1!important;transform:none!important}.tf-top{position:relative!important}' +
    '.xt-tab{font:inherit;font-size:var(--fs-md);font-weight:700;text-transform:uppercase;background:none;border:0;padding:.25rem 0 .85rem;border-bottom:2px solid transparent;margin-bottom:-1px;color:var(--ink-soft);cursor:pointer}.xt-tab.on{color:var(--ink);border-bottom-color:var(--orange)}.xt-mo{color:#999;font-style:italic;margin:0}';
  var CSS_THANH = '.xt-thanh{position:sticky;top:0;z-index:5;display:flex;gap:6px;justify-content:center;padding:8px;background:#f4f5f7;border-bottom:1px solid #e3e5e8;font-family:"Be Vietnam Pro",system-ui,sans-serif}' +
    '.xt-thanh button{font:inherit;font-size:13px;border:1px solid #d5d8dd;background:#fff;border-radius:999px;padding:5px 14px;cursor:pointer;color:#333}.xt-thanh button.on{background:#ef7d22;border-color:#ef7d22;color:#fff}' +
    '.xt-vo{position:relative;overflow:hidden;margin:0 auto;background:#fff}.xt-vo iframe{border:0;display:block;transform-origin:0 0;position:absolute;top:0;left:0}';
  function khung(self, noiDung) {
    var che = self.state.che || 'pc';
    return h('div', null,
      h('style', { key: 'xt' }, CSS_THANH),
      h('div', { className: 'xt-thanh' },
        h('button', { type: 'button', className: che === 'pc' ? 'on' : '', onClick: function () { self.setState({ che: 'pc' }); } }, '🖥 Máy tính'),
        h('button', { type: 'button', className: che === 'dt' ? 'on' : '', onClick: function () { self.setState({ che: 'dt' }); } }, '📱 Điện thoại')),
      h('div', { ref: function (n) { self._nguon = n; }, style: { display: 'none' } }, noiDung),
      h('div', { ref: function (n) { self._vo = n; }, className: 'xt-vo' }));
  }
  function veKhung(self) {
    var vo = self._vo, nguon = self._nguon; if (!vo || !nguon) return;
    var che = self.state.che || 'pc', rong = che === 'pc' ? 1280 : 390;
    var fr = vo.querySelector('iframe');
    if (!fr) {
      fr = document.createElement('iframe'); vo.appendChild(fr);
      var d0 = fr.contentDocument; d0.open();
      d0.write('<!doctype html><html lang="vi"><head><meta charset="utf-8"><base href="' + GOC + '/">' +
        '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Montserrat:ital,wght@0,400;0,500;0,600;0,700;0,800;1,500&display=swap">' +
        '<link rel="stylesheet" href="' + GOC + '/assets/css/main.css?v=' + VER + '"><style>' + CSS_TRONG + '</style></head><body></body></html>');
      d0.close();
      var W = fr.contentWindow;
      if (W.ResizeObserver) new W.ResizeObserver(function () { doCo(self); }).observe(fr.contentDocument.body);
      fr.contentDocument.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('[data-tab]');
        if (b && b.getAttribute('data-tab')) { e.preventDefault(); self.setState({ tab: b.getAttribute('data-tab') }); return; }
        var a = e.target.closest && e.target.closest('a'); if (a) e.preventDefault();
      }, true);
      window.addEventListener('resize', function () { doCo(self); });
    }
    fr.style.width = rong + 'px';
    fr.contentDocument.body.innerHTML = nguon.innerHTML;
    [].forEach.call(fr.contentDocument.images, function (im) { if (!im.complete) im.addEventListener('load', function () { doCo(self); }); });
    doCo(self);
  }
  function doCo(self) {
    var vo = self._vo; if (!vo) return; var fr = vo.querySelector('iframe'); if (!fr || !fr.contentDocument) return;
    var che = self.state.che || 'pc', rong = che === 'pc' ? 1280 : 390;
    var chua = (vo.parentNode && vo.parentNode.clientWidth) || rong;
    var tl = Math.min(1, chua / rong);
    // Đo chiều cao thật của nội dung (body), không dùng scrollHeight của trang vì nó không bao giờ nhỏ lại -> dư mảng trắng cuối trang.
    var b = fr.contentDocument.body;
    var cao = (b && Math.ceil(b.getBoundingClientRect().height)) || 800;
    fr.style.height = cao + 'px'; fr.style.transform = 'scale(' + tl + ')';
    vo.style.width = Math.round(rong * tl) + 'px'; vo.style.height = Math.ceil(cao * tl) + 'px';
  }
  function dauTrang(doc) { return html(q(doc, '.tf-top')); }
  function chanTrang(doc) { return html(q(doc, 'footer.tf-footer')); }
  function anhChinh(props, list, title, tile) {
    return h('div', { className: 'tf-pd__media', 'data-tile': tile === '1-1' ? '1-1' : '4-3' },
      h('div', { className: 'tf-pd__main' }, list[0] ? h('img', { src: anh(props, list[0]), alt: title }) : h('span', { className: 'tf-pd__empty' })),
      list.length > 1 ? h('div', { className: 'tf-pd__thumbs' }, list.map(function (a, i) {
        return h('button', { key: i, type: 'button', className: i ? '' : 'is-on' }, h('img', { src: anh(props, a), alt: '' }));
      })) : null);
  }
  function khoiUuDai(doc, datTu, uuDai) {
    var box = doc && doc.querySelector('.tf-buy__uudai');
    if (!box) return '';
    box = box.cloneNode(true);
    var ul = box.querySelector('ul'), lis = [].slice.call(ul.children);
    if (!lis.length) return tuyetDoi(box);
    var mauLi = lis[lis.length - 1];
    var liDat = lis.filter(function (l) { return /tối thiểu/.test(l.textContent); })[0];
    if (uuDai.length) {
      lis.forEach(function (l) { if (l !== liDat) l.remove(); });
      uuDai.forEach(function (u) { var c = mauLi.cloneNode(true); c.querySelector('span:last-child').textContent = u; ul.appendChild(c); });
    }
    if (liDat) {
      if (datTu) liDat.querySelector('strong').textContent = datTu; else liDat.remove();
    } else if (datTu) {
      var c = mauLi.cloneNode(true); c.querySelector('span:last-child').innerHTML = 'Nhận đơn số lượng tối thiểu từ <strong>' + esc(datTu) + '</strong>'; ul.insertBefore(c, ul.firstChild);
    }
    return tuyetDoi(box);
  }
  function napTrang(self, duongRieng, duongMau, can) {
    var nap = function (d) { if (!self._roi) self.setState({ doc: d }); };
    var mau = function () { taiTrang(duongMau, nap); };
    if (duongRieng) taiTrang(duongRieng, function (d) { if (d.querySelector(can)) nap(d); else mau(); });
    else mau();
    setTimeout(function () { if (!self._roi && !self.state.doc) mau(); }, 2500);
  }

  /* ---------- Sản phẩm ---------- */
  function lamSanPham(ten) {
    return window.createClass({
      getInitialState: function () { return { tab: '', doc: null }; },
      componentDidMount: function () { var s = laySlug(this.props.entry); napTrang(this, s ? '/san-pham/' + s + '/' : '', MAU[ten], '.tf-buy__uudai'); veKhung(this); },
      componentDidUpdate: function () { veKhung(this); },
      componentWillUnmount: function () { this._roi = true; },
      render: function () {
        var self = this, p = this.props, e = p.entry, doc = this.state.doc;
        var title = chu(lay(e, 'title')), moTa = chu(lay(e, 'mo_ta')), datTu = chu(lay(e, 'dat_tu')), giaTu = chu(lay(e, 'gia_tu'));
        var thuVien = ds(lay(e, 'thu_vien')), uuDai = ds(lay(e, 'uu_dai'));
        var diem = (lay(e, 'diem_noi_bat') || []).filter(function (d) { return d && (chu(d.tieu_de) || chu(d.noi_dung)); });
        var phuHop = chu(lay(e, 'danh_cho')), bai = chu(lay(e, 'mo_ta_chi_tiet'));
        var coMoTa = !!(diem.length || phuHop || bai);
        var tab = coMoTa ? (this.state.tab || 'mo-ta') : 'dat-hang';
        var rieng = doc && laySlug(e) && doc.querySelector('#du-an');
        var cungLoai = doc ? [].slice.call(doc.querySelectorAll('section.tf-section--cream')).filter(function (s) { return /cùng/i.test(s.textContent.slice(0, 120)); })[0] : null;
        return khung(this, h('div', null, dauTrang(doc), h('main', null,
          h('section', { className: 'tf-section tf-pd tf-pd--sp' },
            h('div', { className: 'wrap tf-pd__top' },
              anhChinh(p, thuVien, title, chu(lay(e, 'ti_le'))),
              h('div', { className: 'tf-pd__info' },
                h('a', { className: 'tf-eyebrow' }, ten === 'sp_qua_tang' ? 'Quà tặng' : 'Đồng phục'),
                h('h1', null, title || 'Tên sản phẩm'),
                moTa ? h('p', { className: 'tf-pd__lead' }, moTa) : null,
                giaTu ? h('p', { className: 'tf-buy__gia' }, 'Giá từ: ', h('strong', null, giaTu)) : null,
                html(q(doc, '.tf-buy__size')), html(khoiUuDai(doc, datTu, uuDai)), html(q(doc, '.tf-buy__ship')), html(q(doc, '.tf-buy__cta')),
                doc ? null : h('p', { className: 'xt-mo' }, 'Đang tải phần ưu đãi, freeship, nút liên hệ từ web…')
              )
            ),
            h('div', { className: 'wrap tf-pd__body' },
              h('div', { className: 'tf-tabs' },
                h('div', { className: 'tf-tabs__nav' },
                  coMoTa ? nutTab('Mô tả sản phẩm', tab === 'mo-ta', function () { self.setState({ tab: 'mo-ta' }); }, 'mo-ta') : null,
                  nutTab('Quy trình đặt hàng', tab === 'dat-hang', function () { self.setState({ tab: 'dat-hang' }); }, 'dat-hang')),
                tab === 'mo-ta' ? h('section', { className: 'tf-tabs__panel' },
                  diem.length ? h('div', { className: 'tf-feat' }, diem.map(function (d, i) {
                    return h('div', { className: 'tf-feat__item', key: i }, h('span', { className: 'tf-feat__so' }, (i < 9 ? '0' : '') + (i + 1)), h('h3', null, chu(d.tieu_de)), chu(d.noi_dung) ? h('p', null, chu(d.noi_dung)) : null);
                  })) : null,
                  phuHop ? h('div', { className: 'tf-feat__why' }, h('h3', null, 'Phù hợp với'), h('p', null, phuHop)) : null,
                  bai ? h('div', { className: 'tf-prose' }, p.widgetFor('mo_ta_chi_tiet')) : null
                ) : h('section', { className: 'tf-tabs__panel' }, html(q(doc, '.tf-pd__steps')), html(q(doc, '.tf-pd__body .tf-pd__more')))
              )
            )
          ),
          rieng ? html(q(doc, '#du-an')) : null,
          cungLoai ? html(tuyetDoi(cungLoai.cloneNode(true))) : null
        ), chanTrang(doc)));
      }
    });
  }

  /* ---------- Dự án / đối tác ---------- */
  function lamDuAn(ten) {
    var quaTang = ten === 'kh_qua_tang';
    return window.createClass({
      getInitialState: function () { return { tab: '', doc: null }; },
      componentDidMount: function () { var s = laySlug(this.props.entry); napTrang(this, s ? '/khach-hang/' + s + '/' : '', MAU[ten], '.tf-pd__steps'); veKhung(this); },
      componentDidUpdate: function () { veKhung(this); },
      componentWillUnmount: function () { this._roi = true; },
      render: function () {
        var self = this, p = this.props, e = p.entry, doc = this.state.doc;
        var title = chu(lay(e, 'title')).replace(/\s*\|\s*/g, ' '), tdb = chu(lay(e, 'tieu_de_bai'));
        var spTen = ds(lay(e, 'san_pham'));
        var h1 = quaTang ? ((tdb || spTen.join(' + ')) ? (tdb || spTen.join(' + ')) + ' - ' : '') + title : (tdb || title);
        var daMay = chu(lay(e, 'da_may')), tomTat = chu(lay(e, 'tom_tat')), bai = chu(lay(e, 'body'));
        var thuVien = ds(lay(e, 'thu_vien')), logo = chu(lay(e, 'logo'));
        var tab = bai ? (this.state.tab || 'mo-ta') : 'dat-hang';
        var rieng = doc && laySlug(e) && doc.querySelector('#doi-tac-khac');
        return khung(this, h('div', null, dauTrang(doc), h('main', null,
          h('section', { className: 'tf-section tf-pd tf-pd--kh' },
            h('div', { className: 'wrap tf-pd__top' },
              anhChinh(p, thuVien, title, chu(lay(e, 'ti_le'))),
              h('div', { className: 'tf-pd__info' },
                h('a', { className: 'tf-eyebrow' }, quaTang ? 'Đối tác quà tặng' : 'Đối tác đồng phục'),
                logo ? h('p', { className: 'tf-pd__logo' }, h('img', { src: anh(p, logo), alt: 'Logo ' + title })) : null,
                h('h1', null, h1 || 'Tên dự án'),
                tomTat ? h('p', { className: 'tf-pd__lead' }, tomTat) : null,
                html(q(doc, '.tf-pd__info .tf-btns')),
                h('div', { className: 'tf-pd__sec' }, h('h2', null, 'Thông tin dự án'),
                  h('dl', { className: 'tf-spec' },
                    h('div', null, h('dt', null, 'Khách hàng'), h('dd', null, title)),
                    h('div', null, h('dt', null, 'Hạng mục'), h('dd', null, quaTang ? 'Quà tặng' : 'Đồng phục')),
                    spTen.length ? h('div', null, h('dt', null, 'Sản phẩm'), h('dd', null, spTen.join(', '))) : null,
                    daMay ? h('div', null, h('dt', null, 'Số lượng'), h('dd', null, daMay)) : null))
              )
            ),
            h('div', { className: 'wrap tf-pd__body' },
              h('div', { className: 'tf-tabs' },
                h('div', { className: 'tf-tabs__nav' },
                  bai ? nutTab('Mô tả dự án', tab === 'mo-ta', function () { self.setState({ tab: 'mo-ta' }); }, 'mo-ta') : null,
                  nutTab('Quy trình đặt hàng', tab === 'dat-hang', function () { self.setState({ tab: 'dat-hang' }); }, 'dat-hang')),
                tab === 'mo-ta' ? h('section', { className: 'tf-tabs__panel' }, h('div', { className: 'tf-prose' }, p.widgetFor('body')))
                  : h('section', { className: 'tf-tabs__panel' }, html(q(doc, '.tf-pd__steps')), html(q(doc, '.tf-pd__body .tf-pd__more')))
              )
            )
          ),
          rieng ? html(q(doc, '#doi-tac-khac')) : null
        ), chanTrang(doc)));
      }
    });
  }

  ['sp_dong_phuc', 'sp_qua_tang'].forEach(function (n) { CMS.registerPreviewTemplate(n, lamSanPham(n)); });
  ['kh_dong_phuc', 'kh_qua_tang'].forEach(function (n) { CMS.registerPreviewTemplate(n, lamDuAn(n)); });
  if (CMS.registerPreviewStyle) { try { CMS.registerPreviewStyle(GOC + '/assets/css/main.css'); } catch (e) {} }
})();
