// =====================================================================
// FILTERS — danh sách thể loại / quốc gia dùng chung cho menu navbar (layout.js)
// và bảng lọc phim (browse.js), cùng hàm kiểm tra một phim có khớp bộ lọc không.
//   [1] Danh sách   [2] Đường dẫn trang lọc   [3] Kiểm tra phim khớp bộ lọc
// =====================================================================

// ---------- [1] Danh sách (xếp theo hàng, 3 cột như menu trên navbar) ----------
export const GENRE_LIST = [
  "Hành Động", "Tình Cảm", "Hài Hước",
  "Cổ Trang", "Tâm Lý", "Hình Sự",
  "Chiến Tranh", "Thể Thao", "Võ Thuật",
  "Viễn Tưởng", "Phiêu Lưu", "Khoa Học",
  "Tài Liệu", "Kinh Dị", "Chính Kịch",
  "Bí Ẩn", "Hoạt Hình", "Gia Đình",
  "Âm Nhạc", "Học Đường", "Lãng Mạn",
];

export const COUNTRY_LIST = [
  "Trung Quốc", "Hàn Quốc", "Nhật Bản",
  "Thái Lan", "Âu Mỹ", "Đài Loan",
  "Hồng Kông", "Ấn Độ", "Anh",
  "Pháp", "Canada", "Việt Nam",
  "Nga", "Philippines", "Úc",
  "Đức", "Tây Ban Nha", "Ý",
  "Thổ Nhĩ Kỳ", "Indonesia", "Malaysia",
  "Brazil", "Hà Lan",
];

// "Âu Mỹ" gồm các tên quốc gia thường gặp ở Mỹ / châu Âu trong dữ liệu
const COUNTRY_ALIASES = { "Âu Mỹ": ["âu mỹ", "mỹ", "hoa kỳ", "united states"] };

// ---------- [2] Đường dẫn trang lọc (menu navbar dẫn tới đây) ----------
export const filterUrl = params => {
  const query = new URLSearchParams({ type: "all", ...params });
  return `./browse.html?${query}`;
};

// ---------- [3] Kiểm tra phim khớp bộ lọc ----------
const lower = text => String(text || "").toLowerCase();

// Thể loại khớp nếu tên này nằm trong tên kia (vd "Khoa Học" khớp "Khoa học viễn tưởng")
export function matchGenre(movie, genre) {
  const wanted = lower(genre);
  return (movie.genres || []).some(name => lower(name).includes(wanted) || wanted.includes(lower(name)));
}

export function matchCountry(movie, country) {
  const names = COUNTRY_ALIASES[country] || [lower(country)];
  const text = lower(movie.country);
  return names.some(name => text.includes(name));
}

export const matchYear = (movie, year) => String(movie.release_date || "").startsWith(String(year));
