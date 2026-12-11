// =====================================================================
// ACCOUNT — trang Tài khoản: menu bên trái, form bên phải
// Dữ liệu dùng chung với register.js / login.js:
//   localStorage "users"       -> mảng tất cả tài khoản
//   localStorage "currentUser" -> tài khoản đang đăng nhập (bản sao)
//   [1] Tiện ích   [2] Khởi tạo   [3] Ảnh đại diện (ảnh có sẵn / tải lên)
//   [4] Cập nhật thông tin (email, tên hiển thị, giới tính)   [5] Đổi mật khẩu   [6] Thoát
// =====================================================================
import { getUsers, getCurrentUser, updateCurrentUser, clearCurrentUser, writeJSON, isValidEmail, displayName, getRole, ROLE_LABEL } from "./utils.js";

// ---------- [1] Tiện ích ----------
const $ = selector => document.querySelector(selector);
const AVATAR_SIZE = 192; // ảnh đại diện được cắt vuông & thu nhỏ để lưu gọn trong localStorage

// Ảnh có sẵn: nền chuyển màu + chữ cái đầu của tên hiển thị
const PRESET_COLORS = [
  ["#ffa94d", "#fd7e14"],
  ["#ff8787", "#e03131"],
  ["#f783ac", "#c2255c"],
  ["#da77f2", "#9c36b5"],
  ["#748ffc", "#3b5bdb"],
  ["#4dabf7", "#1971c2"],
  ["#38d9a9", "#099268"],
  ["#a9e34b", "#66a80f"],
];

// Cắt vuông ở giữa, thu về AVATAR_SIZE px rồi đổi sang data URL
function fileToAvatar(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Không đọc được file ảnh."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("File này không phải ảnh hợp lệ."));
      img.onload = () => {
        const side = Math.min(img.width, img.height);
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = AVATAR_SIZE;
        canvas
          .getContext("2d")
          .drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, AVATAR_SIZE, AVATAR_SIZE);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

// Vẽ ảnh có sẵn: nền chuyển màu + chữ cái đầu -> data URL
function presetToAvatar([from, to], letter) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = AVATAR_SIZE;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createLinearGradient(0, 0, AVATAR_SIZE, AVATAR_SIZE);
  gradient.addColorStop(0, from);
  gradient.addColorStop(1, to);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, AVATAR_SIZE, AVATAR_SIZE);
  ctx.fillStyle = "#1a1a1a";
  ctx.font = `800 ${AVATAR_SIZE * 0.5}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(letter, AVATAR_SIZE / 2, AVATAR_SIZE / 2 + AVATAR_SIZE * 0.03);
  return canvas.toDataURL("image/jpeg", 0.85);
}

function setMessage(element, text, isError) {
  element.textContent = text;
  element.classList.toggle("is-error", Boolean(text) && isError);
  element.classList.toggle("is-ok", Boolean(text) && !isError);
}

function setError(id, text) {
  $(`#${id}`).textContent = text;
  return !text; // true nếu hợp lệ
}

// Hiện ảnh nếu có, không thì hiện chữ cái đầu
function paintAvatar(img, initial, src, letter) {
  img.hidden = !src;
  initial.hidden = Boolean(src);
  if (src) img.src = src;
  initial.textContent = letter;
}

// ---------- [2] Khởi tạo ----------
let currentUser = getCurrentUser();

if (!currentUser) {
  // Chưa đăng nhập thì không có gì để sửa
  location.replace("./login.html");
} else {
  init();
}

function init() {
  const form = {
    email: $("#acc-email-input"),
    name: $("#acc-display-name"),
    gender: () => document.querySelector('input[name="gender"]:checked'),
    file: $("#pf-avatar-file"),
    remove: $("#pf-avatar-remove"),
    error: $("#pf-avatar-error"),
  };
  let avatarData = currentUser.avatar || ""; // ảnh đang chọn (chưa lưu cho tới khi bấm Cập nhật)

  const letterOf = name => displayName({ displayName: name, username: currentUser.username }).charAt(0).toUpperCase();

  // Cột trái: thông tin người dùng đã lưu
  function fillSidebar() {
    $("#side-name").textContent = displayName(currentUser);
    $("#side-email").textContent = currentUser.email || "";
    const role = getRole(currentUser);
    $("#side-role").textContent = ROLE_LABEL[role];
    $("#side-role").className = `role-badge role-${role}`;
    paintAvatar($("#side-avatar-img"), $("#side-avatar-initial"), currentUser.avatar, letterOf(currentUser.displayName));
  }

  // Ảnh lớn bên phải: ảnh đang chọn (xem trước)
  function paintBigAvatar() {
    paintAvatar($("#pf-avatar-preview"), $("#pf-avatar-initial"), avatarData, letterOf(form.name.value));
    form.remove.hidden = !avatarData;
  }

  function fillForm() {
    form.email.value = currentUser.email || "";
    form.name.value = currentUser.displayName || "";
    const gender = ["male", "female"].includes(currentUser.gender) ? currentUser.gender : ""; // khác -> Không xác định
    document.querySelector(`input[name="gender"][value="${gender}"]`).checked = true;
    avatarData = currentUser.avatar || "";
    paintBigAvatar();
  }
  fillSidebar();
  fillForm();

  // Tìm tài khoản đang đăng nhập trong danh sách users
  function findStoredIndex(users) {
    return users.findIndex(
      user => user.username === currentUser.username && user.email === currentUser.email,
    );
  }

  function save(users, index, updated) {
    users[index] = updated;
    try {
      writeJSON("users", users);
      updateCurrentUser(updated); // phiên đăng nhập (không chứa mật khẩu)
    } catch {
      return false;
    }
    currentUser = updated;
    window.dispatchEvent(new Event("auth:changed")); // cập nhật navbar
    return true;
  }

  // ---------- [3] Ảnh đại diện (ảnh có sẵn / tải lên) ----------
  const presetList = $("#preset-list");
  const presetToggle = $("#open-presets");

  PRESET_COLORS.forEach(colors => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "acc-preset";
    button.style.background = `linear-gradient(135deg, ${colors[0]}, ${colors[1]})`;
    button.setAttribute("aria-label", "Chọn ảnh có sẵn");
    button.addEventListener("click", () => {
      avatarData = presetToAvatar(colors, letterOf(form.name.value));
      presetList.querySelectorAll(".acc-preset").forEach(item => item.classList.toggle("active", item === button));
      form.error.textContent = "";
      paintBigAvatar();
    });
    presetList.appendChild(button);
  });
  presetToggle.addEventListener("click", () => {
    presetList.hidden = !presetList.hidden;
    presetToggle.setAttribute("aria-expanded", String(!presetList.hidden));
  });

  form.name.addEventListener("input", () => {
    if (!avatarData) paintBigAvatar(); // chữ cái đầu đổi theo tên
  });
  form.remove.addEventListener("click", () => {
    avatarData = "";
    form.file.value = "";
    presetList.querySelectorAll(".acc-preset").forEach(item => item.classList.remove("active"));
    paintBigAvatar();
  });
  form.file.addEventListener("change", async () => {
    const file = form.file.files[0];
    if (!file) return;
    form.error.textContent = "";
    try {
      avatarData = await fileToAvatar(file);
      paintBigAvatar();
    } catch (error) {
      form.error.textContent = error.message;
    }
  });

  // Vừa đăng ký xong: hiện lời chào mời hoàn thiện thông tin
  if (new URLSearchParams(location.search).get("welcome")) {
    $("#acc-welcome").hidden = false;
    form.name.focus();
  }

  // ---------- [4] Cập nhật thông tin (email, tên hiển thị, giới tính, ảnh) ----------
  $("#account-form").addEventListener("submit", event => {
    event.preventDefault();
    const message = $("#account-message");
    setMessage(message, "", false);

    const email = form.email.value.trim();
    let valid = true;

    if (!email) valid = setError("acc-email-error", "Email không được để trống") && valid;
    else if (!isValidEmail(email))
      valid = setError("acc-email-error", "Email không đúng định dạng (Ví dụ: name@gmail.com)") && valid;
    else setError("acc-email-error", "");
    if (!valid) return;

    const users = getUsers();
    const index = findStoredIndex(users);
    if (index < 0) {
      setMessage(message, "Không tìm thấy tài khoản trong hệ thống. Hãy đăng nhập lại.", true);
      return;
    }

    const duplicate = users.some((user, i) => i !== index && String(user.email).toLowerCase() === email.toLowerCase());
    if (duplicate) {
      setError("acc-email-error", "Email này đã được sử dụng!");
      return;
    }

    const updated = {
      ...users[index],
      email,
      displayName: form.name.value.trim(),
      gender: form.gender().value,
      avatar: avatarData,
    };
    if (save(users, index, updated)) {
      fillSidebar();
      setMessage(message, "Đã cập nhật tài khoản.", false);
    } else {
      setMessage(message, "Không lưu được (bộ nhớ trình duyệt đầy hoặc bị chặn). Hãy thử ảnh nhỏ hơn.", true);
    }
  });

  // ---------- [5] Đổi mật khẩu (mở bằng liên kết "đây") ----------
  const passwordForm = $("#password-form");
  const passwordToggle = $("#open-password");
  passwordToggle.addEventListener("click", () => {
    passwordForm.hidden = !passwordForm.hidden;
    passwordToggle.setAttribute("aria-expanded", String(!passwordForm.hidden));
    if (!passwordForm.hidden) {
      passwordForm.scrollIntoView({ behavior: "smooth", block: "nearest" });
      $("#acc-current-password").focus({ preventScroll: true });
    }
  });

  passwordForm.addEventListener("submit", event => {
    event.preventDefault();
    const message = $("#password-message");
    setMessage(message, "", false);

    const currentPassword = $("#acc-current-password").value;
    const newPassword = $("#acc-new-password").value;
    const confirmPassword = $("#acc-confirm-password").value;
    let valid = true;

    if (!currentPassword)
      valid = setError("acc-current-password-error", "Vui lòng nhập mật khẩu hiện tại") && valid;
    else setError("acc-current-password-error", "");

    if (!newPassword) valid = setError("acc-new-password-error", "Mật khẩu mới không được để trống") && valid;
    else if (newPassword.length < 8 || newPassword.length > 20)
      valid = setError("acc-new-password-error", "Password phải từ 8 đến 20 ký tự") && valid;
    else setError("acc-new-password-error", "");

    if (!confirmPassword)
      valid = setError("acc-confirm-password-error", "Vui lòng xác nhận lại mật khẩu") && valid;
    else if (confirmPassword !== newPassword)
      valid = setError("acc-confirm-password-error", "Mật khẩu xác nhận không khớp") && valid;
    else setError("acc-confirm-password-error", "");

    if (!valid) return;

    const users = getUsers();
    const index = findStoredIndex(users);
    if (index < 0) {
      setMessage(message, "Không tìm thấy tài khoản trong hệ thống. Hãy đăng nhập lại.", true);
      return;
    }
    if (users[index].password !== currentPassword) {
      setError("acc-current-password-error", "Mật khẩu hiện tại không đúng");
      return;
    }
    if (newPassword === currentPassword) {
      setError("acc-new-password-error", "Mật khẩu mới phải khác mật khẩu hiện tại");
      return;
    }

    if (save(users, index, { ...users[index], password: newPassword })) {
      passwordForm.reset();
      setMessage(message, "Đã đổi mật khẩu.", false);
    } else {
      setMessage(message, "Không lưu được (bộ nhớ trình duyệt đầy hoặc bị chặn).", true);
    }
  });

  // ---------- [6] Thoát ----------
  $("#acc-logout").addEventListener("click", () => {
    clearCurrentUser();
    location.href = "./index.html";
  });
}
