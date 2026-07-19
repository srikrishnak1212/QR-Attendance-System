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

const Toast = ({ message, type = 'info', onClose }) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 4000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div style={{
      position: 'fixed',
      bottom: '24px',
      right: '24px',
      backgroundColor: type === 'error' ? 'var(--color-danger)' : type === 'success' ? 'var(--color-success)' : 'var(--color-primary)',
      color: '#ffffff',
      padding: '0.875rem 1.25rem',
      borderRadius: '12px',
      boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1)',
      display: 'flex',
      alignItems: 'center',
      gap: '0.5rem',
      zIndex: 1000,
      fontSize: '0.875rem',
      fontWeight: 600,
      animation: 'slideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards'
    }}>
      {type === 'error' ? (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>
      ) : (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
      )}
      <span>{message}</span>
    </div>
  );
};

const StudentAttendance = () => {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [student, setStudent] = useState(null);
  const navigate = useNavigate();
  
  const [qrGenerated, setQrGenerated] = useState(false);
  const [qrData, setQrData] = useState('');
  const [toast, setToast] = useState(null);

  // Redesign Metrics States
  const [distance, setDistance] = useState(null);
  const [currentCoords, setCurrentCoords] = useState(null);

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

    const payload = {
      id: student.id,
      name: student.name,
      rollNumber: student.rollNumber,
      sessionId: session.sessionId
    };

    if (!session.location || !session.location.latitude) {
      setQrData(JSON.stringify(payload));
      setQrGenerated(true);
      setDistance(null);
      setCurrentCoords(null);
      return;
    }

    if (!navigator.geolocation) {
      setToast({ message: "Geolocation is not supported by your browser. Cannot verify attendance location.", type: "error" });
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
          setToast({ message: `You appear to be too far from the classroom! (Distance: ${Math.round(dist)}m)`, type: "error" });
          return;
        }

        setDistance(dist);
        setCurrentCoords({ latitude, longitude });
        setQrData(JSON.stringify(payload));
        setQrGenerated(true);
      },
      (error) => {
        setLoading(false);
        console.error("Geolocation error:", error);
        setToast({ message: "Could not determine your location. Please grant location permissions.", type: "error" });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const getInitials = (name) => {
    if (!name) return 'ST';
    const parts = name.split(' ');
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  if (!student) return null; // Wait for auth redirect

  if (loading) {
    return (
      <div className="student-card" style={{ maxWidth: '480px', padding: '2.5rem', textAlign: 'center' }}>
        <svg xmlns="http://www.w3.org/2000/svg" width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="var(--color-primary)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="animate-spin" style={{margin: '0 auto 1.5rem'}}><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
        <h3 style={{ fontWeight: 700, color: 'var(--color-text)', fontSize: '1rem' }}>Synchronizing Portal</h3>
        <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)', marginTop: '4px' }}>Verifying active classes and location bounds...</p>
      </div>
    );
  }

  if (error || !session) {
    return (
      <div className="student-dashboard-container">
        {/* Welcome Header */}
        <div className="student-dashboard-header">
          <div>
            <h1 className="student-welcome-title">Student Portal</h1>
            <p className="student-welcome-subtitle">Smart • Secure • Location Verified Attendance</p>
          </div>
          <button onClick={handleLogout} className="btn" style={{ width: 'auto', marginTop: 0, padding: '0.5rem 1rem', border: '1px solid var(--color-border)', backgroundColor: 'var(--color-card)', color: 'var(--color-text-secondary)', display: 'flex', alignItems: 'center', gap: '0.5rem', height: '38px', borderRadius: '12px' }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>
            Logout
          </button>
        </div>

        {/* Empty Session View */}
        <div className="student-dashboard-card" style={{ padding: '3rem 2rem', alignItems: 'center', textAlign: 'center', gap: '1.25rem' }}>
          <div style={{ padding: '1rem', backgroundColor: 'rgba(239, 68, 68, 0.06)', borderRadius: '50%', color: 'var(--color-danger)' }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" x2="12" y1="9" y2="13"/><line x1="12" x2="12.01" y1="17" y2="17"/></svg>
          </div>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--color-text)', margin: 0 }}>No Active Sessions</h2>
            <p style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', fontWeight: 500, marginTop: '6px', maxWidth: '380px' }}>
              Your instructor hasn't started the attendance tracking window yet. Please wait for the class check-in session to go live.
            </p>
          </div>
          <button onClick={checkActiveSession} className="btn" style={{ width: 'auto', marginTop: 0, padding: '0.625rem 1.5rem' }}>
            Check for Session
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="student-dashboard-container">
      
      {/* Welcome Header */}
      <div className="student-dashboard-header">
        <div>
          <h1 className="student-welcome-title">Student Portal</h1>
          <p className="student-welcome-subtitle">Welcome back, {student.name}</p>
        </div>
        <button onClick={handleLogout} className="btn" style={{ width: 'auto', marginTop: 0, padding: '0.5rem 1rem', border: '1px solid var(--color-border)', backgroundColor: 'var(--color-card)', color: 'var(--color-text-secondary)', display: 'flex', alignItems: 'center', gap: '0.5rem', height: '38px', borderRadius: '12px' }}>
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>
          Logout
        </button>
      </div>

      {/* Main Grid Layout */}
      <div className="student-grid">
        
        {/* ================= LEFT COLUMN ================= */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          {/* Card 1: Student Information */}
          <div className="student-dashboard-card">
            <div className="student-profile-header">
              <div className="student-avatar">
                {getInitials(student.name)}
              </div>
              <div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--color-text)', margin: 0 }}>{student.name}</h3>
                <span className="student-status-badge student-status-active" style={{ display: 'inline-block', marginTop: '4px' }}>Active Enrollment</span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', marginTop: '0.5rem' }}>
              <div className="student-info-row">
                <span className="student-info-label">Roll Number</span>
                <span className="student-info-value">{student.rollNumber}</span>
              </div>
              <div className="student-info-row">
                <span className="student-info-label">Department</span>
                <span className="student-info-value">{student.department || 'CS'}</span>
              </div>
              <div className="student-info-row">
                <span className="student-info-label">Current Term</span>
                <span className="student-info-value">Semester {student.semester || '1'}</span>
              </div>
            </div>
          </div>

          {/* Card 2: Current Session */}
          <div className="student-dashboard-card" style={{ borderLeft: '4px solid var(--color-primary)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Class In Session
              </span>
              <span className="status-badge status-present" style={{ padding: '2px 8px', borderRadius: '4px', fontSize: '0.7rem' }}>
                Tracking
              </span>
            </div>

            <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--color-text)', margin: '0.25rem 0 0.5rem', letterSpacing: '-0.025em' }}>
              {session.subject}
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.875rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--color-text-secondary)' }}>Section / Year:</span>
                <span style={{ fontWeight: 700 }}>{session.class || 'No Section'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--color-text-secondary)' }}>Period / Slot:</span>
                <span style={{ fontWeight: 700 }}>Slot {session.period || '1'}</span>
              </div>
            </div>
          </div>

          {/* Card 3: Location Verification Card */}
          <div className="student-dashboard-card">
            <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--color-text)', margin: 0 }}>Location Bounds Check</h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem', backgroundColor: 'var(--color-background-secondary)', borderRadius: '12px', border: '1px solid var(--color-border)' }}>
                <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)', fontWeight: 600 }}>Distance to Desk</span>
                <span style={{ fontSize: '0.875rem', fontWeight: 700, color: distance !== null && distance <= 50 ? 'var(--color-success)' : 'var(--color-text)' }}>
                  {distance !== null ? `${Math.round(distance)} meters` : 'Pending Check-in'}
                </span>
              </div>

              {currentCoords && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', padding: '0.75rem', backgroundColor: 'var(--color-background-secondary)', borderRadius: '12px', border: '1px solid var(--color-border)', fontSize: '0.75rem', fontFamily: 'monospace' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--color-text-secondary)' }}>Lat:</span>
                    <span>{currentCoords.latitude.toFixed(6)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--color-text-secondary)' }}>Long:</span>
                    <span>{currentCoords.longitude.toFixed(6)}</span>
                  </div>
                </div>
              )}
            </div>
          </div>

        </div>

        {/* ================= RIGHT COLUMN ================= */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          {/* Card 4: QR Code Verification Card */}
          <div className="student-dashboard-card" style={{ alignItems: 'center', textAlign: 'center' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--color-text)', margin: 0, width: '100%', textAlign: 'left' }}>
              Attendance Pass
            </h3>

            {!qrGenerated ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', padding: '1rem 0' }}>
                <p style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', fontWeight: 500, margin: 0, maxWidth: '280px' }}>
                  Your geolocation must match the classroom coordinates to generate your personal scanning QR code.
                </p>
                <button onClick={handleGenerateQR} className="btn" style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                  Verify Location & Check-in
                </button>
              </div>
            ) : (
              <div className="qr-container" style={{ width: '100%', margin: 0, padding: '0.5rem 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.25rem' }}>
                <div className="qr-code" style={{ padding: '1.25rem', borderRadius: '16px', backgroundColor: '#ffffff', border: '1px solid var(--color-border)', boxShadow: '0 4px 12px rgba(0,0,0,0.02)' }}>
                  <QRCode value={qrData} size={180} level="M" />
                </div>
                <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)', fontWeight: 600, margin: 0, maxWidth: '260px', lineHeight: 1.5 }}>
                  Position this QR code in front of the scanner device camera.
                </p>
                <button onClick={handleGenerateQR} className="btn" style={{ width: 'auto', display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1.25rem', backgroundColor: 'var(--color-card)', border: '1px solid var(--color-border)', color: 'var(--color-primary)' }}>
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg>
                  Refresh Geolocation Pass
                </button>
              </div>
            )}
          </div>

          {/* Card 5: Recent Check-in Logs */}
          <div className="student-dashboard-card">
            <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--color-text)', margin: 0 }}>Attendance Log History</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem', backgroundColor: 'var(--color-background-secondary)', borderRadius: '12px', border: '1px solid var(--color-border)' }}>
                <div>
                  <h4 style={{ fontSize: '0.8125rem', fontWeight: 800, color: 'var(--color-text)', margin: 0 }}>{session.subject}</h4>
                  <span style={{ fontSize: '0.7rem', color: 'var(--color-text-secondary)', fontWeight: 500 }}>Period Slot {session.period || '1'}</span>
                </div>
                <span className="status-badge status-present" style={{ fontSize: '0.7rem', padding: '2px 8px', borderRadius: '4px' }}>
                  {qrGenerated ? 'Verified' : 'Absent'}
                </span>
              </div>
            </div>
          </div>

          {/* Card 6: Notifications Panel */}
          <div className="student-dashboard-card">
            <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--color-text)', margin: 0 }}>Portal Alerts</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.25rem' }}>
              <div className="student-notification-item">
                <span style={{ color: 'var(--color-primary)' }}>•</span>
                <span>Active attendance session found for {session.subject}.</span>
              </div>
              <div className="student-notification-item">
                <span style={{ color: 'var(--color-success)' }}>•</span>
                <span>Location boundary configured to 50 meters radius bounds.</span>
              </div>
            </div>
          </div>

        </div>

      </div>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
};

export default StudentAttendance;
