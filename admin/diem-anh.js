/* Ô «Vùng hiển thị ảnh (kéo chọn)» cho trang sửa /admin (Sveltia CMS).
   Mỗi ảnh trong «Hình ảnh» chọn được vùng hiện riêng (khung 4:3 hoặc 1:1 theo «Tỉ lệ khung ảnh»).
   Lưu vào trường diem_anh, mỗi dòng 1 ảnh:  /assets/uploads/a.png = X% Y% [Z]   hoặc   = du (hiện đủ ảnh).
   Bản cũ chỉ có 1 giá trị (không có « = ») thì áp cho ảnh đầu tiên. */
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
  function duongAnh(p) { if (p && typeof p === 'object') p = p.muc || p.src || ''; return p ? String(p) : ''; }
  function url(d) { return d ? (/^(https?:|blob:|data:)/.test(d) ? d : encodeURI(d)) : ''; }
  function docMap(v, ds) {
    var m = {}; v = String(v || '').trim(); if (!v) return m;
    if (v.indexOf(' = ') < 0) { if (ds[0]) m[ds[0]] = v; return m; }
    v.split('\n').forEach(function (l) { var i = l.indexOf(' = '); if (i > 0) m[l.slice(0, i).trim()] = l.slice(i + 3).trim(); });
    return m;
  }
  function ghiMap(m, ds) {
    return ds.filter(function (p) { return m[p]; }).map(function (p) { return p + ' = ' + m[p]; }).join('\n');
  }

  var VungAnh = window.createClass({
    getInitialState: function () { return { k: null, kt: {} }; },

    dsAnh: function () {
      var e = this.props.entry, ds = lay(e, 'thu_vien');
      ds = (Array.isArray(ds) ? ds : ds ? [ds] : []).map(duongAnh).filter(Boolean);
      var bia = duongAnh(lay(e, 'anh_bia')); if (bia && ds.indexOf(bia) < 0) ds.unshift(bia);
      if (!ds.length) { var a = duongAnh(lay(e, 'anh')); if (a) ds = [a]; }
      return ds;
    },
    tile: function () { return lay(this.props.entry, 'ti_le') === '1-1' ? 1 : 4 / 3; },
    soDo: function (p, v) {   // kích thước khung sáng (tỉ lệ so với ảnh)
      var A = this.tile(), kt = this.state.kt[p];
      var z = docXY(v)[2] || (p === this.dsAnh()[0] ? parseFloat(lay(this.props.entry, 'phong_to')) : 0) || 1;
      if (!kt) return null;
      var s = Math.max(A / kt.w, 1 / kt.h);
      return { A: A, z: z, fw: Math.min(1, A / (kt.w * s) / z), fh: Math.min(1, 1 / (kt.h * s) / z) };
    },
    datGiaTri: function (p, val) {
      var ds = this.dsAnh(), m = docMap(this.props.value, ds);
      if (val) m[p] = val; else delete m[p];
      this.props.onChange(ghiMap(m, ds));
    },
    biet: function (p, img) {
      if (this.state.kt[p] || !img.naturalWidth) return;
      var kt = Object.assign({}, this.state.kt); kt[p] = { w: img.naturalWidth, h: img.naturalHeight };
      this.setState({ kt: kt });
    },
    datTu: function (p, cx, cy, sd) {   // cx, cy: tâm khung theo tỉ lệ 0..1 trên ảnh
      var x = sd.fw >= 1 ? 50 : ((cx - sd.fw / 2) / (1 - sd.fw)) * 100;
      var y = sd.fh >= 1 ? 50 : ((cy - sd.fh / 2) / (1 - sd.fh)) * 100;
      this.datGiaTri(p, ghi(kep(x), kep(y), sd.z));
    },
    batDau: function (p, ev) {
      var v = docMap(this.props.value, this.dsAnh())[p] || '';
      var sd = this.soDo(p, v), box = this.khung; if (!sd || !box) return;
      ev.preventDefault();
      var r = box.getBoundingClientRect(), self = this, xy = docXY(v === 'du' ? '' : v);
      var l = (xy[0] / 100) * (1 - sd.fw), t = (xy[1] / 100) * (1 - sd.fh);
      var px = (ev.clientX - r.left) / r.width, py = (ev.clientY - r.top) / r.height;
      var trong = px >= l && px <= l + sd.fw && py >= t && py <= t + sd.fh;
      // bấm ngoài khung -> nhảy khung tới chỗ bấm; bấm trong khung -> kéo giữ nguyên độ lệch
      var dx = trong ? px - (l + sd.fw / 2) : 0, dy = trong ? py - (t + sd.fh / 2) : 0;
      if (!trong) this.datTu(p, px, py, sd);
      this.diChuyen = function (e) { self.datTu(p, (e.clientX - r.left) / r.width - dx, (e.clientY - r.top) / r.height - dy, sd); };
      this.tha = function () { self.thaLuc = Date.now(); self.boKeo(); };
      window.addEventListener('pointermove', this.diChuyen);
      window.addEventListener('pointerup', this.tha);
    },
    boKeo: function () {
      if (this.diChuyen) window.removeEventListener('pointermove', this.diChuyen);
      if (this.tha) window.removeEventListener('pointerup', this.tha);
      this.diChuyen = this.tha = null;
    },

    /* Gắn nút «Chọn vùng hiện» cạnh nút «Gỡ bỏ» của từng ảnh trong danh sách */
    componentDidMount: function () {
      var self = this;
      this.gan = function () {
        var nhom = [].filter.call(document.querySelectorAll('[role=group]'), function (g) {
          return /Hình ảnh/.test(g.getAttribute('aria-label') || '') && g.querySelector('[class*="item-list"]');
        })[0];
        var muc = nhom ? nhom.querySelectorAll('[class*="item-list"] .filled') : [];
        [].forEach.call(muc, function (m, k) {
          var nut = m.querySelector('.tf-vung');
          if (nut) { if (nut.dataset.k !== String(k)) nut.dataset.k = k; return; }
          nut = document.createElement('button');
          nut.type = 'button'; nut.className = 'tf-vung'; nut.dataset.k = k;
          nut.textContent = '✥ Chọn vùng hiện';
          nut.title = 'Kéo chọn phần ảnh hiện trong khung';
          nut.style.cssText = 'margin-left:6px;padding:3px 10px;font:600 12px/1.4 inherit;color:#fff;background:#ef7d22;border:0;border-radius:6px;cursor:pointer';
          nut.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); self.setState({ k: +nut.dataset.k }); });
          nut.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
          var goBo = [].filter.call(m.querySelectorAll('button'), function (b) { return b.textContent.trim() === 'Gỡ bỏ'; })[0];
          if (goBo) goBo.after(nut); else m.appendChild(nut);
        });
      };
      this.quan = new MutationObserver(function () { self.gan(); });
      this.quan.observe(document.body, { childList: true, subtree: true });
      this.gan();
      this.phim = function (e) { if (e.key === 'Escape' && self.state.k !== null) self.setState({ k: null }); };
      window.addEventListener('keydown', this.phim);
    },
    componentWillUnmount: function () {
      this.boKeo();
      if (this.quan) this.quan.disconnect();
      window.removeEventListener('keydown', this.phim);
      [].forEach.call(document.querySelectorAll('.tf-vung'), function (n) { n.remove(); });
    },

    oXem: function (p, v, rong, onClick) {   // ô xem trước đúng khung trên web
      var self = this, sd = this.soDo(p, v), A = this.tile(), du = v === 'du';
      var xy = docXY(du ? '' : v), z = sd ? sd.z : 1, pos = xy[0] + '% ' + xy[1] + '%';
      return h('div', { onClick: onClick, title: onClick ? 'Bấm để chọn vùng hiện' : null,
        style: { width: rong + 'px', aspectRatio: A === 1 ? '1 / 1' : '4 / 3', overflow: 'hidden', borderRadius: '8px', background: '#eee', flex: '0 0 auto', cursor: onClick ? 'pointer' : 'default' } },
        h('img', { src: url(p), alt: '', draggable: false, onLoad: function (e) { self.biet(p, e.target); },
          style: du ? { width: '100%', height: '100%', objectFit: 'contain', background: '#fff' }
            : { width: '100%', height: '100%', objectFit: 'cover', objectPosition: pos, transformOrigin: pos, transform: 'scale(' + z + ')' } }));
    },

    render: function () {
      var self = this, ds = this.dsAnh(), m = docMap(this.props.value, ds);
      var o = { id: this.props.forID, className: this.props.classNameWrapper,
                style: { display: 'block', padding: '12px', border: '1px solid #ddd', borderRadius: '10px', background: '#fafafa' } };
      if (!ds.length) return h('div', o, 'Chưa có ảnh. Thêm ảnh ở ô «Hình ảnh» trước.');
      var nutKieu = { padding: '6px 14px', border: '1px solid #ccc', borderRadius: '8px', background: '#fff', cursor: 'pointer', fontSize: '13px' };
      var nutCam = Object.assign({}, nutKieu, { background: '#ef7d22', color: '#fff', border: '0', fontWeight: 600 });

      // Ô gọn trong form: lưới các ảnh, bấm ảnh nào chỉnh ảnh đó
      var luoi = h('div', { style: { display: 'flex', gap: '10px', flexWrap: 'wrap' } }, ds.map(function (p, k) {
        var v = m[p] || '';
        return h('div', { key: p, style: { display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'center', fontSize: '11px', color: '#666' } },
          self.oXem(p, v, 110, function () { self.setState({ k: k }); }),
          h('span', null, (k === 0 ? 'Ảnh bìa · ' : 'Ảnh ' + (k + 1) + ' · ') + (v === 'du' ? 'đủ ảnh' : v ? 'đã chọn' : 'giữa')));
      }));
      var gon = h('div', null, luoi,
        h('div', { style: { fontSize: '12px', color: '#666', marginTop: '8px' } }, 'Bấm vào ảnh (hoặc nút cam cạnh từng ảnh ở trên) để kéo chọn vùng hiện.'));

      var k = this.state.k;
      if (k === null || !ds[k]) return h('div', o, gon);

      // Cửa sổ kéo chọn cho ảnh thứ k
      var p = ds[k], v = m[p] || '', du = v === 'du', sd = this.soDo(p, v), xy = docXY(du ? '' : v), z = sd ? sd.z : 1;
      var lop = [h('img', { key: p, src: url(p), draggable: false, alt: '', onLoad: function (e) { self.biet(p, e.target); },
        style: { display: 'block', maxWidth: '100%', maxHeight: '60vh', userSelect: 'none', pointerEvents: 'none', opacity: du ? 0.6 : 1 } })];
      if (sd && !du) {
        var l = (xy[0] / 100) * (1 - sd.fw) * 100, t = (xy[1] / 100) * (1 - sd.fh) * 100;
        lop.push(h('div', { key: 'k', style: {
          position: 'absolute', left: l + '%', top: t + '%', width: sd.fw * 100 + '%', height: sd.fh * 100 + '%',
          boxShadow: '0 0 0 9999px rgba(0,0,0,.55)', outline: '2px solid #fff', cursor: 'move', borderRadius: '2px' } }));
      }
      var trai = h('div', { ref: function (n) { self.khung = n; }, onPointerDown: du ? null : function (e) { self.batDau(p, e); },
        style: { position: 'relative', display: 'inline-block', overflow: 'hidden', cursor: du ? 'default' : 'crosshair', touchAction: 'none', borderRadius: '6px', lineHeight: 0 } }, lop);
      var thanh = du ? null : h('label', { style: { display: 'flex', alignItems: 'center', gap: '8px', marginTop: '12px', fontSize: '13px', color: '#333' } },
        h('span', null, 'Phóng to'),
        h('input', { type: 'range', min: 1, max: 3, step: 0.05, value: z, style: { flex: '1', maxWidth: '300px' },
          onChange: function (e) { self.datGiaTri(p, ghi(kep(xy[0]), kep(xy[1]), parseFloat(e.target.value))); } }),
        h('b', null, Math.round(z * 100) + '%'));
      var goiY = du ? null : sd && sd.fw >= 1 && sd.fh >= 1
        ? h('div', { style: { fontSize: '12px', color: '#a15c00', marginTop: '6px' } }, '✓ Ảnh này đã đúng tỉ lệ khung nên hiện đủ cả ảnh, chị không cần làm gì thêm. Chỉ khi muốn phóng vào một phần ảnh thì kéo thanh «Phóng to», rồi kéo khung tới phần muốn hiện.')
        : h('div', { style: { fontSize: '12px', color: '#666', marginTop: '6px' } }, 'Kéo khung sáng hoặc bấm vào chỗ muốn hiện trên ảnh.');
      var oDu = h('label', { style: { display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: '#333', cursor: 'pointer', marginTop: '10px' } },
        h('input', { type: 'checkbox', checked: du, onChange: function (e) { self.datGiaTri(p, e.target.checked ? 'du' : ''); } }),
        'Hiện đủ ảnh, không cắt');
      var chuyen = ds.length > 1 ? h('div', { style: { display: 'flex', gap: '6px', alignItems: 'center', fontSize: '13px', color: '#555' } },
        h('button', { type: 'button', style: nutKieu, onClick: function () { self.setState({ k: (k - 1 + ds.length) % ds.length }); } }, '‹'),
        h('span', null, 'Ảnh ' + (k + 1) + ' / ' + ds.length),
        h('button', { type: 'button', style: nutKieu, onClick: function () { self.setState({ k: (k + 1) % ds.length }); } }, '›')) : null;
      var hop = h('div', { onClick: function (e) { e.stopPropagation(); },
        style: { background: '#fff', borderRadius: '14px', padding: '18px', maxWidth: 'min(1000px, 94vw)', maxHeight: '92vh', overflow: 'auto', boxShadow: '0 10px 40px rgba(0,0,0,.35)' } },
        h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '12px' } },
          h('div', { style: { fontWeight: 700, fontSize: '16px' } }, 'Chọn vùng hiện – ' + (k === 0 ? 'ảnh bìa' : 'ảnh ' + (k + 1)) + ' (khung ' + (this.tile() === 1 ? '1:1' : '4:3') + ')'),
          chuyen),
        h('div', { style: { display: 'flex', gap: '18px', alignItems: 'flex-start', flexWrap: 'wrap' } },
          trai,
          h('div', null, h('div', { style: { fontSize: '12px', color: '#666', marginBottom: '6px' } }, 'Trên web sẽ hiện như này:'), this.oXem(p, v, 220))),
        thanh, goiY, oDu,
        h('div', { style: { display: 'flex', gap: '8px', justifyContent: 'flex-end', marginTop: '14px' } },
          v ? h('button', { type: 'button', onClick: function () { self.datGiaTri(p, ''); }, style: nutKieu }, 'Về giữa ảnh') : null,
          h('button', { type: 'button', onClick: function () { self.setState({ k: null }); }, style: nutCam }, 'Xong')));
      var phu = h('div', { onClick: function (e) { if (e.target === e.currentTarget && Date.now() - (self.thaLuc || 0) > 300) self.setState({ k: null }); },
        style: { position: 'fixed', inset: '0', zIndex: 99999, background: 'rgba(0,0,0,.45)', display: 'flex', alignItems: 'center', justifyContent: 'center' } }, hop);
      return h('div', o, gon, phu);
    }
  });

  window.CMS.registerWidget('diem_anh', VungAnh);
})();
