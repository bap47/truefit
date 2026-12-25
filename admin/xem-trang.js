/* Khung «Xem trước» cho Trang chủ, Quy trình, Chính sách, Tin tức, Cài đặt: mở đúng trang thật trên web
   (khổ Máy tính / Điện thoại), cuộn tới đúng khối đang sửa, và thay ngay chữ / ảnh vừa sửa vào trang.
   Thêm / xoá / đổi thứ tự mục thì hiện đúng sau khi bấm Lưu (web cập nhật ~1 phút). */
(function () {
  if (!window.CMS || !window.h || !window.createClass) return;
  var h = window.h, CMS = window.CMS;
  var KHOI = { tc_1: '#trang-chu', tc_2: '#gioi-thieu', tc_3: '#gioi-thieu', tc_2b: '#hai-huong', tc_7: '#san-pham', tc_5: '#quy-trinh', tc_6: '#khach-hang', tc_9: '#bao-gia', lien_he: 'footer' };

  function duLieu(e) { try { var d = e.getIn(['data']); return d && d.toJS ? d.toJS() : (d || {}); } catch (x) { return {}; } }
  function slug(e) { try { return e.get('slug') || ''; } catch (x) { return ''; } }
  function phang(o, p, kq) {   // {a:{b:'x'}} -> {'a.b':'x'} – chỉ lấy chữ
    kq = kq || {};
    if (typeof o === 'string') { if (o.trim().length > 1) kq[p] = o; }
    else if (o && typeof o === 'object') Object.keys(o).forEach(function (k) { phang(o[k], p ? p + '.' + k : k, kq); });
    return kq;
  }
  function gon(s) { return String(s).replace(/\*/g, '').replace(/\|/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase(); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function veChu(s) { return String(s).split('*').map(function (x, i) { x = esc(x).replace(/\n/g, '<br>'); return i % 2 ? '<span>' + x + '</span>' : x; }).join(''); }

  function thayChu(doc, cu, moi) {
    var g = gon(cu); if (g.length < 2) return 0;
    var hit = [].filter.call(doc.body.querySelectorAll('*'), function (el) {
      if (/^(SCRIPT|STYLE|HTML|BODY|MAIN|SECTION)$/.test(el.tagName)) return false;
      return gon(el.textContent) === g && ![].some.call(el.children, function (c) { return gon(c.textContent) === g; });
    });
    hit.forEach(function (el) { el.innerHTML = veChu(moi); });
    if (!hit.length) {   // thuộc tính: placeholder, alt…
      [].forEach.call(doc.querySelectorAll('[placeholder],[alt],[aria-label]'), function (el) {
        ['placeholder', 'alt', 'aria-label'].forEach(function (a) { if (el.getAttribute(a) && gon(el.getAttribute(a)) === g) { el.setAttribute(a, moi); hit.push(el); } });
      });
    }
    return hit.length;
  }
  function thayAnh(doc, cu, moi) {
    var n = 0;
    [].forEach.call(doc.querySelectorAll('img[src],source[srcset],[style*="url("]'), function (el) {
      ['src', 'srcset'].forEach(function (a) { var v = el.getAttribute(a); if (v && v.indexOf(cu) > -1) { el.setAttribute(a, v.split(cu).join(moi)); n++; } });
      var st = el.getAttribute('style'); if (st && st.indexOf(cu) > -1) { el.setAttribute('style', st.split(cu).join(moi)); n++; }
    });
    return n;
  }

  function lamTrang(tenMuc) {
    return window.createClass({
      getInitialState: function () { return { che: 'pc' }; },
      duong: function () {
        var s = slug(this.props.entry);
        if (/^tc_|^chung$|^seo$|^lien_he$|^tim_kiem$/.test(tenMuc)) return '/';
        if (tenMuc === 'quy_trinh') return s ? '/quy-trinh/' + s + '/' : '/quy-trinh/';
        if (tenMuc === 'chinh_sach') return s ? '/chinh-sach/' + s + '/' : '/chinh-sach/';
        return '/tin-tuc/';
      },
      componentDidMount: function () { this._hien = phang(duLieu(this.props.entry)); this.dung(); },
      componentDidUpdate: function (pp, ps) { if (ps.che !== this.state.che) { this._xong = false; this.dung(); } else this.capNhat(); },
      dung: function () {
        var self = this, vo = this._vo; if (!vo) return;
        vo.innerHTML = '';
        var rong = this.state.che === 'pc' ? 1280 : 390;
        var fr = document.createElement('iframe'); fr.src = location.origin + this.duong(); fr.title = 'Xem trước';
        fr.style.cssText = 'border:0;display:block;transform-origin:0 0;width:' + rong + 'px';
        vo.appendChild(fr); this._fr = fr;
        var doCo = function () {
          var tl = Math.min(1, (vo.clientWidth || rong) / rong), cao = Math.max(400, (window.innerHeight - 170) / tl);
          fr.style.height = cao + 'px'; fr.style.transform = 'scale(' + tl + ')'; vo.style.height = Math.ceil(cao * tl) + 'px';
        };
        doCo(); window.addEventListener('resize', doCo);
        fr.addEventListener('load', function () {
          var d = fr.contentDocument; if (!d) return;
          var st = d.createElement('style'); st.textContent = '.reveal,.rise{opacity:1!important;transform:none!important}.tf-zalo,.tf-top{position:relative!important}'; d.head.appendChild(st);
          d.addEventListener('click', function (e) { var a = e.target.closest('a'); if (a) e.preventDefault(); }, true);
          self._xong = true; self._hienTrang = {}; self.capNhat(true);
          var cho = KHOI[tenMuc]; var el = cho && d.querySelector(cho);
          if (el) setTimeout(function () { fr.contentWindow.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + fr.contentWindow.scrollY - 20)); }, 300);
        });
      },
      capNhat: function () {
        if (!this._xong || !this._fr || !this._fr.contentDocument) return;
        var d = this._fr.contentDocument, p = this.props, moi = phang(duLieu(p.entry)), hien = this._hien || {};
        Object.keys(moi).forEach(function (k) {
          var cu = hien[k], v = moi[k]; if (cu === undefined || cu === v) return;
          if (/^\/?assets\/|\.(png|jpe?g|webp|gif|svg)$/i.test(cu)) {
            var url = v; try { var a = p.getAsset && p.getAsset(v); var s = a ? String(a.url || a.toString()) : ''; if (s && s !== '[object Object]') url = s; } catch (x) {}
            if (thayAnh(d, cu, url)) hien[k] = v;
          } else if (thayChu(d, cu, v)) hien[k] = v;
        });
      },
      render: function () {
        var self = this, che = this.state.che;
        var nut = function (ma, chu) { return h('button', { type: 'button', className: che === ma ? 'on' : '', onClick: function () { self.setState({ che: ma }); } }, chu); };
        return h('div', null,
          h('style', null, '.xt-thanh{position:sticky;top:0;z-index:5;display:flex;gap:6px;justify-content:center;align-items:center;flex-wrap:wrap;padding:8px;background:#f4f5f7;border-bottom:1px solid #e3e5e8;font-family:"Be Vietnam Pro",system-ui,sans-serif}' +
            '.xt-thanh button{font:inherit;font-size:13px;border:1px solid #d5d8dd;background:#fff;border-radius:999px;padding:5px 14px;cursor:pointer;color:#333}.xt-thanh button.on{background:#ef7d22;border-color:#ef7d22;color:#fff}' +
            '.xt-thanh small{width:100%;text-align:center;font-size:11px;color:#888}.xt-vo{position:relative;overflow:hidden;margin:0 auto;background:#fff}'),
          h('div', { className: 'xt-thanh' }, nut('pc', '🖥 Máy tính'), nut('dt', '📱 Điện thoại'),
            h('small', null, 'Trang thật trên web · chữ, ảnh vừa sửa hiện ngay · thêm/xoá/đổi thứ tự mục thì hiện sau khi Lưu ~1 phút')),
          h('div', { className: 'xt-vo', ref: function (n) { self._vo = n; } }));
      }
    });
  }
  ['tc_1', 'tc_2', 'tc_3', 'tc_2b', 'tc_7', 'tc_5', 'tc_6', 'tc_9', 'chung', 'lien_he', 'seo', 'tim_kiem', 'quy_trinh', 'chinh_sach', 'tin_tuc']
    .forEach(function (n) { try { CMS.registerPreviewTemplate(n, lamTrang(n)); } catch (e) {} });
})();
