const Student = require("../models/Student");
const Faculty = require("../models/Faculty");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const generateToken = (id, role) => {
  return jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: "30d" });
};

// Student Login
exports.studentLogin = async (req, res) => {
  const { email, password } = req.body;
  try {
    const student = await Student.findOne({ email });
    if (!student) return res.status(400).json({ msg: "Invalid credentials" });

    let isMatch = false;
    try {
      isMatch = await bcrypt.compare(password, student.password);
    } catch (_) {
      // Fallback for plain text passwords (seed/dev only)
      isMatch = (password === student.password);
    }

    if (!isMatch) return res.status(400).json({ msg: "Invalid credentials" });

    res.json({
      token: generateToken(student._id, "student"),
      student: { id: student._id, name: student.name, rollNumber: student.rollNumber }
    });
  } catch (err) {
    console.error("studentLogin error:", err.message);
    res.status(500).json({ msg: "Server error" });
  }
};

// Faculty Login
exports.facultyLogin = async (req, res) => {
  const { email, password } = req.body;
  try {
    const faculty = await Faculty.findOne({ email });
    if (!faculty) return res.status(400).json({ msg: "Invalid credentials" });

    let isMatch = false;
    try {
      isMatch = await bcrypt.compare(password, faculty.password);
    } catch (_) {
      // Fallback for plain text passwords (seed/dev only)
      isMatch = (password === faculty.password);
    }

    if (!isMatch) return res.status(400).json({ msg: "Invalid credentials" });

    res.json({
      token: generateToken(faculty._id, "faculty"),
      faculty: { id: faculty._id, name: faculty.name, department: faculty.department }
    });
  } catch (err) {
    console.error("facultyLogin error:", err.message);
    res.status(500).json({ msg: "Server error" });
  }
};
