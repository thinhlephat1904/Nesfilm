// =====================================================================
// HOME — trang chủ
//   [1] Hero (banner) tự đổi phim
//   [2] Các section phim: MỘT hàng cuộn ngang mỗi section (code ở movie-rows.js)
//   [3] Khởi chạy: tải phim (API hoặc dữ liệu mẫu) rồi vẽ hero + section
// =====================================================================
import { loadHomeSections, movieLink, buildWatchUrl, hideLoading } from "./data-service.js";
import { renderSections } from "./movie-rows.js";

// ---------- [1] Hero ----------
const HERO_INTERVAL = 5000; // 5 giây đổi phim 1 lần
const HERO_COUNT = 5;
const FADE_TIME = 500; // = thời gian transition trong home.css

let heroMovies = [];
let heroIndex = 0;
let heroTimer = null;

function fillHero(movie) {
  document.querySelector("#hero-image").src = movie.backdrop;
  document.querySelector("#hero-preview-image").src = movie.poster;
  document.querySelector("#hero-title").textContent = movie.title;
  document.querySelector("#hero-description").textContent = movie.overview || "Chưa có mô tả cho phim này.";
  document.querySelector("#view-info-btn").href = movieLink(movie);
  document.querySelector("#watch-now-btn").href = buildWatchUrl(movie.id);
}

function updateDots() {
  document.querySelectorAll("#hero-dots button").forEach((dot, i) => {
    dot.classList.toggle("active", i === heroIndex);
  });
}

function showHero(index) {
  const hero = document.querySelector(".hero-section");
  const next = heroMovies[index];

  new Image().src = next.backdrop; // tải trước để khi đổi không bị chớp

  hero.classList.add("is-changing"); // mờ dần đi
  setTimeout(() => {
    heroIndex = index;
    fillHero(next);
    updateDots();
    hero.classList.remove("is-changing"); // hiện lại
  }, FADE_TIME);
}

function startHeroAutoplay() {
  stopHeroAutoplay();
  if (heroMovies.length > 1) {
    heroTimer = setInterval(() => showHero((heroIndex + 1) % heroMovies.length), HERO_INTERVAL);
  }
}

function stopHeroAutoplay() {
  clearInterval(heroTimer);
}

// Chọn phim cho hero: ưu tiên phim có mô tả, không trùng nhau, lấy từ các section theo thứ tự
function pickHeroMovies(sections) {
  const all = [...new Map(sections.flatMap(s => s.movies).map(m => [String(m.id), m])).values()];
  const withOverview = all.filter(movie => movie.overview);
  return (withOverview.length ? withOverview : all).slice(0, HERO_COUNT);
}

function initHero(sections) {
  heroMovies = pickHeroMovies(sections);
  const dotsBox = document.querySelector("#hero-dots");

  heroMovies.forEach((_, i) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.setAttribute("aria-label", `Phim ${i + 1}`);
    dot.addEventListener("click", () => {
      showHero(i);
      startHeroAutoplay(); // bấm tay thì reset lại bộ đếm
    });
    dotsBox.appendChild(dot);
  });

  fillHero(heroMovies[0]);
  updateDots();
  startHeroAutoplay();

  // Rê chuột vào thì dừng, rời ra thì chạy tiếp
  const hero = document.querySelector(".hero-section");
  hero.addEventListener("mouseenter", stopHeroAutoplay);
  hero.addEventListener("mouseleave", startHeroAutoplay);
}

// ---------- [2] Section phim: xem movie-rows.js ----------

// ---------- [3] Khởi chạy ----------
async function main() {
  const target = document.querySelector("#movie-sections");
  try {
    const sections = await loadHomeSections();
    initHero(sections);
    renderSections(target, sections);
  } catch (error) {
    target.textContent = `Không tải được danh sách phim: ${error.message}. Hãy mở bằng Live Server.`;
  } finally {
    hideLoading();
  }
}

main();
