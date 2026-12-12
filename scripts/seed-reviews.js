// =====================================================================
// SEED-REVIEWS — đánh giá & nhận xét MẪU của "người xem" để phim nào cũng có điểm sao ngay từ đầu
// (thẻ phim, trang chi tiết, sắp xếp "Đánh giá cao"). Phim lấy từ TMDB hay phim Admin mới thêm đều dùng chung.
// Đây là dữ liệu giả lập cho mục đích học tập, hiển thị chung với đánh giá thật của người dùng
// (đánh giá thật nằm ở localStorage "reviews" — xem reviews.js).
// Đánh giá được tạo theo id phim nên mỗi lần mở web đều ra đúng như cũ.
// =====================================================================
const slug = name => name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/\W+/g, "-");

// Mỗi mục: [số sao, nhận xét chung chung]
const POOL = [
  [5, "Xuất sắc! Nội dung cuốn hút từ đầu đến cuối, rất đáng xem."],
  [5, "Hình ảnh và âm thanh đỉnh, xem xong vẫn còn đọng lại cảm xúc."],
  [5, "Diễn xuất tuyệt vời, mình đã xem lại lần hai vẫn thấy hay."],
  [4, "Kịch bản chắc tay, diễn viên ăn ý. Chỉ hơi dài ở giữa phim."],
  [4, "Phim hay, hợp để xem cùng bạn bè vào cuối tuần."],
  [4, "Nhịp phim ổn, kết thúc làm mình khá hài lòng."],
  [4, "Âm nhạc rất hợp, nhiều cảnh quay đẹp mắt."],
  [4, "Giải trí tốt, không bị nhàm chán chút nào."],
  [3, "Tạm ổn. Có vài đoạn hay nhưng chưa thật sự đọng lại nhiều."],
  [3, "Xem được, hợp với người thích thể loại này hơn."],
  [3, "Ý tưởng hay nhưng triển khai chưa trọn vẹn."],
  [5, "Một trong những phim mình thích nhất năm nay!"],
  [4, "Nhân vật được xây dựng có chiều sâu, xem rất cuốn."],
  [2, "Mình kỳ vọng nhiều hơn, phần giữa hơi chậm."],
];
const NAMES = [
  "Minh Anh", "Gia Bảo", "Thu Thảo", "Quốc Việt", "Ngọc Hân", "Đăng Khôi", "Bích Ngọc", "Tuấn Anh",
  "Khánh Linh", "Hoàng Nam", "Mai Phương", "Thành Đạt", "Phương Vy", "Trọng Hiếu", "Yến Nhi", "Anh Khoa",
];

function hashString(text) {
  let h = 2166136261;
  for (const ch of String(text)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return h;
}

const generated = new Map();
function generateFor(movieId) {
  let seed = hashString(movieId);
  const next = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0);
  const count = 3 + (next() % 3); // 3–5 đánh giá
  const pickedText = new Set();
  const pickedName = new Set();
  const base = Date.parse("2026-11-30");
  const reviews = [];
  while (reviews.length < count) {
    const t = next() % POOL.length;
    const n = next() % NAMES.length;
    if (pickedText.has(t) || pickedName.has(n)) continue;
    pickedText.add(t);
    pickedName.add(n);
    const [rating, text] = POOL[t];
    reviews.push({
      id: `seed-${movieId}-${reviews.length}`,
      username: `seed:${slug(NAMES[n])}-${reviews.length}`,
      name: NAMES[n],
      rating,
      text,
      createdAt: base - (next() % 300) * 86400000,
      seed: true,
    });
  }
  return reviews;
}

// Đánh giá mẫu của một phim, tự tạo theo id phim
export function seedReviewsFor(movieId) {
  const key = String(movieId);
  if (!generated.has(key)) generated.set(key, generateFor(key));
  return generated.get(key);
}
