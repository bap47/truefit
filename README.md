# TrueFit website

Web tĩnh Jekyll cho GitHub Pages, sửa nội dung bằng Sveltia CMS tại /admin. Xem **HUONG-DAN.md** để đưa web lên và đăng bài.

- Nội dung: `_san_pham/`, `_khach_hang/`, `_posts/` (tin tức), `_chinh_sach/`, `_data/trang_chu.yml`
- Giao diện: `_layouts/`, `_includes/`, `assets/css/main.css`
- Animation: `assets/js/main.js` (hiện dần khi cuộn, đếm số, logo chạy ngang)
- Đo lường GA4: `assets/js/do-luong.js` (click_zalo, click_phone, click_email, click_quote, generate_lead)
- CMS: Sveltia tại `/admin` – ô nhập lấy từ `.github/cms-nguon.yml` (workflow tự tạo `admin/config.yml`)
