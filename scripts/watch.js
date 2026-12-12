// =====================================================================
// WATCH — trang xem phim (watch.html?id=...&ep=...)
// Trang này phát VIDEO MINH HỌA CC0, KHÔNG phải nội dung phim thương mại.
//   [1] Thông tin phim + nhúng trình phát   [2] Chọn tập (phim bộ)
//   [3] Phim tương tự   [4] Khởi chạy (kèm Nhận xét & đánh giá)
// =====================================================================
import { loadMovieById, loadSimilar, hideLoading, renderMovieCards } from "./data-service.js";
import { TYPE_LABEL, formatRuntime, formatDate } from "./utils.js";
import { initReviews } from "./reviews-ui.js";

const SIMILAR_LIMIT = 4;
const MAX_EPISODE_BUTTONS = 100; // phim bộ rất dài thì chỉ hiện 100 tập đầu
const $ = selector => document.querySelector(selector);

// ---------- [1] Thông tin phim + trình phát ----------
function playEpisode(movie, episode) {
  // encodeURIComponent giúp tiêu đề có dấu/khoảng trắng không làm hỏng URL
  const label = episode ? `${movie.title} — Tập ${episode}` : movie.title;
  $(".iframe-container iframe").src = `./player.html?title=${encodeURIComponent(label)}`;
}

function renderMovie(movie) {
  document.title = `Xem ${movie.title} · NesFilm`;
  $("#movie-title").textContent = movie.title;
  $("#movie-description").textContent = movie.overview || "Chưa có mô tả cho phim này.";
  const parts = [
    TYPE_LABEL[movie.type] || TYPE_LABEL.movie,
    `Ngày ra mắt: ${formatDate(movie.release_date)}`,
    formatRuntime(movie.runtime, movie.type === "series"),
    movie.country,
  ];
  $("#release-date").textContent = parts.filter(Boolean).join(" · ");
}

// ---------- [2] Chọn tập (chỉ với phim bộ) ----------
function renderEpisodes(movie) {
  const box = $("#episodes");
  const total = Math.min(Number(movie.episodes) || 0, MAX_EPISODE_BUTTONS);
  if (movie.type !== "series" || !total) {
    playEpisode(movie, 0);
    return;
  }

  const requested = Number(new URLSearchParams(location.search).get("ep")) || 1;
  let current = Math.min(Math.max(requested, 1), total);

  const title = document.createElement("h3");
  title.textContent = `Danh sách tập (${movie.episodes} tập)`;
  const list = document.createElement("div");
  list.className = "episode-list";

  const buttons = Array.from({ length: total }, (_, index) => {
    const number = index + 1;
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = number;
    button.setAttribute("aria-label", `Tập ${number}`);
    button.addEventListener("click", () => select(number));
    return button;
  });
  list.append(...buttons);
  box.replaceChildren(title, list);
  box.hidden = false;

  function select(number) {
    current = number;
    buttons.forEach((button, index) => button.classList.toggle("active", index + 1 === number));
    playEpisode(movie, number);
    const url = new URL(location.href);
    url.searchParams.set("ep", number);
    history.replaceState(null, "", url); // tải lại trang vẫn đúng tập đang xem
  }
  select(current);
}

// ---------- [3] Phim tương tự ----------
async function renderSimilar(movie) {
  const similar = await loadSimilar(movie, SIMILAR_LIMIT);
  if (!similar.length) return;
  const heading = document.createElement("h3");
  heading.className = "section-title";
  heading.textContent = "Phim tương tự";
  const list = document.createElement("div");
  renderMovieCards(list, similar);
  $("#similar").replaceChildren(heading, list);
}

// ---------- [4] Khởi chạy ----------
async function main() {
  const title = $("#movie-title");
  try {
    const movieId = new URLSearchParams(location.search).get("id"); // watch.html?id=tmdb-123
    const movie = await loadMovieById(movieId);
    if (!movie) {
      title.textContent = "Không tìm thấy phim. Hãy kiểm tra id trên URL.";
      return;
    }
    renderMovie(movie);
    renderEpisodes(movie);
    initReviews($("#reviews"), movie);
    hideLoading();
    await renderSimilar(movie).catch(() => {});
  } catch (error) {
    title.textContent = `Lỗi: ${error.message}`;
  } finally {
    hideLoading();
  }
}

main();
