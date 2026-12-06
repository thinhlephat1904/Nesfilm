// =====================================================================
// LAYOUT — thanh điều hướng (navbar) và chân trang (footer) DÙNG CHUNG.
// Mỗi trang chỉ cần: <header class="navbar" id="site-navbar"></header>
//                    <footer id="site-footer"></footer>
// rồi nạp file này; nhờ vậy sửa menu/footer chỉ cần sửa ở MỘT chỗ.
//   [1] Dữ liệu menu   [2] Mẫu HTML   [3] Hiệu ứng cuộn   [4] Khởi chạy
// Cũng nạp chatbot.js nên mọi trang dùng layout.js đều có nút chat.
// Chỉ chứa chuỗi cố định, không có dữ liệu người dùng nên dùng innerHTML an toàn.
// =====================================================================
import { initNavbar } from "./navbar.js";
import { initAuth } from "./auth.js";
import { GENRE_LIST, COUNTRY_LIST, filterUrl } from "./filters.js";
import "./chatbot.js"; // trợ lý phim nổi góc phải dưới

// ---------- [1] Dữ liệu menu (danh sách thể loại / quốc gia nằm ở filters.js) ----------
const ICON = {
  menu: `<path d="M4 6h16M4 12h16M4 18h16" />`,
  chevron: `<path d="M2 4l4 4 4-4" />`,
  search: `<circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" />`,
  close: `<path d="M6 6l12 12M18 6L6 18" />`,
};

// ---------- [2] Mẫu HTML ----------
// Menu xổ xuống 3 cột: mỗi mục dẫn tới trang lọc phim (browse.html)
function dropdownTemplate(label, key, names) {
  const items = names
    .map(name => `<a class="nav-dropdown-item" href="${filterUrl({ [key]: name })}">${name}</a>`)
    .join("");
  return `
      <div class="nav-dropdown">
        <button type="button" class="nav-dropdown-toggle" aria-haspopup="true" aria-expanded="false">
          ${label}
          <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON.chevron}</svg>
        </button>
        <div class="nav-dropdown-menu">${items}</div>
      </div>`;
}

function navbarTemplate(isHome, activeType) {
  return `
    <button type="button" class="nav-toggler" id="nav-toggler" aria-label="Mở menu"
            aria-expanded="false" aria-controls="nav-links">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">${ICON.menu}</svg>
    </button>

    <a href="./index.html" class="navbar-logo" aria-label="NesFilm - Trang chủ">
      <img src="./assets/logo.png" alt="NesFilm" />
    </a>

    <nav class="nav-links" id="nav-links">
      <a href="./index.html"${isHome ? ' class="active" aria-current="page"' : ""}>TRANG CHỦ</a>
      <a href="./browse.html?type=movie"${activeType === "movie" ? ' class="active" aria-current="page"' : ""}>PHIM LẺ</a>
      <a href="./browse.html?type=series"${activeType === "series" ? ' class="active" aria-current="page"' : ""}>PHIM BỘ</a>
${dropdownTemplate("THỂ LOẠI", "genre", GENRE_LIST)}${dropdownTemplate("QUỐC GIA", "country", COUNTRY_LIST)}
    </nav>

    <div class="nav-right">
      <form class="nav-search" action="./search.html" method="get" role="search">
        <button type="button" class="search-toggle" aria-label="Tìm kiếm phim" aria-expanded="false">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON.search}</svg>
        </button>
        <div class="search-field">
          <input name="q" type="search" placeholder="Tìm theo tên phim..." aria-label="Tìm theo tên phim" autocomplete="off" />
          <button type="button" class="search-close" aria-label="Đóng tìm kiếm">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true">${ICON.close}</svg>
          </button>
        </div>
        <div class="search-suggest" hidden></div>
      </form>
      <div id="avatar-action-container"></div>
    </div>`;
}

// Liên kết mạng xã hội / mã nguồn của dự án
const SOCIAL_LINKS = [
  { key: "github", label: "GitHub", icon: "fa-github", href: "https://github.com/thinhlephat1904/Nesfilm" },
  { key: "facebook", label: "Facebook", icon: "fa-facebook-f", href: "https://www.facebook.com/profile.php?id=61590571232532" },
  { key: "instagram", label: "Instagram", icon: "fa-instagram", href: "https://www.instagram.com/phatthinh1904/" },
];

const footerLinks = items => items.map(([text, href]) => `<li><a href="${href}">${text}</a></li>`).join("");

// Bố cục 4 cột: giới thiệu | khám phá | mục phổ biến | theo dõi (mạng xã hội)
function footerTemplate() {
  const tags = [
    ...["Hành Động", "Hài Hước", "Kinh Dị", "Tình Cảm", "Hoạt Hình", "Viễn Tưởng", "Cổ Trang", "Phiêu Lưu"].map(name => [name, filterUrl({ genre: name })]),
    ...["Hàn Quốc", "Trung Quốc", "Nhật Bản", "Âu Mỹ"].map(name => [name, filterUrl({ country: name })]),
  ];
  const socials = SOCIAL_LINKS.map(
    ({ key, label, icon, href }) =>
      `<a class="footer-social footer-social-${key}" target="_blank" rel="noopener noreferrer" href="${href}" aria-label="${label}" title="${label}"><i class="fa-brands ${icon}" aria-hidden="true"></i></a>`,
  ).join("");

  return `
  <div class="footer-inner">
    <div class="footer-col footer-about">
      <h3>NesFilm</h3>
      <p>NesFilm là nơi bạn khám phá và xem phim lẻ, phim bộ đủ thể loại từ nhiều quốc gia — miễn phí, nhanh và dễ dùng.</p>
      <a class="footer-readmore" target="_blank" rel="noopener noreferrer" href="${SOCIAL_LINKS[0].href}">Xem dự án <span aria-hidden="true">→</span></a>
    </div>

    <nav class="footer-col" aria-label="Khám phá">
      <h3>Khám phá</h3>
      <ul>${footerLinks([
        ["Trang chủ", "./index.html"],
        ["Phim lẻ", "./browse.html?type=movie"],
        ["Phim bộ", "./browse.html?type=series"],
        ["Tìm kiếm", "./search.html"],
        ["Tài khoản", "./account.html"],
      ])}</ul>
    </nav>

    <div class="footer-col">
      <h3>Mục phổ biến</h3>
      <div class="footer-tags">${tags.map(([text, href]) => `<a href="${href}">${text}</a>`).join("")}</div>
    </div>

    <div class="footer-col">
      <h3>Theo dõi chúng tôi</h3>
      <div class="footer-socials">${socials}</div>
    </div>
  </div>`;
}

// ---------- [3] Hiệu ứng cuộn: navbar trong suốt ở đầu trang, đậm lên khi cuộn ----------
const SCROLL_THRESHOLD = 50;

function initScrollEffect(navbar) {
  if (!navbar.classList.contains("navbar-overlay")) return; // navbar thường luôn nền đen
  const update = () => navbar.classList.toggle("scrolled", window.scrollY > SCROLL_THRESHOLD);
  window.addEventListener("scroll", update, { passive: true });
  update();
}

// ---------- [4] Khởi chạy ----------
const navbar = document.getElementById("site-navbar");
if (navbar) {
  const isHome = /(^|\/)(index\.html)?$/.test(location.pathname);
  // Trang Phim lẻ / Phim bộ: sáng đúng mục đang xem
  const activeType = location.pathname.endsWith("browse.html")
    ? new URLSearchParams(location.search).get("type") === "series" ? "series" : "movie"
    : "";
  navbar.innerHTML = navbarTemplate(isHome, activeType);
  initNavbar(navbar);
  initAuth();
  initScrollEffect(navbar);
}

const footer = document.getElementById("site-footer");
if (footer) footer.innerHTML = footerTemplate();
