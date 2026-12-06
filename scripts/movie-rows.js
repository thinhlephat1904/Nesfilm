// =====================================================================
// MOVIE-ROWS — các section phim dạng MỘT hàng cuộn ngang, dùng chung cho
// trang chủ (home.js) và trang Phim lẻ / Phim bộ (browse.js)
//   - Kéo bằng chuột trên máy tính, vuốt trên điện thoại, hoặc bấm nút mũi tên
//   - createSection({ heading, movies }) tạo 1 section;  renderSections(target, sections) vẽ nhiều section
// =====================================================================
import { createMovieCard } from "./data-service.js";

const DRAG_THRESHOLD = 5; // kéo quá 5px mới tính là "kéo" (để vẫn bấm được vào phim)
const SCROLL_STEP = 0.8; // mũi tên cuộn 80% chiều rộng hàng

// Kéo bằng chuột trên máy tính. Cảm ứng đã có vuốt ngang sẵn của trình duyệt.
function enableDragScroll(row) {
  let down = false;
  let moved = false;
  let startX = 0;
  let startLeft = 0;

  row.addEventListener("mousedown", event => {
    if (event.button !== 0) return;
    down = true;
    moved = false;
    startX = event.pageX;
    startLeft = row.scrollLeft;
  });
  window.addEventListener("mousemove", event => {
    if (!down) return;
    const distance = event.pageX - startX;
    if (!moved && Math.abs(distance) > DRAG_THRESHOLD) {
      moved = true;
      row.classList.add("is-dragging");
    }
    if (moved) row.scrollLeft = startLeft - distance;
  });
  window.addEventListener("mouseup", () => {
    down = false;
    row.classList.remove("is-dragging");
  });
  // Vừa kéo xong thì không mở phim (click xảy ra ngay sau mouseup)
  row.addEventListener(
    "click",
    event => {
      if (moved) {
        event.preventDefault();
        event.stopPropagation();
      }
    },
    true,
  );
}

function createArrow(direction, label) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "row-arrow";
  button.setAttribute("aria-label", label);
  const icon = document.createElement("i");
  icon.className = `fa-solid fa-chevron-${direction}`;
  icon.setAttribute("aria-hidden", "true");
  button.appendChild(icon);
  return button;
}

export function createSection({ heading, movies }) {
  const section = document.createElement("section");
  section.className = "section";

  const title = document.createElement("h2");
  title.className = "section-title";
  title.textContent = heading;

  const prev = createArrow("left", `Cuộn trái: ${heading}`);
  const next = createArrow("right", `Cuộn phải: ${heading}`);
  const arrows = document.createElement("div");
  arrows.className = "row-arrows";
  arrows.append(prev, next);

  const head = document.createElement("div");
  head.className = "section-head";
  head.append(title, arrows);

  const row = document.createElement("div");
  row.className = "movie-row";
  movies.forEach(movie => row.appendChild(createMovieCard(movie)));

  const updateArrows = () => {
    prev.disabled = row.scrollLeft <= 1;
    next.disabled = row.scrollLeft + row.clientWidth >= row.scrollWidth - 1;
  };
  prev.addEventListener("click", () => row.scrollBy({ left: -row.clientWidth * SCROLL_STEP, behavior: "smooth" }));
  next.addEventListener("click", () => row.scrollBy({ left: row.clientWidth * SCROLL_STEP, behavior: "smooth" }));
  row.addEventListener("scroll", updateArrows, { passive: true });
  window.addEventListener("resize", updateArrows);

  enableDragScroll(row);
  section.append(head, row);
  requestAnimationFrame(updateArrows); // tính trạng thái mũi tên sau khi đã dựng xong
  return section;
}

export function renderSections(target, sections) {
  target.replaceChildren(...sections.map(createSection));
}
