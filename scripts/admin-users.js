// =====================================================================
// ADMIN-USERS — trang Quản lý người dùng (admin-users.html): CHỈ ADMIN được vào
//   [1] Tiện ích   [2] Đổi quyền (không để hệ thống mất Admin cuối cùng)
//   [3] Vẽ bảng    [4] Khởi chạy (chặn người không phải Admin)
// Mọi nội dung người dùng đều đưa vào bằng textContent (không chèn HTML).
// =====================================================================
import { getUsers, writeJSON, isLoggedIn, isAdmin, getCurrentUser, ROLES, ROLE_LABEL, getRole, displayName } from "./utils.js";

// ---------- [1] Tiện ích ----------
const $ = selector => document.querySelector(selector);

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function showMessage(text, isError = false) {
  const box = $("#adm-message");
  box.textContent = text;
  box.classList.toggle("is-error", Boolean(text) && isError);
  box.classList.toggle("is-ok", Boolean(text) && !isError);
}

const formatCreated = time => (time ? new Date(time).toLocaleDateString("vi-VN") : "—");

// ---------- [2] Đổi quyền ----------
function changeRole(username, newRole) {
  const users = getUsers();
  const index = users.findIndex(user => user.username === username);
  if (index < 0) return showMessage("Không tìm thấy tài khoản này.", true);

  // Không cho hạ quyền người Admin cuối cùng (nếu không sẽ không còn ai thêm phim được)
  const admins = users.filter(user => user.role === ROLES.ADMIN).length;
  if (users[index].role === ROLES.ADMIN && newRole !== ROLES.ADMIN && admins <= 1) {
    showMessage("Hệ thống cần ít nhất một Admin, không thể hạ quyền Admin cuối cùng.", true);
    return render();
  }

  users[index] = { ...users[index], role: newRole };
  try {
    writeJSON("users", users);
  } catch {
    showMessage("Không lưu được (bộ nhớ trình duyệt đầy hoặc bị chặn).", true);
    return render();
  }
  showMessage(`Đã đổi quyền của “${username}” thành ${ROLE_LABEL[newRole]}.`);
  window.dispatchEvent(new Event("auth:changed")); // cập nhật nhãn quyền trên navbar

  // Tự hạ quyền chính mình: không còn là Admin nữa nên rời khỏi trang này
  if (!isAdmin()) {
    alert("Bạn không còn là Admin nên sẽ được chuyển về trang chủ.");
    location.href = "./index.html";
    return;
  }
  render();
}

// ---------- [3] Vẽ bảng ----------
function createRoleSelect(user, isSelf) {
  const select = el("select", "adm-select");
  select.setAttribute("aria-label", `Quyền của ${user.username}`);
  [ROLES.USER, ROLES.ADMIN].forEach(role => {
    const option = el("option", "", ROLE_LABEL[role]);
    option.value = role;
    option.selected = getRole(user) === role;
    select.appendChild(option);
  });
  select.addEventListener("change", () => {
    if (isSelf && !confirm("Bạn đang hạ quyền của CHÍNH MÌNH. Tiếp tục?")) return render();
    changeRole(user.username, select.value);
  });
  return select;
}

function render() {
  const me = getCurrentUser();
  const users = getUsers();
  const adminCount = users.filter(user => getRole(user) === ROLES.ADMIN).length;
  $("#adm-stats").textContent = `${users.length} tài khoản · ${adminCount} Admin · ${users.length - adminCount} Thành viên`;
  const rows = users.map(user => {
    const row = el("tr");
    const isSelf = user.username === me?.username;

    const who = el("td");
    who.dataset.label = "Người dùng";
    who.append(el("strong", "", displayName(user)), el("small", "", `@${user.username}${isSelf ? " (bạn)" : ""}`));

    const email = el("td", "", user.email || "—");
    email.dataset.label = "Email";
    const created = el("td", "", formatCreated(user.createdAt));
    created.dataset.label = "Ngày tạo";
    const role = el("td");
    role.dataset.label = "Quyền";
    role.append(el("span", `role-badge role-${getRole(user)}`, ROLE_LABEL[getRole(user)]), createRoleSelect(user, isSelf));

    row.append(who, email, created, role);
    return row;
  });
  $("#adm-rows").replaceChildren(...rows);
}

// ---------- [4] Khởi chạy ----------
if (!isLoggedIn()) {
  alert("Bạn cần đăng nhập bằng tài khoản Admin.");
  location.replace("./login.html");
} else if (!isAdmin()) {
  alert("Chỉ Quản trị viên (Admin) mới được vào trang này.");
  location.replace("./index.html");
} else {
  render();
}
