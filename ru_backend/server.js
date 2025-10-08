// === FINAL UPDATED server.js ===
const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");
const connectDB = require("./config/db");
const userRoutes = require("./routes/user");
const bookRoutes = require("./routes/book");
const Message = require("./models/Message"); 

const app = express();
dotenv.config();
connectDB();

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"],
  },
});

// Middleware
app.use(cors());
app.use(express.json());

// Routes
const authRoutes = require("./routes/auth");
app.use("/api/auth", authRoutes);
app.use("/api/user", userRoutes);
app.use("/api/books", bookRoutes);

// Health check
app.get("/", (req, res) => {
  res.send("ReadersUniverse Backend is running.");
});

// Active users map
const userSocketMap = {};
app.get("/active-users", (req, res) => {
  res.json({ users: Object.keys(userSocketMap) });
});

// Socket.io logic
io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  socket.on("register", (username) => {
    userSocketMap[username] = socket.id;
    console.log(`User registered: ${username} -> ${socket.id}`);
    console.log("Current userSocketMap:", userSocketMap);
  });

  socket.on("send-message", async ({ to, content, from }) => {
    console.log("Message received on server:", { to, content, from });

    // Save message to DB
    try {
      const newMessage = new Message({ from, to, content });
      await newMessage.save();
    } catch (err) {
      console.error("Error saving message:", err);
    }

    const targetSocketId = userSocketMap[to];
    const senderSocketId = userSocketMap[from];

    if (targetSocketId) {
      io.to(targetSocketId).emit("receive-message", { from, content });
      io.to(targetSocketId).emit("notify-new-message", { from });
      console.log(`Sent message to ${to}:`, content);
    } else {
      console.log(`Target user ${to} not connected.`);
    }

    if (senderSocketId) {
      io.to(senderSocketId).emit("receive-message", { from: "You", content });
    }
  });

  socket.on("disconnect", () => {
    for (const [user, id] of Object.entries(userSocketMap)) {
      if (id === socket.id) {
        delete userSocketMap[user];
        console.log(`User ${user} disconnected.`);
        break;
      }
    }
  });
});

// Start server
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
