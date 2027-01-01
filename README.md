# TaskFlow – Personal To-Do Management App

TaskFlow is a web-based task management application that helps users organize and manage their daily tasks efficiently. Users can create an account, securely log in, manage their personal tasks, and track their task completion progress.

## 🌐 Live Demo

- **Frontend:** https://to-doapp-beta-ten.vercel.app/
- **Backend API Documentation:** https://taskflow-api-yues.onrender.com/docs

## 📸 Screenshots

### Sign Up Page
![TaskFlow Authentication](https://github.com/user-attachments/assets/5a1b2171-4aa8-4ae6-95f4-ddbb58b05aca)

### Dashboard
![TaskFlow Dashboard](https://github.com/user-attachments/assets/78943db9-3682-4cc8-9bfc-1af7ee246310)

## ✨ Features

### Authentication
- User Registration (Sign Up)
- User Login
- Password Hashing
- JWT-based Authentication
- Protected API Endpoints

### Task Management
- Add new tasks
- Edit existing tasks
- Delete tasks
- Mark tasks as completed
- Manage personal tasks

### User Profile
- User profile management
- Profile image upload
- Display user information

### User Interface
- Clean and simple dashboard
- Dark and Light Mode
- Responsive design
- Easy-to-use interface

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| Python | Backend programming |
| FastAPI | REST API development |
| SQLite | Database |
| SQLAlchemy | Database ORM |
| HTML | Frontend structure |
| CSS | Styling and layout |
| JavaScript | Frontend functionality |
| JWT | Authentication |
| Argon2 | Password hashing |
| Render | Backend deployment |
| Vercel | Frontend deployment |
| Git & GitHub | Version control |

## 🏗️ Project Architecture

TaskFlow follows a client-server architecture.

1. **Frontend:** HTML, CSS and JavaScript provide the user interface.
2. **Backend:** FastAPI handles authentication, task operations and user requests.
3. **Database:** SQLite stores user information and tasks.
4. **Authentication:** JWT tokens are used to protect user-specific resources.

## 🚀 Run Locally

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd todo-app
```

### 2. Create a Virtual Environment

```bash
python -m venv venv
```

Activate it:

**Windows:**
```bash
venv\Scripts\activate
```

### 3. Install Dependencies

```bash
pip install -r requirements.txt
```

### 4. Run the Backend

```bash
uvicorn main:app --reload
```

Backend will run at:

`http://127.0.0.1:8000`

API Documentation:

`http://127.0.0.1:8000/docs`

### 5. Run the Frontend

Open the frontend folder using VS Code Live Server.

Make sure the frontend API URL is configured for your local backend.

## 🔒 Security

- Passwords are hashed before storing them in the database.
- JWT authentication protects private endpoints.
- Users can access and manage their own tasks.
- Input validation is implemented for user data.

## 📚 What I Learned

While building TaskFlow, I gained practical experience with:

- Building REST APIs using FastAPI.
- Implementing user authentication and authorization.
- Working with JWT tokens.
- Password hashing using Argon2.
- Database operations using SQLite and SQLAlchemy.
- Connecting frontend JavaScript with backend APIs.
- Handling file uploads and profile images.
- Deploying a full-stack application using Render and Vercel.
- Managing project versions using Git and GitHub.

## 👨‍💻 Developer

Developed as a personal learning project to practice backend development, API integration, authentication, and database management.

---

**If you find this project useful, consider giving it a ⭐ on GitHub!**
