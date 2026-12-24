import "dotenv/config";
import express from "express";
import http from "http";
import cors from "cors";
import mongoose from "mongoose";
import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import Message from "./models/Message.js";
import authRoutes from "./routes/auth.js";
import userRoutes from "./routes/users.js";
import messageRoutes from "./routes/messages.js";

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: process.env.CLIENT_URL || "http://localhost:5173", methods: ["GET", "POST"] } });
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json());
app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/messages", messageRoutes);

const onlineUsers = new Map();
io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.userId = decoded.id;
    next();
  } catch { next(new Error("Unauthorized")); }
});
io.on("connection", socket => {
  onlineUsers.set(socket.userId, socket.id);
  io.emit("users:online", [...onlineUsers.keys()]);
  socket.on("message:send", async ({ receiverId, text }) => {
    if (!receiverId || !text?.trim()) return;
    try {
      const message = await Message.create({ sender: socket.userId, receiver: receiverId, text: text.trim() });
      const payload = message.toObject();
      socket.emit("message:new", payload);
      const receiverSocket = onlineUsers.get(receiverId);
      if (receiverSocket) io.to(receiverSocket).emit("message:new", payload);
    } catch (error) { socket.emit("message:error", { message: "Message could not be sent." }); }
  });
  socket.on("disconnect", () => {
    onlineUsers.delete(socket.userId);
    io.emit("users:online", [...onlineUsers.keys()]);
  });
});

 const PORT = process.env.PORT || 5000;

mongoose
  .connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/realtime_chat")
  .catch(err => console.error("MongoDB connection failed:", err.message));

// Listen only in local development; Vercel uses the exported server
if (!process.env.VERCEL) {
  server.listen(PORT, () => console.log(`Chat API running on ${PORT}`));
}

export default server;