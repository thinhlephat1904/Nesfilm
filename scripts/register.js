// =====================================================================
// REGISTER — trang đăng ký (lưu tài khoản vào localStorage "users", tự đăng nhập, mở trang hồ sơ)
//   [1] Phần tử   [2] Quy tắc kiểm tra   [3] Gửi form
// =====================================================================
import { getUsers, writeJSON, setCurrentUser, isValidEmail, ensureAdminAccount, ROLES } from "./utils.js";

// ---------- [1] Phần tử ----------
const registerForm = document.getElementById("register-form");
const regUsername = document.getElementById("reg-username");
const regEmail = document.getElementById("reg-email");
const regPassword = document.getElementById("reg-password");
const regVerifyPassword = document.getElementById("reg-verify-password");

const errors = {
  username: document.getElementById("reg-username-error"),
  email: document.getElementById("reg-email-error"),
  password: document.getElementById("reg-password-error"),
  verify: document.getElementById("reg-verify-password-error"),
};

// ---------- [2] Quy tắc kiểm tra (trả về câu báo lỗi, hoặc "" nếu hợp lệ) ----------
function checkUsername(value) {
  if (!value) return "Username không được để trống";
  if (value.length < 6 || value.length > 18) return "Username phải từ 6 đến 18 ký tự";
  return "";
}

function checkEmail(value) {
  if (!value) return "Email không được để trống";
  if (!isValidEmail(value)) return "Email không đúng định dạng (Ví dụ: name@gmail.com)";
  return "";
}

function checkPassword(value) {
  if (!value) return "Password không được để trống";
  if (value.length < 8 || value.length > 20) return "Password phải từ 8 đến 20 ký tự";
  return "";
}

function checkVerify(value, password) {
  if (!value) return "Vui lòng xác nhận lại mật khẩu";
  if (value !== password) return "Mật khẩu xác nhận không khớp";
  return "";
}

// ---------- [3] Gửi form ----------
registerForm.addEventListener("submit", event => {
  event.preventDefault();

  const username = regUsername.value.trim();
  const email = regEmail.value.trim();
  const password = regPassword.value;

  errors.username.textContent = checkUsername(username);
  errors.email.textContent = checkEmail(email);
  errors.password.textContent = checkPassword(password);
  errors.verify.textContent = checkVerify(regVerifyPassword.value, password);
  if (Object.values(errors).some(element => element.textContent)) return;

  ensureAdminAccount(); // để không ai đăng ký trùng tài khoản Admin mặc định
  const users = getUsers();
  if (users.some(user => user.username === username || user.email === email)) {
    alert("Username hoặc Email này đã được sử dụng!");
    return;
  }

  // Tài khoản được lưu vào localStorage ("users"), rồi tự đăng nhập và mở trang hồ sơ để hoàn thiện
  // Mọi tài khoản đăng ký mới đều là "user" thường; chỉ Admin mới nâng quyền được (admin-users.html)
  const newUser = { username, email, password, displayName: "", role: ROLES.USER, createdAt: Date.now() };
  try {
    users.push(newUser);
    writeJSON("users", users);
  } catch {
    alert("Không lưu được tài khoản (bộ nhớ trình duyệt đầy hoặc bị chặn).");
    return;
  }
  setCurrentUser(newUser, true);
  location.href = "account.html?welcome=1";
});
