import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import QRCode from 'react-qr-code';
import './index.css';

const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371e3; // metres
  const φ1 = lat1 * Math.PI/180;
  const φ2 = lat2 * Math.PI/180;
  const Δφ = (lat2-lat1) * Math.PI/180;
  const Δλ = (lon2-lon1) * Math.PI/180;

  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  return R * c; // in metres
};

const StudentAttendance = () => {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [student, setStudent] = useState(null);
  const navigate = useNavigate();
  
  const [qrGenerated, setQrGenerated] = useState(false);
  const [qrData, setQrData] = useState('');

  useEffect(() => {
    // Check auth on mount
    const token = localStorage.getItem('studentToken');
    const storedStudent = localStorage.getItem('studentData');
    
    if (!token || !storedStudent) {
      navigate('/');
      return;
    }
    
    setStudent(JSON.parse(storedStudent));
  }, [navigate]);

  const checkActiveSession = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/session/public-active');
      if (res.ok) {
        const data = await res.json();
        setSession(data);
        setError('');
        
        // Auto-update QR if session changed
        if (qrGenerated && qrData && data.sessionId !== JSON.parse(qrData).sessionId) {
           handleGenerateQR(); 
        }
      } else {
        setSession(null);
        setError('Faculty has not started the attendance session.');
      }
    } catch (err) {
      setError('Cannot connect to attendance server.');
    } finally {
      setLoading(false);
    }
  };

  // Poll for sessions
  useEffect(() => {
    checkActiveSession();
    const interval = setInterval(checkActiveSession, 10000);
    return () => clearInterval(interval);
  }, [qrGenerated, qrData]);

  const handleLogout = () => {
    localStorage.removeItem('studentToken');
    localStorage.removeItem('studentData');
    navigate('/');
  };

  const handleGenerateQR = (e) => {
    if (e) e.preventDefault();
    if (!session || !student) return;

    // Use token/localStorage data instead of raw form inputs mapped in App.jsx previously.
    // The backend login gives id, name, and rollNumber for the student.
    const payload = {
      id: student.id,
      name: student.name,
      rollNumber: student.rollNumber,
      sessionId: session.sessionId
    };

    if (!session.location || !session.location.latitude) {
      setQrData(JSON.stringify(payload));
      setQrGenerated(true);
      return;
    }

    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser. Cannot verify attendance location.");
      return;
    }

    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLoading(false);
        const { latitude, longitude } = position.coords;
        const dist = calculateDistance(
          latitude, longitude,
          session.location.latitude, session.location.longitude
        );

        if (dist > 50) {
          alert(`You appear to be too far from the classroom! (Distance: ${Math.round(dist)}m)`);
          return;
        }

        setQrData(JSON.stringify(payload));
        setQrGenerated(true);
      },
      (error) => {
        setLoading(false);
        console.error("Geolocation error:", error);
        alert("Could not determine your location. Please grant location permissions.");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  if (!student) return null; // Wait for auth redirect

  if (loading) {
    return <div className="student-card"><p>Checking active class sessions...</p></div>;
  }

  if (error || !session) {
    return (
      <div className="student-card relative">
        <button onClick={handleLogout} className="absolute top-4 right-4 text-sm text-gray-500 hover:text-gray-800">Logout</button>
        <h2 className="title">Smart Attendance</h2>
        <div className="error-msg">
          {error || "Attendance session not started. Wait for faculty."}
        </div>
      </div>
    );
  }

  return (
    <div className="student-card relative">
      <button onClick={handleLogout} className="absolute top-4 right-4 text-sm text-gray-500 hover:text-gray-800">Logout</button>
      <h1 className="title">Student Attendance</h1>
      <p className="subtitle mb-2">
        Welcome, {student.name} ({student.rollNumber})
      </p>
      
      <div className="bg-indigo-50 border border-indigo-100 rounded p-3 mb-6">
        <p className="font-semibold text-indigo-900">Active Class:</p>
        <p className="text-indigo-700">{session.subject} {session.class ? `(${session.class})` : ''}</p>
      </div>

      {!qrGenerated ? (
        <div className="text-center">
          <p className="text-gray-600 mb-6">Click below to verify your location and generate your attendance QR code for scanning.</p>
          <button onClick={handleGenerateQR} className="btn w-full">Generate QR Code</button>
        </div>
      ) : (
        <div className="qr-container">
          <div className="qr-code">
            <QRCode value={qrData} size={250} level="M" />
          </div>
          <p className="subtitle" style={{marginBottom: 0}}>
            Show this QR code to the scanner at the desk.
          </p>
        </div>
      )}
    </div>
  );
};

export default StudentAttendance;
