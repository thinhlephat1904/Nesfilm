// =====================================================================
// SEED-REVIEWS — đánh giá & nhận xét MẪU của "người xem" cho các phim trong data/movies.json
// Để trang nào cũng có điểm sao ngay từ đầu (thẻ phim, trang chi tiết, sắp xếp "Đánh giá cao").
// Đây là dữ liệu giả lập cho mục đích học tập, hiển thị chung với đánh giá thật của người dùng
// (đánh giá thật nằm ở localStorage "reviews" — xem reviews.js).
//
// Cách thêm: SEED[idPhim] = [ [tên người xem, số sao 1–5, nhận xét, ngày "YYYY-MM-DD"], ... ]
// =====================================================================
const SEED = {
  101: [
    ["Minh Khôi", 5, "Cốt truyện cuốn, đoạn giải mã tín hiệu làm mình nổi da gà.", "2025-04-02"],
    ["Thu Hà", 4, "Diễn viên trẻ diễn tự nhiên, nhạc phim rất hợp.", "2025-04-10"],
    ["Đức Anh", 5, "Phim khoa học viễn tưởng Việt hiếm hoi mà xem không bị gượng.", "2025-05-01"],
    ["Ngọc Lan", 4, "Hơi nhanh ở đoạn cuối nhưng vẫn đáng xem.", "2025-05-18"],
  ],
  102: [
    ["Quang Vinh", 4, "Các manh mối giấu trong mã rất thú vị, xem xong muốn xem lại.", "2025-05-20"],
    ["Bích Phượng", 5, "Hồi hộp từ đầu tới cuối, kết thúc bất ngờ.", "2025-06-03"],
    ["Hoàng Long", 3, "Hay nhưng mình đoán được thủ phạm hơi sớm.", "2025-06-12"],
  ],
  103: [
    ["Gia Hân", 5, "Hình ảnh pixel dễ thương, cả nhà cùng xem rất vui.", "2025-07-01"],
    ["Tuấn Kiệt", 4, "Các câu đố logic vừa sức, không quá khó.", "2025-07-09"],
    ["Mai Anh", 4, "Nhân vật Pixel quá đáng yêu!", "2025-07-22"],
    ["Văn Toàn", 3, "Hợp với trẻ em hơn người lớn.", "2025-08-02"],
  ],
  104: [
    ["Thanh Tùng", 4, "Ý tưởng du hành thời gian mới mẻ, kịch bản chặt chẽ.", "2025-02-14"],
    ["Phương Thảo", 5, "Cảnh quay thời gian đảo ngược rất đẹp.", "2025-02-25"],
    ["Nhật Minh", 4, "Dàn diễn viên ăn ý, xem một mạch hết phim.", "2025-03-08"],
  ],
  105: [
    ["Bảo Trân", 5, "Cảnh dưới đáy biển đẹp choáng ngợp, nên xem màn hình lớn.", "2025-09-02"],
    ["Hữu Phước", 4, "Vừa giải trí vừa học thêm kiến thức về đại dương.", "2025-09-15"],
    ["Kim Ngân", 4, "Nhân vật nhà hải dương học rất truyền cảm hứng.", "2025-09-30"],
    ["Đình Nam", 3, "Nhịp phim hơi chậm ở giữa.", "2025-10-05"],
  ],
  106: [
    ["Yến Nhi", 5, "Không khí bí ẩn trong thư viện cổ làm mình mê tít.", "2025-10-11"],
    ["Công Danh", 4, "Kịch bản gọn gàng, nhiều chi tiết hay để ý.", "2025-10-20"],
    ["Thùy Dương", 4, "Hợp để xem vào buổi tối mưa.", "2025-11-03"],
  ],
  107: [
    ["Anh Thư", 5, "Robot Bin siêu dễ thương, bé nhà mình xem đi xem lại.", "2025-11-12"],
    ["Quốc Bảo", 4, "Thông điệp về tình bạn nhẹ nhàng mà sâu sắc.", "2025-11-20"],
    ["Hải Yến", 5, "Xem mà vừa cười vừa xúc động.", "2025-12-01"],
    ["Trọng Nghĩa", 4, "Hình ảnh sáng sủa, âm nhạc vui tai.", "2025-12-09"],
  ],
  108: [
    ["Diệu Linh", 4, "Khu vườn ánh sáng đẹp như tranh, màu sắc rất mãn nhãn.", "2025-12-15"],
    ["Mạnh Hùng", 3, "Hình ảnh đẹp nhưng cốt truyện hơi đơn giản.", "2025-12-22"],
    ["Cẩm Tú", 5, "Phim chữa lành, xem xong thấy nhẹ lòng.", "2026-01-04"],
  ],
  201: [
    ["Đăng Khoa", 5, "Rất hợp cho ai đang học lập trình, nhiều tình huống đời thật.", "2025-03-30"],
    ["Hồng Nhung", 4, "Các tập đầu hơi chậm nhưng càng xem càng cuốn.", "2025-04-14"],
    ["Văn Hậu", 5, "Mùa đầu làm tốt, mong có mùa hai.", "2025-05-06"],
    ["Lan Chi", 4, "Dàn diễn viên trẻ rất có duyên.", "2025-05-25"],
  ],
  202: [
    ["Thế Vinh", 4, "Mỗi tập một vụ án nhỏ, xem giải trí rất đã.", "2025-06-08"],
    ["Ái Vy", 5, "Thám tử thư viện là ý tưởng quá hay!", "2025-06-19"],
    ["Minh Triết", 3, "Một vài tập hơi lê thê.", "2025-07-02"],
  ],
  203: [
    ["Thanh Bình", 5, "Hình ảnh thiên nhiên đẹp, thông điệp bảo vệ môi trường ý nghĩa.", "2025-08-14"],
    ["Hà My", 4, "Phù hợp cả gia đình, xem cùng con rất tốt.", "2025-08-28"],
    ["Quốc Hưng", 4, "Âm nhạc và góc quay drone rất ấn tượng.", "2025-09-09"],
  ],
  204: [
    ["Phúc An", 5, "Cả lớp robot toàn nhân vật dễ thương, bé thích mê.", "2025-09-20"],
    ["Thu Trang", 4, "Dạy trẻ về lập trình theo cách rất vui.", "2025-10-01"],
    ["Bá Thành", 4, "Tập nào cũng có bài học nhỏ, không bị nhàm.", "2025-10-17"],
    ["Ngân Hà", 5, "Bin là nhân vật mình thích nhất!", "2025-10-30"],
  ],
  205: [
    ["Trung Kiên", 5, "Cốt truyện xuyên thời gian được dựng rất mạch lạc.", "2025-11-05"],
    ["Bảo Ngọc", 4, "Cliffhanger cuối mỗi tập làm mình không dừng xem được.", "2025-11-18"],
    ["Đình Phong", 5, "Bộ phim bộ hay nhất trong danh sách của NesFilm.", "2025-12-02"],
    ["Mỹ Duyên", 4, "Hơi phức tạp nhưng rất đáng để theo dõi.", "2025-12-16"],
  ],
};

const slug = name => name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/\W+/g, "-");

// Đổi sang cùng "hình dạng" với đánh giá thật: { id, username, name, rating, text, createdAt, seed }
// username có tiền tố "seed:" nên không bao giờ trùng với tài khoản thật (username thật không chứa dấu ":").
export const SEED_REVIEWS = Object.fromEntries(
  Object.entries(SEED).map(([movieId, rows]) => [
    movieId,
    rows.map(([name, rating, text, date], index) => ({
      id: `seed-${movieId}-${index}`,
      username: `seed:${slug(name)}`,
      name,
      rating,
      text,
      createdAt: Date.parse(date),
      seed: true,
    })),
  ]),
);

// ---------------------------------------------------------------------
// Phim KHÔNG có trong SEED ở trên (ví dụ phim lấy từ TMDB, phim Admin mới thêm) vẫn được cho sẵn vài
// đánh giá mẫu để có điểm trung bình ngay. Tạo theo id phim nên mỗi lần mở web đều ra đúng như cũ.
// Mỗi mục: [số sao, nhận xét chung chung]
// ---------------------------------------------------------------------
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

// Đánh giá mẫu của một phim: dữ liệu viết tay nếu có, không thì tự tạo theo id phim
export function seedReviewsFor(movieId) {
  const key = String(movieId);
  if (SEED_REVIEWS[key]) return SEED_REVIEWS[key];
  if (!generated.has(key)) generated.set(key, generateFor(key));
  return generated.get(key);
}
