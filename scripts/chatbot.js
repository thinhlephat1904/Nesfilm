// =====================================================================
// CHATBOT — trợ lý gợi ý phim nổi ở góc phải dưới (nạp từ layout.js nên trang nào có navbar cũng có)
// Bot chạy hoàn toàn trên trình duyệt (không cần API key): đọc câu hỏi, tìm trong danh sách phim.
//   [1] Từ khóa nhận diện   [2] Hiểu câu hỏi   [3] Trả lời   [4] Giao diện   [5] Khởi chạy
// Mọi chữ hiển thị đều qua textContent nên không chèn HTML từ người dùng.
// =====================================================================
import { loadAllMovies, searchAll, normalizeText, movieLink } from "./data-service.js";
import { GENRE_LIST, COUNTRY_LIST, filterUrl, matchGenre, matchCountry, matchYear } from "./filters.js";
import { TYPE_LABEL, DEFAULT_IMAGE } from "./utils.js";

// ---------- [1] Từ khóa nhận diện ----------
const MAX_CARDS = 5;
const SUGGESTIONS = ["Phim mới nhất", "Gợi ý ngẫu nhiên", "Phim hành động", "Phim Hàn Quốc", "Phim bộ hay"];

// pattern: các cụm cách nhau bằng "|", khớp khi xuất hiện nguyên từ trong câu đã bỏ dấu
const has = (text, pattern) => new RegExp(`(^| )(${pattern})( |$)`).test(text);

// ---------- [2] Hiểu câu hỏi ----------
// Trả về các bộ lọc tìm thấy trong câu: loại phim, thể loại, quốc gia, năm, cách sắp xếp
function parse(rawText) {
  const text = normalizeText(rawText);
  const query = { genre: "", country: "", year: "", type: "", sort: "" };

  query.genre = GENRE_LIST.find(name => has(text, normalizeText(name))) || "";
  // Tên nước ngắn (Ý, Úc, Anh, Nga) dễ trùng từ thường ("gợi ý", "anh ơi") nên cần có chữ "phim/nước" đứng trước
  query.country =
    COUNTRY_LIST.find(name => {
      const word = normalizeText(name);
      return has(text, word.length <= 3 ? `(phim|nuoc|tu|cua) ${word}` : word);
    }) || "";
  if (!query.country && has(text, "my")) query.country = "Âu Mỹ";
  query.year = (text.match(/\b(19|20)\d{2}\b/) || [""])[0];
  if (has(text, "phim bo|bo phim|bo|series")) query.type = "series";
  else if (has(text, "phim le|phim chieu rap")) query.type = "movie";
  if (has(text, "moi nhat|moi ra|moi chieu|moi")) query.sort = "newest";
  else if (has(text, "hay nhat|hay|top|danh gia cao|diem cao|xem nhieu|pho bien")) query.sort = "rating";

  return { text, query, random: has(text, "ngau nhien|bat ky|xem gi|goi y|de xuat") };
}

const hasFilter = query => Boolean(query.genre || query.country || query.year || query.type || query.sort);

// ---------- [3] Trả lời ----------
const FAQ = [
  [/(dang nhap|login)/, "Bạn bấm nút **Sign In** ở góc phải trên cùng để đăng nhập. Chưa có tài khoản thì chọn đăng ký trong trang đăng nhập nhé."],
  [/(dang ky|tao tai khoan|register)/, "Bạn vào trang Sign In rồi chọn đăng ký, điền email, tên đăng nhập và mật khẩu (8–20 ký tự) là xong."],
  [/(tai khoan|doi mat khau|avatar|anh dai dien)/, "Sau khi đăng nhập, bấm biểu tượng người dùng trên navbar → **Tài khoản** để đổi tên, giới tính, ảnh đại diện hoặc mật khẩu."],
  [/(them phim|dang phim|upload)/, "Đăng nhập rồi bấm biểu tượng người dùng → **Thêm phim** để đăng phim mới."],
  [/(lien he|hotline|email)/, "Thông tin liên hệ nằm ở chân trang (Contact) ngay dưới cùng của web."],
  [/(cam on|thanks|thank)/, "Không có gì ạ! Cần gợi ý phim nữa cứ nhắn mình nhé 🎬"],
];

function sortMovies(list, sort) {
  const copy = [...list];
  if (sort === "newest") copy.sort((a, b) => String(b.release_date).localeCompare(String(a.release_date)));
  if (sort === "rating") copy.sort((a, b) => (b.rating || 0) - (a.rating || 0));
  return copy;
}

function describe(query) {
  const parts = [query.type ? TYPE_LABEL[query.type].toLowerCase() : "phim", query.genre, query.country, query.year];
  return parts.filter(Boolean).join(" ");
}

// Trả về { text, movies, link } cho một câu hỏi
async function reply(rawText) {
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

  const all = await loadAllMovies();

  // Có thể loại / quốc gia / năm / loại phim / kiểu sắp xếp trong câu -> lọc danh sách
  if (hasFilter(query)) {
    const found = all.filter(
      movie =>
        (!query.type || movie.type === query.type) &&
        (!query.genre || matchGenre(movie, query.genre)) &&
        (!query.country || matchCountry(movie, query.country)) &&
        (!query.year || matchYear(movie, query.year)),
    );
    const label = describe(query);
    if (!found.length) {
      return { text: `Tiếc quá, hiện chưa có ${label} nào trong danh sách. Bạn thử thể loại hoặc quốc gia khác nhé.` };
    }
    const params = Object.fromEntries(Object.entries(query).filter(([key, value]) => value && key !== "sort" && key !== "type"));
    const link = { href: filterUrl({ ...params, ...(query.type ? { type: query.type } : {}) }), label: "Xem tất cả kết quả" };
    const sorted = sortMovies(found, query.sort);
    const intro = query.sort === "newest" ? "mới nhất" : query.sort === "rating" ? "nổi bật" : "";
    const summary = [`${found.length} ${label}`, intro].filter(Boolean).join(" ");
    return { text: `Mình tìm được ${summary}. Bạn xem thử nhé:`, movies: sorted, link };
  }

  if (random) {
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

// ---------- [4] Giao diện ----------
const ICON_CHAT = '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />';
const ICON_CLOSE = '<path d="M6 6l12 12M18 6L6 18" />';
const ICON_SEND = '<path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />';
const svg = path =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

// Chữ **đậm** trong câu trả lời -> <strong> (vẫn dùng textContent, không dùng innerHTML)
function richText(target, text) {
  text.split("**").forEach((part, i) => {
    if (!part) return;
    if (i % 2) target.appendChild(el("strong", "", part));
    else target.appendChild(document.createTextNode(part));
  });
}

function movieCard(movie) {
  const a = el("a", "chat-movie");
  a.href = movieLink(movie);
  const img = document.createElement("img");
  img.src = movie.poster || DEFAULT_IMAGE;
  img.alt = "";
  img.loading = "lazy";
  img.addEventListener("error", () => (img.src = DEFAULT_IMAGE), { once: true });
  const info = el("span", "chat-movie-info");
  const year = String(movie.release_date || "").slice(0, 4);
  info.append(
    el("span", "chat-movie-title", movie.title),
    el("span", "chat-movie-meta", [TYPE_LABEL[movie.type], year, (movie.genres || []).slice(0, 2).join(", ")].filter(Boolean).join(" · ")),
  );
  a.append(img, info);
  return a;
}

function buildWidget() {
  const root = el("div", "chatbot");
  root.innerHTML = `
    <button type="button" class="chatbot-fab" aria-label="Mở trợ lý phim" aria-expanded="false" aria-controls="chatbot-panel">${svg(ICON_CHAT)}</button>
    <section class="chatbot-panel" id="chatbot-panel" role="dialog" aria-label="Trợ lý NesFilm" hidden>
      <header class="chatbot-head">
        <span class="chatbot-avatar" aria-hidden="true">${svg(ICON_CHAT)}</span>
        <span class="chatbot-head-text"><strong>Trợ lý NesFilm</strong><small>Gợi ý phim cho bạn</small></span>
        <button type="button" class="chatbot-close" aria-label="Đóng">${svg(ICON_CLOSE)}</button>
      </header>
      <div class="chatbot-messages" aria-live="polite"></div>
      <div class="chatbot-suggest"></div>
      <form class="chatbot-form" autocomplete="off">
        <input type="text" name="message" placeholder="Nhập tên phim, thể loại, quốc gia..." maxlength="120" aria-label="Tin nhắn" />
        <button type="submit" aria-label="Gửi">${svg(ICON_SEND)}</button>
      </form>
    </section>`;
  document.body.appendChild(root);
  return root;
}

// Hàng gợi ý không có thanh kéo: cho kéo bằng chuột, lăn chuột (dọc -> ngang) hoặc vuốt trên điện thoại
function enableDragScroll(row) {
  let startX = 0;
  let startLeft = 0;
  let dragging = false;
  let moved = false;

  row.addEventListener("pointerdown", event => {
    if (event.pointerType === "touch") return; // cảm ứng đã tự vuốt được
    dragging = true;
    moved = false;
    startX = event.clientX;
    startLeft = row.scrollLeft;
  });
  window.addEventListener("pointermove", event => {
    if (!dragging) return;
    const delta = event.clientX - startX;
    if (Math.abs(delta) > 4) moved = true;
    row.scrollLeft = startLeft - delta;
  });
  window.addEventListener("pointerup", () => (dragging = false));
  // Vừa kéo xong thì không tính là bấm vào nút gợi ý
  row.addEventListener(
    "click",
    event => {
      if (moved) {
        event.stopPropagation();
        event.preventDefault();
        moved = false;
      }
    },
    true,
  );
  row.addEventListener(
    "wheel",
    event => {
      if (row.scrollWidth <= row.clientWidth) return;
      event.preventDefault();
      row.scrollLeft += event.deltaY || event.deltaX;
    },
    { passive: false },
  );
}

// ---------- [5] Khởi chạy ----------
function initChatbot() {
  const link = el("link");
  link.rel = "stylesheet";
  link.href = "./styles/chatbot.css";
  document.head.appendChild(link);

  const root = buildWidget();
  const fab = root.querySelector(".chatbot-fab");
  const panel = root.querySelector(".chatbot-panel");
  const messages = root.querySelector(".chatbot-messages");
  const form = root.querySelector(".chatbot-form");
  const input = form.elements.message;
  let greeted = false;

  const scrollDown = () => (messages.scrollTop = messages.scrollHeight);

  function addMessage(who, text, extra = {}) {
    const row = el("div", `chat-msg ${who}`);
    const bubble = el("div", "chat-bubble");
    richText(bubble, text);
    row.appendChild(bubble);
    if (extra.movies?.length) {
      const list = el("div", "chat-movies");
      extra.movies.slice(0, MAX_CARDS).forEach(movie => list.appendChild(movieCard(movie)));
      row.appendChild(list);
    }
    if (extra.link) {
      const more = el("a", "chat-more", `${extra.link.label} →`);
      more.href = extra.link.href;
      row.appendChild(more);
    }
    messages.appendChild(row);
    scrollDown();
    return row;
  }

  async function send(text) {
    const message = text.trim();
    if (!message) return;
    addMessage("user", message);
    const typing = addMessage("bot", "Đang tìm...");
    typing.classList.add("typing");
    let answer;
    try {
      answer = await reply(message);
    } catch {
      answer = { text: "Mình chưa tải được danh sách phim. Bạn hãy mở web bằng Live Server rồi thử lại nhé." };
    }
    typing.remove();
    addMessage("bot", answer.text, answer);
  }

  function setOpen(open) {
    panel.hidden = !open;
    root.classList.toggle("open", open);
    fab.setAttribute("aria-expanded", String(open));
    fab.setAttribute("aria-label", open ? "Đóng trợ lý phim" : "Mở trợ lý phim");
    if (open) {
      if (!greeted) {
        greeted = true;
        addMessage("bot", "Chào bạn! Mình là trợ lý NesFilm 🎬 Bạn muốn xem phim gì hôm nay? Nhắn tên phim, thể loại hay quốc gia, hoặc bấm gợi ý bên dưới.");
      }
      input.focus();
    }
  }

  const suggest = root.querySelector(".chatbot-suggest");
  SUGGESTIONS.forEach(text => {
    const chip = el("button", "chatbot-chip", text);
    chip.type = "button";
    chip.addEventListener("click", () => send(text));
    suggest.appendChild(chip);
  });

  enableDragScroll(suggest);

  fab.addEventListener("click", () => setOpen(panel.hidden));
  root.querySelector(".chatbot-close").addEventListener("click", () => {
    setOpen(false);
    fab.focus();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !panel.hidden) setOpen(false);
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    const text = input.value;
    input.value = "";
    send(text);
  });
}

initChatbot();
