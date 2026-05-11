const mongoose = require("mongoose");

const SessionSchema = new mongoose.Schema({
  subject: {
    type: String,
    required: true
  },
  class: {
    type: String
  },
  period: {
    type: String
  },
  facultyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Faculty",
    required: true
  },
  startTime: {
    type: Date,
    default: Date.now
  },
  location: {
    latitude: {
      type: Number
    },
    longitude: {
      type: Number
    }
  },
  endTime: {
    type: Date
  },
  status: {
    type: String,
    enum: ["active", "ended"],
    default: "active"
  }
});

module.exports = mongoose.model("Session", SessionSchema);
