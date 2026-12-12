// =====================================================================
// DATA-SERVICE — nguồn dữ liệu phim duy nhất cho toàn bộ trang
//   [1] Phim cục bộ: phim Admin thêm / phim đã sửa, lưu trong localStorage
//   [2] Lấy phim (API TMDB nếu đã cấu hình, ngược lại dùng dữ liệu cục bộ)
//   [3] Tìm kiếm theo tên (bỏ dấu)
//   [4] Danh sách Phim lẻ / Phim bộ (lọc, sắp xếp, phân trang)
//   [5] Đường dẫn trang
//   [6] Hiển thị thẻ phim & thông báo
// Nguồn phim chính là API TMDB; web không còn bộ phim mặc định nào đi kèm.
// =====================================================================
import { readJSON, writeJSON, DEFAULT_IMAGE, isAdmin } from "./utils.js";
import { isApiEnabled } from "./api-config.js";
import { fetchHomeSections, fetchMovieDetail, fetchBrowse, searchTmdb, isTmdbId } from "./tmdb-service.js";
import { getSummary } from "./reviews.js";
import { matchGenre, matchCountry, matchYear } from "./filters.js";

// ---------- [1] Phim cục bộ ----------
// Phim THÊM MỚI và phim API ĐÃ SỬA được lưu ở localStorage (trình duyệt không ghi được vào file tĩnh).
const CUSTOM_MOVIES_KEY = "customMovies";

function readCustomMovies() {
  const list = readJSON(CUSTOM_MOVIES_KEY, []);
  return Array.isArray(list) ? list : [];
}

export async function loadLocalMovies() {
  return readCustomMovies().map(movie => ({ type: "movie", ...movie })); // phim chưa có "type" -> phim lẻ
}

// Thêm mới nếu id chưa có, ngược lại thì ghi đè (sửa). Có thể ném lỗi nếu localStorage đầy.
export function saveMovie(movie) {
  // Lớp bảo vệ thứ hai (lớp đầu là chặn ở trang movie-form): chỉ Admin được ghi phim
  if (!isAdmin()) throw new Error("Chỉ Quản trị viên mới được thêm hoặc sửa phim.");
  const list = readCustomMovies();
  const index = list.findIndex(item => String(item.id) === String(movie.id));
  if (index >= 0) list[index] = movie;
  else list.push(movie);
  writeJSON(CUSTOM_MOVIES_KEY, list);
}

// Id cho phim thêm mới (chỉ tính các id dạng số; id của TMDB có dạng "tmdb-123")
export function nextMovieId(movies) {
  return Math.max(100, ...movies.map(movie => Number(movie.id) || 0)) + 1;
}

// ---------- [2] Lấy phim ----------
const sameId = (a, b) => String(a) === String(b);

// Gộp danh sách, bỏ phim trùng id (giữ bản xuất hiện trước)
function mergeUnique(...lists) {
  const seen = new Set();
  return lists.flat().filter(movie => {
    const key = String(movie.id);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// Phim API mà người dùng đã sửa thì hiện bản đã sửa
function applyOverrides(movies, local) {
  return movies.map(movie => local.find(item => sameId(item.id, movie.id)) ?? movie);
}

// Section trang chủ khi không dùng API: Trending (mới nhất) và Popular. Chỉ phim lẻ;
// phim bộ nằm ở trang Phim bộ.
function buildLocalSections(local) {
  const films = local.filter(movie => movie.type !== "series");
  const newest = [...films].sort((x, y) => String(y.release_date).localeCompare(String(x.release_date)));
  return [
    { key: "trending", heading: "Trending Movies", movies: newest },
    { key: "popular", heading: "Popular Movies", movies: films },
  ];
}

// Các section của trang chủ: [{ key, heading, movies }]
export async function loadHomeSections() {
  const local = await loadLocalMovies();
  if (isApiEnabled()) {
    try {
      const sections = (await fetchHomeSections()).map(section => ({
        ...section,
        movies: applyOverrides(section.movies, local),
      }));
      return sections;
    } catch (error) {
      console.warn("Không dùng được API, chuyển sang dữ liệu mẫu:", error);
    }
  }
  return buildLocalSections(local);
}

// Một phim theo id (id có thể là số của dữ liệu mẫu hoặc "tmdb-123")
export async function loadMovieById(id) {
  const local = await loadLocalMovies();
  const found = local.find(movie => sameId(movie.id, id));
  if (found) return found;
  if (isTmdbId(id) && isApiEnabled()) return (await fetchMovieDetail(id)).movie;
  return null;
}

// Phim tương tự một phim
export async function loadSimilar(movie, limit = 6) {
  if (isTmdbId(movie.id) && isApiEnabled()) {
    try {
      const { similar } = await fetchMovieDetail(movie.id);
      return similar.filter(item => !sameId(item.id, movie.id)).slice(0, limit);
    } catch {} // lỗi API thì dùng phim cục bộ bên dưới
  }
  const local = await loadLocalMovies();
  return local.filter(item => !sameId(item.id, movie.id)).slice(0, limit);
}

// Toàn bộ phim để duyệt (trang tìm kiếm khi chưa nhập từ khóa)
export async function loadAllMovies() {
  const local = await loadLocalMovies();
  if (!isApiEnabled()) return local;
  try {
    const [trending] = await fetchHomeSections();
    return mergeUnique(local, applyOverrides(trending.movies, local));
  } catch (error) {
    if (!local.length) throw error; // không có gì để hiện thì báo lỗi thay vì trả danh sách rỗng
    return local;
  }
}

// ---------- [3] Tìm kiếm theo tên ----------
// Bỏ dấu + đ -> d + chữ thường, để gõ "tinh yeu" vẫn tìm ra "Tình Yêu".
export function normalizeText(text) {
  return String(text ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .trim();
}

// Trả về các phim có TÊN chứa mọi từ khóa; tên bắt đầu bằng từ khóa được xếp lên trước.
export function searchMovies(movies, query) {
  const q = normalizeText(query);
  if (!q) return [];
  const words = q.split(/\s+/);
  return movies
    .map(movie => ({ movie, title: normalizeText(movie.title) }))
    .filter(({ title }) => words.every(word => title.includes(word)))
    .map(({ movie, title }) => ({ movie, rank: title.startsWith(q) ? 0 : 1 }))
    .sort((a, b) => a.rank - b.rank) // sort ổn định: giữ nguyên thứ tự gốc trong cùng nhóm
    .map(({ movie }) => movie);
}

// Tìm trong phim cục bộ + TMDB (nếu bật). Lỗi API thì vẫn trả kết quả cục bộ.
export async function searchAll(query) {
  const local = await loadLocalMovies();
  const found = searchMovies(local, query);
  if (!isApiEnabled() || !query.trim()) return found;
  try {
    return mergeUnique(found, applyOverrides(await searchTmdb(query.trim()), local));
  } catch {
    return found;
  }
}

// ---------- [4] Danh sách Phim lẻ / Phim bộ ----------
// type: "movie" | "series"; sort: "popular" | "newest" | "rating"
export const BROWSE_SORTS = [
  ["popular", "Phổ biến"],
  ["newest", "Mới nhất"],
  ["rating", "Đánh giá cao"],
];

function sortLocal(list, sort) {
  const copy = [...list];
  if (sort === "newest") copy.sort((a, b) => String(b.release_date).localeCompare(String(a.release_date)));
  if (sort === "rating") copy.sort((a, b) => getSummary(b.id).average - getSummary(a.id).average);
  return copy;
}

// Phim cục bộ (Admin thêm) có khớp bộ lọc không. Phim TMDB đã được TMDB lọc sẵn nên không qua hàm này.
const matchesFilters = (movie, { genre, country, year }) =>
  (!genre || matchGenre(movie, genre)) && (!country || matchCountry(movie, country)) && (!year || matchYear(movie, year));

// Trang 1: phim cục bộ (đã lọc theo loại + bộ lọc) + trang 1 của API. Các trang sau chỉ lấy thêm từ API.
// filters: { genre, country, year } lấy từ danh sách ở filters.js; TMDB lọc ngay trên máy chủ của nó.
export async function loadBrowse(type, sort = "popular", page = 1, filters = {}) {
  const local = (await loadLocalMovies()).filter(movie => movie.type === type && matchesFilters(movie, filters));
  const ownMovies = page === 1 ? sortLocal(local, sort) : [];
  if (!isApiEnabled()) return { movies: ownMovies, hasMore: false };
  try {
    const remote = await fetchBrowse(type, sort, page, filters);
    return { movies: mergeUnique(ownMovies, applyOverrides(remote.movies, local)), hasMore: remote.hasMore };
  } catch (error) {
    if (!ownMovies.length) throw error; // không có phim nào để hiện thì báo lỗi, đừng giả vờ là "chưa có phim"
    console.warn("Không dùng được API cho danh sách:", error);
    return { movies: ownMovies, hasMore: false };
  }
}

// type "all": lấy cả phim lẻ và phim bộ rồi xen kẽ nhau (dùng cho trang lọc và chatbot)
export async function loadBrowseMixed(type, sort = "popular", page = 1, filters = {}) {
  if (type !== "all") return loadBrowse(type, sort, page, filters);
  const [a, b] = await Promise.all([loadBrowse("movie", sort, page, filters), loadBrowse("series", sort, page, filters)]);
  const movies = [];
  for (let i = 0; i < Math.max(a.movies.length, b.movies.length); i++) {
    if (a.movies[i]) movies.push(a.movies[i]);
    if (b.movies[i]) movies.push(b.movies[i]);
  }
  return { movies, hasMore: a.hasMore || b.hasMore };
}

// ---------- [5] Đường dẫn trang ----------
export const movieLink = movie => `./info.html?id=${encodeURIComponent(movie.id)}`;
export const buildWatchUrl = movieId => `./watch.html?id=${encodeURIComponent(movieId)}`;
export const buildEditUrl = movieId => `./movie-form.html?id=${encodeURIComponent(movieId)}`;

// ---------- [6] Hiển thị ----------
// Điểm hiện trên thẻ (thang 5): điểm người xem NesFilm nếu đã có đánh giá, không thì điểm TMDB (thang 10 -> 5)
export function cardScore(movie) {
  const { average, count } = getSummary(movie.id);
  if (count) return average;
  return movie.rating ? Math.round((movie.rating / 2) * 10) / 10 : 0;
}

export function createMovieCard(movie) {
  const a = document.createElement("a");
  a.href = movieLink(movie);
  a.className = "movie-card";
  a.draggable = false; // để kéo ngang trong hàng phim không bị kéo nhầm cả link/ảnh

  const img = document.createElement("img");
  img.src = movie.poster;
  img.alt = `Poster của ${movie.title}`;
  img.loading = "lazy";
  img.draggable = false;
  img.addEventListener("error", () => (img.src = DEFAULT_IMAGE), { once: true }); // ảnh hỏng -> ảnh mặc định

  const p = document.createElement("p");
  p.textContent = movie.title;
  a.append(img, p);

  const score = cardScore(movie);
  if (score) {
    const badge = document.createElement("span");
    badge.className = "card-rating";
    badge.textContent = `★ ${score.toFixed(1)}`;
    badge.title = "Điểm đánh giá (thang 5)";
    a.appendChild(badge);
  }
  return a;
}

export function renderMovieCards(container, movies) {
  const grid = document.createElement("div");
  grid.className = "card-grid";
  movies.forEach(movie => grid.appendChild(createMovieCard(movie)));
  container.replaceChildren(grid);
}

export function hideLoading() {
  document.querySelector(".backdrop")?.classList.add("backdrop-hidden");
}

export function showMessage(target, message) {
  if (target) target.textContent = message;
}
