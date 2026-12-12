# Chatbot AI cho NesFilm

1. Lấy API key tại console.anthropic.com (bắt đầu bằng `sk-ant-`).
2. Chạy server (Node 18+):
   - macOS/Linux: `ANTHROPIC_API_KEY=sk-ant-... node server/chat-proxy.mjs`
   - Windows PowerShell: `$env:ANTHROPIC_API_KEY="sk-ant-..."; node server/chat-proxy.mjs`
3. Mở web bằng Live Server (cổng 5500). Nếu web chạy ở địa chỉ khác, đặt `ALLOWED_ORIGINS`, ví dụ:
   `ALLOWED_ORIGINS=http://127.0.0.1:5501 node server/chat-proxy.mjs`
4. Khi đưa web lên mạng: deploy server lên Render/Railway/Vercel..., đặt key bằng biến môi trường của nền tảng,
   `ALLOWED_ORIGINS` = địa chỉ web thật, rồi đổi `CHATBOT_PROXY_URL` trong `scripts/api-config.js`.
5. Thêm tính năng mới cho web → sửa `server/site-knowledge.md` → khởi động lại server.

Không commit key lên GitHub. Server không chạy hoặc lỗi thì chatbot tự dùng bot luật cũ.
