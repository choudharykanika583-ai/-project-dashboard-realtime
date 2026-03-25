import express from "express";
import "dotenv/config";
import cron from "node-cron";
import { prisma } from "./prisma.client.js";
import cookieParser from "cookie-parser";
import cors from "cors";
import jwt from "jsonwebtoken";
import { Server } from "socket.io";
import http from "http";
// import { PrismaClient } from "@prisma/client";

// export const prisma = new PrismaClient({
//   log: ["query", "error"], // optional for debugging
// });

interface MyJwtPayload {
  id: number;
  role: string;
  iat?: number;
  exp?: number;
}

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*"
  }
});
io.on("connection", async (socket) => {
  console.log("User connected:", socket.id);

  // Client will send their role & userId
  socket.on("join", async ({ role, userId }) => {
    // 1. Fetch user's projects from DB
    let projectIds: number[] = [];

    if (role === "admin") {
      // Admin sees all projects
      const projects = await prisma.project.findMany({ select: { id: true } });
      projectIds = projects.map(p => p.id);
    } else if (role === "pm") {
      // PM sees only their own projects
      const projects = await prisma.project.findMany({
        where: { ownerId: userId },
        select: { id: true }
      });
      projectIds = projects.map(p => p.id);
    } else if (role === "developer") {
      // Developer sees only assigned tasks
      const tasks = await prisma.task.findMany({
        where: { assignedTo: userId },
        select: { projectId: true }
      });
      projectIds = tasks.map(t => t.projectId);
    }

    // Join project rooms
    projectIds.forEach(pid => socket.join(`project_${pid}`));

    // Fetch last 20 activity logs from DB for these projects
    const logs = await prisma.activityLog.findMany({
      where: { task: { projectId: { in: projectIds } } },
      take: 20,
      orderBy: { createdAt: "desc" },
      include: { user: true, task: true }
    });

    // Send filtered logs
    socket.emit("old_events", logs.map(l => ({
      message: `${l.user?.email || "System"}: ${l.action} (Task #${l.taskId})`,
      time: l.createdAt
    })));
  });

  socket.on("disconnect", () => {
    console.log("User disconnected");
  });
});

app.use(cookieParser());
app.use(cors());
app.use(express.json());

// 🔥 store all events
let events: any[] = [];

//  Dummy users (temporary)
// const users = [
//   { id: 1, email: "admin@test.com", password: "1234", role: "admin" },
//   { id: 2, email: "pm1@test.com", password: "1234", role: "pm" },  // New PM
//   { id: 3, email: "pm2@test.com", password: "1234", role: "pm" },  // New PM
//   { id: 4, email: "dev@test.com", password: "1234", role: "developer" },
// ];

// 🔹 Home route
app.get("/", (req, res) => {
  res.send("Server is running 🚀");
});

//  Login API
app.post("/login",async (req, res) => {
  console.log("LOGIN API HIT 🔥");
  const { email, password } = req.body;

  const user = await prisma.user.findUnique({
  where: { email }
  });

  if (!user || user.password !== password) {
    return res.status(401).json({ message: "Invalid credentials" });
  }
  if (!user) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  // 2. Emit event using Socket.IO
  const newEvent = {
    message: `${user.email} logged in 🚀`,
    time: new Date()
  };

  // 🔥 store event
  events.push(newEvent);

  // 🔥 send to all
  io.emit("new_event", newEvent);

  const adminEvent = { message: "Admin only data 🔥" };
  events.push(adminEvent);
  io.to("admin").emit("new_event", adminEvent);

  const devEvent = { message: "Dev only data 💻" };
  events.push(devEvent);
  io.to("developer").emit("new_event", devEvent);

  const token = jwt.sign(
  { id: user.id, role: user.role },
  process.env.JWT_SECRET as string,
  { expiresIn: "1h" }
);

  // Refresh token (longer-lived)
  const refreshToken = jwt.sign({ id: user.id, role: user.role }, process.env.REFRESH_SECRET as string, { expiresIn: "7d" });

  // Set refresh token in HttpOnly cookie
  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: false,  // true if using https
    sameSite: "strict",
    path: "/refresh-token" // optional route path
  });

  res.json({ token });
});

app.post("/refresh-token", (req, res) => {
  const token = req.cookies.refreshToken;
  if (!token) return res.status(401).send("No refresh token");

  try {
    const decoded = jwt.verify(
      token,
      process.env.REFRESH_SECRET as string
    ) as MyJwtPayload;

    const newAccessToken = jwt.sign(
      { id: decoded.id, role: decoded.role },
      process.env.JWT_SECRET as string,
      { expiresIn: "1h" }
    );

    res.json({ token: newAccessToken });
  } catch {
    res.status(401).send("Invalid refresh token");
  }
});

//  Auth middleware
const authMiddleware = (req: any, res: any, next: any) => {
  const token = req.headers.authorization;

  if (!token) return res.status(401).send("No token");

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET as string);
    req.user = decoded;
    next();
  } catch {
    res.status(401).send("Invalid token");
  }
};

//  Role-based access control middleware
const roleMiddleware = (roles: string[], options?: { checkOwnership?: boolean }) => {
  return async (req: any, res: any, next: any) => {
    if (!roles.includes(req.user.role)) return res.status(403).send("Access denied");

    // Example: project/task ownership check
    if (options?.checkOwnership) {
      const { projectId } = req.params;
      const project = await prisma.project.findUnique({
        where: { id: Number(projectId) },
        include: { tasks: true }
      });
      if (req.user.role === "pm" && project && project.ownerId !== req.user.id) {
        return res.status(403).send("Access denied - not your project");
      }
      if (req.user.role === "developer" && !project?.tasks?.some((t: any) => t.assignedTo === req.user.id)) {
        return res.status(403).send("Access denied - not your task");
      }
    }

    next();
  };
};

app.get("/admin", authMiddleware, roleMiddleware(["admin"]), (req, res) => {
  res.send("Welcome Admin 🚀");
});

app.get("/dev", authMiddleware, roleMiddleware(["developer"]), (req, res) => {
  res.send("Welcome Developer 💻");
});

app.post("/projects", authMiddleware, roleMiddleware(["pm"]), async (req: any, res) => {
  try {
    const project = await prisma.project.create({
      data: {
        name: req.body.name,
        ownerId: req.user.id   // 🔥 important
      }
    });

    res.json(project);
  } catch {
    res.status(500).json({ error: "Error creating project" });
  }
});

app.post("/tasks", authMiddleware, roleMiddleware(["pm"]), async (req: any, res) => {
  try {
    const task = await prisma.task.create({
      data: {
        title: req.body.title,
        description: req.body.description,
        projectId: req.body.projectId,
        assignedTo: req.body.assignedTo, // developer id
        status: "pending",
        priority: "medium",
        dueDate: new Date(req.body.dueDate + "z")
      }
    });

    res.json(task);
  } catch {
    res.status(500).json({ error: "Error creating task" });
  }
});

app.put("/tasks/:id/status", authMiddleware, roleMiddleware(["developer", "pm"]), async (req: any, res) => {
  const { status } = req.body;

  const task = await prisma.task.update({
    where: { id: Number(req.params.id) },
    data: { status }
  });

  // Fetch old status if needed for activity message
  // Could store old status in DB or track in frontend

  // Activity log
  const log = await prisma.activityLog.create({
    data: {
      taskId: task.id,
      userId: req.user.id,
      action: `Status changed to ${status}`
    }
  });

  // Emit to project room
  io.to(`project_${task.projectId}`).emit("new_event", {
    message: `${req.user.id} updated Task #${task.id} → ${status}`,
    time: new Date()
  });

  res.json(task);
});

app.get(
  "/projects/:projectId",
  authMiddleware,
  roleMiddleware(["pm", "developer"], { checkOwnership: true }),
  async (req, res) => {
    const project = await prisma.project.findUnique({
      where: { id: Number(req.params.projectId) },
      include: { tasks: true }
    });

    res.json(project);
  }
);

app.get("/my-tasks", authMiddleware, roleMiddleware(["developer"]), async (req: any, res) => {
  const tasks = await prisma.task.findMany({
    where: {
      assignedTo: req.user.id
    }
  });

  res.json(tasks);
});

//  Protected route
app.get("/dashboard", authMiddleware, (req: any, res) => {
  res.json({
    message: "Welcome to dashboard",
    user: req.user
  });
});

app.get("/test-db", async (req, res) => {
  try {
    const users = await prisma.user.findMany();
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: "DB not working" });
  }
});

app.get("/admin-dashboard", authMiddleware, roleMiddleware(["admin"]), async (req, res) => {
  const totalProjects = await prisma.project.count();
  const totalTasks = await prisma.task.count();

  const statusCounts = await prisma.task.groupBy({
    by: ["status"],
    _count: true
  });

  const overdueTasks = await prisma.task.count({
    where: { status: "Overdue" }
  });

  res.json({
    totalProjects,
    totalTasks,
    statusCounts,
    overdueTasks
  });
});

app.get("/pm-dashboard", authMiddleware, roleMiddleware(["pm"]), async (req: any, res) => {
  const projects = await prisma.project.findMany({
    where: { ownerId: req.user.id }
  });

  const projectIds = projects.map(p => p.id);

  const tasks = await prisma.task.findMany({
    where: { projectId: { in: projectIds } }
  });

  const priorityStats = await prisma.task.groupBy({
    by: ["priority"],
    where: { projectId: { in: projectIds } },
    _count: true
  });

  const upcomingTasks = await prisma.task.findMany({
    where: {
      projectId: { in: projectIds },
      dueDate: {
        gte: new Date(),
        lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
      }
    }
  });

  res.json({
    totalProjects: projects.length,
    totalTasks: tasks.length,
    priorityStats,
    upcomingTasks
  });
});

app.get("/dev-dashboard", authMiddleware, roleMiddleware(["developer"]), async (req: any, res) => {
  const tasks = await prisma.task.findMany({
    where: { assignedTo: req.user.id },
    orderBy: [
      { priority: "desc" }, // High first
      { dueDate: "asc" }    // Nearest first
    ]
  });

  res.json({
    totalTasks: tasks.length,
    tasks
  });
});

app.post("/log-activity", authMiddleware, roleMiddleware(["pm", "developer"]), async (req: any, res) => {
  const { taskId, action } = req.body;

  const log = await prisma.activityLog.create({
    data: {
      taskId: Number(taskId),
      userId: req.user.id,
      action
    }
  });

  res.json(log);
});

// app.listen(5000, () => {
//   console.log("Server running on http://localhost:5000");
// });
// app.listen(8000, () => {
//   console.log("Server running on http://localhost:8000");
// });

// 🔥 Overdue task scheduler (runs every minute)
cron.schedule("* * * * *", async () => {
  try {
    const now = new Date();

    // Find tasks past due date and not done or overdue
    const tasks = await prisma.task.findMany({
      where: {
        dueDate: { lt: now },
        status: { notIn: ["Done", "Overdue"] }
      }
    });

    for (const task of tasks) {
      await prisma.task.update({
        where: { id: task.id },
        data: { status: "Overdue" }
      });

      // Add activity log
      const log = await prisma.activityLog.create({
        data: {
          taskId: task.id,
          userId: 0, // system
          action: `Task automatically marked as Overdue`
        }
      });

      // Emit to project room
      io.to(`project_${task.projectId}`).emit("new_event", {
        message: `System: Task #${task.id} automatically marked as Overdue`,
        time: new Date()
      });
    }

    if (tasks.length) {
      console.log(`⏰ Overdue check run: ${tasks.length} tasks updated`);
    }
  } catch (err) {
    console.log("Scheduler error:", err);
  }
});

server.listen(8000, () => {
  console.log("Server running on http://localhost:8000");
});