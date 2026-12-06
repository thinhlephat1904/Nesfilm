// =====================================================================
// NAVBAR — hành vi của thanh điều hướng (markup nằm ở layout.js)
//   [1] Nút hamburger (màn hình nhỏ)
//   [2] Menu xổ xuống "THỂ LOẠI" và "QUỐC GIA"
//   [3] Tìm kiếm: gợi ý phim theo tên (cục bộ + API), Enter để sang search.html
// Menu người dùng (icon tài khoản / đăng xuất) nằm ở auth.js.
// =====================================================================
import { searchAll, movieLink } from "./data-service.js";
import { debounce } from "./utils.js";

const MOBILE_BREAKPOINT = 1000; // trùng với @media trong navbar.css
const MAX_SUGGESTIONS = 6;

let navbar = null;

export function initNavbar(element) {
  navbar = element;
  initMobileMenu();
  initDropdowns();
  initSearch();
}

// ---------- [1] Hamburger ----------
function initMobileMenu() {
  const toggler = navbar.querySelector(".nav-toggler");
  const links = navbar.querySelector(".nav-links");
  if (!toggler || !links) return;

  const setOpen = open => {
    navbar.classList.toggle("menu-open", open);
    toggler.setAttribute("aria-expanded", String(open));
    toggler.setAttribute("aria-label", open ? "Đóng menu" : "Mở menu");
  };

  toggler.addEventListener("click", () => setOpen(!navbar.classList.contains("menu-open")));

  // Bấm vào một liên kết (không phải nút THỂ LOẠI) thì đóng menu
  links.addEventListener("click", event => {
    if (event.target.closest("a")) setOpen(false);
  });
  document.addEventListener("click", event => {
    if (!navbar.contains(event.target)) setOpen(false);
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") setOpen(false);
  });
  window.addEventListener("resize", () => {
    if (window.innerWidth > MOBILE_BREAKPOINT) setOpen(false);
  });
}

// ---------- [2] Menu xổ xuống (thể loại, quốc gia): mở cái này thì đóng cái kia ----------
function initDropdowns() {
  const dropdowns = [...navbar.querySelectorAll(".nav-dropdown")];

  const setOpen = (dropdown, open) => {
    dropdown.classList.toggle("open", open);
    dropdown.querySelector(".nav-dropdown-toggle").setAttribute("aria-expanded", String(open));
  };
  const closeAll = except => dropdowns.forEach(item => item !== except && setOpen(item, false));

  dropdowns.forEach(dropdown => {
    dropdown.querySelector(".nav-dropdown-toggle").addEventListener("click", () => {
      const open = !dropdown.classList.contains("open");
      closeAll(dropdown);
      setOpen(dropdown, open);
    });
  });
  document.addEventListener("click", event => {
    dropdowns.forEach(dropdown => !dropdown.contains(event.target) && setOpen(dropdown, false));
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeAll();
  });
}

// ---------- [3] Tìm kiếm ----------
function initSearch() {
  const form = navbar.querySelector(".nav-search");
  const toggle = form?.querySelector(".search-toggle");
  const input = form?.querySelector("input[name='q']");
  const closeBtn = form?.querySelector(".search-close");
  const suggest = form?.querySelector(".search-suggest");
  if (!form || !toggle || !input || !suggest) return;

  let activeIndex = -1;

  function openSearch() {
    form.classList.add("open");
    navbar.classList.add("search-open");
    toggle.setAttribute("aria-expanded", "true");
    requestAnimationFrame(() => input.focus());
  }

  function closeSearch() {
    form.classList.remove("open");
    navbar.classList.remove("search-open");
    toggle.setAttribute("aria-expanded", "false");
    hideSuggest();
  }

  function hideSuggest() {
    suggest.hidden = true;
    suggest.replaceChildren();
    activeIndex = -1;
  }

  function items() {
    return [...suggest.querySelectorAll(".suggest-item")];
  }

  function setActive(index) {
    const list = items();
    if (!list.length) return;
    activeIndex = (index + list.length) % list.length;
    list.forEach((item, i) => item.classList.toggle("active", i === activeIndex));
    list[activeIndex].scrollIntoView({ block: "nearest" });
  }

  function createSuggestItem(movie) {
    const a = document.createElement("a");
    a.className = "suggest-item";
    a.href = movieLink(movie);

    const img = document.createElement("img");
    img.src = movie.poster;
    img.alt = "";
    img.loading = "lazy";

    const text = document.createElement("span");
    text.className = "suggest-text";
    const title = document.createElement("span");
    title.className = "suggest-title";
    title.textContent = movie.title;
    const meta = document.createElement("span");
    meta.className = "suggest-meta";
    const year = String(movie.release_date || "").slice(0, 4);
    meta.textContent = [year, (movie.genres || []).join(", ")].filter(Boolean).join(" · ");

    text.append(title, meta);
    a.append(img, text);
    return a;
  }

  async function renderSuggest() {
    const query = input.value.trim();
    if (!query) return hideSuggest();

    let results = null;
    try {
      results = await searchAll(query);
    } catch {} // không tải được dữ liệu -> báo lỗi bên dưới
    if (input.value.trim() !== query) return; // người dùng đã gõ tiếp, bỏ kết quả cũ

    suggest.replaceChildren();
    activeIndex = -1;

    if (!results) {
      const msg = document.createElement("p");
      msg.className = "suggest-empty";
      msg.textContent = "Không tải được danh sách phim. Hãy mở bằng Live Server.";
      suggest.appendChild(msg);
    } else {
      if (!results.length) {
        const msg = document.createElement("p");
        msg.className = "suggest-empty";
        msg.textContent = "Không tìm thấy phim nào.";
        suggest.appendChild(msg);
      } else {
        results.slice(0, MAX_SUGGESTIONS).forEach(movie => suggest.appendChild(createSuggestItem(movie)));
        const all = document.createElement("a");
        all.className = "suggest-all";
        all.href = `./search.html?q=${encodeURIComponent(query)}`;
        all.textContent = `Xem tất cả kết quả (${results.length})`;
        suggest.appendChild(all);
      }
    }
    suggest.hidden = false;
  }

  // Bấm kính lúp: đang đóng -> mở; đang mở và có chữ -> tìm; đang mở và trống -> đóng
  toggle.addEventListener("click", () => {
    if (!form.classList.contains("open")) openSearch();
    else if (input.value.trim()) form.requestSubmit();
    else closeSearch();
  });

  closeBtn?.addEventListener("click", () => {
    input.value = "";
    closeSearch();
    toggle.focus();
  });

  input.addEventListener("input", debounce(renderSuggest, 250)); // đỡ gọi API mỗi phím gõ
  input.addEventListener("focus", () => {
    if (input.value.trim()) renderSuggest();
  });

  input.addEventListener("keydown", event => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive(activeIndex + 1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive(activeIndex - 1);
    } else if (event.key === "Escape") {
      closeSearch();
      toggle.focus();
    }
  });

  form.addEventListener("submit", event => {
    const query = input.value.trim();
    if (!query) {
      event.preventDefault();
      input.focus();
      return;
    }
    // Đang chọn một gợi ý bằng phím mũi tên -> mở thẳng phim đó
    const active = items()[activeIndex];
    if (active) {
      event.preventDefault();
      location.href = active.href;
    }
    // Ngược lại: form GET tự chuyển sang search.html?q=...
  });

  // Bấm ra ngoài thì đóng
  document.addEventListener("click", event => {
    if (!form.contains(event.target)) closeSearch();
  });
}
