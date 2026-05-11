// Central API configuration file
// Change this ONE variable to point to your backend on a different server (e.g., 192.168.1.8:5000)
const API_BASE = "http://localhost:5000/api";

const getHeaders = (includeAuth = true) => {
  const headers = { "Content-Type": "application/json" };
  if (includeAuth) {
    const token = localStorage.getItem("facultyToken");
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
};

export const api = {
  // Auth
  facultyLogin: (email, password) =>
    fetch(`${API_BASE}/auth/faculty-login`, {
      method: "POST",
      headers: getHeaders(false),
      body: JSON.stringify({ email, password }),
    }),

  studentLogin: (email, password) =>
    fetch(`${API_BASE}/auth/student-login`, {
      method: "POST",
      headers: getHeaders(false),
      body: JSON.stringify({ email, password }),
    }),

  // Sessions
  startSession: (subject, classname, period, latitude, longitude) =>
    fetch(`${API_BASE}/session/start`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ subject, class: classname, period, latitude, longitude }),
    }),

  endSession: (sessionId) =>
    fetch(`${API_BASE}/session/end/${sessionId}`, {
      method: "POST",
      headers: getHeaders(),
    }),

  getActiveSession: () =>
    fetch(`${API_BASE}/session/active`, {
      headers: getHeaders(),
    }),

  getLatestSession: () =>
    fetch(`${API_BASE}/session/latest`, {
      headers: getHeaders(),
    }),

  // Attendance
  scanQRCode: (qrData) =>
    fetch(`${API_BASE}/attendance/scan`, {
      method: "POST",
      headers: getHeaders(false),
      body: JSON.stringify({ qrData }),
    }),

  markManualAttendance: (sessionId, rollNumber) =>
    fetch(`${API_BASE}/attendance/manual`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ sessionId, rollNumber }),
    }),

  getSessionAttendance: (sessionId) =>
    fetch(`${API_BASE}/attendance/session/${sessionId}`, {
      headers: getHeaders(),
    }),

  getStudentHistory: (studentId) =>
    fetch(`${API_BASE}/attendance/student/${studentId}`, {
      headers: getHeaders(),
    }),

  // Health
  health: () => fetch(`${API_BASE}/health`),
};
