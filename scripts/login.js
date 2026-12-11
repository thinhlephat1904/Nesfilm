// =====================================================================
// LOGIN — trang đăng nhập (mô phỏng bằng localStorage, không phải xác thực thật)
//   [1] Phần tử   [2] Kiểm tra & đăng nhập
// =====================================================================
import { getUsers, setCurrentUser, ensureAdminAccount } from "./utils.js";

// ---------- [1] Phần tử ----------
const loginForm = document.getElementById("login-form");
const loginUsername = document.getElementById("login-username");
const loginPassword = document.getElementById("login-password");
const loginRemember = document.getElementById("login-remember");
const loginUsernameError = document.getElementById("login-username-error");
const loginPasswordError = document.getElementById("login-password-error");

ensureAdminAccount(); // lần đầu chạy: tạo sẵn tài khoản Admin mặc định (xem utils.js)

// ---------- [2] Kiểm tra & đăng nhập ----------
loginForm.addEventListener("submit", event => {
  event.preventDefault();

  const usernameVal = loginUsername.value.trim();
  const passwordVal = loginPassword.value;

  loginUsernameError.textContent = usernameVal ? "" : "Vui lòng nhập Username hoặc Email";
  loginPasswordError.textContent = passwordVal ? "" : "Vui lòng nhập Password";
  if (!usernameVal || !passwordVal) return;

  const foundUser = getUsers().find(
    user => (user.username === usernameVal || user.email === usernameVal) && user.password === passwordVal,
  );

  if (!foundUser) {
    alert("Sai tên đăng nhập hoặc mật khẩu!");
    return;
  }
  // Remember me: tick -> nhớ đăng nhập lâu dài (localStorage); không tick -> chỉ trong tab này (sessionStorage)
  setCurrentUser(foundUser, loginRemember.checked);
  location.href = "index.html";
});
