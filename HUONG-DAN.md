# NesFilm — hướng dẫn phần mới (phân quyền + dữ liệu phim)

## 1. Phân quyền: Admin & User

| | Khách | User (Thành viên) | Admin (Quản trị viên) |
|---|:--:|:--:|:--:|
| Xem phim, tìm kiếm | ✅ | ✅ | ✅ |
| Viết đánh giá / nhận xét | ❌ | ✅ | ✅ |
| Sửa tài khoản của mình | ❌ | ✅ | ✅ |
| **Thêm / sửa phim** (`movie-form.html`, nút "Sửa phim") | ❌ | ❌ | ✅ |
| **Quản lý người dùng** (`admin-users.html`) | ❌ | ❌ | ✅ |

- Tài khoản đăng ký mới luôn là **User**. Chỉ Admin mới nâng/hạ quyền ở trang *Quản lý người dùng*
  (menu avatar → *Quản lý người dùng*). Hệ thống không cho hạ quyền Admin cuối cùng.
- **Tài khoản Admin mặc định** (tự tạo lần đầu mở web): `admin` / `Admin@123`
  → đăng nhập xong hãy vào *Tài khoản → Đổi mật khẩu* để đổi ngay.
- Chặn ở 3 lớp: ẩn menu/nút → chặn truy cập trang `movie-form` / `admin-users` → `saveMovie()` ném lỗi nếu không phải Admin.
- ⚠️ Đây là mô phỏng bằng `localStorage` (không có server) nên **không phải bảo mật thật**: ai mở DevTools cũng sửa được dữ liệu.
  Muốn bảo mật thật cần backend kiểm tra quyền.

## 2. Dữ liệu phim đầy đủ: poster, diễn viên, đánh giá

**Cách A — nhập tay (không cần mạng/API):**
- `data/movies.json`: mỗi phim đã có `poster`, `backdrop` và `cast` (4–5 diễn viên, có tên vai).
- `scripts/seed-reviews.js`: đánh giá + nhận xét mẫu của "người xem" cho từng phim (3–4 đánh giá/phim).
  Thêm bằng cách thêm dòng `[tên, số sao, nhận xét, "YYYY-MM-DD"]`.
- Admin thêm phim bằng form: dán link ảnh hoặc tải ảnh poster/ảnh bìa từ máy, nhập diễn viên ngăn cách bằng dấu phẩy.

**Cách B — dùng TMDB (có poster thật, ảnh diễn viên, nhận xét thật):**
1. Đăng ký tài khoản miễn phí tại themoviedb.org → *Settings → API* để lấy API key.
2. Dán key vào `TMDB_API_KEY` trong `scripts/api-config.js` (hoặc chạy trong Console:
   `localStorage.setItem("tmdbApiKey", "KEY")`).
3. Khi đó trang chủ / Phim lẻ / Phim bộ / tìm kiếm lấy phim thật từ TMDB (kèm diễn viên, ảnh diễn viên, nhận xét TMDB).
4. Admin vào *Thêm phim* → ô **"Nhập nhanh từ TMDB"**: gõ tên phim → bấm kết quả → form tự điền
   poster, ảnh bìa, diễn viên (kèm ảnh), đạo diễn, quốc gia, thể loại, mô tả → kiểm tra rồi *Lưu*.

Điểm sao hiện ở góc poster mỗi thẻ phim (thang 5): ưu tiên điểm người xem NesFilm, chưa có thì lấy điểm TMDB chia 2.

## 3. Chức năng đánh giá (info.html, watch.html)
- Đăng nhập để chấm 1–5 sao + viết nhận xét (không bắt buộc); gửi lại = cập nhật (giữ ngày đăng, có nhãn "đã chỉnh sửa").
- Bấm vào thanh "5 sao … 1 sao" để **lọc** theo số sao (bấm lần nữa hoặc nút "Bỏ lọc" để bỏ); **sắp xếp** Mới nhất / Sao cao nhất / Sao thấp nhất.
- Hiện 5 nhận xét mỗi lần, nút **Xem thêm**. Nhận xét của bạn luôn nằm đầu, có nhãn "Của bạn".
- **Xóa:** chủ nhận xét xóa được nhận xét của mình; **Admin xóa được mọi nhận xét** (nhận xét mẫu thì được ẩn trên trình duyệt đó).
- **Đánh giá mẫu cho mọi phim:** phim trong `data/movies.json` có đánh giá viết tay ở `seed-reviews.js`; phim khác (lấy từ TMDB, Admin mới thêm) được tự tạo 3–5 đánh giá mẫu theo id phim (luôn ra giống nhau mỗi lần mở).
- Điểm trung bình = tổng sao ÷ số đánh giá (mẫu + của người dùng), làm tròn 1 chữ số, hiện ở góc poster và trang chi tiết.
- Tên và avatar trong nhận xét luôn theo hồ sơ hiện tại của tài khoản. Điểm trung bình tự cập nhật ở thẻ phim và trang chi tiết.

## 4. File thay đổi
- Mới: `admin-users.html`, `scripts/admin-users.js`, `styles/admin.css`, `scripts/seed-reviews.js`, `HUONG-DAN.md`
- Sửa: `utils.js` (role, admin mặc định), `auth.js` (menu theo quyền), `register.js`, `login.js`, `info.js`, `account.js/html`,
  `movie-form.js/html/css` (chặn quyền + nhập từ TMDB), `data-service.js` (chặn ghi + điểm sao thẻ), `tmdb-service.js` (nhận xét TMDB),
  `reviews.js` / `reviews-ui.js` / `reviews.css`, `base.css`, `navbar.css`, `data/movies.json`.
