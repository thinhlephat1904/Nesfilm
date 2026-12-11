// =====================================================================
// AUTH — hiển thị trạng thái đăng nhập trên navbar
//   - Chưa đăng nhập: nút "Sign In"
//   - Đã đăng nhập : icon người dùng -> menu (Tài khoản, Đăng xuất)
//   - Admin thấy thêm: Thêm phim, Quản lý người dùng (user thường KHÔNG thấy)
// Đây là mô phỏng bằng localStorage, KHÔNG phải xác thực thật.
// =====================================================================
import { getCurrentUser, clearCurrentUser, displayName, ensureAdminAccount, getRole, ROLES, ROLE_LABEL } from "./utils.js";

const USER_ICON = `
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
       stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>`;

// ---------- [1] Tạo phần tử (không dùng innerHTML với dữ liệu người dùng để tránh chèn mã độc) ----------
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function iconLabel(iconClass, label) {
  const icon = el("i", iconClass);
  icon.setAttribute("aria-hidden", "true");
  return [icon, document.createTextNode(label)];
}

function menuLink(href, iconClass, label) {
  const a = el("a");
  a.href = href;
  a.setAttribute("role", "menuitem");
  a.append(...iconLabel(iconClass, label));
  return a;
}

// ---------- [2] Chưa đăng nhập ----------
function renderLoggedOut(container) {
  const link = el("a", "btn-signin", "Sign In");
  link.href = "./login.html";
  link.id = "login-btn";
  container.replaceChildren(link);
}

// ---------- [3] Đã đăng nhập ----------
function renderLoggedIn(container, user) {
  const name = displayName(user);
  const wrapper = el("div", "user-menu");

  const toggle = el("button", "user-toggle");
  toggle.type = "button";
  toggle.setAttribute("aria-haspopup", "menu");
  toggle.setAttribute("aria-expanded", "false");
  toggle.setAttribute("aria-label", `Tài khoản của ${name}`);
  toggle.title = name;
  if (user.avatar) {
    const photo = el("img");
    photo.src = user.avatar; // ảnh đại diện (data URL) lấy từ hồ sơ
    photo.alt = "";
    toggle.appendChild(photo);
  } else {
    toggle.innerHTML = USER_ICON; // chuỗi tĩnh, không chứa dữ liệu người dùng
  }

  const role = getRole(user);
  const head = el("div", "user-dropdown-head");
  head.appendChild(el("strong", "", name));
  if (user.email) head.appendChild(el("small", "", user.email));
  head.appendChild(el("span", `role-badge role-${role}`, ROLE_LABEL[role]));

  const logout = el("button", "user-logout");
  logout.type = "button";
  logout.setAttribute("role", "menuitem");
  logout.append(...iconLabel("fa-solid fa-right-from-bracket", "Đăng xuất"));
  logout.addEventListener("click", () => {
    clearCurrentUser(); // xóa phiên đăng nhập (cả localStorage lẫn sessionStorage)
    // Trang chỉ dành cho người đã đăng nhập thì về trang chủ, các trang khác tải lại
    if (document.body.hasAttribute("data-requires-auth")) location.href = "./index.html";
    else location.reload();
  });

  const dropdown = el("div", "user-dropdown");
  dropdown.setAttribute("role", "menu");
  dropdown.append(head, el("p", "user-dropdown-label", "Cài đặt"), menuLink("./account.html", "fa-solid fa-user", "Tài khoản"));
  if (role === ROLES.ADMIN) {
    dropdown.append(
      el("p", "user-dropdown-label", "Quản trị"),
      menuLink("./movie-form.html", "fa-solid fa-film", "Thêm phim"),
      menuLink("./admin-users.html", "fa-solid fa-users-gear", "Quản lý người dùng"),
    );
  }
  dropdown.append(document.createElement("hr"), logout);

  toggle.addEventListener("click", () => {
    const open = !wrapper.classList.contains("open");
    wrapper.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
  });

  wrapper.append(toggle, dropdown);
  container.replaceChildren(wrapper);
}

// ---------- [4] Khởi tạo ----------
function closeUserMenu() {
  const open = document.querySelector(".user-menu.open");
  open?.classList.remove("open");
  open?.querySelector(".user-toggle")?.setAttribute("aria-expanded", "false");
}

export function renderAuthUI() {
  const container = document.getElementById("avatar-action-container");
  if (!container) return;
  const user = getCurrentUser();
  if (user) renderLoggedIn(container, user);
  else renderLoggedOut(container);
}

export function initAuth() {
  ensureAdminAccount(); // tạo sẵn Admin mặc định nếu hệ thống chưa có Admin nào
  renderAuthUI();
  // account.js phát sự kiện này sau khi đổi tên/email để navbar cập nhật ngay
  window.addEventListener("auth:changed", renderAuthUI);
  // Đăng ký một lần duy nhất (không đăng ký lại mỗi lần vẽ menu)
  document.addEventListener("click", event => {
    if (!event.target.closest(".user-menu")) closeUserMenu();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeUserMenu();
  });
}
