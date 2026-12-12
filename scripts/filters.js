// =====================================================================
// FILTERS — danh sách thể loại / quốc gia dùng chung cho menu navbar (layout.js)
// và bảng lọc phim (browse.js), cùng hàm kiểm tra một phim có khớp bộ lọc không.
//   [1] Danh sách (+ ánh xạ sang TMDB)   [2] Đường dẫn trang lọc   [3] Kiểm tra phim khớp bộ lọc
// ĐÂY LÀ NƠI DUY NHẤT định nghĩa thể loại / quốc gia: navbar, bảng lọc ở browse.html và chatbot đều dùng lại.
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

// ---------- [1b] Ánh xạ sang TMDB (để menu navbar, bảng lọc và chatbot dùng CHUNG một danh sách) ----------
// Mỗi thể loại ở trên đổi thành điều kiện lọc của TMDB, tách riêng cho phim lẻ và phim bộ:
//   "28"           -> id thể loại TMDB (with_genres)
//   "kw:martial arts" -> TMDB không có thể loại này, lọc theo từ khóa (tìm id từ khóa lúc chạy)
//   thiếu          -> TMDB không có thể loại này cho loại phim đó (kết quả rỗng)
export const GENRE_TMDB = {
  "Hành Động": { movie: "28", tv: "10759" },
  "Tình Cảm": { movie: "10749", tv: "18" },
  "Hài Hước": { movie: "35", tv: "35" },
  "Cổ Trang": { movie: "36", tv: "kw:period drama" },
  "Tâm Lý": { movie: "53", tv: "18" },
  "Hình Sự": { movie: "80", tv: "80" },
  "Chiến Tranh": { movie: "10752", tv: "10768" },
  "Thể Thao": { movie: "kw:sport", tv: "kw:sport" },
  "Võ Thuật": { movie: "kw:martial arts", tv: "kw:martial arts" },
  "Viễn Tưởng": { movie: "878", tv: "10765" },
  "Phiêu Lưu": { movie: "12", tv: "10759" },
  "Khoa Học": { movie: "878", tv: "10765" },
  "Tài Liệu": { movie: "99", tv: "99" },
  "Kinh Dị": { movie: "27", tv: "kw:horror" },
  "Chính Kịch": { movie: "18", tv: "18" },
  "Bí Ẩn": { movie: "9648", tv: "9648" },
  "Hoạt Hình": { movie: "16", tv: "16" },
  "Gia Đình": { movie: "10751", tv: "10751" },
  "Âm Nhạc": { movie: "10402", tv: "kw:music" },
  "Học Đường": { movie: "kw:high school", tv: "kw:high school" },
  "Lãng Mạn": { movie: "10749", tv: "18" },
};

// Mã quốc gia ISO của TMDB (with_origin_country). "Âu Mỹ" = phim Mỹ.
export const COUNTRY_CODE = {
  "Trung Quốc": "CN", "Hàn Quốc": "KR", "Nhật Bản": "JP",
  "Thái Lan": "TH", "Âu Mỹ": "US", "Đài Loan": "TW",
  "Hồng Kông": "HK", "Ấn Độ": "IN", "Anh": "GB",
  "Pháp": "FR", "Canada": "CA", "Việt Nam": "VN",
  "Nga": "RU", "Philippines": "PH", "Úc": "AU",
  "Đức": "DE", "Tây Ban Nha": "ES", "Ý": "IT",
  "Thổ Nhĩ Kỳ": "TR", "Indonesia": "ID", "Malaysia": "MY",
  "Brazil": "BR", "Hà Lan": "NL",
};

// "Âu Mỹ" gồm các tên quốc gia thường gặp ở Mỹ / châu Âu trong dữ liệu (dùng khi lọc phim do Admin thêm)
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
