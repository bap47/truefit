/* Đo lượt khách hàng liên hệ bằng Google Analytics 4
   click_zalo · click_phone · click_email · click_quote · generate_lead
   Không gửi email hay số điện thoại sang GA4. */
(function () {
  function gui(ten, thamSo) {
    if (typeof window.gtag !== 'function') return;
    thamSo = thamSo || {};
    thamSo.page_path = location.pathname;
    window.gtag('event', ten, thamSo);
  }
  function viTri(el) {
    if (el.closest('.tf-zalo')) return 'nut_zalo_noi';
    if (el.closest('.tf-modal, .tf-qform')) return 'form_bao_gia';
    if (el.closest('header')) return 'menu';
    if (el.closest('footer')) return 'footer';
    if (el.closest('.tf-buy')) return 'trang_san_pham';
    return 'noi_dung';
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a');
    if (!a) return;
    var h = a.getAttribute('href') || '';
    var p = { vi_tri: viTri(a) };
    if (/zalo\.me/i.test(h)) gui('click_zalo', p);
    else if (/^tel:/i.test(h)) gui('click_phone', p);
    else if (/^mailto:/i.test(h)) gui('click_email', p);
    else if (a.matches('[data-bao-gia], a[href$="#bao-gia-form"]')) gui('click_quote', p);
  }, true);
  /* Gửi form báo giá thành công: ô thông báo chuyển sang trạng thái is-ok */
  document.querySelectorAll('.tf-qform__msg').forEach(function (m) {
    new MutationObserver(function (ds) {
      ds.forEach(function (d) {
        var cu = d.oldValue || '';
        if (m.classList.contains('is-ok') && cu.indexOf('is-ok') === -1) {
          gui('generate_lead', { form_name: 'bao_gia', vi_tri: m.closest('.tf-modal') ? 'popup' : 'cuoi_trang' });
        }
      });
    }).observe(m, { attributes: true, attributeFilter: ['class'], attributeOldValue: true });
  });
})();
