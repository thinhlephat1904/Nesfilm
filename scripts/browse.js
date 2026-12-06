// =====================================================================
// BROWSE — trang lọc phim: browse.html?type=movie | series | all
//   (+ &genre=… &country=… &year=… &sort=…, menu navbar dẫn tới đây)
//   [1] Trạng thái   [2] Bảng lọc (nút "Bộ lọc")   [3] Hiển thị (MỘT section dạng lưới, mỗi lần hiện 3 dòng)
//   [4] Tải dữ liệu   [5] Khởi chạy
// =====================================================================
import { loadBrowse, createMovieCard, BROWSE_SORTS } from "./data-service.js";
import { TYPE_LABEL } from "./utils.js";
import { GENRE_LIST, COUNTRY_LIST, matchGenre, matchCountry, matchYear } from "./filters.js";

const $ = selector => document.querySelector(selector);

// ---------- [1] Trạng thái ----------
const ROWS_PER_STEP = 3; // mỗi lần hiện 3 dòng phim
const TYPE_OPTIONS = [
  ["all", "Tất cả"],
  ["movie", "Phim Lẻ"],
  ["series", "Phim Bộ"],
];
const YEAR_COUNT = 7; // hiện 7 năm gần nhất, các năm khác nhập tay
const DEFAULT_FILTERS = { type: "movie", genre: "", country: "", year: "", sort: "popular" };

const params = new URLSearchParams(location.search);
const pick = (key, allowed, fallback) => (allowed.includes(params.get(key)) ? params.get(key) : fallback);

// filters = bộ lọc đang áp dụng; draft = lựa chọn trong bảng lọc (chỉ áp dụng khi bấm "Lọc kết quả")
const filters = {
  type: pick("type", TYPE_OPTIONS.map(([key]) => key), DEFAULT_FILTERS.type),
  genre: params.get("genre") || "",
  country: params.get("country") || "",
  year: /^\d{4}$/.test(params.get("year") || "") ? params.get("year") : "",
  sort: pick("sort", BROWSE_SORTS.map(([key]) => key), DEFAULT_FILTERS.sort),
};
let draft = { ...filters };

const state = {
  page: 1,
  movies: [],
  hasMore: false, // API còn trang tiếp theo không
  rows: ROWS_PER_STEP, // số dòng đang hiển thị (mỗi lần "Xem thêm" thêm 3 dòng)
};

const container = $("#browse-sections");
const moreButton = $("#load-more");
const panel = $("#filter-panel");
const panelToggle = $("#filter-toggle");

// ---------- [2] Bảng lọc ----------
// Một dòng: nhãn + các lựa chọn (chọn 1). options = [[giá trị, nhãn], ...]
function createRow(label, key, options, extra) {
  const row = document.createElement("div");
  row.className = "filter-row";
  const title = document.createElement("span");
  title.className = "filter-label";
  title.textContent = `${label}:`;
  const list = document.createElement("div");
  list.className = "filter-options";
  list.setAttribute("role", "group");
  list.setAttribute("aria-label", label);

  options.forEach(([value, text]) => {
    const option = document.createElement("button");
    option.type = "button";
    option.className = `filter-option${draft[key] === value ? " active" : ""}`;
    option.textContent = text;
    option.setAttribute("aria-pressed", String(draft[key] === value));
    option.addEventListener("click", () => {
      draft[key] = value;
      renderPanel();
    });
    list.appendChild(option);
  });
  if (extra) list.appendChild(extra);
  row.append(title, list);
  return row;
}

// Ô nhập năm bất kỳ
function createYearInput() {
  const wrap = document.createElement("label");
  wrap.className = "filter-year-input";
  wrap.innerHTML = '<i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>';
  const input = document.createElement("input");
  input.type = "number";
  input.min = "1900";
  input.max = String(new Date().getFullYear() + 1);
  input.placeholder = "Nhập năm";
  input.setAttribute("aria-label", "Nhập năm sản xuất");
  const quickYears = yearOptions().map(([value]) => value);
  input.value = draft.year && !quickYears.includes(draft.year) ? draft.year : "";
  input.addEventListener("input", () => {
    draft.year = /^\d{4}$/.test(input.value) ? input.value : "";
    panel.querySelectorAll('.filter-row[data-key="year"] .filter-option').forEach(option => {
      const active = option.dataset.value === draft.year;
      option.classList.toggle("active", active);
      option.setAttribute("aria-pressed", String(active));
    });
  });
  wrap.appendChild(input);
  return wrap;
}

function yearOptions() {
  const now = new Date().getFullYear();
  return [["", "Tất cả"], ...Array.from({ length: YEAR_COUNT }, (_, i) => [String(now - i), String(now - i)])];
}

// Thể loại trong bảng: danh sách của menu + thể loại lạ có trong dữ liệu đã tải
function genreOptions() {
  const extra = [...new Set(state.movies.flatMap(movie => movie.genres || []))].filter(
    name => !GENRE_LIST.some(item => matchGenre({ genres: [name] }, item)),
  );
  return [["", "Tất cả"], ...[...GENRE_LIST, ...extra].map(name => [name, name])];
}

function createActions() {
  const actions = document.createElement("div");
  actions.className = "filter-actions";
  const apply = Object.assign(document.createElement("button"), { type: "button", className: "filter-apply" });
  apply.innerHTML = 'Lọc kết quả <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>';
  apply.addEventListener("click", applyFilters);
  const close = Object.assign(document.createElement("button"), { type: "button", className: "filter-secondary", textContent: "Đóng" });
  close.addEventListener("click", () => setPanelOpen(false));
  const reset = Object.assign(document.createElement("button"), { type: "button", className: "filter-secondary", textContent: "Đặt lại" });
  reset.addEventListener("click", () => {
    draft = { ...DEFAULT_FILTERS, type: "all" }; // bỏ hết lọc: xem tất cả phim
    renderPanel();
  });
  actions.append(apply, close, reset);
  return actions;
}

function renderPanel() {
  const rows = [
    createRow("Loại phim", "type", TYPE_OPTIONS),
    createRow("Thể loại", "genre", genreOptions()),
    createRow("Quốc gia", "country", [["", "Tất cả"], ...COUNTRY_LIST.map(name => [name, name])]),
    createRow("Năm sản xuất", "year", yearOptions(), createYearInput()),
    createRow("Sắp xếp", "sort", BROWSE_SORTS),
  ];
  rows.forEach((row, i) => (row.dataset.key = ["type", "genre", "country", "year", "sort"][i]));
  panel.replaceChildren(...rows, createActions());
  panel.querySelectorAll('.filter-row[data-key="year"] .filter-option').forEach((option, i) => {
    option.dataset.value = yearOptions()[i][0];
  });
}

function setPanelOpen(open) {
  if (open) {
    draft = { ...filters };
    renderPanel();
  }
  panel.hidden = !open;
  panelToggle.setAttribute("aria-expanded", String(open));
  panelToggle.classList.toggle("open", open);
}

// Số bộ lọc đang bật (không tính Loại phim / Sắp xếp mặc định)
function activeCount() {
  return ["genre", "country", "year"].filter(key => filters[key]).length + (filters.sort !== DEFAULT_FILTERS.sort ? 1 : 0);
}

function typeLabel() {
  return filters.type === "all" ? "Tất cả phim" : TYPE_LABEL[filters.type];
}

// Tiêu đề trang + nút "Bộ lọc" + địa chỉ trang theo bộ lọc đang áp dụng
function syncHeader() {
  const parts = [typeLabel(), filters.genre, filters.country, filters.year];
  $("#browse-title").textContent = parts.filter(Boolean).join(" · ");
  document.title = `${typeLabel()} - NesFilm`;

  const count = activeCount();
  $("#filter-count").hidden = !count;
  $("#filter-count").textContent = count;
  $("#filter-summary").textContent = count ? `Đang lọc: ${[filters.genre, filters.country, filters.year].filter(Boolean).join(", ")}` : "";

  const query = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => value && value !== DEFAULT_FILTERS[key] && query.set(key, value));
  query.set("type", filters.type);
  history.replaceState(null, "", `?${query}`);
}

function applyFilters() {
  const reload = draft.type !== filters.type || draft.sort !== filters.sort;
  Object.assign(filters, draft);
  setPanelOpen(false);
  syncHeader();
  state.rows = ROWS_PER_STEP;
  if (reload) load(true);
  else renderGrid();
}

// ---------- [3] Hiển thị ----------
function status(text) {
  const p = document.createElement("p");
  p.className = "muted-status";
  p.textContent = text;
  container.replaceChildren(p);
}

// Số cột thật của lưới (đổi theo độ rộng màn hình) để biết 3 dòng = bao nhiêu phim
function gridColumns() {
  const grid = container.querySelector(".card-grid");
  const columns = grid ? getComputedStyle(grid).gridTemplateColumns.split(" ").length : 0;
  return columns || 6;
}

function filteredMovies() {
  return state.movies.filter(
    movie =>
      (!filters.genre || matchGenre(movie, filters.genre)) &&
      (!filters.country || matchCountry(movie, filters.country)) &&
      (!filters.year || matchYear(movie, filters.year)),
  );
}

function renderGrid() {
  const movies = filteredMovies();
  if (!movies.length) {
    status(state.movies.length ? "Không có phim nào khớp bộ lọc." : "Chưa có phim nào.");
    moreButton.hidden = !state.hasMore;
    return;
  }
  // Dựng lưới trước để đo số cột, rồi cắt đúng số phim của các dòng đang hiện
  const grid = document.createElement("div");
  grid.className = "card-grid browse-grid";
  container.replaceChildren(grid);
  const limit = gridColumns() * state.rows;
  grid.replaceChildren(...movies.slice(0, limit).map(createMovieCard));
  // Còn phim chưa hiện, hoặc API còn trang sau thì cho bấm "Xem thêm"
  moreButton.hidden = !(movies.length > limit || state.hasMore);
}

// ---------- [4] Tải dữ liệu ----------
// "Tất cả": lấy cả phim lẻ và phim bộ rồi xen kẽ nhau
async function fetchPage() {
  if (filters.type !== "all") return loadBrowse(filters.type, filters.sort, state.page);
  const [a, b] = await Promise.all([
    loadBrowse("movie", filters.sort, state.page),
    loadBrowse("series", filters.sort, state.page),
  ]);
  const movies = [];
  for (let i = 0; i < Math.max(a.movies.length, b.movies.length); i++) {
    if (a.movies[i]) movies.push(a.movies[i]);
    if (b.movies[i]) movies.push(b.movies[i]);
  }
  return { movies, hasMore: a.hasMore || b.hasMore };
}

async function load(reset) {
  moreButton.disabled = true;
  if (reset) {
    state.page = 1;
    state.rows = ROWS_PER_STEP;
    state.movies = [];
    status("Đang tải danh sách phim...");
  }
  try {
    const { movies, hasMore } = await fetchPage();
    const known = new Set(state.movies.map(movie => String(movie.id)));
    state.movies.push(...movies.filter(movie => !known.has(String(movie.id))));
    state.hasMore = hasMore;
    renderGrid();
    if (!panel.hidden) renderPanel(); // thể loại mới tải xong thì bảng lọc cập nhật theo
  } catch (error) {
    status(`Không tải được danh sách phim: ${error.message}. Hãy mở bằng Live Server.`);
  } finally {
    moreButton.disabled = false;
  }
}

// ---------- [5] Khởi chạy ----------
panelToggle.addEventListener("click", () => setPanelOpen(panel.hidden));
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !panel.hidden) setPanelOpen(false);
});

// "Xem thêm": hiện thêm 3 dòng; hết phim đã tải thì lấy trang kế tiếp từ API
moreButton.addEventListener("click", () => {
  state.rows += ROWS_PER_STEP;
  const shown = gridColumns() * state.rows;
  if (shown >= filteredMovies().length && state.hasMore) {
    state.page += 1;
    load(false);
  } else {
    renderGrid();
  }
});

// Đổi độ rộng cửa sổ thì số cột đổi theo: vẽ lại cho đủ dòng
window.addEventListener("resize", () => {
  if (state.movies.length) renderGrid();
});

syncHeader();
load(true);
