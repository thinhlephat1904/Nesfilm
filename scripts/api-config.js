// =====================================================================
// API-CONFIG — cấu hình nguồn dữ liệu phim (TMDB: themoviedb.org)
//
// Cách bật API (chọn 1 trong 2):
//   A. Dùng proxy của bạn (KHUYẾN NGHỊ khi đưa lên mạng):
//        TMDB_PROXY_URL = "https://ten-mien-cua-ban/tmdb"
//      Proxy tự gắn API key ở phía server, trình duyệt không thấy key.
//   B. Dùng key trực tiếp (chỉ nên dùng khi học / chạy máy cá nhân):
//        - Dán key vào TMDB_API_KEY bên dưới, HOẶC
//        - Mở Console của trình duyệt và gõ:
//            localStorage.setItem("tmdbApiKey", "KEY_CỦA_BẠN")
//      Chấp nhận cả API Key (v3) lẫn Read Access Token (v4).
//
// Không cấu hình gì: trang chỉ hiện phim do Admin thêm (web không còn phim mặc định).
//
// CHATBOT AI (Claude): điền CHATBOT_PROXY_URL = địa chỉ server/chat-proxy.mjs (vd "http://localhost:8787/chat").
//   Để trống thì chatbot dùng bot luật chạy trên trình duyệt. KHÔNG bao giờ dán key Claude vào file này.
// =====================================================================
export const API_CONFIG = {
  TMDB_BASE_URL: "https://api.themoviedb.org/3",
  TMDB_IMAGE_URL: "https://image.tmdb.org/t/p",
  TMDB_PROXY_URL: "",
  CHATBOT_PROXY_URL: "http://localhost:8787/chat",
  TMDB_API_KEY: "9c8f5534d09363c14840ee31d9923777", // key cá nhân: KHÔNG đẩy lên GitHub công khai
  LANGUAGE: "vi-VN",
};

export function getApiKey() {
  try {
    return localStorage.getItem("tmdbApiKey") || API_CONFIG.TMDB_API_KEY;
  } catch {
    return API_CONFIG.TMDB_API_KEY;
  }
}

export const isApiEnabled = () => Boolean(API_CONFIG.TMDB_PROXY_URL || getApiKey());
