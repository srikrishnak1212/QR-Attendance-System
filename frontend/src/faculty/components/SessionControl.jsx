import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, Square, Pause, ExternalLink, MapPin, CheckCircle, XCircle, Users, Clock, User } from 'lucide-react';
import { api } from '../../api';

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

const SessionControl = () => {
  const navigate = useNavigate();
  const [sessionState, setSessionState] = useState('idle'); // idle, active
  const [formData, setFormData] = useState({
    subject: 'Database Systems',
    department: 'Computer Science',
    section: 'Section A',
    period: '1'
  });

  const [sessionDetails, setSessionDetails] = useState(null);
  const [studentCount, setStudentCount] = useState(0);
  const [serverConnected, setServerConnected] = useState(true);
  const [gpsStatus, setGpsStatus] = useState('checking');
  const [coords, setCoords] = useState(null);
  const [facultyName, setFacultyName] = useState('Faculty Instructor');
  const [toast, setToast] = useState(null);
  const [gpsErrorMsg, setGpsErrorMsg] = useState('');

  // Verify connection to backend
  useEffect(() => {
    const checkConnection = async () => {
      try {
        const response = await api.health();
        if (response.ok) {
          setServerConnected(true);
        } else {
          setServerConnected(false);
        }
      } catch (err) {
        setServerConnected(false);
      }
    };
    checkConnection();
    const interval = setInterval(checkConnection, 10000);
    return () => clearInterval(interval);
  }, []);

  const getGeoLocation = (isRetry = false) => {
    if (!('geolocation' in navigator)) {
      setGpsStatus('unsupported');
      setGpsErrorMsg('Geolocation is not supported by your browser.');
      return;
    }

    setGpsStatus('checking');

    const options = isRetry ? {
      enableHighAccuracy: false,
      timeout: 30000,
      maximumAge: 60000
    } : {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0
    };

    console.log(`[GPS] Querying coordinates (isRetry: ${isRetry}) options:`, options);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        console.log("[GPS] Coordinates retrieved successfully:", position.coords);
        setGpsStatus('active');
        setGpsErrorMsg('');
        setCoords({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        });
      },
      (error) => {
        console.error(`[GPS] Error details - Code: ${error.code}, Message: ${error.message}`);
        
        // Automatic timeout retry once
        if (error.code === error.TIMEOUT && !isRetry) {
          console.warn("[GPS] Location query timed out. Retrying automatically with lower accuracy options...");
          getGeoLocation(true);
          return;
        }

        let userMsg = 'An unknown location error occurred.';
        if (error.code === error.PERMISSION_DENIED) {
          setGpsStatus('denied');
          userMsg = 'Permission Denied. Please enable location services in your browser settings.';
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          setGpsStatus('unavailable');
          userMsg = 'Position Unavailable. Device location could not be determined.';
        } else if (error.code === error.TIMEOUT) {
          setGpsStatus('timeout');
          userMsg = 'Location Timeout. Position retrieval timed out.';
        } else {
          setGpsStatus('failed');
        }
        setGpsErrorMsg(userMsg);
      },
      options
    );
  };

  // Check GPS capabilities
  useEffect(() => {
    getGeoLocation(false);

    // Retrieve faculty name
    const storedName = localStorage.getItem('facultyName');
    if (storedName) {
      setFacultyName(storedName);
    }
  }, []);

  // Fetch active session and poll student counts
  useEffect(() => {
    const fetchActiveSession = async () => {
      try {
        const response = await api.getActiveSession();
        if (response.ok) {
          const payload = await response.json();
          if (payload.active && payload.session) {
            const data = payload.session;
            setSessionState('active');
            
            // Parse class field
            let dept = 'Computer Science';
            let sec = 'Section A';
            if (data.class && data.class.includes(' - ')) {
              const parts = data.class.split(' - ');
              dept = parts[0];
              sec = parts[1];
            } else if (data.class) {
              dept = data.class;
            }

            setSessionDetails({
              id: data._id,
              startTime: new Date(data.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              class: data.class || '',
              department: dept,
              section: sec,
              subject: data.subject || '',
              period: data.period || '',
              location: data.location || null
            });
          } else {
            setSessionState('idle');
            setSessionDetails(null);
          }
        }
      } catch (err) {
        console.error("Failed to check active session:", err);
      }
    };
    fetchActiveSession();
  }, []);

  // Poll student count when session is active
  useEffect(() => {
    if (sessionState !== 'active' || !sessionDetails?.id) return;

    const getCount = async () => {
      try {
        const response = await api.getSessionAttendance(sessionDetails.id);
        if (response.ok) {
          const data = await response.json();
          setStudentCount(data.length);
        }
      } catch (err) {
        console.error(err);
      }
    };

    getCount();
    const interval = setInterval(getCount, 3000);
    return () => clearInterval(interval);
  }, [sessionState, sessionDetails]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleStart = async (e) => {
    e.preventDefault();
    
    // Join department and section into class
    const className = `${formData.department} - ${formData.section}`;

    try {
      if (gpsStatus === 'active' && coords) {
        const response = await api.startSession(
          formData.subject, 
          className, 
          formData.period, 
          coords.latitude, 
          coords.longitude
        );
        const data = await response.json();
        if (response.ok) {
          setSessionState('active');
          setSessionDetails({
            id: data.sessionId,
            startTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            location: coords,
            department: formData.department,
            section: formData.section,
            subject: formData.subject,
            period: formData.period
          });
        } else {
          setToast({ message: data.msg || 'Error starting session', type: 'error' });
        }
      } else {
        // Fallback start without location
        const response = await api.startSession(formData.subject, className, formData.period);
        const data = await response.json();
        if (response.ok) {
          setSessionState('active');
          setSessionDetails({
            id: data.sessionId,
            startTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            location: null,
            department: formData.department,
            section: formData.section,
            subject: formData.subject,
            period: formData.period
          });
        } else {
          setToast({ message: data.msg || 'Error starting session', type: 'error' });
        }
      }
    } catch(err) {
      console.error(err);
      setToast({ message: 'An unexpected error occurred starting the session.', type: 'error' });
    }
  };

  const handleEnd = async () => {
    try {
      const response = await api.endSession(sessionDetails.id);
      if (response.ok) {
        setSessionState('idle');
        setSessionDetails(null);
        setStudentCount(0);
        setToast({ message: 'Attendance Tracking Session Closed', type: 'success' });
      } else {
        setToast({ message: 'Error ending session', type: 'error' });
      }
    } catch(err) {
      console.error(err);
    }
  };

  const scrollToAttendance = () => {
    document.querySelector('.data-table')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div style={{ width: '100%' }}>
      {sessionState === 'idle' ? (
        /* ==================== IDLE STATE: START SESSION ==================== */
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
          
          {/* Card 1: Start Session Fields */}
          <div className="card" style={{ padding: '2rem' }}>
            <h3 className="section-title" style={{ marginBottom: '1.5rem', fontSize: '1.15rem' }}>Start Attendance Session</h3>
            <form onSubmit={handleStart} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label" htmlFor="subject-select">Subject</label>
                <select id="subject-select" name="subject" value={formData.subject} onChange={handleChange} className="form-input" style={{ appearance: 'auto', height: '42px', fontWeight: 600 }}>
                  <option value="Database Systems">Database Systems</option>
                  <option value="Software Engineering">Software Engineering</option>
                  <option value="Computer Networks">Computer Networks</option>
                  <option value="Machine Learning">Machine Learning</option>
                  <option value="Web Technologies">Web Technologies</option>
                </select>
              </div>

              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label" htmlFor="department-select">Department</label>
                <select id="department-select" name="department" value={formData.department} onChange={handleChange} className="form-input" style={{ appearance: 'auto', height: '42px', fontWeight: 600 }}>
                  <option value="Computer Science">Computer Science</option>
                  <option value="Information Technology">Information Technology</option>
                  <option value="Electronics & Communication">Electronics & Communication</option>
                  <option value="Electrical Engineering">Electrical Engineering</option>
                </select>
              </div>

              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label" htmlFor="section-select">Section</label>
                <select id="section-select" name="section" value={formData.section} onChange={handleChange} className="form-input" style={{ appearance: 'auto', height: '42px', fontWeight: 600 }}>
                  <option value="Section A">Section A</option>
                  <option value="Section B">Section B</option>
                  <option value="Section C">Section C</option>
                </select>
              </div>

              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label" htmlFor="period-select">Period</label>
                <select id="period-select" name="period" value={formData.period} onChange={handleChange} className="form-input" style={{ appearance: 'auto', height: '42px', fontWeight: 600 }}>
                  <option value="1">Period 1</option>
                  <option value="2">Period 2</option>
                  <option value="3">Period 3</option>
                  <option value="4">Period 4</option>
                  <option value="5">Period 5</option>
                  <option value="6">Period 6</option>
                </select>
              </div>
            </form>
          </div>

          {/* Card 2: Status & Location Controls */}
          <div className="card" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '2rem' }}>
            <div>
              <h3 className="section-title" style={{ marginBottom: '1.5rem', fontSize: '1.15rem' }}>Location & Diagnostics</h3>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {/* Geolocation Card status */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem', backgroundColor: 'var(--color-background-secondary)', borderRadius: '12px', border: '1px solid var(--color-border)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <MapPin size={20} style={{ color: gpsStatus === 'active' ? 'var(--color-success)' : 'var(--color-warning)' }} />
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontSize: '0.875rem', fontWeight: 700 }}>GPS Capabilities</span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', fontWeight: 500 }}>
                        {gpsStatus === 'active' ? 'High Accuracy Active' : 
                         gpsStatus === 'denied' ? 'Permission Denied' : 
                         gpsStatus === 'unavailable' ? 'Position Unavailable' : 
                         gpsStatus === 'timeout' ? 'Location Request Timeout' : 
                         gpsStatus === 'unsupported' ? 'GPS Not Supported' : 
                         'Checking GPS Status...'}
                      </span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    {gpsStatus !== 'active' && gpsStatus !== 'checking' && (
                      <button 
                        type="button" 
                        onClick={() => getGeoLocation(false)} 
                        className="btn" 
                        style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', height: '28px', backgroundColor: 'var(--color-card)', border: '1px solid var(--color-border)', color: 'var(--color-primary)', fontWeight: 700 }}
                        aria-label="Retry retrieving geolocation coordinates"
                      >
                        Retry
                      </button>
                    )}
                    {gpsStatus === 'active' ? (
                      <CheckCircle size={18} style={{ color: 'var(--color-success)' }} />
                    ) : (
                      <XCircle size={18} style={{ color: 'var(--color-warning)' }} />
                    )}
                  </div>
                </div>

                {/* GPS Fallback Warning Banner */}
                {gpsStatus !== 'active' && gpsStatus !== 'checking' && (
                  <div style={{ padding: '0.75rem', backgroundColor: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.2)', borderRadius: '8px', fontSize: '0.75rem', color: 'var(--color-warning)', fontWeight: 600 }}>
                    {gpsErrorMsg || 'Location verification is inactive. Session will run in fallback (no-GPS) mode.'}
                  </div>
                )}

                {/* Server connectivity indicator */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem', backgroundColor: 'var(--color-background-secondary)', borderRadius: '12px', border: '1px solid var(--color-border)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <ExternalLink size={20} style={{ color: serverConnected ? 'var(--color-success)' : 'var(--color-danger)' }} />
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontSize: '0.875rem', fontWeight: 700 }}>Server Connection</span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', fontWeight: 500 }}>
                        {serverConnected ? 'Connected to Endpoint' : 'Offline / Latency Error'}
                      </span>
                    </div>
                  </div>
                  {serverConnected ? (
                    <span style={{ display: 'inline-block', width: '8px', height: '8px', backgroundColor: 'var(--color-success)', borderRadius: '50%', boxShadow: '0 0 10px rgba(34, 197, 94, 0.4)' }}></span>
                  ) : (
                    <span style={{ display: 'inline-block', width: '8px', height: '8px', backgroundColor: 'var(--color-danger)', borderRadius: '50%', boxShadow: '0 0 10px rgba(239, 68, 68, 0.4)' }}></span>
                  )}
                </div>
              </div>
            </div>

            {/* Launch trigger button */}
            <button 
              type="submit" 
              onClick={handleStart}
              className="btn btn-primary" 
              disabled={!serverConnected}
              style={{ width: '100%', height: '48px', fontWeight: 700 }}
            >
              <Play size={18} style={{ marginRight: '6px' }} />
              Start Attendance Session
            </button>
          </div>
        </div>
      ) : (
        /* ==================== ACTIVE STATE: SESSION LIVE VIEW ==================== */
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
          
          {/* Card 1: Active Session Detail Panel */}
          <div className="card" style={{ padding: '2rem', borderLeft: '5px solid var(--color-success)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500"></span>
                </span>
                <span style={{ fontSize: '0.8125rem', fontWeight: 800, color: 'var(--color-success)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Live Tracking Session
                </span>
              </div>
              <span className="status-badge status-present">
                Active
              </span>
            </div>

            <h3 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--color-text)', marginBottom: '0.5rem', letterSpacing: '-0.03em' }}>
              {sessionDetails?.subject}
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.875rem' }}>
                <Users size={16} style={{ color: 'var(--color-text-secondary)' }} />
                <span style={{ color: 'var(--color-text-secondary)', fontWeight: 500 }}>Class & Dept:</span>
                <span style={{ fontWeight: 700 }}>{sessionDetails?.department} ({sessionDetails?.section})</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.875rem' }}>
                <User size={16} style={{ color: 'var(--color-text-secondary)' }} />
                <span style={{ color: 'var(--color-text-secondary)', fontWeight: 500 }}>Faculty Host:</span>
                <span style={{ fontWeight: 700 }}>{facultyName}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.875rem' }}>
                <Clock size={16} style={{ color: 'var(--color-text-secondary)' }} />
                <span style={{ color: 'var(--color-text-secondary)', fontWeight: 500 }}>Start Time:</span>
                <span style={{ fontWeight: 700 }}>{sessionDetails?.startTime} (Period {sessionDetails?.period})</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.875rem' }}>
                <MapPin size={16} style={{ color: 'var(--color-text-secondary)' }} />
                <span style={{ color: 'var(--color-text-secondary)', fontWeight: 500 }}>Location Coordinates:</span>
                <span style={{ fontWeight: 700, fontFamily: 'monospace' }}>
                  {sessionDetails?.location ? (
                    `${sessionDetails.location.latitude.toFixed(6)}, ${sessionDetails.location.longitude.toFixed(6)}`
                  ) : (
                    'Location Verification Disabled'
                  )}
                </span>
              </div>
            </div>
          </div>

          {/* Card 2: Student counter & Action shortcuts */}
          <div className="card" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1.5rem' }}>
            {/* Live student count circle badge */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', padding: '1rem', backgroundColor: 'var(--color-background-secondary)', borderRadius: '16px', border: '1px solid var(--color-border)' }}>
              <div style={{ width: '64px', height: '64px', backgroundColor: 'rgba(37, 99, 235, 0.08)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-primary)' }}>
                <Users size={28} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--color-text)', lineHeight: 1 }}>{studentCount}</span>
                <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)', fontWeight: 600, marginTop: '4px' }}>
                  Students Scanned / Checked-in
                </span>
              </div>
            </div>

            {/* Quick action buttons */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <button 
                onClick={scrollToAttendance}
                className="btn"
                style={{ width: '100%', height: '44px', border: '1px solid var(--color-border)', backgroundColor: 'var(--color-card)', color: 'var(--color-primary)', fontWeight: 700 }}
              >
                View Attendance Feed
              </button>
              <button 
                onClick={handleEnd}
                className="btn btn-danger"
                style={{ width: '100%', height: '44px', fontWeight: 700 }}
              >
                <Square size={16} style={{ marginRight: '6px' }} />
                End Attendance Tracking
              </button>
            </div>
          </div>

        </div>
      )}
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
};

export default SessionControl;
