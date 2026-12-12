// =====================================================================
// CHAT-ENGINE — bộ não của chatbot (không đụng tới giao diện, nên dễ kiểm tra)
//   [1] Bot luật: hiểu câu hỏi bằng từ khóa, tìm phim trên TMDB theo bộ lọc
//   [2] Bot AI (Claude qua ai-service.js); AI chưa bật hoặc lỗi thì quay về bot luật
// reply(câu hỏi) trả về { text, movies?, link? }. Giao diện nằm ở chatbot.js.
// =====================================================================
import { loadAllMovies, searchAll } from "./data-service.js";
import { filterUrl } from "./filters.js";
import { TYPE_LABEL } from "./utils.js";
import { parse, has, hasFilter, findByQuery } from "./chat-search.js";
import { askAI, isAiEnabled } from "./ai-service.js";

// ---------- [1] Bot luật ----------
const FAQ = [
  [/(dang nhap|login)/, "Bạn bấm nút **Sign In** ở góc phải trên cùng để đăng nhập. Chưa có tài khoản thì chọn đăng ký trong trang đăng nhập nhé."],
  [/(dang ky|tao tai khoan|register)/, "Bạn vào trang Sign In rồi chọn đăng ký, điền email, tên đăng nhập và mật khẩu (8–20 ký tự) là xong."],
  [/(tai khoan|doi mat khau|avatar|anh dai dien)/, "Sau khi đăng nhập, bấm biểu tượng người dùng trên navbar → **Tài khoản** để đổi tên, giới tính, ảnh đại diện hoặc mật khẩu."],
  [/(them phim|dang phim|upload)/, "Chỉ tài khoản **Quản trị viên** mới thêm được phim: đăng nhập rồi bấm biểu tượng người dùng → **Thêm phim**."],
  [/(lien he|hotline|email)/, "Thông tin liên hệ nằm ở chân trang (Contact) ngay dưới cùng của web."],
  [/(cam on|thanks|thank)/, "Không có gì ạ! Cần gợi ý phim nữa cứ nhắn mình nhé 🎬"],
];

function describe(query) {
  const genre = query.genre || query.moodGenres.join(" / ");
  const parts = [query.type ? TYPE_LABEL[query.type].toLowerCase() : "phim", genre, query.country, query.year];
  return parts.filter(Boolean).join(" ");
}

async function ruleReply(rawText) {
  const { text, query, random } = parse(rawText);

  if (has(text, "xin chao|chao|hello|hi|alo|hey")) {
    return { text: "Chào bạn! Mình là trợ lý NesFilm. Bạn muốn xem thể loại gì, phim nước nào, hay muốn mình gợi ý ngẫu nhiên?" };
  }
  if (has(text, "giup|help|lam duoc gi|huong dan")) {
    return {
      text: "Mình có thể gợi ý phim theo thể loại, quốc gia, năm, phim lẻ / phim bộ, tìm phim theo tên, hoặc chọn ngẫu nhiên. Thử gõ: “phim hành động Hàn Quốc 2025”.",
    };
  }
  const faq = FAQ.find(([pattern]) => pattern.test(text));
  if (faq) return { text: faq[1] };

  // Có thể loại / tâm trạng / quốc gia / năm / loại phim / kiểu sắp xếp trong câu -> hỏi TMDB theo bộ lọc
  if (hasFilter(query)) {
    const found = await findByQuery(query);
    const label = describe(query);
    if (!found.length) {
      return { text: `Tiếc quá, mình chưa tìm thấy ${label} nào. Bạn thử thể loại hoặc quốc gia khác nhé.` };
    }
    const params = Object.fromEntries(Object.entries(query).filter(([key, value]) => value && key !== "moodGenres"));
    if (!params.genre && query.moodGenres.length) params.genre = query.moodGenres[0];
    const link = { href: filterUrl(params), label: "Xem tất cả kết quả" };
    const intro = query.sort === "newest" ? "mới nhất" : query.sort === "rating" ? "được đánh giá cao" : "nổi bật";
    return { text: `Đây là ${label} ${intro} mình tìm được. Bạn xem thử nhé:`, movies: found, link };
  }

  if (random) {
    const all = await loadAllMovies();
    const pick = all[Math.floor(Math.random() * all.length)];
    return pick
      ? { text: `Hôm nay thử xem “${pick.title}” nhé! Không ưng thì bảo mình gợi ý lại.`, movies: [pick] }
      : { text: "Hiện chưa có phim nào để gợi ý." };
  }

  // Còn lại: coi cả câu là tên phim
  const byTitle = await searchAll(rawText.trim());
  if (byTitle.length) return { text: `Mình tìm thấy ${byTitle.length} phim khớp “${rawText.trim()}”:`, movies: byTitle };

  return { text: "Mình chưa hiểu ý bạn lắm 😅 Bạn thử nhắn tên phim, thể loại (vd: “phim kinh dị”), quốc gia (vd: “phim Nhật Bản”) hoặc chọn gợi ý bên dưới." };
}

// ---------- [2] Bot AI + dự phòng ----------
const MAX_HISTORY_ITEMS = 12;
const chatHistory = []; // giúp AI hiểu câu nối tiếp ("còn phim nào ngắn hơn không?")
let noticed = false; // chỉ báo "AI chưa bật" một lần

export async function reply(rawText) {
  let notice = "";
  if (isAiEnabled()) {
    try {
      const answer = await askAI(rawText, chatHistory);
      chatHistory.push({ role: "user", text: rawText }, { role: "assistant", text: answer.text });
      chatHistory.splice(0, Math.max(0, chatHistory.length - MAX_HISTORY_ITEMS));
      return answer;
    } catch (error) {
      console.warn("AI không trả lời được, chuyển sang bot luật:", error);
      if (!noticed) {
        noticed = true;
        notice = "(Máy chủ AI chưa chạy nên mình trả lời ở chế độ cơ bản.) ";
      }
    }
  }
  const answer = await ruleReply(rawText);
  return notice ? { ...answer, text: notice + answer.text } : answer;
}
