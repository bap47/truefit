/* Khung «Xem trước» trong /admin (Sveltia CMS): hiện sản phẩm và dự án giống trang thật trên web.
   Lấy luôn các khối chung (ưu đãi, freeship, nút liên hệ, quy trình đặt hàng, dự án đã làm…) từ trang đang chạy,
   còn phần đang soạn (tên, ảnh, mô tả, đặt từ, điểm nổi bật…) thì hiện theo nội dung vừa gõ. Không ảnh hưởng tới web. */
(function () {
  if (!window.CMS || !window.h || !window.createClass) return;
  var h = window.h, CMS = window.CMS;
  var GOC = location.origin.indexOf('truefituniform') > -1 ? location.origin : 'https://truefituniform.shop';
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
    h('link', { key: 'c', rel: 'stylesheet', href: GOC + '/assets/css/main.css' }),
    h('style', { key: 's' }, 'body{background:#fff} .xt-tab{font:inherit;font-size:var(--fs-md);font-weight:700;text-transform:uppercase;background:none;border:0;padding:.25rem 0 .85rem;border-bottom:2px solid transparent;margin-bottom:-1px;color:var(--ink-soft);cursor:pointer} .xt-tab.on{color:var(--ink);border-bottom-color:var(--orange)} .xt-mo{color:#999;font-style:italic;margin:0}')
  ];
  function nutTab(ten, on, bam) { return h('button', { key: ten, type: 'button', className: 'xt-tab' + (on ? ' on' : ''), onClick: bam }, ten); }
  function anhChinh(props, list, title) {
    return h('div', { className: 'tf-pd__media' },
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
      componentDidMount: function () { var s = laySlug(this.props.entry); napTrang(this, s ? '/san-pham/' + s + '/' : '', MAU[ten], '.tf-buy__uudai'); },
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
        return h('div', null, css,
          h('section', { className: 'tf-section tf-pd tf-pd--sp' },
            h('div', { className: 'wrap tf-pd__top' },
              anhChinh(p, thuVien, title),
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
                  coMoTa ? nutTab('Mô tả sản phẩm', tab === 'mo-ta', function () { self.setState({ tab: 'mo-ta' }); }) : null,
                  nutTab('Quy trình đặt hàng', tab === 'dat-hang', function () { self.setState({ tab: 'dat-hang' }); })),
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
        );
      }
    });
  }

  /* ---------- Dự án / đối tác ---------- */
  function lamDuAn(ten) {
    var quaTang = ten === 'kh_qua_tang';
    return window.createClass({
      getInitialState: function () { return { tab: '', doc: null }; },
      componentDidMount: function () { var s = laySlug(this.props.entry); napTrang(this, s ? '/khach-hang/' + s + '/' : '', MAU[ten], '.tf-pd__steps'); },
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
        return h('div', null, css,
          h('section', { className: 'tf-section tf-pd tf-pd--kh' },
            h('div', { className: 'wrap tf-pd__top' },
              anhChinh(p, thuVien, title),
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
                  bai ? nutTab('Mô tả dự án', tab === 'mo-ta', function () { self.setState({ tab: 'mo-ta' }); }) : null,
                  nutTab('Quy trình đặt hàng', tab === 'dat-hang', function () { self.setState({ tab: 'dat-hang' }); })),
                tab === 'mo-ta' ? h('section', { className: 'tf-tabs__panel' }, h('div', { className: 'tf-prose' }, p.widgetFor('body')))
                  : h('section', { className: 'tf-tabs__panel' }, html(q(doc, '.tf-pd__steps')), html(q(doc, '.tf-pd__body .tf-pd__more')))
              )
            )
          ),
          rieng ? html(q(doc, '#doi-tac-khac')) : null
        );
      }
    });
  }

  ['sp_dong_phuc', 'sp_qua_tang'].forEach(function (n) { CMS.registerPreviewTemplate(n, lamSanPham(n)); });
  ['kh_dong_phuc', 'kh_qua_tang'].forEach(function (n) { CMS.registerPreviewTemplate(n, lamDuAn(n)); });
  if (CMS.registerPreviewStyle) { try { CMS.registerPreviewStyle(GOC + '/assets/css/main.css'); } catch (e) {} }
})();
