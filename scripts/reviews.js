// =====================================================================
// REVIEWS (kho dữ liệu) — nhận xét & đánh giá 1–5 sao, lưu trong localStorage
//   localStorage "reviews" -> { "<movieId>": [ { id, username, name, rating, text, createdAt } ] }
// Mỗi tài khoản chỉ có MỘT đánh giá cho mỗi phim (gửi lại = cập nhật).
// Hiển thị chung với đánh giá MẪU trong seed-reviews.js (chỉ đọc, không sửa/xóa được).
// Phần giao diện nằm ở reviews-ui.js.
// =====================================================================
import { readJSON, writeJSON, getCurrentUser, isAdmin } from "./utils.js";
import { seedReviewsFor } from "./seed-reviews.js";

const KEY = "reviews";
const HIDDEN_KEY = "hiddenReviews"; // id các đánh giá MẪU đã bị Admin ẩn (đánh giá mẫu nằm trong file nên chỉ "ẩn" được)
export const MAX_TEXT = 500;

function readAll() {
  const all = readJSON(KEY, {});
  return all && typeof all === "object" && !Array.isArray(all) ? all : {};
}

function readHidden() {
  const list = readJSON(HIDDEN_KEY, []);
  return Array.isArray(list) ? list : [];
}

// Đánh giá thật (localStorage) + đánh giá mẫu (trừ cái đã bị ẩn), mới nhất lên đầu
export function getReviews(movieId) {
  const stored = readAll()[String(movieId)];
  const own = Array.isArray(stored) ? stored : [];
  const hidden = new Set(readHidden());
  const seeded = seedReviewsFor(movieId).filter(review => !hidden.has(review.id));
  return [...own, ...seeded].sort((a, b) => b.createdAt - a.createdAt);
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
  const index = list.findIndex(item => item.username === username);
  const old = index >= 0 ? list[index] : null;
  const review = {
    id: old?.id ?? `${username}-${Date.now()}`,
    username,
    name,
    rating: stars,
    text: String(text).trim().slice(0, MAX_TEXT),
    createdAt: old?.createdAt ?? Date.now(), // sửa đánh giá thì giữ ngày đăng gốc
    ...(old ? { editedAt: Date.now() } : {}),
  };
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

// Quyền xóa một nhận xét: chủ nhận xét hoặc Admin
export function canDeleteReview(review, user = getCurrentUser()) {
  return Boolean(user) && (isAdmin() || review.username === user.username);
}

// Xóa theo id. Nhận xét mẫu thì chỉ ẩn (lưu id vào localStorage). Ném lỗi nếu không đủ quyền / localStorage đầy.
export function deleteReviewById(movieId, reviewId, user = getCurrentUser()) {
  const review = getReviews(movieId).find(item => item.id === reviewId);
  if (!review) return;
  if (!canDeleteReview(review, user)) throw new Error("Bạn không có quyền xóa nhận xét này.");
  if (review.seed) {
    writeJSON(HIDDEN_KEY, [...new Set([...readHidden(), reviewId])]);
    return;
  }
  const all = readAll();
  const key = String(movieId);
  all[key] = (all[key] || []).filter(item => item.id !== reviewId);
  if (!all[key].length) delete all[key];
  writeJSON(KEY, all);
}
