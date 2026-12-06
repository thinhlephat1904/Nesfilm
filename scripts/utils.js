// =====================================================================
// UTILS — hàm tiện ích dùng chung cho mọi trang
//   [1] Ảnh mặc định & chọn ảnh (1 ảnh dùng cho cả poster và backdrop)
//   [2] Đọc / ghi localStorage
//   [3] Tài khoản người dùng (users, currentUser)
//   [4] Kiểm tra dữ liệu & debounce
// =====================================================================

// ---------- [1] Ảnh ----------
export const DEFAULT_IMAGE = "./assets/hero-img.jpg";

// Poster (ảnh dọc) và backdrop (ảnh ngang) có thể thiếu một trong hai.
// Thiếu ảnh nào thì dùng ảnh còn lại; thiếu cả hai thì dùng ảnh mặc định.
export function resolveImages(poster, backdrop, fallback = DEFAULT_IMAGE) {
  const p = poster || "";
  const b = backdrop || "";
  const any = p || b || fallback;
  return { poster: p || any, backdrop: b || any };
}

// ---------- [2] localStorage ----------
export function readJSON(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) ?? fallback);
  } catch {
    return fallback;
  }
}

// Có thể ném lỗi (ví dụ bộ nhớ đầy) — nơi gọi tự bắt lỗi
export function writeJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

// ---------- [3] Tài khoản ----------
// "users"       : danh sách mọi tài khoản đã đăng ký (localStorage, lưu lâu dài)
// "currentUser" : tài khoản đang đăng nhập.
//    - Tick "Remember me": lưu ở localStorage  -> vẫn đăng nhập sau khi tắt trình duyệt
//    - Không tick        : lưu ở sessionStorage -> mất khi đóng tab
export function getUsers() {
  const list = readJSON("users", []);
  return Array.isArray(list) ? list : [];
}

function readSession(storage) {
  try {
    return JSON.parse(storage.getItem("currentUser"));
  } catch {
    return null;
  }
}

export const getCurrentUser = () => readSession(sessionStorage) ?? readSession(localStorage);
export const isLoggedIn = () => Boolean(getCurrentUser());

// Bản sao dùng làm phiên đăng nhập: KHÔNG chứa mật khẩu
export const publicUser = ({ password, ...rest }) => rest;

export function setCurrentUser(user, remember = true) {
  const data = JSON.stringify(publicUser(user));
  sessionStorage.removeItem("currentUser");
  localStorage.removeItem("currentUser");
  (remember ? localStorage : sessionStorage).setItem("currentUser", data);
}

// Cập nhật phiên hiện tại tại chỗ (giữ nguyên nơi đang lưu)
export function updateCurrentUser(user) {
  const inSession = sessionStorage.getItem("currentUser") !== null;
  setCurrentUser(user, !inSession);
}

export function clearCurrentUser() {
  sessionStorage.removeItem("currentUser");
  localStorage.removeItem("currentUser");
}

// Tên hiển thị: ưu tiên "Họ tên" trong hồ sơ, không có thì dùng username
export const displayName = user => user?.displayName?.trim() || user?.username || "User";

// ---------- [4] Kiểm tra & debounce ----------
export const isValidEmail = email => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email));

export function debounce(fn, delay = 250) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

// ---------- [5] Nhãn & diễn viên ----------
export const TYPE_LABEL = { movie: "Phim lẻ", series: "Phim bộ" };

// Diễn viên có thể là chuỗi ("Linh") hoặc đối tượng { name, character, photo }
export const castName = item => (typeof item === "string" ? item : item?.name || "");
export const castPhoto = item => (typeof item === "string" ? "" : item?.photo || "");

export function formatRuntime(minutes, isSeries = false) {
  const m = Number(minutes);
  if (!m) return "";
  if (isSeries) return `${m} phút/tập`;
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m} phút`;
}

export function formatDate(value) {
  const [y, m, d] = String(value || "").split("-");
  return y && m && d ? `${d}/${m}/${y}` : value || "Chưa rõ";
}
