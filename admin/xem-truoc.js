/* Khung «Xem trước» trong /admin (Sveltia CMS): hiện sản phẩm và dự án gần giống trang thật trên web,
   dùng chính file CSS của web. Chỉ để xem khi soạn, không ảnh hưởng tới web. */
(function () {
  if (!window.CMS || !window.h || !window.createClass) return;
  var h = window.h, CMS = window.CMS;
  var GOC = 'https://truefituniform.shop';

  function lay(entry, k) {
    try {
      var v = entry.getIn ? entry.getIn(['data', k]) : (entry.data || {})[k];
      if (v && v.toJS) v = v.toJS();
      return v;
    } catch (e) { return; }
  }
  function ds(v) { return (Array.isArray(v) ? v : v ? [v] : []).map(function (x) { return x && typeof x === 'object' ? (x.muc || x.src || '') : x; }).filter(Boolean); }
  function anh(props, p) {
    if (!p) return '';
    try { var a = props.getAsset && props.getAsset(p); var s = a ? String(a.url || a.toString()) : ''; if (s && s !== '[object Object]') return s; } catch (e) {}
    return /^(https?:|blob:|data:)/.test(p) ? p : GOC + encodeURI(p);
  }
  function chu(v) { return String(v || '').trim(); }
  var css = [
    h('link', { key: 'f', rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Montserrat:ital,wght@0,400;0,500;0,600;0,700;0,800;1,500&display=swap' }),
    h('link', { key: 'c', rel: 'stylesheet', href: GOC + '/assets/css/main.css' }),
    h('style', { key: 's' }, 'body{background:#fff} .xt-note{background:#fff4ec;color:#a3470f;font:500 12px/1.5 Montserrat,sans-serif;padding:.5rem .9rem;border-radius:8px;margin:0 0 1rem} .xt-tab{font:inherit;font-weight:700;text-transform:uppercase;background:none;border:0;padding:.25rem 0 .85rem;border-bottom:2px solid transparent;margin-bottom:-1px;color:#888} .xt-tab.on{color:inherit;border-bottom-color:var(--orange)} .xt-mo{color:#999;font-style:italic}')
  ];

  function anhChinh(props, list, title) {
    return h('div', { className: 'tf-pd__media' }, h('div', { className: 'tf-pd__main' },
      list[0] ? h('img', { src: anh(props, list[0]), alt: title }) : h('span', { className: 'tf-pd__empty' })));
  }

  /* ---------- Sản phẩm ---------- */
  var SanPham = window.createClass({
    render: function () {
      var p = this.props, e = p.entry;
      var title = chu(lay(e, 'title')), moTa = chu(lay(e, 'mo_ta')), datTu = chu(lay(e, 'dat_tu'));
      var thuVien = ds(lay(e, 'thu_vien')), uuDai = ds(lay(e, 'uu_dai'));
      var diem = (lay(e, 'diem_noi_bat') || []).filter(function (d) { return d && (chu(d.tieu_de) || chu(d.noi_dung)); });
      var phuHop = chu(lay(e, 'danh_cho')), bai = chu(lay(e, 'mo_ta_chi_tiet'));
      var coMoTa = diem.length || phuHop || bai;
      var dong = [];
      if (datTu) dong.push(h('li', { key: 'd' }, h('span', { className: 'tf-buy__i' }, '✓'), h('span', null, 'Nhận đơn số lượng tối thiểu từ ', h('strong', null, datTu))));
      (uuDai.length ? uuDai : ['(ưu đãi chung của web)']).forEach(function (u, i) { dong.push(h('li', { key: 'u' + i }, h('span', { className: 'tf-buy__i' }, '✓'), h('span', null, u))); });

      return h('div', null, css,
        h('section', { className: 'tf-section tf-pd tf-pd--sp', style: { paddingTop: '1.5rem' } },
          h('div', { className: 'wrap' }, h('p', { className: 'xt-note' }, 'Xem trước gần giống trang thật. Khối «Quy trình đặt hàng», «Dự án đã làm» và «Sản phẩm cùng loại» web tự thêm khi đăng.')),
          h('div', { className: 'wrap tf-pd__top' },
            anhChinh(p, thuVien, title),
            h('div', { className: 'tf-pd__info' },
              h('a', { className: 'tf-eyebrow' }, p.collection && String(p.collection.get ? p.collection.get('name') : '').indexOf('qua_tang') > -1 ? 'Quà tặng' : 'Đồng phục'),
              h('h1', null, title || 'Tên sản phẩm'),
              moTa ? h('p', { className: 'tf-pd__lead' }, moTa) : null,
              h('div', { className: 'tf-buy__uudai' }, h('p', { className: 'tf-buy__h' }, 'Ưu đãi khi đặt hàng'), h('ul', null, dong))
            )
          ),
          h('div', { className: 'wrap tf-pd__body' },
            h('div', { className: 'tf-tabs' },
              h('div', { className: 'tf-tabs__nav' },
                coMoTa ? h('button', { className: 'xt-tab on', type: 'button' }, 'Mô tả sản phẩm') : null,
                h('button', { className: 'xt-tab' + (coMoTa ? '' : ' on'), type: 'button' }, 'Quy trình đặt hàng')),
              coMoTa ? h('section', { className: 'tf-tabs__panel' },
                diem.length ? h('div', { className: 'tf-feat' }, diem.map(function (d, i) {
                  return h('div', { className: 'tf-feat__item', key: i }, h('span', { className: 'tf-feat__so' }, (i < 9 ? '0' : '') + (i + 1)), h('h3', null, chu(d.tieu_de)), chu(d.noi_dung) ? h('p', null, chu(d.noi_dung)) : null);
                })) : null,
                phuHop ? h('div', { className: 'tf-feat__why' }, h('h3', null, 'Phù hợp với'), h('p', null, phuHop)) : null,
                bai ? h('div', { className: 'tf-prose' }, p.widgetFor('mo_ta_chi_tiet')) : null
              ) : h('p', { className: 'xt-mo' }, 'Chưa điền «Điểm nổi bật», «Phù hợp với» hay «Bài mô tả sản phẩm» nên tab «Mô tả sản phẩm» chưa hiện.')
            )
          )
        )
      );
    }
  });

  /* ---------- Dự án / đối tác ---------- */
  var DuAn = window.createClass({
    render: function () {
      var p = this.props, e = p.entry;
      var quaTang = p.collection && String(p.collection.get ? p.collection.get('name') : '').indexOf('qua_tang') > -1;
      var title = chu(lay(e, 'title')).replace(/\s*\|\s*/g, ' '), tdb = chu(lay(e, 'tieu_de_bai'));
      var sp = ds(lay(e, 'san_pham')).map(function (x) { return String(x).replace(/^.*\/|\.md$/g, '').replace(/-/g, ' '); });
      var spTen = ds(lay(e, 'san_pham'));
      var h1 = quaTang ? ((tdb || spTen.join(' + ')) ? (tdb || spTen.join(' + ')) + ' - ' : '') + title : (tdb || title);
      var daMay = chu(lay(e, 'da_may')), tomTat = chu(lay(e, 'tom_tat')), bai = chu(lay(e, 'body'));
      var thuVien = ds(lay(e, 'thu_vien'));
      return h('div', null, css,
        h('section', { className: 'tf-section tf-pd tf-pd--kh', style: { paddingTop: '1.5rem' } },
          h('div', { className: 'wrap' }, h('p', { className: 'xt-note' }, 'Xem trước gần giống trang thật. Tab «Quy trình đặt hàng» và «Đối tác khác» web tự thêm khi đăng.')),
          h('div', { className: 'wrap tf-pd__top' },
            anhChinh(p, thuVien, title),
            h('div', { className: 'tf-pd__info' },
              h('a', { className: 'tf-eyebrow' }, quaTang ? 'Đối tác quà tặng' : 'Đối tác đồng phục'),
              h('h1', null, h1 || 'Tên dự án'),
              tomTat ? h('p', { className: 'tf-pd__lead' }, tomTat) : null,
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
                bai ? h('button', { className: 'xt-tab on', type: 'button' }, 'Mô tả dự án') : null,
                h('button', { className: 'xt-tab' + (bai ? '' : ' on'), type: 'button' }, 'Quy trình đặt hàng')),
              bai ? h('section', { className: 'tf-tabs__panel' }, h('div', { className: 'tf-prose' }, p.widgetFor('body')))
                  : h('p', { className: 'xt-mo' }, 'Chưa viết «Bài viết mô tả dự án» nên tab «Mô tả dự án» chưa hiện.')
            )
          )
        )
      );
    }
  });

  ['sp_dong_phuc', 'sp_qua_tang'].forEach(function (n) { CMS.registerPreviewTemplate(n, SanPham); });
  ['kh_dong_phuc', 'kh_qua_tang'].forEach(function (n) { CMS.registerPreviewTemplate(n, DuAn); });
  if (CMS.registerPreviewStyle) {
    try { CMS.registerPreviewStyle(GOC + '/assets/css/main.css'); } catch (e) {}
  }
})();
