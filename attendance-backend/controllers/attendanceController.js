const Attendance = require("../models/Attendance");
const Student = require("../models/Student");
const Session = require("../models/Session");

// @route POST /api/attendance/scan
// Process a QR scan
exports.scanQRCode = async (req, res) => {
  try {
    // scanner.js sends the parsed JSON directly in body if configured, 
    // or as { qrData: {name, ...} } if nested. Let's handle both.
    const payload = req.body.qrData ? (typeof req.body.qrData === 'string' ? JSON.parse(req.body.qrData) : req.body.qrData) : req.body;
    
    const { name, department, section, year, semester, sessionId } = payload;

    if (!name || !sessionId) {
      return res.status(400).json({ status: "error", message: "Invalid QR Data. Missing name or sessionId." });
    }

    // Verify the session exists and is active
    const activeSession = await Session.findOne({ _id: sessionId, status: "active" });

    if (!activeSession) {
      return res.status(400).json({ status: "error", message: "This session is no longer active." });
    }

    // Attempt to mark attendance
    const attendance = new Attendance({
      studentName: name, // Map 'name' from QR to 'studentName' in schema
      department,
      section,
      year,
      semester,
      sessionId: activeSession._id
    });

    await attendance.save();

    res.json({
      status: "success",
      studentName: name,
      message: "Attendance marked"
    });

  } catch (err) {
    if (err.code === 11000) {
      // Duplicate key error from Mongoose index
      return res.status(400).json({ status: "error", message: "Attendance already marked" });
    }
    console.error("Scan Error:", err);
    res.status(500).json({ status: "error", message: "Server Error" });
  }
};

// @route POST /api/attendance/manual
// Manually add attendance for a latecomer
exports.manualAttendance = async (req, res) => {
  try {
    const { sessionId, rollNumber } = req.body;

    if (!sessionId || !rollNumber) {
      return res.status(400).json({ status: "error", message: "Missing sessionId or rollNumber" });
    }

    // Verify session
    const session = await Session.findById(sessionId);
    if (!session) {
      return res.status(404).json({ status: "error", message: "Session not found" });
    }

    // Verify student ownership to faculty if we wanted to be strict, but any teacher can mark attendance
    const student = await Student.findOne({ rollNumber: rollNumber.toUpperCase() });
    if (!student) {
      return res.status(404).json({ status: "error", message: "Student not found with that Roll Number" });
    }

    // Check if attendance already exists
    const existing = await Attendance.findOne({ sessionId, studentName: student.name });
    if (existing) {
       return res.status(400).json({ status: "error", message: "Attendance already marked for this student." });
    }

    // Attempt to mark attendance
    const attendance = new Attendance({
      studentName: student.name,
      department: student.department || "-",
      section: student.section || "-",
      year: student.year || "-",
      semester: student.semester || "-",
      sessionId: session._id
    });

    await attendance.save();

    res.json({
      status: "success",
      studentName: student.name,
      message: "Manual attendance marked"
    });

  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ status: "error", message: "Attendance already marked" });
    }
    console.error("Manual Attendance Error:", err);
    res.status(500).json({ status: "error", message: "Server Error" });
  }
};

// @route GET /api/attendance/session/:sessionId
// Get Attendance for a specific Session
exports.getSessionAttendance = async (req, res) => {
  try {
    const sessionId = req.params.sessionId;
    
    // No population needed since data is flat strings
    const attendanceRecords = await Attendance.find({ sessionId });

    const formattedRecords = attendanceRecords.map(record => ({
      studentName: record.studentName || "Unknown",
      department: record.department || "-",
      section: record.section || "-",
      year: record.year || "-",
      semester: record.semester || "-",
      time: new Date(record.scannedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })
    }));

    res.json(formattedRecords);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Server Error" });
  }
};

// @route GET /api/attendance/student/:studentId
// Get Student Attendance History
exports.getStudentHistory = async (req, res) => {
  try {
    const studentId = req.params.studentId;
    
    const records = await Attendance.find({ studentId }).populate("sessionId", "subject startTime endTime");

    res.json(records);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Server Error" });
  }
};
