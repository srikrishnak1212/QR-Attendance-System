const express = require("express");
const router = express.Router();
const { scanQRCode, getSessionAttendance, getStudentHistory, manualAttendance } = require("../controllers/attendanceController");
const authMiddleware = require("../middleware/authMiddleware");

// @route POST /api/attendance/scan
// Does not need to be protected initially as scanners might send raw payload
router.post("/scan", scanQRCode);

// The rest are protected faculty/student routes
router.use(authMiddleware);

router.get("/session/:sessionId", getSessionAttendance);
router.get("/student/:studentId", getStudentHistory);
router.post("/manual", manualAttendance);

module.exports = router;
