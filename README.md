# 🚀 Project Dashboard System (Real-Time)

## 📌 Overview

This is a **full-stack Project Management Dashboard** built with a **role-based access system**, real-time updates, and automated task tracking.
It allows Admins, Project Managers, and Developers to collaborate efficiently with live activity updates and notifications.

---
## 📌 Assumptions

- Users are pre-created in the database
- Each project is owned by one Project Manager
- Tasks are assigned to one developer only
- Notifications are real-time (not stored separately)
- Overdue tasks are updated automatically via scheduler

## 🧩 Features

### 🔐 Authentication & Authorization

* JWT-based authentication
* Refresh token using HttpOnly cookies
* Role-based access control:

  * **Admin** – Full access
  * **Project Manager (PM)** – Manage projects & tasks
  * **Developer** – View & update assigned tasks

---

### 📊 Dashboard

* Total Projects count
* Total Tasks count
* Overdue Tasks tracking
* Clean UI with summary cards

---

### 📁 Project & Task Management

* Create projects (PM)
* Create tasks and assign to developers
* Task fields:

  * Title
  * Description
  * Priority
  * Due Date
  * Status

---

### ⚡ Real-Time Features (Socket.IO)

* Live activity feed
* Instant updates without refresh
* Role-based event visibility

---

### 🔔 Notifications

* Real-time popup notifications
* Triggered on:

  * Login
  * Task updates
  * Activity logs

---

### 📝 Activity Logs

* Stored in database
* Tracks:

  * Task updates
  * User actions
* Displayed in real-time

---

### ⏰ Scheduler (Automation)

* Runs every minute using cron
* Automatically marks:

  * **Overdue tasks**
* No manual intervention required

---

## 🛠️ Tech Stack

### Backend

* Node.js
* Express.js
* TypeScript
* Prisma ORM
* MySQL / PostgreSQL (DB)
* Socket.IO
* JWT Authentication
* node-cron

### Frontend

* React (Vite)
* TypeScript
* Socket.IO Client

---

## ⚙️ Installation & Setup

### 1️⃣ Clone the repository

```bash
git clone <your-repo-link>
cd project-folder
```

---

### 2️⃣ Backend Setup

```bash
cd server
npm install
```

Create `.env` file:

```env
DATABASE_URL=your_database_url
JWT_SECRET=your_jwt_secret
REFRESH_SECRET=your_refresh_secret
```

Run migrations:

```bash
npx prisma migrate dev
```

Start server:

```bash
npm run dev
```

Server runs on:

```
http://localhost:8000
```

---

### 3️⃣ Frontend Setup

```bash
cd client
npm install
npm run dev
```

Frontend runs on:

```
http://localhost:5173
```

---

## 🔌 API Endpoints

### Auth

* `POST /login`
* `POST /refresh-token`

### Dashboard

* `GET /admin-dashboard`

### Projects

* `POST /projects`
* `GET /projects/:projectId`

### Tasks

* `POST /tasks`
* `PUT /tasks/:id/status`
* `GET /my-tasks`

### Activity Logs

* `POST /log-activity`

---

## 🎯 Demo Flow

1. Login as **Project Manager**
2. Create a project
3. Create a task and assign to developer
4. Login as **Developer**
5. Update task status
6. Observe:

   * ✅ Real-time activity feed
   * 🔔 Instant notifications
   * 📊 Dashboard updates

---
## 🗄️ Database Schema

User:
- id (Primary Key)
- email
- password
- role (admin / pm / developer)

Project:
- id (Primary Key)
- name
- ownerId (Foreign Key → User)

Task:
- id (Primary Key)
- title
- description
- status
- priority
- dueDate
- projectId (Foreign Key → Project)
- assignedTo (Foreign Key → User)

ActivityLog:
- id (Primary Key)
- taskId (Foreign Key → Task)
- userId (Foreign Key → User)
- action
- createdAt

## 🏗️ Architectural Decisions

### 1. WebSocket (Socket.IO)
Socket.IO was chosen for real-time communication due to its simplicity, reliability, and built-in support for rooms. 
Role-based filtering was implemented using socket rooms (admin, developer), ensuring users receive only relevant events.

### 2. Scheduler (node-cron instead of job queue)
Instead of using a full job queue (like Bull), node-cron was used to keep the system simple and lightweight.
It runs every minute to mark overdue tasks automatically.

### 3. Token Storage
- Access Token: Stored in frontend memory (short-lived)
- Refresh Token: Stored in HttpOnly cookies for better security

### 4. Activity Feed Design
All important actions (task updates, login events) are stored in ActivityLog and emitted via WebSocket for real-time UI updates.

## ⚠️ Known Limitations

- Notifications are not persisted in the database
- Basic UI (focus was on backend and real-time logic)
- No email or push notifications
- No pagination in activity feed
- No advanced error handling or validation layer

## 🧠 Explanation

The most challenging part of this project was implementing a real-time, role-based activity feed. The goal was to ensure that different users (admin, project manager, developer) only receive relevant updates without unnecessary data exposure.

To solve this, I used Socket.IO and leveraged its room feature. When a user connects, they join a room based on their role. Events are then selectively emitted to specific rooms, ensuring proper role-based filtering. Additionally, I implemented a fallback mechanism where the last 20 activity logs are fetched from the database when a user connects, ensuring no events are missed.

Another challenge was maintaining consistency between real-time updates and stored data. This was handled by logging all important actions in the ActivityLog table before emitting events.

If I had more time, I would improve the system by introducing a proper job queue (like Bull) for better scalability instead of node-cron, and also implement persistent notifications with unread counts. I would also enhance the UI for a more production-ready experience.

## 💡 Key Highlights

* Real-time system using WebSockets
* Clean role-based architecture
* Automated task tracking (scheduler)
* Scalable backend design
* Production-like structure

---

## 🚀 Future Improvements

* Notification bell with unread count
* Email/SMS alerts
* Advanced analytics dashboard
* UI enhancements

---

## 👨‍💻 Author

Kanika Choudhary

---

## ⭐ Conclusion

This project demonstrates a **complete real-time full-stack system** with authentication, role-based access, live updates, and automation — making it suitable for real-world applications and job-ready deployment.
