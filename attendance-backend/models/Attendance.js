const mongoose = require("mongoose");

const AttendanceSchema = new mongoose.Schema({
  studentName: {
    type: String,
    required: true
  },
  department: String,
  section: String,
  year: String,
  semester: String,
  sessionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Session",
    required: true
  },
  scannedAt: {
    type: Date,
    default: Date.now
  }
});

// Compound index to prevent duplicate scans for the same student in the same session
AttendanceSchema.index({ studentName: 1, sessionId: 1 }, { unique: true });

module.exports = mongoose.model("Attendance", AttendanceSchema);
