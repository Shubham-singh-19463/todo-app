// TaskFlow frontend — uses the FastAPI routes supplied with the project.
// const API_BASE = "https://taskflow-api-yues.onrender.com";
const API_BASE = window.location.hostname === "127.0.0.1" ||
                window.location.hostname === "localhost"
    ? "http://127.0.0.1:8000"
    : "https://taskflow-api-yues.onrender.com";
    
const TOKEN_KEY = "taskflow_token";
const $ = (id) => document.getElementById(id);
let token = localStorage.getItem(TOKEN_KEY);
let currentUser = null;
let allTasks = [];
let visibleTasks = [];
let currentPage = 1;
const PAGE_SIZE = 5;
let editingTaskId = null;
let toastTimer;

function authHeaders(extra = {}) {
  return { ...extra, Authorization: `Bearer ${token}` };
}
async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (options.body && !(options.body instanceof FormData) && !headers["Content-Type"]) headers["Content-Type"] = "application/json";
  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  let payload = {};
  try { payload = await response.json(); } catch (_) {}
  if (!response.ok) {
    const detail = payload.detail;
    throw new Error(Array.isArray(detail) ? detail.map(x => x.msg).join(", ") : (detail || `Request failed (${response.status})`));
  }
  return payload;
}
function showMessage(id, message, success = false) {
  const el = $(id); el.textContent = message; el.classList.toggle("success", success);
}
function toast(message) {
  const el = $("toast"); el.textContent = message; el.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}
function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem("taskflow_theme", theme);
  $("themeBtn").textContent = theme === "dark" ? "☀" : "☾";
  $("authThemeBtn").textContent = theme === "dark" ? "☀" : "☾";
}
function initTheme() {
  const saved = localStorage.getItem("taskflow_theme") || "light";
  setTheme(saved);
}
function showAuth(mode = "login") {
  $("authView").classList.remove("hidden"); $("appView").classList.add("hidden");
  const login = mode === "login";
  $("loginForm").classList.toggle("hidden", !login);
  $("signupForm").classList.toggle("hidden", login);
  $("authTitle").textContent = login ? "Sign in to TaskFlow" : "Create your account";
  $("authEyebrow").textContent = login ? "WELCOME BACK" : "GET STARTED";
  $("authSubtitle").textContent = login ? "Your next productive day starts here." : "Build a little momentum, one task at a time.";
  $("authSwitch").classList.toggle("hidden", !login);
  $("backToLogin").classList.toggle("hidden", login);
}
function showApp() { $("authView").classList.add("hidden"); $("appView").classList.remove("hidden"); }
function initials(first, last) { return `${(first || "T")[0]}${(last || "")[0] || ""}`.toUpperCase(); }
function applyUser(user) {
  currentUser = user;
  const full = `${user.firstname || ""} ${user.lastname || ""}`.trim() || user.username;
  const mark = initials(user.firstname, user.lastname);
  $("sideName").textContent = full; $("sideUsername").textContent = `@${user.username}`;
  $("sideAvatar").textContent = mark; $("topAvatar").textContent = mark;
  $("profileDisplayName").textContent = full; $("profileDisplayUsername").textContent = `@${user.username}`;
  $("profileEmail").textContent = user.email || "—"; $("profileEmailInput").value = user.email || "";
  $("profileFirstname").value = user.firstname || ""; $("profileLastname").value = user.lastname || ""; $("profileUsername").value = user.username || "";
  $("profileJoined").textContent = user.account_creation ? new Date(user.account_creation).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "—";
  const imageUrl = user.profile_image && !user.profile_image.endsWith("/None") ? user.profile_image : "";
  if (imageUrl) { $("profileImage").src = `${imageUrl}${imageUrl.includes("?") ? "&" : "?"}v=${Date.now()}`; $("profileImage").classList.remove("hidden"); $("profileAvatarFallback").classList.add("hidden"); }
  else { $("profileImage").classList.add("hidden"); $("profileAvatarFallback").classList.remove("hidden"); $("profileAvatarFallback").textContent = mark; }
}
async function loadProfile() {
  const data = await api("/profile");
  applyUser(data.user_details);
}
async function loadTasks() {
  $("taskList").innerHTML = '<div class="loading-state">Loading your tasks...</div>';
  try {
    const first = await api("/todos?page=1&limit=10&order=asc");
    const total = Number(first.Total || 0);
    let items = first.Todos || [];
    const pages = Math.ceil(total / 10);
    for (let page = 2; page <= pages; page++) {
      const result = await api(`/todos?page=${page}&limit=10&order=asc`);
      items = items.concat(result.Todos || []);
    }
    allTasks = items;
    renderTasks();
  } catch (err) { $("taskList").innerHTML = `<div class="empty-state">${escapeHtml(err.message)}</div>`; }
}
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}
function renderTasks() {
  const search = $("searchInput").value.trim().toLowerCase();
  const status = $("statusFilter").value;
  const order = $("sortOrder").value;
  let filtered = allTasks.filter(task => {
    const matchesSearch = (task.title || "").toLowerCase().includes(search);
    const matchesStatus = status === "all" || (status === "completed" ? task.completed : !task.completed);
    return matchesSearch && matchesStatus;
  });
  filtered.sort((a, b) => order === "desc" ? b.id - a.id : a.id - b.id);
  visibleTasks = filtered;
  const total = allTasks.length, completed = allTasks.filter(t => t.completed).length;
  $("totalCount").textContent = total; $("completedCount").textContent = completed; $("pendingCount").textContent = total - completed;
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  currentPage = Math.min(currentPage, pageCount);
  const start = (currentPage - 1) * PAGE_SIZE;
  const pageItems = filtered.slice(start, start + PAGE_SIZE);
  if (!pageItems.length) {
    $("taskList").innerHTML = `<div class="empty-state"><div class="empty-symbol">${search ? "⌕" : "✦"}</div><strong>${search ? "No matching tasks" : "Nothing here yet"}</strong>${search ? "Try another search term or clear your search." : "Add a task to start building your momentum."}</div>`;
  } else {
    $("taskList").innerHTML = pageItems.map(task => `
      <article class="task-row" data-id="${task.id}">
        <input class="task-check" type="checkbox" data-action="toggle" data-id="${task.id}" ${task.completed ? "checked" : ""} aria-label="Mark task completed">
        <div class="task-main"><div class="task-title ${task.completed ? "done" : ""}">${escapeHtml(task.title)}</div><div class="task-meta">Task #${task.id}</div></div>
        <span class="task-status ${task.completed ? "done" : ""}">${task.completed ? "Completed" : "In progress"}</span>
        <div class="task-actions"><button class="icon-btn" data-action="edit" data-id="${task.id}" title="Edit task" aria-label="Edit task">✎</button><button class="icon-btn delete" data-action="delete" data-id="${task.id}" title="Delete task" aria-label="Delete task">⌫</button></div>
      </article>`).join("");
  }
  $("pageInfo").textContent = filtered.length ? `Showing ${start + 1}–${Math.min(start + PAGE_SIZE, filtered.length)} of ${filtered.length}` : "0 tasks";
  $("prevPage").disabled = currentPage <= 1; $("nextPage").disabled = currentPage >= pageCount;
  $("pageNumbers").innerHTML = Array.from({ length: pageCount }, (_, i) => `<button class="page-number ${currentPage === i + 1 ? "active" : ""}" data-page="${i + 1}">${i + 1}</button>`).join("");
}
function openTaskModal(task = null) {
  editingTaskId = task ? task.id : null;
  $("modalEyebrow").textContent = task ? "EDIT TASK" : "NEW TASK";
  $("modalTitle").textContent = task ? "Update your task" : "Add a task";
  $("saveTaskBtn").textContent = task ? "Save changes" : "Add task";
  $("taskTitle").value = task?.title || ""; $("taskCompleted").checked = Boolean(task?.completed);
  showMessage("taskMessage", "");
  $("taskModal").classList.remove("hidden"); $("taskTitle").focus();
}
function closeTaskModal() { $("taskModal").classList.add("hidden"); editingTaskId = null; }
async function refreshAfterMutation(message) { await loadTasks(); toast(message); }
async function handleTaskAction(action, id) {
  const task = allTasks.find(t => Number(t.id) === Number(id));
  if (!task) return;
  try {
    if (action === "edit") { openTaskModal(task); return; }
    if (action === "delete") {
      if (!confirm(`Delete "${task.title}"? This cannot be undone.`)) return;
      await api(`/todo/${id}`, { method: "DELETE" }); await refreshAfterMutation("Task deleted.");
    }
    if (action === "toggle") {
      await api(`/todo/${id}`, { method: "PATCH", body: JSON.stringify({ message: task.title, completed: !task.completed }) });
      await refreshAfterMutation(task.completed ? "Task moved to in progress." : "Task completed!");
    }
  } catch (err) { toast(err.message); }
}
function switchPage(page) {
  const dashboard = page === "dashboard";
  $("dashboardPage").classList.toggle("hidden", !dashboard); $("profilePage").classList.toggle("hidden", dashboard);
  $("breadcrumbPage").textContent = dashboard ? "My tasks" : "My profile";
  document.querySelectorAll(".nav-item[data-page]").forEach(btn => btn.classList.toggle("active", btn.dataset.page === page));
  $("sidebar").classList.remove("open");
  if (!dashboard) loadProfile().catch(err => toast(err.message));
}
async function bootApp() {
  try { await loadProfile(); showApp(); switchPage("dashboard"); await loadTasks(); }
  catch (err) { localStorage.removeItem(TOKEN_KEY); token = null; showAuth("login"); showMessage("loginMessage", "Your session has expired. Please sign in again."); }
}

// Events
$("authThemeBtn").addEventListener("click", () => setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"));
$("themeBtn").addEventListener("click", () => setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"));
$("showSignup").addEventListener("click", () => showAuth("signup"));
$("showLogin").addEventListener("click", () => showAuth("login"));
$("loginForm").addEventListener("submit", async e => {
  e.preventDefault(); showMessage("loginMessage", "Signing in...");
  try {
    const result = await api("/login", { method: "POST", body: JSON.stringify({ username: $("loginUsername").value.trim(), password: $("loginPassword").value }) });
    token = result.token; localStorage.setItem(TOKEN_KEY, token); await bootApp();
  } catch (err) { showMessage("loginMessage", err.message); }
});
$("signupForm").addEventListener("submit", async e => {
  e.preventDefault(); showMessage("signupMessage", "Creating your account...");
  const payload = { firstname: $("signupFirstname").value.trim(), lastname: $("signupLastname").value.trim(), username: $("signupUsername").value.trim(), email: $("signupEmail").value.trim(), password: $("signupPassword").value };
  try {
    await api("/signup", { method: "POST", body: JSON.stringify(payload) });
    showAuth("login"); $("loginUsername").value = payload.username; $("loginPassword").value = "";
    showMessage("loginMessage", "Account created. Please sign in.", true);
  } catch (err) { showMessage("signupMessage", err.message); }
});
$("logoutBtn").addEventListener("click", () => {
  localStorage.removeItem(TOKEN_KEY); token = null; currentUser = null; allTasks = [];
  $("loginForm").reset(); showAuth("login"); toast("You have been logged out.");
});
$("openAddBtn").addEventListener("click", () => openTaskModal());
$("closeModalBtn").addEventListener("click", closeTaskModal);
$("cancelTaskBtn").addEventListener("click", closeTaskModal);
$("taskModal").addEventListener("click", e => { if (e.target === $("taskModal")) closeTaskModal(); });
$("taskForm").addEventListener("submit", async e => {
  e.preventDefault();
  const payload = { message: $("taskTitle").value.trim(), completed: $("taskCompleted").checked };
  if (!payload.message) return showMessage("taskMessage", "Please enter a task title.");
  try {
    const wasEditing = Boolean(editingTaskId);
    if (wasEditing) await api(`/todo/${editingTaskId}`, { method: "PATCH", body: JSON.stringify(payload) });
    else await api("/todo", { method: "POST", body: JSON.stringify(payload) });
    closeTaskModal(); await refreshAfterMutation(wasEditing ? "Task updated." : "Task added.");
  } catch (err) { showMessage("taskMessage", err.message); }
});
$("taskList").addEventListener("click", e => {
  const btn = e.target.closest("[data-action]");
  if (btn && btn.type !== "checkbox") handleTaskAction(btn.dataset.action, btn.dataset.id);
});
$("taskList").addEventListener("change", e => {
  if (e.target.matches('[data-action="toggle"]')) handleTaskAction("toggle", e.target.dataset.id);
});
$("searchInput").addEventListener("input", () => { currentPage = 1; renderTasks(); });
$("clearSearchBtn").addEventListener("click", () => { $("searchInput").value = ""; currentPage = 1; renderTasks(); $("searchInput").focus(); });
$("statusFilter").addEventListener("change", () => { currentPage = 1; renderTasks(); });
$("sortOrder").addEventListener("change", () => { currentPage = 1; renderTasks(); });
$("prevPage").addEventListener("click", () => { if (currentPage > 1) { currentPage--; renderTasks(); } });
$("nextPage").addEventListener("click", () => { currentPage++; renderTasks(); });
$("pageNumbers").addEventListener("click", e => { const btn = e.target.closest("[data-page]"); if (btn) { currentPage = Number(btn.dataset.page); renderTasks(); } });
document.querySelectorAll("[data-page]").forEach(btn => btn.addEventListener("click", () => switchPage(btn.dataset.page)));
$("topProfileBtn").addEventListener("click", () => switchPage("profile"));
$("menuBtn").addEventListener("click", () => $("sidebar").classList.toggle("open"));
$("profileForm").addEventListener("submit", async e => {
  e.preventDefault(); showMessage("profileMessage", "Saving...");
  const payload = { firstname: $("profileFirstname").value.trim(), lastname: $("profileLastname").value.trim(), username: $("profileUsername").value.trim() };
  try { await api("/profile-update", { method: "POST", body: JSON.stringify(payload) }); await loadProfile(); showMessage("profileMessage", "Profile updated successfully.", true); toast("Profile updated."); }
  catch (err) { showMessage("profileMessage", err.message); }
});
$("profileFile").addEventListener("change", () => { const file = $("profileFile").files[0]; $("fileName").textContent = file ? file.name : "No image selected"; });
$("uploadForm").addEventListener("submit", async e => {
  e.preventDefault(); const file = $("profileFile").files[0];
  if (!file) return showMessage("uploadMessage", "Choose an image first.");
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return showMessage("uploadMessage", "Only JPG, PNG or WEBP images are allowed.");
  const form = new FormData(); form.append("file", file);
  showMessage("uploadMessage", "Uploading...");
  try { await api("/upload", { method: "POST", body: form }); await loadProfile(); showMessage("uploadMessage", "Profile picture uploaded.", true); toast("Profile picture updated."); }
  catch (err) { showMessage("uploadMessage", err.message); }
});
document.addEventListener("click", e => {
  const clear = e.target.closest("[data-clear]");
  if (clear) { const input = $(clear.dataset.clear); input.value = ""; input.focus(); }
  const toggle = e.target.closest("[data-toggle-password]");
  if (toggle) { const input = $(toggle.dataset.togglePassword); const visible = input.type === "password"; input.type = visible ? "text" : "password"; toggle.textContent = visible ? "Hide" : "Show"; toggle.setAttribute("aria-label", visible ? "Hide password" : "Show password"); }
});
$("todayDate").textContent = new Date().toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" });
initTheme();
if (token) bootApp(); else showAuth("login");
