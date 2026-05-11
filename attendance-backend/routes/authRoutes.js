const express = require("express");
const router = express.Router();
const { studentLogin, facultyLogin } = require("../controllers/authController");

// @route POST /api/auth/student-login
router.post("/student-login", studentLogin);

// @route POST /api/auth/faculty-login
router.post("/faculty-login", facultyLogin);

module.exports = router;
