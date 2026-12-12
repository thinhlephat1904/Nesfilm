// =====================================================================
// CHAT-SEARCH — chatbot hiểu câu hỏi và tìm phim (dùng chung cho bot luật và bot AI)
//   [1] Hiểu câu hỏi (parse)   [2] Tìm phim theo bộ lọc
// Thể loại / quốc gia lấy từ filters.js, nên chatbot, navbar và bảng lọc luôn cùng một danh sách.
// =====================================================================
import { loadBrowseMixed, normalizeText } from "./data-service.js";
import { GENRE_LIST, COUNTRY_LIST } from "./filters.js";

// ---------- [1] Hiểu câu hỏi ----------
// pattern: các cụm cách nhau bằng "|", khớp khi xuất hiện nguyên từ trong câu đã bỏ dấu
export const has = (text, pattern) => new RegExp(`(^| )(${pattern})( |$)`).test(text);

// Cách gọi khác của thể loại (đã bỏ dấu)
const GENRE_ALIASES = {
  "Hành Động": "action|danh nhau",
  "Hài Hước": "hai|comedy",
  "Kinh Dị": "horror|ma quy|rung ron|am anh",
  "Tình Cảm": "romance|chuyen tinh|tinh yeu",
  "Hoạt Hình": "anime|cartoon|hoat hinh",
  "Cổ Trang": "kiem hiep|cung dau|hoang de",
  "Viễn Tưởng": "sci fi|scifi|vu tru",
  "Hình Sự": "toi pham|diep vien",
  "Học Đường": "hoc sinh|tuoi teen|thanh xuan",
};

// Tâm trạng / hoàn cảnh -> thể loại gợi ý (khi người dùng không nói tên thể loại)
const MOODS = [
  ["buon|khoc|cam dong|nuoc mat|sut sung", ["Chính Kịch", "Tình Cảm"]],
  ["cuoi|vui ve|thu gian|nhe nhang|giai tri", ["Hài Hước"]],
  ["hoi hop|gay can|cang thang|dieu tra|ly ky", ["Hình Sự", "Tâm Lý"]],
  ["hen ho|ban gai|ban trai|nguoi yeu|ngon tinh", ["Tình Cảm"]],
  ["tre em|con nit|cho be|cung con|ca nha", ["Hoạt Hình", "Gia Đình"]],
  ["tuong lai|robot|nguoi may|du hanh thoi gian", ["Viễn Tưởng"]],
  ["bong da|bong ro|dua xe", ["Thể Thao"]],
  ["kung fu|vo si", ["Võ Thuật"]],
];

// Trả về các bộ lọc tìm thấy trong câu: loại phim, thể loại, quốc gia, năm, cách sắp xếp
export function parse(rawText) {
  const text = normalizeText(rawText);
  const query = { genre: "", country: "", year: "", type: "", sort: "", moodGenres: [] };

  query.genre =
    GENRE_LIST.find(name => has(text, normalizeText(name)) || (GENRE_ALIASES[name] && has(text, GENRE_ALIASES[name]))) || "";
  if (!query.genre) {
    const mood = MOODS.find(([pattern]) => has(text, pattern));
    if (mood) query.moodGenres = mood[1];
  }
  // Tên nước ngắn (Ý, Úc, Anh, Nga) dễ trùng từ thường ("gợi ý", "anh ơi") nên cần có chữ "phim/nước" đứng trước
  query.country =
    COUNTRY_LIST.find(name => {
      const word = normalizeText(name);
      return has(text, word.length <= 3 ? `(phim|nuoc|tu|cua) ${word}` : word);
    }) || "";
  if (!query.country && has(text, "my|hollywood")) query.country = "Âu Mỹ";
  if (!query.country && has(text, "han|phim han")) query.country = "Hàn Quốc";
  query.year = (text.match(/\b(19|20)\d{2}\b/) || [""])[0];
  if (has(text, "phim bo|bo phim|bo|series|drama")) query.type = "series";
  else if (has(text, "phim le|phim chieu rap")) query.type = "movie";
  if (has(text, "moi nhat|moi ra|moi chieu|moi")) query.sort = "newest";
  else if (has(text, "hay nhat|hay|top|danh gia cao|diem cao|xem nhieu|pho bien")) query.sort = "rating";

  return { text, query, random: has(text, "ngau nhien|bat ky|xem gi|goi y|de xuat") };
}

export const hasFilter = query =>
  Boolean(query.genre || query.country || query.year || query.type || query.sort || query.moodGenres.length);

// ---------- [2] Tìm phim theo bộ lọc ----------
// Hỏi TMDB theo đúng bộ lọc (giống trang lọc phim). Nhiều thể loại (theo tâm trạng) thì gộp xen kẽ.
export async function findByQuery(query) {
  const genres = query.genre ? [query.genre] : query.moodGenres;
  const lists = await Promise.all(
    (genres.length ? genres : [""]).map(async genre => {
      const { movies } = await loadBrowseMixed(query.type || "all", query.sort || "popular", 1, {
        genre,
        country: query.country,
        year: query.year,
      });
      return movies;
    }),
  );
  const seen = new Set();
  const merged = [];
  for (let i = 0; i < Math.max(...lists.map(list => list.length), 0); i++) {
    lists.forEach(list => {
      const movie = list[i];
      if (movie && !seen.has(String(movie.id))) {
        seen.add(String(movie.id));
        merged.push(movie);
      }
    });
  }
  return merged;
}
