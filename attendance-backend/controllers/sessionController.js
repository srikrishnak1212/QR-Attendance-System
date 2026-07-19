const Session = require("../models/Session");

// @route POST /api/session/start
exports.startSession = async (req, res) => {
  try {
    const { subject, class: className, period, latitude, longitude } = req.body;
    // req.user from auth middleware provides faculty id
    const facultyId = req.user.id;

    // Optional: Check if a faculty already has an active session
    const existingSession = await Session.findOne({ facultyId, status: "active" });
    if (existingSession) {
      return res.status(400).json({ msg: "You already have an active session", sessionId: existingSession._id });
    }

    const newSession = new Session({
      subject,
      class: className,
      period,
      facultyId,
      location: (latitude && longitude) ? { latitude, longitude } : undefined,
    });

    await newSession.save();

    res.json({
      sessionId: newSession._id,
      msg: "Session started successfully"
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Server Error" });
  }
};

// @route POST /api/session/end/:sessionId
exports.endSession = async (req, res) => {
  try {
    const sessionId = req.params.sessionId;

    const session = await Session.findById(sessionId);
    if (!session) {
      return res.status(404).json({ msg: "Session not found" });
    }

    if (session.facultyId.toString() !== req.user.id) {
      return res.status(403).json({ msg: "Not authorized to end this session" });
    }

    session.status = "ended";
    session.endTime = Date.now();
    await session.save();

    res.json({ msg: "Session ended successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Server Error" });
  }
};

// @route GET /api/session/active
exports.getActiveSession = async (req, res) => {
  try {
    // Return active session for the logged-in faculty
    const session = await Session.findOne({ facultyId: req.user.id, status: "active" });
    
    if (!session) {
      return res.status(200).json({ active: false, session: null, message: "No active session" });
    }

    res.status(200).json({ active: true, session });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Server Error" });
  }
};

// @route GET /api/session/latest
exports.getLatestSession = async (req, res) => {
  try {
    // Return the most recently created session for the logged-in faculty
    const session = await Session.findOne({ facultyId: req.user.id })
                                 .sort({ startTime: -1 });
    
    if (!session) {
      return res.status(404).json({ msg: "No sessions found" });
    }

    res.json(session);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Server Error" });
  }
};

// @route GET /api/session/public-active
exports.getPublicActiveSession = async (req, res) => {
  try {
    // Return the most recently started active session globally (for students)
    const session = await Session.findOne({ status: "active" }).sort({ startTime: -1 });
    
    if (!session) {
      return res.status(404).json({ msg: "No active session found" });
    }

    res.json({
      sessionId: session._id,
      subject: session.subject,
      class: session.class,
      location: session.location
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Server Error" });
  }
};
