// =====================================================================
// REVIEWS-UI — giao diện Nhận xét & Đánh giá (dùng ở info.html và watch.html)
//   [1] Tiện ích vẽ sao   [2] Tóm tắt điểm (bấm thanh sao để lọc)   [3] Form gửi đánh giá
//   [4] Danh sách nhận xét (sắp xếp, lọc, xem thêm, xóa)   [5] Khởi tạo
// Quyền xóa: chủ nhận xét, hoặc Admin (xóa được mọi nhận xét).
// Mọi nội dung người dùng nhập đều đưa vào bằng textContent (không chèn HTML).
// =====================================================================
import { getCurrentUser, getUsers, displayName, formatDate } from "./utils.js";
import { getReviews, getSummary, getUserReview, saveReview, deleteReview, deleteReviewById, canDeleteReview, MAX_TEXT } from "./reviews.js";

const PAGE_SIZE = 5; // số nhận xét hiện mỗi lần bấm "Xem thêm"
const SORTS = {
  newest: ["Mới nhất", (a, b) => b.createdAt - a.createdAt],
  high: ["Sao cao nhất", (a, b) => b.rating - a.rating || b.createdAt - a.createdAt],
  low: ["Sao thấp nhất", (a, b) => a.rating - b.rating || b.createdAt - a.createdAt],
};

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
function renderSummary(movieId, state, onFilter) {
  const { average, count, counts } = getSummary(movieId);
  const box = el("div", "rv-summary");

  const score = el("div", "rv-score");
  score.append(el("strong", "", count ? average.toFixed(1) : "–"), starsEl(average), el("small", "", count ? `${count} đánh giá` : "Chưa có đánh giá"));

  const bars = el("div", "rv-bars");
  for (let star = 5; star >= 1; star--) {
    const row = el("button", "rv-bar-row");
    row.type = "button";
    row.disabled = !counts[star];
    row.classList.toggle("active", state.stars === star);
    row.setAttribute("aria-pressed", String(state.stars === star));
    row.title = counts[star] ? `Chỉ xem nhận xét ${star} sao` : "";
    row.addEventListener("click", () => {
      state.stars = state.stars === star ? 0 : star; // bấm lần nữa để bỏ lọc
      state.shown = PAGE_SIZE;
      onFilter();
    });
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
// Avatar/tên lấy theo hồ sơ HIỆN TẠI của tài khoản (đổi tên / ảnh thì nhận xét cũ cũng đổi theo)
function makeAvatar(name, avatarUrl) {
  const avatar = el("div", "rv-avatar");
  avatar.setAttribute("aria-hidden", "true");
  if (typeof avatarUrl === "string" && avatarUrl.startsWith("data:image/")) {
    const img = el("img");
    img.src = avatarUrl;
    img.alt = "";
    avatar.appendChild(img);
  } else {
    avatar.textContent = (name || "?").trim().charAt(0).toUpperCase();
  }
  return avatar;
}

// Một nhận xét. options: { badge, mine, onDelete }
function reviewItem(review, { badge = "", mine = false, onDelete = null, account = null } = {}) {
  const name = account ? displayName(account) : review.name || review.username;
  const item = el("article", `rv-item${mine ? " rv-mine" : ""}`);
  const head = el("div", "rv-head");
  head.append(el("strong", "", name));
  if (mine) head.appendChild(el("span", "rv-badge rv-badge-mine", "Của bạn"));
  if (badge) head.appendChild(el("span", "rv-badge", badge));
  if (review.rating) head.appendChild(starsEl(review.rating));
  if (review.createdAt) head.appendChild(el("time", "", formatDate(new Date(review.createdAt).toISOString().slice(0, 10))));
  if (review.editedAt) head.appendChild(el("small", "rv-edited", "(đã chỉnh sửa)"));
  if (onDelete) {
    const remove = el("button", "btn-icon rv-delete");
    remove.type = "button";
    remove.title = mine ? "Xóa nhận xét của bạn" : "Xóa nhận xét này (Admin)";
    remove.setAttribute("aria-label", remove.title);
    remove.innerHTML = '<i class="fa-solid fa-trash" aria-hidden="true"></i>'; // chuỗi tĩnh
    remove.addEventListener("click", onDelete);
    head.appendChild(remove);
  }
  const body = el("div", "rv-body");
  body.appendChild(head);
  if (review.text) body.appendChild(el("p", "", review.text));
  item.append(makeAvatar(name, account?.avatar), body);
  return item;
}

// Nhận xét của người dùng TMDB (chỉ có khi phim lấy từ API / nhập từ TMDB): hiển thị riêng, không tính vào điểm NesFilm
function renderTmdbReviews(movie) {
  const reviews = (movie.tmdb_reviews || []).filter(review => review.text);
  if (!reviews.length) return null;
  const box = el("div", "rv-list rv-tmdb");
  box.appendChild(el("h3", "rv-subtitle", "Nhận xét từ TMDB"));
  reviews.forEach(review => box.appendChild(reviewItem(review, "TMDB")));
  return box;
}

// Thanh công cụ: sắp xếp + (nếu đang lọc) nút bỏ lọc
function renderToolbar(state, total, onChange) {
  const bar = el("div", "rv-toolbar");
  bar.appendChild(el("span", "rv-total", state.stars ? `${total} nhận xét ${state.stars} sao` : `${total} nhận xét`));
  if (state.stars) {
    const clear = el("button", "btn btn-sm btn-outline rv-chip", `Bỏ lọc ${state.stars} sao ✕`);
    clear.type = "button";
    clear.addEventListener("click", () => {
      state.stars = 0;
      state.shown = PAGE_SIZE;
      onChange();
    });
    bar.appendChild(clear);
  }
  const select = el("select", "rv-sort");
  select.setAttribute("aria-label", "Sắp xếp nhận xét");
  Object.entries(SORTS).forEach(([key, [label]]) => {
    const option = el("option", "", label);
    option.value = key;
    option.selected = key === state.sort;
    select.appendChild(option);
  });
  select.addEventListener("change", () => {
    state.sort = select.value;
    state.shown = PAGE_SIZE;
    onChange();
  });
  bar.appendChild(select);
  return bar;
}

// Trả về mảng node: thanh công cụ, danh sách, nút "Xem thêm"
function renderList(movieId, state, onView, onDataChange) {
  const all = getReviews(movieId);
  if (!all.length) return [el("p", "muted-status", "Chưa có nhận xét nào. Hãy là người đầu tiên!")];

  const me = getCurrentUser();
  const accounts = new Map(getUsers().map(user => [user.username, user]));
  const filtered = all.filter(review => !state.stars || review.rating === state.stars).sort(SORTS[state.sort][1]);
  // Nhận xét của chính mình luôn ghim lên đầu
  const mineFirst = [...filtered.filter(r => me && r.username === me.username), ...filtered.filter(r => !(me && r.username === me.username))];

  const list = el("div", "rv-list");
  if (!mineFirst.length) list.appendChild(el("p", "muted-status", "Không có nhận xét nào ở mức sao này."));
  mineFirst.slice(0, state.shown).forEach(review => {
    const mine = Boolean(me) && review.username === me.username;
    const onDelete = canDeleteReview(review, me)
      ? () => {
          const message = mine ? "Xóa đánh giá của bạn cho phim này?" : `Xóa nhận xét của “${review.name || review.username}”?`;
          if (!confirm(message)) return;
          try {
            deleteReviewById(movieId, review.id);
            onDataChange();
          } catch (error) {
            alert(error.message || "Không xóa được nhận xét.");
          }
        }
      : null;
    list.appendChild(reviewItem(review, { mine, onDelete, account: accounts.get(review.username) }));
  });

  const nodes = [renderToolbar(state, filtered.length, onView), list];
  const remaining = mineFirst.length - state.shown;
  if (remaining > 0) {
    const more = el("button", "btn btn-ghost rv-more", `Xem thêm (${remaining})`);
    more.type = "button";
    more.addEventListener("click", () => {
      state.shown += PAGE_SIZE;
      onView();
    });
    nodes.push(more);
  }
  return nodes;
}

// ---------- [5] Khởi tạo ----------
export function initReviews(container, movie) {
  if (!container) return;
  const state = { sort: "newest", stars: 0, shown: PAGE_SIZE };
  const summaryBox = el("div");
  const formBox = el("div");
  const listBox = el("div", "rv-listbox");

  // Chỉ vẽ lại điểm + danh sách (đổi lọc / sắp xếp / xem thêm) — KHÔNG đụng form để không mất chữ đang gõ
  function drawView() {
    summaryBox.replaceChildren(renderSummary(movie.id, state, drawView));
    listBox.replaceChildren(...renderList(movie.id, state, drawView, drawAll));
  }
  // Vẽ lại tất cả (sau khi gửi / sửa / xóa đánh giá)
  function drawAll() {
    formBox.replaceChildren(renderForm(movie.id, drawAll));
    drawView();
    window.dispatchEvent(new CustomEvent("reviews:changed", { detail: { movieId: movie.id } })); // để trang cập nhật điểm trung bình
  }

  container.replaceChildren(el("h2", "section-title", "Đánh giá & nhận xét"), summaryBox, formBox, listBox);
  drawAll();
  const fromTmdb = renderTmdbReviews(movie);
  if (fromTmdb) container.appendChild(fromTmdb);
}
