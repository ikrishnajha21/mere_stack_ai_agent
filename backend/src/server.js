
const connectDB = require("./config/db");
const express = require("express");
const cors = require("cors");
require("dotenv").config();
const healthRoutes = require("./routes/healthRoutes");
const conversationRoutes = require("./routes/conversationRoutes");
const chatRoutes = require("./routes/chatRoutes");
const memoryRoutes = require("./routes/memoryRoutes");
const memorySuggestionRoutes = require("./routes/memorySuggestionRoutes");
const searchRoutes = require("./routes/searchRoutes");
const taskRoutes = require("./routes/taskRoutes");
const reminderRoutes = require("./routes/reminderRoutes");
const { startReminderScheduler } = require("./services/reminderScheduler");
const app = express();

// Middleware
app.use(
  cors({
    origin: process.env.FRONTEND_URL,
  })
);

app.use(express.json());

// Basic health-check API
// app.get("/api/v1/health", (req, res) => {
//   res.status(200).json({
//     success: true,
//     message: "NIGHT SHIELD backend is operational.",
//     environment: process.env.NODE_ENV,
//     timestamp: new Date().toISOString(),
//   });
// });
app.get("/api/v1/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "NIGHT SHIELD backend is operational.",
    environment: process.env.NODE_ENV,
    timestamp: new Date().toISOString(),
  });
});

// Server configuration
const PORT = process.env.PORT || 5000;
app.use("/api/v1/health", healthRoutes);



app.use("/api/v1/chat", chatRoutes);
// Start server
app.use("/api/v1/conversations", conversationRoutes);
app.use("/api/v1/memories", memoryRoutes);
app.use(
  "/api/v1/memory-suggestions",
  memorySuggestionRoutes
);
app.use("/api/v1/search", searchRoutes);
app.use("/api/v1/tasks", taskRoutes);
app.use("/api/v1/reminders", reminderRoutes);
connectDB().then(() => startReminderScheduler());
app.listen(PORT, () => {
  console.log("------------------------------------");
  console.log("       NIGHT SHIELD BACKEND");
  console.log("------------------------------------");
  console.log(`Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV}`);
  console.log("------------------------------------");
});
