// =====================================================================
// SEARCH — trang kết quả tìm kiếm: search.html?q=tên phim
//   [1] Đọc từ khóa   [2] Hiển thị   [3] Khởi chạy
// Tìm trong phim cục bộ + TMDB (nếu đã cấu hình API).
// =====================================================================
import { loadAllMovies, createMovieCard, searchAll } from "./data-service.js";

// ---------- [1] Từ khóa ----------
const query = (new URLSearchParams(location.search).get("q") || "").trim();
const input = document.querySelector("#search-input");
const heading = document.querySelector("#result-heading");
const results = document.querySelector("#results");

input.value = query;

// ---------- [2] Hiển thị ----------
function showStatus(text) {
  const p = document.createElement("p");
  p.className = "muted-status";
  p.textContent = text;
  results.replaceChildren(p);
}

const showLoadError = error => showStatus(`Không tải được danh sách phim: ${error.message}. Hãy mở bằng Live Server.`);

// ---------- [3] Khởi chạy ----------
async function main() {
  if (!query) {
    heading.textContent = "Tất cả phim";
    try {
      results.replaceChildren(...(await loadAllMovies()).map(createMovieCard)); // duyệt toàn bộ phim
    } catch (error) {
      showLoadError(error);
    }
    return;
  }

  document.title = `“${query}” - Tìm kiếm - NesFilm`;
  heading.textContent = `Kết quả cho “${query}”`;
  showStatus("Đang tìm...");

  try {
    const found = await searchAll(query);
    if (!found.length) {
      showStatus(`Không tìm thấy phim nào có tên “${query}”.`);
      return;
    }
    heading.textContent = `Kết quả cho “${query}” (${found.length})`;
    results.replaceChildren(...found.map(createMovieCard));
  } catch (error) {
    showLoadError(error);
  }
}

main();
