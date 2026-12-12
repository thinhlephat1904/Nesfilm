// =====================================================================
// AI-SERVICE — chatbot AI: gửi câu hỏi + danh sách phim ứng viên tới proxy (server/chat-proxy.mjs),
// nhận lại lời đáp và id các phim được gợi ý.
//   [1] Chọn phim ứng viên (lấy từ TMDB theo câu hỏi)   [2] Gọi proxy
// Bật bằng cách điền CHATBOT_PROXY_URL trong api-config.js; để trống thì chat-engine.js dùng bot luật.
// =====================================================================
import { loadAllMovies, searchAll, cardScore } from "./data-service.js";
import { API_CONFIG } from "./api-config.js";
import { castName, TYPE_LABEL } from "./utils.js";
import { parse, hasFilter, findByQuery } from "./chat-search.js";

const MAX_CANDIDATES = 40; // gửi quá nhiều phim sẽ chậm và tốn tiền
const MAX_HISTORY = 6;
const TIMEOUT_MS = 25000;

export const isAiEnabled = () => Boolean(API_CONFIG.CHATBOT_PROXY_URL);

// ---------- [1] Chọn phim ứng viên ----------
let recent = []; // các phim bot vừa gợi ý, để hiểu câu nối tiếp ("còn phim nào ngắn hơn không?")

// Ghép các danh sách, bỏ trùng id, giữ thứ tự (danh sách đầu = hợp câu hỏi nhất)
function mergeUnique(...lists) {
  const seen = new Set();
  return lists.flat().filter(movie => {
    const key = String(movie.id);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// Câu hỏi có thể loại / quốc gia / năm / tâm trạng -> hỏi TMDB đúng bộ lọc đó; không có thì tìm theo tên.
// Luôn thêm phim đang thịnh hành để AI có thêm lựa chọn khi bộ lọc quá hẹp.
async function gatherCandidates(question) {
  const { query } = parse(question);
  const focused = hasFilter(query) ? await findByQuery(query) : await searchAll(question.trim()).catch(() => []);
  const trending = await loadAllMovies().catch(() => []);
  return mergeUnique(focused, recent, trending).slice(0, MAX_CANDIDATES);
}

// Bản rút gọn của một phim để gửi đi (không gửi poster/backdrop)
const slim = movie => ({
  id: String(movie.id),
  title: movie.title,
  type: TYPE_LABEL[movie.type] || "",
  year: String(movie.release_date || "").slice(0, 4),
  genres: movie.genres || [],
  country: movie.country || "",
  rating: cardScore(movie), // thang 5
  overview: String(movie.overview || "").slice(0, 200),
  cast: (movie.cast || []).slice(0, 4).map(castName),
  director: movie.director || "",
});

// ---------- [2] Gọi proxy ----------
// history: [{ role: "user" | "assistant", text }]. Trả về { text, movies } hoặc ném lỗi (để chat-engine.js dùng bot luật).
export async function askAI(question, history = []) {
  const candidates = await gatherCandidates(question);
  const byId = new Map(candidates.map(movie => [String(movie.id), movie]));

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(API_CONFIG.CHATBOT_PROXY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: question, history: history.slice(-MAX_HISTORY), movies: candidates.map(slim) }),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`Proxy HTTP ${response.status}`);
    const data = await response.json();

    const text = typeof data.text === "string" ? data.text.trim() : "";
    if (!text) throw new Error("Proxy trả về rỗng");
    // Chỉ nhận id có thật trong danh sách đã gửi: AI có bịa id thì cũng bị loại
    const ids = Array.isArray(data.movie_ids) ? [...new Set(data.movie_ids.map(String))] : [];
    const movies = ids.map(id => byId.get(id)).filter(Boolean);
    if (movies.length) recent = movies.slice(0, 10);
    return { text, movies };
  } finally {
    clearTimeout(timer);
  }
}
