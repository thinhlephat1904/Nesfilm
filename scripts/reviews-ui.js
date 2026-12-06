// =====================================================================
// REVIEWS-UI — giao diện Nhận xét & Đánh giá (dùng ở info.html và watch.html)
//   [1] Tiện ích vẽ sao   [2] Tóm tắt điểm   [3] Form gửi đánh giá
//   [4] Danh sách nhận xét   [5] Khởi tạo
// Mọi nội dung người dùng nhập đều đưa vào bằng textContent (không chèn HTML).
// =====================================================================
import { getCurrentUser, displayName, formatDate } from "./utils.js";
import { getReviews, getSummary, getUserReview, saveReview, deleteReview, MAX_TEXT } from "./reviews.js";

// ---------- [1] Tiện ích ----------
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// Hàng 5 ngôi sao, tô đậm `value` ngôi (làm tròn)
export function starsEl(value) {
  const row = el("span", "stars");
  row.setAttribute("role", "img");
  row.setAttribute("aria-label", `${value} trên 5 sao`);
  for (let i = 1; i <= 5; i++) {
    const star = el("i", `fa-solid fa-star${i <= Math.round(value) ? " on" : ""}`);
    star.setAttribute("aria-hidden", "true");
    row.appendChild(star);
  }
  return row;
}

// ---------- [2] Tóm tắt điểm ----------
function renderSummary(movieId) {
  const { average, count, counts } = getSummary(movieId);
  const box = el("div", "rv-summary");

  const score = el("div", "rv-score");
  score.append(el("strong", "", count ? average.toFixed(1) : "–"), starsEl(average), el("small", "", count ? `${count} đánh giá` : "Chưa có đánh giá"));

  const bars = el("div", "rv-bars");
  for (let star = 5; star >= 1; star--) {
    const row = el("div", "rv-bar-row");
    const track = el("div", "rv-bar");
    const fill = el("span");
    fill.style.width = count ? `${(counts[star] / count) * 100}%` : "0%";
    track.appendChild(fill);
    row.append(el("span", "rv-bar-label", `${star} sao`), track, el("span", "rv-bar-count", String(counts[star])));
    bars.appendChild(row);
  }
  box.append(score, bars);
  return box;
}

// ---------- [3] Form gửi đánh giá ----------
function renderForm(movieId, onChange) {
  const user = getCurrentUser();
  if (!user) {
    const box = el("div", "rv-login");
    const link = el("a", "", "Đăng nhập");
    link.href = "./login.html";
    box.append(link, document.createTextNode(" để đánh giá và viết nhận xét cho phim này."));
    return box;
  }

  const existing = getUserReview(movieId, user.username);
  let rating = existing?.rating || 0;

  const form = el("form", "rv-form");
  form.noValidate = true;
  form.appendChild(el("h3", "", existing ? "Đánh giá của bạn" : "Viết đánh giá của bạn"));

  // Chọn sao: 5 nút, hỗ trợ bàn phím và chạm trên điện thoại
  const picker = el("div", "rv-picker");
  picker.setAttribute("role", "radiogroup");
  picker.setAttribute("aria-label", "Chọn số sao");
  const buttons = [1, 2, 3, 4, 5].map(value => {
    const button = el("button", "rv-star");
    button.type = "button";
    button.setAttribute("role", "radio");
    button.setAttribute("aria-label", `${value} sao`);
    button.innerHTML = '<i class="fa-solid fa-star" aria-hidden="true"></i>'; // chuỗi tĩnh
    button.addEventListener("click", () => setRating(value));
    button.addEventListener("mouseenter", () => paint(value));
    return button;
  });
  picker.addEventListener("mouseleave", () => paint(rating));
  picker.append(...buttons);

  function paint(value) {
    buttons.forEach((button, index) => button.classList.toggle("on", index < value));
  }
  function setRating(value) {
    rating = value;
    buttons.forEach((button, index) => button.setAttribute("aria-checked", String(index + 1 === value)));
    paint(value);
    error.textContent = "";
  }

  const text = el("textarea");
  text.rows = 4;
  text.maxLength = MAX_TEXT;
  text.placeholder = "Chia sẻ cảm nhận của bạn về bộ phim… (không bắt buộc)";
  text.value = existing?.text || "";
  const counter = el("small", "rv-counter", `${text.value.length}/${MAX_TEXT}`);
  text.addEventListener("input", () => (counter.textContent = `${text.value.length}/${MAX_TEXT}`));

  const error = el("p", "rv-error");
  error.setAttribute("role", "alert");

  const actions = el("div", "rv-actions");
  const submit = el("button", "btn btn-accent", existing ? "Cập nhật đánh giá" : "Gửi đánh giá");
  submit.type = "submit";
  actions.appendChild(submit);
  if (existing) {
    const remove = el("button", "btn btn-ghost", "Xóa đánh giá");
    remove.type = "button";
    remove.addEventListener("click", () => {
      if (!confirm("Xóa đánh giá của bạn cho phim này?")) return;
      deleteReview(movieId, user.username);
      onChange();
    });
    actions.appendChild(remove);
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    if (!rating) {
      error.textContent = "Vui lòng chọn số sao từ 1 đến 5.";
      return;
    }
    try {
      saveReview(movieId, { username: user.username, name: displayName(user), rating, text: text.value });
      onChange();
    } catch {
      error.textContent = "Không lưu được (bộ nhớ trình duyệt đầy hoặc bị chặn).";
    }
  });

  setRating(rating);
  if (!rating) buttons.forEach(button => button.setAttribute("aria-checked", "false"));
  form.append(picker, text, counter, error, actions);
  return form;
}

// ---------- [4] Danh sách nhận xét ----------
function renderList(movieId) {
  const reviews = getReviews(movieId);
  const list = el("div", "rv-list");
  if (!reviews.length) {
    list.appendChild(el("p", "muted-status", "Chưa có nhận xét nào. Hãy là người đầu tiên!"));
    return list;
  }
  reviews.forEach(review => {
    const item = el("article", "rv-item");
    const avatar = el("div", "rv-avatar", (review.name || "?").trim().charAt(0).toUpperCase());
    avatar.setAttribute("aria-hidden", "true");
    const head = el("div", "rv-head");
    head.append(el("strong", "", review.name || review.username), starsEl(review.rating), el("time", "", formatDate(new Date(review.createdAt).toISOString().slice(0, 10))));
    const body = el("div", "rv-body");
    body.appendChild(head);
    if (review.text) body.appendChild(el("p", "", review.text));
    item.append(avatar, body);
    list.appendChild(item);
  });
  return list;
}

// ---------- [5] Khởi tạo ----------
export function initReviews(container, movie) {
  if (!container) return;
  const draw = () => {
    const title = el("h2", "section-title", "Đánh giá & nhận xét");
    container.replaceChildren(title, renderSummary(movie.id), renderForm(movie.id, draw), renderList(movie.id));
    window.dispatchEvent(new CustomEvent("reviews:changed", { detail: { movieId: movie.id } })); // để trang cập nhật điểm trung bình
  };
  draw();
}
