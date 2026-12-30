const express = require("express");
const {
  createTask,
  getTasks,
  updateTask,
  deleteTask,
} = require("../controllers/taskController");
const {
  createProposal,
  getProposals,
  approveProposal,
  rejectProposal,
} = require("../controllers/taskProposalController");

const router = express.Router();

router.post("/", createTask);
router.get("/", getTasks);
router.put("/:id", updateTask);
router.delete("/:id", deleteTask);

router.post("/proposals", createProposal);
router.get("/proposals", getProposals);
router.patch("/proposals/:id/approve", approveProposal);
router.patch("/proposals/:id/reject", rejectProposal);

module.exports = router;
