
const API_URL = window.location.hostname === "127.0.0.1" ||
                window.location.hostname === "localhost"
    ? "http://127.0.0.1:8000"
    : "https://taskflow-api-yues.onrender.com";

let todos = [];
let currentFilter = "all";
let selectedImage = null;


// ===========================
// ELEMENTS
// ===========================

const authSection = document.getElementById("auth-section");
const appSection = document.getElementById("app-section");

const loginForm = document.getElementById("login-form");
const signupForm = document.getElementById("signup-form");

const loginTab = document.getElementById("login-tab");
const signupTab = document.getElementById("signup-tab");

const authMessage = document.getElementById("auth-message");
const todoMessage = document.getElementById("todo-message");

const todoList = document.getElementById("todo-list");


// ===========================
// API REQUEST FUNCTION
// ===========================


async function apiRequest(endpoint, options = {}) {

    const token = localStorage.getItem("token");

    const headers = {
        ...options.headers
    };

    if (token) {
        headers["Authorization"] = `Bearer ${token}`;
    }

    if (!(options.body instanceof FormData) && options.body !== undefined) {
        headers["Content-Type"] = "application/json";
    }

    let response;

    try {
        response = await fetch(API_URL + endpoint, {
            ...options,
            headers
        });
    } catch (error) {
        throw new Error("Unable to connect to server. Please try again.");
    }

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {

        // Pydantic validation errors
        if (Array.isArray(result.detail)) {
            const messages = result.detail.map(
                error => `${error.loc.at(-1)}: ${error.msg}`
            );

            throw new Error(messages.join(", "));
        }

        throw new Error(
            result.detail || "Something went wrong"
        );
    }

    return result;
}



// ===========================
// LOGIN / SIGNUP TABS
// ===========================

loginTab.addEventListener("click", () => {

    loginForm.classList.remove("hidden");
    signupForm.classList.add("hidden");

    loginTab.classList.add("active");
    signupTab.classList.remove("active");

    authMessage.textContent = "";
});


signupTab.addEventListener("click", () => {

    signupForm.classList.remove("hidden");
    loginForm.classList.add("hidden");

    signupTab.classList.add("active");
    loginTab.classList.remove("active");

    authMessage.textContent = "";
});


// ===========================
// SIGNUP
// ===========================


signupForm.addEventListener("submit", async (e) => {

    e.preventDefault();

    const data = {
        firstname: document.getElementById("firstname").value.trim(),
        lastname: document.getElementById("lastname").value.trim(),
        username: document.getElementById("signup-username").value.trim(),
        email: document.getElementById("email").value.trim(),
        password: document.getElementById("signup-password").value
    };

    try {

        const result = await apiRequest("/signup", {
            method: "POST",
            body: JSON.stringify(data)
        });

        authMessage.style.color = "green";
        authMessage.textContent = result.message;

        signupForm.reset();

        setTimeout(() => {
            loginTab.click();
        }, 1000);

    } catch (error) {

        authMessage.style.color = "red";
        authMessage.textContent = error.message;

    }
});

function togglePassword(inputId, icon) {
    const passwordInput = document.getElementById(inputId);

    if (passwordInput.type === "password") {
        passwordInput.type = "text";
        icon.textContent = "🙈";
    } else {
        passwordInput.type = "password";
        icon.textContent = "👁";
    }
}


// ===========================
// LOGIN
// ===========================

loginForm.addEventListener("submit", async (e) => {

    e.preventDefault();

    const identifier = document.getElementById("login-username").value.trim();

    const data = {
        username: null,
        email: null,
        password: document.getElementById("login-password").value
    };

    // Check whether the input is an email or username
    if (identifier.includes("@")) {
        data.email = identifier;
    } else {
        data.username = identifier;
    }

    try {

        const result = await apiRequest("/login", {
            method: "POST",
            body: JSON.stringify(data)
        });

        localStorage.setItem("token", result.token);

        authMessage.textContent = "";

        await showDashboard();

    } catch (error) {

        authMessage.style.color = "red";
        authMessage.textContent = error.message;

    }
});



// ===========================
// DASHBOARD
// ===========================

async function showDashboard() {

    authSection.classList.add("hidden");
    appSection.classList.remove("hidden");

    await loadTodos();
    await loadProfileImage();
}


// ===========================
// LOAD TODOS
// ===========================

async function loadTodos() {

    try {

        todos = await apiRequest("/todos");

        renderTodos();

    } catch (error) {

        todoMessage.textContent = error.message;
    }
}


// ===========================
// RENDER TODOS
// ===========================

function renderTodos() {

    todoList.innerHTML = "";

    document.getElementById("total-count").textContent = todos.length;

    const filteredTodos = todos.filter(todo => {

        if (currentFilter === "completed") {
            return todo.completed;
        }

        if (currentFilter === "pending") {
            return !todo.completed;
        }

        return true;
    });


    if (filteredTodos.length === 0) {

        const empty = document.createElement("div");
        empty.className = "empty";
        empty.textContent = "No tasks found.";

        todoList.appendChild(empty);

        return;
    }


    filteredTodos.forEach(todo => {

        const item = document.createElement("div");
        item.className = "todo-item";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = todo.completed;

        const title = document.createElement("span");
        title.className = "todo-title";
        title.textContent = todo.title;

        if (todo.completed) {
            title.classList.add("completed");
        }

        const actions = document.createElement("div");
        actions.className = "todo-actions";

        const editButton = document.createElement("button");
        editButton.className = "edit-btn";
        editButton.textContent = "Edit";

        const deleteButton = document.createElement("button");
        deleteButton.className = "delete-btn";
        deleteButton.textContent = "Delete";


        // COMPLETE TODO

        checkbox.addEventListener("change", async () => {

            try {

                await apiRequest(`/todo/${todo.id}`, {
                    method: "PATCH",
                    body: JSON.stringify({
                        message: todo.title,
                        completed: checkbox.checked
                    })
                });

                await loadTodos();

            } catch (error) {

                checkbox.checked = todo.completed;
                alert(error.message);
            }
        });


        // EDIT TODO

        editButton.addEventListener("click", async () => {

            const newTitle = prompt("Edit task:", todo.title);

            if (newTitle === null || !newTitle.trim()) {
                return;
            }

            try {

                await apiRequest(`/todo/${todo.id}`, {
                    method: "PATCH",
                    body: JSON.stringify({
                        message: newTitle.trim(),
                        completed: todo.completed
                    })
                });

                await loadTodos();

            } catch (error) {

                alert(error.message);
            }
        });


        // DELETE TODO

        deleteButton.addEventListener("click", async () => {

            if (!confirm("Delete this task?")) return;

            try {

                await apiRequest(`/todo/${todo.id}`, {
                    method: "DELETE"
                });

                await loadTodos();

            } catch (error) {

                alert(error.message);
            }
        });


        actions.append(editButton, deleteButton);
        item.append(checkbox, title, actions);

        todoList.appendChild(item);
    });
}


// ===========================
// CREATE TODO
// ===========================

document.getElementById("todo-form").addEventListener("submit", async (e) => {

    e.preventDefault();

    const input = document.getElementById("todo-input");
    const message = input.value.trim();

    if (!message) return;

    try {

        await apiRequest("/todo", {
            method: "POST",
            body: JSON.stringify({
                message: message,
                completed: false
            })
        });

        input.value = "";

        currentFilter = "all";

        document.querySelectorAll(".filter").forEach(button => {
            button.classList.remove("active");
        });

        document.querySelector('[data-filter="all"]').classList.add("active");

        await loadTodos();

    } catch (error) {

        todoMessage.textContent = error.message;
    }
});


// ===========================
// FILTER TODOS
// ===========================

document.querySelectorAll(".filter").forEach(button => {

    button.addEventListener("click", () => {

        document.querySelectorAll(".filter").forEach(btn => {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        currentFilter = button.dataset.filter;

        renderTodos();
    });
});


// ===========================
// LOAD PROFILE IMAGE
// ===========================

async function loadProfileImage() {

    try {

        const result = await apiRequest("/profile");

        const user = result.user_details;

        const imageUrl = user.profile_image;

        const defaultImage =
            "https://placehold.co/150x150?text=Profile";

        const finalImage =
            imageUrl && !imageUrl.endsWith("/None")
                ? imageUrl
                : defaultImage;

        document.getElementById("nav-avatar").src = finalImage;

        document.getElementById("profile-preview").src = finalImage;

    } catch (error) {

        console.error("Profile image loading failed:", error);
    }
}


// ===========================
// OPEN PROFILE
// ===========================

document.getElementById("profile-btn").addEventListener("click", async () => {

    const modal = document.getElementById("profile-modal");

    modal.classList.remove("hidden");

    const profileDetails = document.getElementById("profile-details");

    profileDetails.textContent = "Loading...";

    try {

        const result = await apiRequest("/profile");

        const user = result.user_details;

        profileDetails.innerHTML = "";

        const fields = [
            ["First Name", user.firstname],
            ["Last Name", user.lastname],
            ["Username", user.username],
            ["Email", user.email],
            ["Account Created", user.account_creation]
        ];

        fields.forEach(([label, value]) => {

            const row = document.createElement("div");
            row.className = "profile-row";

            const heading = document.createElement("strong");
            heading.textContent = label;

            const content = document.createElement("span");
            content.textContent = value ?? "N/A";

            row.append(heading, content);

            profileDetails.appendChild(row);
        });

        // Show current profile image
        const image = user.profile_image;

        document.getElementById("profile-preview").src =
            image && !image.endsWith("/None")
                ? image
                : "https://placehold.co/150x150?text=Profile";

    } catch (error) {

        profileDetails.textContent = error.message;
    }
});


// ===========================
// IMAGE PREVIEW
// ===========================

const profileFile = document.getElementById("profile-file");

const profilePreview = document.getElementById("profile-preview");

const uploadButton = document.getElementById("upload-btn");


profileFile.addEventListener("change", () => {

    const file = profileFile.files[0];

    if (!file) return;

    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    if (!allowedTypes.includes(file.type)) {

        alert("Only JPG, PNG and WEBP images are allowed.");

        profileFile.value = "";
        selectedImage = null;
        uploadButton.disabled = true;

        return;
    }

    if (file.size > 2 * 1024 * 1024) {

        alert("Image must be smaller than 2 MB.");

        profileFile.value = "";
        selectedImage = null;
        uploadButton.disabled = true;

        return;
    }

    selectedImage = file;

    // Preview selected image
    const imageUrl = URL.createObjectURL(file);

    profilePreview.src = imageUrl;

    uploadButton.disabled = false;

    document.getElementById("upload-message").textContent = "";
});


// ===========================
// UPLOAD PROFILE IMAGE
// ===========================

uploadButton.addEventListener("click", async () => {

    if (!selectedImage) return;

    const formData = new FormData();

    formData.append("file", selectedImage);

    uploadButton.disabled = true;
    uploadButton.textContent = "Uploading...";

    const message = document.getElementById("upload-message");

    try {

        const result = await apiRequest("/upload", {
            method: "POST",
            body: formData
        });

        message.style.color = "green";
        message.textContent = "Profile image updated successfully!";

        selectedImage = null;
        profileFile.value = "";

        // Reload actual image from server
        await loadProfileImage();

        uploadButton.textContent = "Upload Image";

    } catch (error) {

        message.style.color = "red";
        message.textContent = error.message;

        uploadButton.textContent = "Upload Image";

    } finally {

        uploadButton.disabled = true;
    }
});


// ===========================
// CLOSE PROFILE
// ===========================

document.getElementById("close-profile").addEventListener("click", () => {

    document.getElementById("profile-modal").classList.add("hidden");

});

document.getElementById("profile-modal").addEventListener("click", (e) => {

    if (e.target.id === "profile-modal") {
        e.currentTarget.classList.add("hidden");
    }
});


// ===========================
// LOGOUT
// ===========================

function logout() {

    localStorage.removeItem("token");

    todos = [];
    selectedImage = null;

    authSection.classList.remove("hidden");
    appSection.classList.add("hidden");

    loginForm.reset();

    todoList.innerHTML = "";

    document.getElementById("profile-modal").classList.add("hidden");

    profileFile.value = "";
    uploadButton.disabled = true;
}


// ===========================
// CHECK LOGIN SESSION
// ===========================

document.getElementById("logout-btn").addEventListener("click", logout);


async function initializeApp() {

    const token = localStorage.getItem("token");

    if (!token) return;

    try {

        await apiRequest("/profile");

        await showDashboard();

    } catch (error) {

        logout();
    }
}


initializeApp();
