const express = require("express");
const router = express.Router();
const { startSession, endSession, getActiveSession, getLatestSession, getPublicActiveSession } = require("../controllers/sessionController");
const authMiddleware = require("../middleware/authMiddleware");

// Public route for students
router.get("/public-active", getPublicActiveSession);

// All session routes below are protected
router.use(authMiddleware);

router.post("/start", startSession);
router.post("/end/:sessionId", endSession);
router.get("/active", getActiveSession);
router.get("/latest", getLatestSession);

module.exports = router;
