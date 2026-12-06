// =====================================================================
// REVIEWS (kho dữ liệu) — nhận xét & đánh giá 1–5 sao, lưu trong localStorage
//   localStorage "reviews" -> { "<movieId>": [ { id, username, name, rating, text, createdAt } ] }
// Mỗi tài khoản chỉ có MỘT đánh giá cho mỗi phim (gửi lại = cập nhật).
// Phần giao diện nằm ở reviews-ui.js.
// =====================================================================
import { readJSON, writeJSON } from "./utils.js";

const KEY = "reviews";
export const MAX_TEXT = 500;

function readAll() {
  const all = readJSON(KEY, {});
  return all && typeof all === "object" && !Array.isArray(all) ? all : {};
}

// Mới nhất lên đầu
export function getReviews(movieId) {
  const list = readAll()[String(movieId)];
  return Array.isArray(list) ? [...list].sort((a, b) => b.createdAt - a.createdAt) : [];
}

// { average: 4.3, count: 7, counts: {1..5: số lượng} }
export function getSummary(movieId) {
  const list = getReviews(movieId);
  const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  list.forEach(review => (counts[review.rating] += 1));
  const total = list.reduce((sum, review) => sum + review.rating, 0);
  return { average: list.length ? Math.round((total / list.length) * 10) / 10 : 0, count: list.length, counts };
}

export const getUserReview = (movieId, username) => getReviews(movieId).find(r => r.username === username) ?? null;

// Có thể ném lỗi nếu localStorage đầy — nơi gọi tự bắt
export function saveReview(movieId, { username, name, rating, text }) {
  const all = readAll();
  const key = String(movieId);
  const list = Array.isArray(all[key]) ? all[key] : [];
  const stars = Math.min(5, Math.max(1, Math.round(Number(rating))));
  const review = {
    id: `${username}-${Date.now()}`,
    username,
    name,
    rating: stars,
    text: String(text).trim().slice(0, MAX_TEXT),
    createdAt: Date.now(),
  };
  const index = list.findIndex(item => item.username === username);
  if (index >= 0) list[index] = review;
  else list.push(review);
  all[key] = list;
  writeJSON(KEY, all);
  return review;
}

export function deleteReview(movieId, username) {
  const all = readAll();
  const key = String(movieId);
  all[key] = (all[key] || []).filter(item => item.username !== username);
  if (!all[key].length) delete all[key];
  writeJSON(KEY, all);
}
