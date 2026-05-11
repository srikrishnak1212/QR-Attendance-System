const mongoose = require("mongoose");

const FacultySchema = new mongoose.Schema({
  name: String,
  email: {
    type: String,
    required: true,
    unique: true
  },
  password: {
    type: String,
    required: true
  },
  department: String
});

module.exports = mongoose.model("Faculty", FacultySchema);
