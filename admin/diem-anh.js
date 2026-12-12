/* Ô «Ảnh bìa – vùng hiển thị (kéo chọn)» cho trang sửa /admin (Sveltia CMS).
   Kéo khung sáng trên ảnh để chọn phần hiện trên thẻ & ảnh lớn đầu trang.
   Lưu dạng "X% Y%" hoặc "X% Y% Z" (Z = mức phóng to) vào trường diem_anh; "du" = hiện đủ ảnh, không cắt. */
(function () {
  if (!window.CMS || !window.createClass || !window.h) return;
  var h = window.h;

  function lay(entry, k) {
    try {
      if (!entry) return;
      var v = entry.getIn ? entry.getIn(['data', k]) : (entry.data || {})[k];
      if (v && v.toJS) v = v.toJS();
      return v;
    } catch (e) { return; }
  }
  function docXY(v) {
    var m = String(v || '').match(/(-?[\d.]+)%\s+(-?[\d.]+)%(?:\s+([\d.]+))?/);
    return m ? [+m[1], +m[2], m[3] ? +m[3] : 0] : [50, 50, 0];
  }
  function ghi(x, y, z) { return x + '% ' + y + '%' + (z && z !== 1 ? ' ' + (Math.round(z * 100) / 100) : ''); }
  function kep(n) { return Math.max(0, Math.min(100, Math.round(n))); }

  var DiemAnh = window.createClass({
    getInitialState: function () { return { iw: 0, ih: 0, loi: false, mo: false, src: this.tinhSrc() }; },
    componentDidUpdate: function () {
      var src = this.tinhSrc();
      if (src !== this.state.src) this.setState({ src: src, iw: 0, ih: 0, loi: false });
    },
    tinhSrc: function () {
      var d = this.duongAnh();
      return d ? (/^(https?:|blob:|data:)/.test(d) ? d : encodeURI(d)) : '';
    },

    duongAnh: function () {
      var e = this.props.entry, p = lay(e, 'anh_bia');
      if (!p) { var ds = lay(e, 'thu_vien'); p = Array.isArray(ds) ? ds[0] : ds; }
      if (!p) p = lay(e, 'anh');
      if (p && typeof p === 'object') p = p.muc || p.src || '';
      return p ? String(p) : '';
    },
    soDo: function () {   // kích thước khung sáng (tỉ lệ so với ảnh)
      var A = lay(this.props.entry, 'ti_le') === '1-1' ? 1 : 4 / 3;
      var z = docXY(this.props.value)[2] || parseFloat(lay(this.props.entry, 'phong_to')) || 1;
      var iw = this.state.iw, ih = this.state.ih;
      if (!iw || !ih) return null;
      var s = Math.max(A / iw, 1 / ih);
      return { A: A, z: z, fw: Math.min(1, A / (iw * s) / z), fh: Math.min(1, 1 / (ih * s) / z) };
    },
    datTu: function (cx, cy, sd) {   // cx, cy: tâm khung theo tỉ lệ 0..1 trên ảnh
      var x = sd.fw >= 1 ? 50 : ((cx - sd.fw / 2) / (1 - sd.fw)) * 100;
      var y = sd.fh >= 1 ? 50 : ((cy - sd.fh / 2) / (1 - sd.fh)) * 100;
      this.props.onChange(ghi(kep(x), kep(y), sd.z));
    },
    batDau: function (ev) {
      var sd = this.soDo(), box = this.khung; if (!sd || !box) return;
      ev.preventDefault();
      var r = box.getBoundingClientRect(), self = this;
      var xy = docXY(this.props.value);
      var l = (xy[0] / 100) * (1 - sd.fw), t = (xy[1] / 100) * (1 - sd.fh);
      var px = (ev.clientX - r.left) / r.width, py = (ev.clientY - r.top) / r.height;
      var trong = px >= l && px <= l + sd.fw && py >= t && py <= t + sd.fh;
      // bấm ngoài khung -> nhảy khung tới chỗ bấm; bấm trong khung -> kéo giữ nguyên độ lệch
      var dx = trong ? px - (l + sd.fw / 2) : 0, dy = trong ? py - (t + sd.fh / 2) : 0;
      if (!trong) this.datTu(px, py, sd);
      this.diChuyen = function (e) {
        self.datTu((e.clientX - r.left) / r.width - dx, (e.clientY - r.top) / r.height - dy, sd);
      };
      this.tha = function () { self.thaLuc = Date.now(); self.boKeo(); };
      window.addEventListener('pointermove', this.diChuyen);
      window.addEventListener('pointerup', this.tha);
    },
    boKeo: function () {
      if (this.diChuyen) window.removeEventListener('pointermove', this.diChuyen);
      if (this.tha) window.removeEventListener('pointerup', this.tha);
      this.diChuyen = this.tha = null;
    },

    /* Gắn nút «Chọn vùng hiện» lên ảnh đầu tiên trong danh sách ảnh của form */
    componentDidMount: function () {
      var self = this;
      this.gan = function () {
        var nhom = [].filter.call(document.querySelectorAll('[role=group]'), function (g) {
          return /Hình ảnh/.test(g.getAttribute('aria-label') || '') && g.querySelector('[class*="item-list"]');
        })[0];
        var muc = nhom ? nhom.querySelectorAll('[class*="item-list"] .filled') : [];
        [].forEach.call(muc, function (m, k) {
          var nut = m.querySelector('.tf-vung');
          if (k > 0) { if (nut) nut.remove(); return; }
          if (nut) return;
          nut = document.createElement('button');
          nut.type = 'button'; nut.className = 'tf-vung';
          nut.textContent = '✥ Chọn vùng hiện';
          nut.title = 'Kéo chọn phần ảnh hiện trên thẻ và ảnh lớn đầu trang';
          nut.style.cssText = 'margin-left:6px;padding:3px 10px;font:600 12px/1.4 inherit;color:#fff;background:#ef7d22;border:0;border-radius:6px;cursor:pointer';
          nut.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); self.setState({ mo: true }); });
          nut.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
          var goBo = [].filter.call(m.querySelectorAll('button'), function (b) { return b.textContent.trim() === 'Gỡ bỏ'; })[0];
          if (goBo) goBo.after(nut); else m.appendChild(nut);
        });
      };
      this.quan = new MutationObserver(function () { self.gan(); });
      this.quan.observe(document.body, { childList: true, subtree: true });
      this.gan();
      this.phim = function (e) { if (e.key === 'Escape' && self.state.mo) self.setState({ mo: false }); };
      window.addEventListener('keydown', this.phim);
    },
    componentWillUnmount: function () {
      this.boKeo();
      if (this.quan) this.quan.disconnect();
      window.removeEventListener('keydown', this.phim);
      [].forEach.call(document.querySelectorAll('.tf-vung'), function (n) { n.remove(); });
    },

    render: function () {
      var self = this, src = this.state.src;
      var o = { id: this.props.forID, className: this.props.classNameWrapper,
                style: { display: 'block', padding: '12px', border: '1px solid #ddd', borderRadius: '10px', background: '#fafafa' } };
      if (!src) return h('div', o, 'Chưa có ảnh. Thêm ảnh ở ô «Hình ảnh» trước, rồi bấm «Chọn vùng hiện».');
      if (this.state.loi) return h('div', o, 'Ảnh mới tải lên chưa xem được ở đây. Bấm Lưu trước, đợi 1–2 phút rồi mở lại mục này để chọn vùng.');

      var du = this.props.value === 'du' || (!this.props.value && lay(this.props.entry, 'can_anh') === 'du');
      var sd = this.soDo(), xy = docXY(du ? '' : this.props.value), coGiaTri = !!this.props.value && !du;
      var A = sd ? sd.A : (lay(this.props.entry, 'ti_le') === '1-1' ? 1 : 4 / 3), z = sd ? sd.z : 1;
      var pos = xy[0] + '% ' + xy[1] + '%';
      var nutKieu = { padding: '6px 14px', border: '1px solid #ccc', borderRadius: '8px', background: '#fff', cursor: 'pointer', fontSize: '13px' };

      function oXem(rong) {
        return h('div', { style: { width: rong + 'px', aspectRatio: A === 1 ? '1 / 1' : '4 / 3', overflow: 'hidden', borderRadius: '8px', background: '#eee', flex: '0 0 auto' } },
          h('img', { src: src, alt: '', draggable: false,
            onLoad: function (e) { if (!self.state.iw) self.setState({ iw: e.target.naturalWidth, ih: e.target.naturalHeight }); },
            onError: function () { self.setState({ loi: true }); },
            style: du ? { width: '100%', height: '100%', objectFit: 'contain', background: '#fff' }
              : { width: '100%', height: '100%', objectFit: 'cover', objectPosition: pos, transformOrigin: pos, transform: 'scale(' + z + ')' } }));
      }
      var trangThai = du ? 'Đang hiện đủ ảnh, không cắt.' : coGiaTri ? 'Đã chọn vùng' + (z !== 1 ? ' · phóng ' + Math.round(z * 100) + '%' : '') : 'Đang hiện giữa ảnh (mặc định).';
      var oDu = h('label', { style: { display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: '#333', cursor: 'pointer' } },
        h('input', { type: 'checkbox', checked: du, onChange: function (e) { self.props.onChange(e.target.checked ? 'du' : ''); } }),
        'Hiện đủ ảnh, không cắt');

      // Ô gọn trong form
      var gon = h('div', { style: { display: 'flex', gap: '14px', alignItems: 'center', flexWrap: 'wrap' } },
        oXem(150),
        h('div', { style: { display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px', color: '#555' } },
          h('span', null, trangThai),
          oDu,
          du ? null : h('div', { style: { display: 'flex', gap: '8px' } },
            h('button', { type: 'button', onClick: function () { self.setState({ mo: true }); },
              style: Object.assign({}, nutKieu, { background: '#ef7d22', color: '#fff', border: '0', fontWeight: 600 }) }, '✥ Chọn vùng hiện'),
            coGiaTri ? h('button', { type: 'button', onClick: function () { self.props.onChange(''); }, style: nutKieu }, 'Bỏ chọn') : null)));

      if (!this.state.mo) return h('div', o, gon);

      // Cửa sổ kéo chọn
      var lop = [h('img', { key: src, src: src, draggable: false, alt: '',
        onLoad: function (e) { self.setState({ iw: e.target.naturalWidth, ih: e.target.naturalHeight }); },
        style: { display: 'block', maxWidth: '100%', maxHeight: '60vh', userSelect: 'none', pointerEvents: 'none' } })];
      if (sd) {
        var l = (xy[0] / 100) * (1 - sd.fw) * 100, t = (xy[1] / 100) * (1 - sd.fh) * 100;
        lop.push(h('div', { key: 'k', style: {
          position: 'absolute', left: l + '%', top: t + '%', width: sd.fw * 100 + '%', height: sd.fh * 100 + '%',
          boxShadow: '0 0 0 9999px rgba(0,0,0,.55)', outline: '2px solid #fff', cursor: 'move', borderRadius: '2px' } }));
      }
      var trai = h('div', { ref: function (n) { self.khung = n; }, onPointerDown: this.batDau,
        style: { position: 'relative', display: 'inline-block', overflow: 'hidden', cursor: 'crosshair', touchAction: 'none', borderRadius: '6px', lineHeight: 0 } }, lop);
      var thanh = h('label', { style: { display: 'flex', alignItems: 'center', gap: '8px', marginTop: '12px', fontSize: '13px', color: '#333' } },
        h('span', null, 'Phóng to'),
        h('input', { type: 'range', min: 1, max: 3, step: 0.05, value: z, style: { flex: '1', maxWidth: '300px' },
          onChange: function (e) { self.props.onChange(ghi(kep(xy[0]), kep(xy[1]), parseFloat(e.target.value))); } }),
        h('b', null, Math.round(z * 100) + '%'));
      var goiY = sd && sd.fw >= 1 && sd.fh >= 1
        ? h('div', { style: { fontSize: '12px', color: '#a15c00', marginTop: '6px' } }, 'Ảnh đang vừa khít khung nên chưa có gì để kéo. Kéo thanh «Phóng to» để thu nhỏ khung, rồi kéo khung tới phần muốn hiện.')
        : h('div', { style: { fontSize: '12px', color: '#666', marginTop: '6px' } }, 'Kéo khung sáng hoặc bấm vào chỗ muốn hiện trên ảnh.');
      var hop = h('div', { onClick: function (e) { e.stopPropagation(); },
        style: { background: '#fff', borderRadius: '14px', padding: '18px', maxWidth: 'min(1000px, 94vw)', maxHeight: '92vh', overflow: 'auto', boxShadow: '0 10px 40px rgba(0,0,0,.35)' } },
        h('div', { style: { fontWeight: 700, fontSize: '16px', marginBottom: '12px' } }, 'Chọn vùng ảnh hiện trên thẻ & ảnh lớn đầu trang'),
        h('div', { style: { display: 'flex', gap: '18px', alignItems: 'flex-start', flexWrap: 'wrap' } },
          trai,
          h('div', null, h('div', { style: { fontSize: '12px', color: '#666', marginBottom: '6px' } }, 'Trên web sẽ hiện như này:'), oXem(220))),
        thanh, goiY,
        h('div', { style: { display: 'flex', gap: '8px', justifyContent: 'flex-end', marginTop: '14px' } },
          coGiaTri ? h('button', { type: 'button', onClick: function () { self.props.onChange(''); }, style: nutKieu }, 'Bỏ chọn') : null,
          h('button', { type: 'button', onClick: function () { self.setState({ mo: false }); },
            style: Object.assign({}, nutKieu, { background: '#ef7d22', color: '#fff', border: '0', fontWeight: 600 }) }, 'Xong')));
      var phu = h('div', { onClick: function (e) { if (e.target === e.currentTarget && Date.now() - (self.thaLuc || 0) > 300) self.setState({ mo: false }); },
        style: { position: 'fixed', inset: '0', zIndex: 99999, background: 'rgba(0,0,0,.45)', display: 'flex', alignItems: 'center', justifyContent: 'center' } }, hop);
      return h('div', o, gon, phu);
    }
  });

  window.CMS.registerWidget('diem_anh', DiemAnh);
})();
