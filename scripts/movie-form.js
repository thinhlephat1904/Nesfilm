// =====================================================================
// MOVIE-FORM — thêm / sửa phim
//   - movie-form.html            -> chế độ THÊM
//   - movie-form.html?id=101     -> chế độ SỬA phim có id 101 (cả phim lấy từ API, id "tmdb-...")
//   [1] Khai báo phần tử   [2] Xem trước chữ   [3] Ảnh (1 ảnh dùng cho cả hai nếu thiếu)
//   [4] Điền sẵn khi sửa   [5] Kiểm tra & lưu  [6] Khởi chạy
// =====================================================================
import { loadLocalMovies, loadMovieById, saveMovie, nextMovieId } from "./data-service.js";
import { isLoggedIn, resolveImages, castName } from "./utils.js";

// ---------- [1] Khai báo phần tử ----------
const $ = selector => document.querySelector(selector);

const form = $("#movie-form");
const message = $("#form-message");
const fields = {
  title: $("#title"),
  release_date: $("#release_date"),
  genres: $("#genres"),
  overview: $("#overview"),
  cast: $("#cast"),
  type: $("#type"),
  runtime: $("#runtime"),
  seasons: $("#seasons"),
  episodes: $("#episodes"),
  country: $("#country"),
  director: $("#director"),
};

// Phim bộ mới có số mùa / số tập; thời lượng là "phút mỗi tập"
function syncTypeFields() {
  const isSeries = fields.type.value === "series";
  $("#series-fields").hidden = !isSeries;
  $("#runtime-label").textContent = isSeries ? "Thời lượng (phút/tập)" : "Thời lượng (phút)";
}
fields.type.addEventListener("change", syncTypeFields);

// Giữ nguyên thông tin phụ (vai diễn, ảnh) của diễn viên cũ khi sửa phim
const mergeCast = (names, oldCast = []) =>
  names.map(name => oldCast.find(person => castName(person) === name) ?? name);

// Mỗi ảnh có: ô nhập đường dẫn, ô chọn file, ảnh xem trước, và giá trị hiện tại
const images = {
  poster: {
    url: $("#poster-url"),
    file: $("#poster-file"),
    preview: $("#poster-preview"),
    maxWidth: 500,
    value: "",
  },
  backdrop: {
    url: $("#backdrop-url"),
    file: $("#backdrop-file"),
    preview: $("#backdrop-preview"),
    maxWidth: 1280,
    value: "",
  },
};

// Khung xem trước bên phải
const preview = {
  title: $("#preview-title"),
  meta: $("#preview-meta"),
  genres: $("#preview-genres"),
  overview: $("#preview-overview"),
};

let editingMovie = null; // null = đang thêm mới

function showMessage(text, isError = true) {
  message.textContent = text;
  message.classList.toggle("is-error", isError);
  message.classList.toggle("is-ok", !isError);
}

const splitList = text => text.split(",").map(item => item.trim()).filter(Boolean);

// ---------- [2] Xem trước chữ ----------
function setPreviewText(element, value, placeholder) {
  element.textContent = value || placeholder;
  element.classList.toggle("is-empty", !value);
}

function updatePreview() {
  setPreviewText(preview.title, fields.title.value.trim(), "Tên phim");
  setPreviewText(
    preview.meta,
    fields.release_date.value.split("-").reverse().join("/"), // 2025-03-14 -> 14/03/2025
    "Ngày ra mắt",
  );
  setPreviewText(preview.overview, fields.overview.value.trim(), "Mô tả phim sẽ hiện ở đây…");
  preview.genres.replaceChildren(
    ...splitList(fields.genres.value).map(genre => {
      const chip = document.createElement("span");
      chip.textContent = genre;
      return chip;
    }),
  );
}

// ---------- [3] Ảnh ----------
// Chỉ nhập một ảnh thì ảnh đó dùng cho cả poster và backdrop; không nhập ảnh nào thì dùng ảnh mặc định
function refreshImagePreviews() {
  const hasAny = images.poster.value || images.backdrop.value;
  const resolved = resolveImages(images.poster.value, images.backdrop.value);
  for (const [name, image] of Object.entries(images)) {
    image.preview.hidden = !hasAny;
    if (hasAny) image.preview.src = resolved[name];
  }
}

function setImage(name, value) {
  images[name].value = value;
  refreshImagePreviews();
}

// Thu nhỏ ảnh người dùng chọn rồi đổi sang data URL (để lưu được vào localStorage)
function fileToDataUrl(file, maxWidth) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Không đọc được file ảnh."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("File này không phải ảnh hợp lệ."));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.8));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

for (const [name, image] of Object.entries(images)) {
  image.url.addEventListener("input", () => setImage(name, image.url.value.trim()));
  // Đường dẫn sai/không tải được thì ẩn ảnh xem trước
  image.preview.addEventListener("error", () => (image.preview.hidden = true));
  image.file.addEventListener("change", async () => {
    const file = image.file.files[0];
    if (!file) return;
    try {
      setImage(name, await fileToDataUrl(file, image.maxWidth));
      image.url.value = ""; // ảnh từ máy thay cho đường dẫn
      image.url.placeholder = `Đã chọn từ máy: ${file.name}`;
      showMessage("", false);
    } catch (error) {
      image.file.value = "";
      showMessage(error.message);
    }
  });
}

// Gõ vào ô nào thì cập nhật xem trước và bỏ viền đỏ của ô đó
for (const field of Object.values(fields)) {
  field.addEventListener("input", () => {
    field.classList.remove("is-invalid");
    updatePreview();
  });
}

// ---------- [4] Điền sẵn dữ liệu khi sửa ----------
function fillForm(movie) {
  fields.title.value = movie.title ?? "";
  fields.release_date.value = movie.release_date ?? "";
  fields.genres.value = (movie.genres ?? []).join(", ");
  fields.overview.value = movie.overview ?? "";
  fields.cast.value = (movie.cast ?? []).map(castName).join(", ");
  fields.type.value = movie.type === "series" ? "series" : "movie";
  fields.runtime.value = movie.runtime || "";
  fields.seasons.value = movie.seasons || "";
  fields.episodes.value = movie.episodes || "";
  fields.country.value = movie.country ?? "";
  fields.director.value = movie.director ?? "";
  syncTypeFields();
  for (const name of Object.keys(images)) {
    const value = movie[name] ?? "";
    setImage(name, value);
    // Ảnh data URL rất dài, không đổ vào ô văn bản
    if (value.startsWith("data:")) images[name].url.placeholder = "Ảnh đã tải lên từ máy";
    else images[name].url.value = value;
  }
  updatePreview();
}

// ---------- [5] Kiểm tra & lưu ----------
function findInvalidField() {
  const required = [
    [fields.title, "Vui lòng nhập tên phim."],
    [fields.release_date, "Vui lòng chọn ngày ra mắt."],
    [fields.overview, "Vui lòng nhập mô tả phim."],
  ];
  const missing = required.find(([field]) => !field.value.trim());
  return missing ? { field: missing[0], text: missing[1] } : null;
}

async function handleSubmit(event) {
  event.preventDefault();
  const invalid = findInvalidField();
  if (invalid) {
    invalid.field.classList.add("is-invalid");
    invalid.field.focus();
    return showMessage(invalid.text);
  }

  try {
    const movies = await loadLocalMovies(); // chỉ để tính id mới
    const resolved = resolveImages(images.poster.value, images.backdrop.value);
    const movie = {
      trailer_demo: true,
      ...editingMovie, // giữ lại các trường không có trong form
      id: editingMovie ? editingMovie.id : nextMovieId(movies),
      title: fields.title.value.trim(),
      release_date: fields.release_date.value,
      genres: splitList(fields.genres.value),
      overview: fields.overview.value.trim(),
      cast: mergeCast(splitList(fields.cast.value), editingMovie?.cast),
      type: fields.type.value,
      runtime: Number(fields.runtime.value) || 0,
      seasons: fields.type.value === "series" ? Number(fields.seasons.value) || 1 : 0,
      episodes: fields.type.value === "series" ? Number(fields.episodes.value) || 1 : 0,
      country: fields.country.value.trim(),
      director: fields.director.value.trim(),
      poster: resolved.poster,
      backdrop: resolved.backdrop,
    };
    saveMovie(movie);
    location.href = `./info.html?id=${encodeURIComponent(movie.id)}`;
  } catch (err) {
    const isFull = err.name === "QuotaExceededError";
    showMessage(
      isFull
        ? "Bộ nhớ trình duyệt đã đầy. Hãy dùng ảnh nhỏ hơn hoặc dán đường dẫn ảnh."
        : `Không lưu được: ${err.message}`,
    );
  }
}

// ---------- [6] Khởi chạy ----------
syncTypeFields();
async function main() {
  if (!isLoggedIn()) {
    alert("Bạn cần đăng nhập để thêm hoặc sửa phim.");
    location.href = "./login.html";
    return;
  }

  const movieId = new URLSearchParams(location.search).get("id");
  if (movieId !== null) {
    try {
      editingMovie = await loadMovieById(movieId);
    } catch (err) {
      showMessage(`Lỗi tải phim: ${err.message}. Hãy mở bằng Live Server.`);
      return;
    }
    if (!editingMovie) {
      $("#form-heading").textContent = "Không tìm thấy phim";
      showMessage("Hãy kiểm tra lại id trên URL.");
      form.querySelectorAll("input, textarea, button").forEach(el => (el.disabled = true));
      return;
    }
    $("#form-heading").textContent = "Chỉnh sửa phim";
    $("#form-subheading").textContent = `Đang sửa “${editingMovie.title}”. Thay đổi sẽ được lưu khi bạn bấm Lưu thay đổi.`;
    $("#submit-label").textContent = "Lưu thay đổi";
    $("#cancel-btn").href = `./info.html?id=${encodeURIComponent(movieId)}`;
    document.title = "NesFilm · Sửa phim";
    fillForm(editingMovie);
  } else {
    document.title = "NesFilm · Thêm phim";
  }
  form.addEventListener("submit", handleSubmit);
}

main();
