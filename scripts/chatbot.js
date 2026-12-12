// =====================================================================
// CHATBOT — giao diện trợ lý gợi ý phim nổi ở góc phải dưới (nạp từ layout.js nên trang nào có navbar cũng có)
// Phần "bộ não" nằm ở chat-engine.js (bot luật + AI Claude), cách hiểu câu hỏi ở chat-search.js.
//   [1] Cấu hình   [2] Giao diện   [3] Khởi chạy
// Mọi chữ hiển thị đều qua textContent nên không chèn HTML từ người dùng.
// =====================================================================
import { movieLink } from "./data-service.js";
import { TYPE_LABEL, DEFAULT_IMAGE } from "./utils.js";
import { reply } from "./chat-engine.js";

// ---------- [1] Cấu hình ----------
const MAX_CARDS = 5;
const SUGGESTIONS = ["Phim mới nhất", "Gợi ý ngẫu nhiên", "Phim hành động", "Phim Hàn Quốc", "Phim bộ hay"];

// ---------- [2] Giao diện ----------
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

// ---------- [3] Khởi chạy ----------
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
      answer = { text: "Mình chưa lấy được dữ liệu phim từ TMDB. Bạn kiểm tra mạng / API key (một số nhà mạng chặn api.themoviedb.org, thử đổi DNS hoặc dùng VPN) rồi hỏi lại nhé." };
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
