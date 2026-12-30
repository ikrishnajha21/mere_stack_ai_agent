const express = require("express");
const {
  createReminder,
  getReminders,
  cancelReminder,
  getNotifications,
  acknowledgeNotification,
} = require("../controllers/reminderController");

const router = express.Router();

router.get("/notifications", getNotifications);
router.patch(
  "/notifications/:id/acknowledge",
  acknowledgeNotification
);
router.post("/", createReminder);
router.get("/", getReminders);
router.patch("/:id/cancel", cancelReminder);

module.exports = router;
