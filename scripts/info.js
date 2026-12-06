// =====================================================================
// INFO — trang chi tiết phim (info.html?id=...)
//   [1] Thông tin: ảnh bìa, poster, tên, điểm, mô tả, thông tin chi tiết, thể loại
//   [2] Diễn viên (ảnh + vai diễn)   [3] Nhận xét & đánh giá   [4] Phim tương tự
//   [5] Khởi chạy
// =====================================================================
import {
  loadMovieById,
  loadSimilar,
  hideLoading,
  renderMovieCards,
  showMessage,
  buildWatchUrl,
  buildEditUrl,
} from "./data-service.js";
import { isLoggedIn, TYPE_LABEL, castName, castPhoto, formatRuntime, formatDate } from "./utils.js";
import { getSummary } from "./reviews.js";
import { initReviews, starsEl } from "./reviews-ui.js";

const SIMILAR_LIMIT = 6;
const $ = selector => document.querySelector(selector);

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// ---------- [1] Thông tin phim ----------
// Một dòng "Nhãn: giá trị" trong khung thông tin chi tiết (bỏ qua nếu chưa có giá trị)
function addFact(list, label, value) {
  if (!value) return;
  const row = el("div");
  row.append(el("dt", "", label), el("dd", "", value));
  list.appendChild(row);
}

function renderFacts(movie) {
  const isSeries = movie.type === "series";
  const facts = $("#movie-facts");
  facts.replaceChildren();
  addFact(facts, "Ngày ra mắt", formatDate(movie.release_date));
  addFact(facts, "Thời lượng", formatRuntime(movie.runtime, isSeries));
  if (isSeries) {
    addFact(facts, "Số mùa", movie.seasons ? `${movie.seasons} mùa` : "");
    addFact(facts, "Số tập", movie.episodes ? `${movie.episodes} tập` : "");
  }
  addFact(facts, "Quốc gia", movie.country);
  addFact(facts, isSeries ? "Sáng tạo" : "Đạo diễn", movie.director);
}

// Điểm của người xem trên NesFilm (từ nhận xét) + điểm TMDB nếu có
function renderRatings(movie) {
  const box = $("#movie-ratings");
  const { average, count } = getSummary(movie.id);
  box.replaceChildren(starsEl(average), el("span", "", count ? `${average.toFixed(1)}/5 · ${count} đánh giá` : "Chưa có đánh giá"));
  if (movie.rating) box.appendChild(el("span", "tmdb-score", `TMDB ${movie.rating}/10`));
}

function renderDetails(movie) {
  document.title = `${movie.title} · NesFilm`;
  $("#type-badge").textContent = TYPE_LABEL[movie.type] || TYPE_LABEL.movie;
  $("#movie-title").textContent = movie.title;
  $("#movie-description").textContent = movie.overview || "Chưa có mô tả cho phim này.";
  $("#preview-img").src = movie.poster;
  $(".background-img").style.backgroundImage = `url("${movie.backdrop}")`; // ảnh bìa
  $("#watch-now-btn").href = buildWatchUrl(movie.id);
  renderFacts(movie);
  renderRatings(movie);

  // Nút "Sửa phim": chỉ hiện khi đã đăng nhập
  const editBtn = $("#edit-movie-btn");
  editBtn.href = buildEditUrl(movie.id);
  editBtn.hidden = !isLoggedIn();

  $("#genres").replaceChildren(...(movie.genres || []).map(genre => el("span", "", genre)));
}

// ---------- [2] Diễn viên ----------
function createCastCard(person) {
  const card = el("div", "cast-card");
  const name = castName(person);
  const photo = castPhoto(person);
  let avatar;
  if (photo) {
    avatar = el("img", "cast-photo");
    avatar.src = photo;
    avatar.alt = name;
    avatar.loading = "lazy";
    avatar.addEventListener("error", () => avatar.replaceWith(initialAvatar(name)), { once: true });
  } else {
    avatar = initialAvatar(name);
  }
  card.append(avatar, el("strong", "cast-name", name));
  return card;
}

// Không có ảnh thì dùng vòng tròn chữ cái đầu
function initialAvatar(name) {
  const avatar = el("div", "cast-photo cast-initial", name.trim().charAt(0).toUpperCase());
  avatar.setAttribute("aria-hidden", "true");
  return avatar;
}

function renderCast(movie) {
  const grid = $(".casts-grid");
  const cast = (movie.cast || []).filter(person => castName(person));
  grid.replaceChildren(
    ...(cast.length ? cast.map(createCastCard) : [el("p", "muted-status", "Chưa có thông tin diễn viên.")]),
  );
}

// ---------- [4] Phim tương tự ----------
async function renderSimilar(movie) {
  const similar = await loadSimilar(movie, SIMILAR_LIMIT);
  if (!similar.length) return;
  const heading = el("h3", "section-title", "Phim tương tự");
  const list = el("div");
  renderMovieCards(list, similar);
  $("#similar").replaceChildren(heading, list);
}

// ---------- [5] Khởi chạy ----------
async function main() {
  const title = $("#movie-title");
  try {
    const movieId = new URLSearchParams(location.search).get("id"); // info.html?id=101 -> "101"
    const movie = await loadMovieById(movieId);
    if (!movie) {
      showMessage(title, "Không tìm thấy phim. Hãy kiểm tra id trên URL.");
      return;
    }
    renderDetails(movie);
    renderCast(movie);
    initReviews($("#reviews"), movie); // [3] nhận xét & đánh giá
    window.addEventListener("reviews:changed", () => renderRatings(movie)); // điểm cập nhật ngay khi gửi đánh giá
    hideLoading(); // hiện nội dung chính ngay, phim tương tự tải sau
    await renderSimilar(movie).catch(() => {}); // lỗi phim tương tự không làm hỏng cả trang
  } catch (error) {
    showMessage(title, `Lỗi: ${error.message}`);
  } finally {
    hideLoading();
  }
}

main();
