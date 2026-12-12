// =====================================================================
// TMDB-SERVICE — gọi API TMDB và đổi dữ liệu về đúng "hình dạng" của trang
//   [1] Gửi request (có cache 10 phút trong sessionStorage)
//   [2] Chuẩn hóa phim lẻ / phim bộ: id, type, title, release_date, genres, overview,
//       runtime, country, director, cast (kèm ảnh), seasons, episodes, rating, poster, backdrop,
//       tmdb_reviews (nhận xét của người dùng TMDB, chỉ có ở trang chi tiết)
//   [3] Thể loại (genre)   [4] Section trang chủ   [5] Chi tiết phim
//   [6] Danh sách Phim lẻ / Phim bộ   [7] Tìm kiếm
// Id: phim lẻ "tmdb-550", phim bộ "tmdb-tv-1396".
// =====================================================================
import { API_CONFIG, getApiKey } from "./api-config.js";
import { resolveImages } from "./utils.js";
import { GENRE_TMDB, COUNTRY_CODE } from "./filters.js";

const CACHE_TTL = 10 * 60 * 1000;
const MAX_CAST = 12;
const MAX_TMDB_REVIEWS = 5;

// ---------- [1] Gửi request ----------
function readCache(key) {
  try {
    const entry = JSON.parse(sessionStorage.getItem(key));
    if (entry && Date.now() - entry.time < CACHE_TTL) return entry.data;
  } catch {}
  return null;
}

function writeCache(key, data) {
  try {
    sessionStorage.setItem(key, JSON.stringify({ time: Date.now(), data }));
  } catch {} // đầy bộ nhớ thì bỏ qua, không ảnh hưởng chức năng
}

async function request(path, params = {}) {
  const query = new URLSearchParams({ language: API_CONFIG.LANGUAGE, ...params });
  const cacheKey = `tmdb:${path}?${query}`; // chưa có API key nên không lộ key trong cache
  const cached = readCache(cacheKey);
  if (cached) return cached;

  const base = API_CONFIG.TMDB_PROXY_URL || API_CONFIG.TMDB_BASE_URL;
  const url = new URL(base.replace(/\/$/, "") + path, location.href);
  query.forEach((value, name) => url.searchParams.set(name, value));

  const headers = {};
  if (!API_CONFIG.TMDB_PROXY_URL) {
    const key = getApiKey();
    // Read Access Token (v4) rất dài và đi kèm header; API Key (v3) đi kèm query
    if (key.length > 40) headers.Authorization = `Bearer ${key}`;
    else url.searchParams.set("api_key", key);
  }

  const response = await fetch(url, { headers });
  if (!response.ok) throw new Error(`TMDB trả về HTTP ${response.status}`);
  const data = await response.json();
  writeCache(cacheKey, data);
  return data;
}

// ---------- [2] Chuẩn hóa ----------
const imageUrl = (path, size) => (path ? `${API_CONFIG.TMDB_IMAGE_URL}/${size}${path}` : "");

// "tmdb-550" -> { type: "movie", number: "550" };  "tmdb-tv-1396" -> { type: "series", number: "1396" }
export function parseTmdbId(id) {
  const match = /^tmdb-(tv-)?(\d+)$/.exec(String(id ?? ""));
  return match ? { type: match[1] ? "series" : "movie", number: match[2] } : null;
}
export const isTmdbId = id => parseTmdbId(id) !== null;

export function normalizeMovie(raw, genreMap = new Map(), type = "movie") {
  // Không có ảnh ngang thì dùng ảnh dọc cho cả hai (và ngược lại)
  const images = resolveImages(
    imageUrl(raw.poster_path, "w500"),
    imageUrl(raw.backdrop_path, "w1280"),
  );
  const genres = Array.isArray(raw.genres)
    ? raw.genres.map(genre => genre.name) // trang chi tiết: có sẵn tên
    : (raw.genre_ids || []).map(id => genreMap.get(id)).filter(Boolean); // danh sách: chỉ có id
  const isSeries = type === "series";

  return {
    id: `tmdb-${isSeries ? "tv-" : ""}${raw.id}`,
    type,
    title: raw.title || raw.name || raw.original_title || raw.original_name || "Chưa có tên",
    release_date: raw.release_date || raw.first_air_date || "",
    genres,
    overview: raw.overview || "",
    runtime: (isSeries ? raw.episode_run_time?.[0] : raw.runtime) || 0,
    // Chi tiết có production_countries; danh sách chỉ có origin_country (mã nước)
    country: (raw.production_countries || []).map(c => c.name).join(", ") || countryNames(raw.origin_country),
    director: "",
    seasons: raw.number_of_seasons || 0,
    episodes: raw.number_of_episodes || 0,
    rating: raw.vote_average ? Math.round(raw.vote_average * 10) / 10 : 0, // thang 10
    cast: [],
    poster: images.poster,
    backdrop: images.backdrop,
    trailer_demo: true,
    source: "tmdb",
  };
}

// ---------- [3] Thể loại (gộp phim lẻ + phim bộ) ----------
let genrePromise = null;
export function fetchGenres() {
  genrePromise ??= Promise.all([request("/genre/movie/list"), request("/genre/tv/list")])
    .then(lists => new Map(lists.flatMap(list => (list.genres || []).map(g => [g.id, g.name]))))
    .catch(() => new Map()); // lỗi thì danh sách phim vẫn hiện, chỉ thiếu tên thể loại
  return genrePromise;
}

// ---------- [4] Section trang chủ ----------
const HOME_SECTIONS = [
  { key: "trending", heading: "Trending Movies", path: "/trending/movie/week", type: "movie" },
  { key: "popular", heading: "Popular Movies", path: "/movie/popular", type: "movie" },
  { key: "top_rated", heading: "Top Rated Movies", path: "/movie/top_rated", type: "movie" },
  { key: "now_playing", heading: "Now Playing", path: "/movie/now_playing", type: "movie" },
  { key: "upcoming", heading: "Upcoming Movies", path: "/movie/upcoming", type: "movie" },
];

export async function fetchHomeSections() {
  const genreMap = await fetchGenres();
  const results = await Promise.allSettled(HOME_SECTIONS.map(section => request(section.path)));

  const sections = [];
  results.forEach((result, index) => {
    if (result.status !== "fulfilled") return;
    const { type, ...section } = HOME_SECTIONS[index];
    const movies = (result.value.results || []).map(raw => normalizeMovie(raw, genreMap, type));
    if (movies.length) sections.push({ ...section, movies });
  });
  if (!sections.length) throw new Error("Không lấy được danh sách phim từ TMDB");
  return sections;
}

// ---------- [5] Chi tiết phim ----------
const COUNTRY_NAMES = {
  US: "Mỹ", GB: "Anh", KR: "Hàn Quốc", JP: "Nhật Bản", VN: "Việt Nam", CN: "Trung Quốc", FR: "Pháp", DE: "Đức", TH: "Thái Lan", IN: "Ấn Độ",
  TW: "Đài Loan", HK: "Hồng Kông", CA: "Canada", RU: "Nga", PH: "Philippines", AU: "Úc", ES: "Tây Ban Nha", IT: "Ý",
  TR: "Thổ Nhĩ Kỳ", ID: "Indonesia", MY: "Malaysia", BR: "Brazil", NL: "Hà Lan",
};
const countryNames = codes => (codes || []).map(code => COUNTRY_NAMES[code] || code).join(", ");

export async function fetchMovieDetail(id) {
  const { type, number } = parseTmdbId(id);
  const base = type === "series" ? "/tv" : "/movie";
  const [raw, genreMap] = await Promise.all([
    request(`${base}/${number}`, { append_to_response: "credits,similar,reviews" }),
    fetchGenres(),
  ]);

  // Một số phim chưa có bản dịch tiếng Việt: lấy mô tả tiếng Anh thay thế
  if (!raw.overview) {
    try {
      raw.overview = (await request(`${base}/${number}`, { language: "en-US" })).overview || "";
    } catch {}
  }

  const movie = normalizeMovie(raw, genreMap, type);
  if (!movie.country && raw.origin_country) {
    movie.country = countryNames(raw.origin_country);
  }
  movie.director =
    type === "series"
      ? (raw.created_by || []).map(p => p.name).join(", ")
      : (raw.credits?.crew || []).filter(p => p.job === "Director").map(p => p.name).join(", ");
  movie.cast = (raw.credits?.cast || []).slice(0, MAX_CAST).map(person => ({
    name: person.name,
    character: person.character || "",
    photo: imageUrl(person.profile_path, "w185"),
  }));
  // Nhận xét của người dùng TMDB (thường là tiếng Anh): lấy tối đa 5 cái, điểm TMDB thang 10 -> đổi sang thang 5
  movie.tmdb_reviews = (raw.reviews?.results || []).slice(0, MAX_TMDB_REVIEWS).map(review => ({
    name: review.author_details?.name || review.author || "Người dùng TMDB",
    rating: review.author_details?.rating ? Math.min(5, Math.max(1, Math.round(review.author_details.rating / 2))) : 0,
    text: String(review.content || "").replace(/\s+/g, " ").trim().slice(0, 500),
    createdAt: Date.parse(review.created_at) || 0,
  }));
  const similar = (raw.similar?.results || []).map(item => normalizeMovie(item, genreMap, type));
  return { movie, similar };
}

// ---------- [6] Danh sách Phim lẻ / Phim bộ (có phân trang + sắp xếp) ----------
const SORT_PARAMS = {
  popular: { sort_by: "popularity.desc" },
  newest: { sort_by: "date.desc" }, // đổi tên trường ngày bên dưới
  rating: { sort_by: "vote_average.desc", "vote_count.gte": "300" },
};

// Id từ khóa của TMDB (vd "sport"), tìm lúc chạy rồi cache cùng request
async function keywordId(term) {
  const data = await request("/search/keyword", { query: term });
  return data.results?.[0]?.id ?? null;
}

// Đổi bộ lọc của web (genre / country / year, theo danh sách ở filters.js) thành tham số discover của TMDB.
// Trả về null nếu TMDB không có điều kiện tương ứng (thể loại lạ, hoặc thể loại không có cho loại phim này).
async function filterParams(isSeries, { genre = "", country = "", year = "" } = {}) {
  const params = {};
  if (genre) {
    const rule = GENRE_TMDB[genre]?.[isSeries ? "tv" : "movie"];
    if (!rule) return null;
    if (rule.startsWith("kw:")) {
      const id = await keywordId(rule.slice(3));
      if (!id) return null;
      params.with_keywords = String(id);
    } else {
      params.with_genres = rule;
    }
  }
  if (country) {
    const code = COUNTRY_CODE[country];
    if (!code) return null;
    params.with_origin_country = code;
  }
  if (year) params[isSeries ? "first_air_date_year" : "primary_release_year"] = String(year);
  return params;
}

export async function fetchBrowse(type, sort = "popular", page = 1, filters = {}) {
  const isSeries = type === "series";
  const extra = await filterParams(isSeries, filters);
  if (!extra) return { movies: [], hasMore: false };
  const params = { ...(SORT_PARAMS[sort] || SORT_PARAMS.popular), ...extra, page: String(page) };
  // Có lọc thì danh sách nhỏ hơn: hạ ngưỡng số lượt bình chọn để vẫn còn phim
  if (Object.keys(extra).length && params["vote_count.gte"]) params["vote_count.gte"] = "30";
  if (sort === "newest") {
    const dateField = isSeries ? "first_air_date" : "primary_release_date";
    params.sort_by = `${dateField}.desc`;
    params[`${dateField}.lte`] = new Date().toISOString().slice(0, 10); // chỉ phim đã ra mắt
    params["vote_count.gte"] = "5";
  }
  const [data, genreMap] = await Promise.all([request(isSeries ? "/discover/tv" : "/discover/movie", params), fetchGenres()]);
  return {
    movies: (data.results || []).map(raw => normalizeMovie(raw, genreMap, type)),
    hasMore: page < Math.min(data.total_pages || 1, 500),
  };
}

// ---------- [7] Tìm kiếm (cả phim lẻ và phim bộ) ----------
export async function searchTmdb(query) {
  const [data, genreMap] = await Promise.all([
    request("/search/multi", { query, include_adult: "false" }),
    fetchGenres(),
  ]);
  return (data.results || [])
    .filter(raw => raw.media_type === "movie" || raw.media_type === "tv")
    .map(raw => normalizeMovie(raw, genreMap, raw.media_type === "tv" ? "series" : "movie"));
}
