import React, { useState, useEffect, useRef } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import './index.css';

function App() {
  const [totalScanned, setTotalScanned] = useState(0);
  const [status, setStatus] = useState('default');
  const [message, setMessage] = useState('Waiting for scan...');
  const [studentName, setStudentName] = useState('System ready');
  const [recentScans, setRecentScans] = useState([]);
  const [activeSession, setActiveSession] = useState(null);
  
  const lastScannedData = useRef(null);
  const lastScannedTime = useRef(0);
  const audioCtx = useRef(null);
  const scannerInitialized = useRef(false);

  // Poll for active session
  useEffect(() => {
    const fetchSession = async () => {
      try {
        const res = await fetch('http://localhost:5000/api/session/public-active');
        if (res.ok) {
          const data = await res.json();
          setActiveSession(data);
        } else {
          setActiveSession(null);
        }
      } catch (err) {
        console.error("Failed to query active session in scanner:", err);
      }
    };
    fetchSession();
    const interval = setInterval(fetchSession, 8000);
    return () => clearInterval(interval);
  }, []);

  // Initialize html5-qrcode
  useEffect(() => {
    if (scannerInitialized.current) return;
    scannerInitialized.current = true;

    const html5QrcodeScanner = new Html5QrcodeScanner(
      "reader",
      { fps: 15, qrbox: { width: 280, height: 280 }, rememberLastUsedCamera: true },
      /* verbose= */ false
    );
      
    html5QrcodeScanner.render(onScanSuccess, onScanFailure);

    return () => {
        html5QrcodeScanner.clear().catch(error => {
            console.error("Failed to clear scanner: ", error);
        });
        scannerInitialized.current = false;
    };
  }, []);

  const initAudio = () => {
      if (!audioCtx.current) {
          audioCtx.current = new (window.AudioContext || window.webkitAudioContext)();
      }
  };

  const playBeep = () => {
      initAudio();
      if (audioCtx.current.state === 'suspended') {
          audioCtx.current.resume();
      }
      
      const oscillator = audioCtx.current.createOscillator();
      const gainNode = audioCtx.current.createGain();
      
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(880, audioCtx.current.currentTime); 
      
      gainNode.gain.setValueAtTime(0.3, audioCtx.current.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.current.currentTime + 0.15);
      
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.current.destination);
      
      oscillator.start();
      oscillator.stop(audioCtx.current.currentTime + 0.15);
  };

  const resetUI = () => {
      setStatus('default');
      setMessage('Waiting for scan...');
      setStudentName('System ready');
  };

  const onScanFailure = (error) => {
      // Ignore background scan frame failures
  };

  const onScanSuccess = async (qrData) => {
      console.log("QR scanned:", qrData);
      
      const currentTime = new Date().getTime();
      if (qrData === lastScannedData.current && (currentTime - lastScannedTime.current) < 3000) {
          return;
      }
      
      let parsedData;
      try {
          parsedData = JSON.parse(qrData);
          if (!parsedData.name || !parsedData.sessionId) {
              throw new Error("Missing fields");
          }
      } catch (e) {
          setStatus('error');
          setMessage('Invalid QR Code');
          setStudentName('Not a valid attendance ticket');
          
          lastScannedData.current = qrData;
          lastScannedTime.current = currentTime - 2000;
          setTimeout(resetUI, 3000);
          return;
      }

      playBeep();
      lastScannedData.current = qrData;
      lastScannedTime.current = currentTime;
      
      setStatus('scanning');
      setMessage('Verifying Attendance...');
      setStudentName('Please wait...');
      
      try {
          const response = await fetch('http://localhost:5000/api/attendance/scan', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(parsedData)
          });
          
          let data;
          try {
              data = await response.json();
          } catch (jsonErr) {
              throw new Error("Invalid response");
          }
          
          if (data.status === 'success') {
              setStatus('success');
              setMessage(data.message || 'Attendance Logged');
              setStudentName(data.studentName || parsedData.name);
              setTotalScanned(prev => prev + 1);

              // Record recent scans log locally
              const logItem = {
                name: data.studentName || parsedData.name,
                rollNumber: parsedData.rollNumber || 'CS101',
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
                status: 'Success'
              };
              setRecentScans(prev => [logItem, ...prev].slice(0, 5));
          } else {
              setStatus('error');
              setMessage(data.message || 'Verification Failed');
              setStudentName('QR session mismatch or distance boundary issue');
          }
      } catch (error) {
          setStatus('error');
          setMessage('Server Connection Error');
          setStudentName('Unable to resolve host on port 5000');
      }
      
      setTimeout(() => {
          if (new Date().getTime() - lastScannedTime.current >= 2900) {
              resetUI();
          }
      }, 4000);
  };

  const getInitials = (name) => {
    if (!name) return 'ST';
    const parts = name.split(' ');
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <div className="app-container">
      {/* Top Header */}
      <header>
        <div>
          <h1>Scanner Terminal</h1>
          <p className="subtitle">Classroom verification node active</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-blue-600"></span>
          </span>
          <span style={{ fontSize: '0.8125rem', fontWeight: 800, color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Live Feed
          </span>
        </div>
      </header>

      {/* Main Grid Wrapper */}
      <div className="scanner-dashboard-grid">
        
        {/* ================= LEFT COLUMN ================= */}
        <div className="scanner-left-panel">
          
          {/* Card 1: Camera Preview */}
          <div className="scanner-panel-card" style={{ padding: '0.75rem' }}>
            <div className="camera-wrapper">
              <div className="laser-scanner-line"></div>
              <div id="reader"></div>
            </div>
          </div>

          {/* Card 2: Scanner Status Card */}
          <div className={`scanner-panel-card scanner-status-card ${status}`}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              {status === 'success' ? (
                <div style={{ padding: '0.35rem', backgroundColor: 'rgba(34, 197, 94, 0.1)', borderRadius: '50%', color: 'var(--color-success)', display: 'flex' }}>
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                </div>
              ) : status === 'error' ? (
                <div style={{ padding: '0.35rem', backgroundColor: 'rgba(239, 68, 68, 0.1)', borderRadius: '50%', color: 'var(--color-danger)', display: 'flex' }}>
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>
                </div>
              ) : status === 'scanning' ? (
                <div style={{ padding: '0.35rem', backgroundColor: 'rgba(37, 99, 235, 0.1)', borderRadius: '50%', color: 'var(--color-primary)', display: 'flex' }}>
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="animate-spin"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
                </div>
              ) : (
                <div style={{ padding: '0.35rem', backgroundColor: 'rgba(107, 114, 128, 0.1)', borderRadius: '50%', color: 'var(--color-text-secondary)', display: 'flex' }}>
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                </div>
              )}
              <h3 style={{ fontSize: '0.95rem', fontWeight: 800, margin: 0 }}>
                {status === 'success' ? 'Verification Success' : status === 'error' ? 'Scan Fault' : status === 'scanning' ? 'Verifying Ticket...' : 'Ready for Scans'}
              </h3>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', marginTop: '0.25rem' }}>
              <p style={{ fontSize: '0.9rem', color: 'var(--color-text)', fontWeight: 700, margin: 0 }}>{message}</p>
              <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)', fontWeight: 500, margin: 0 }}>{studentName}</p>
            </div>
          </div>

        </div>

        {/* ================= RIGHT COLUMN ================= */}
        <div className="scanner-right-panel">
          
          {/* Card 3: Today's Counter */}
          <div className="scanner-panel-card" style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '1.25rem' }}>
            <div style={{ width: '48px', height: '48px', backgroundColor: 'rgba(37, 99, 235, 0.08)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-primary)' }}>
              <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--color-text)', lineHeight: 1 }}>{totalScanned}</span>
              <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)', fontWeight: 600, marginTop: '2px' }}>
                Students Logged in Current Window
              </span>
            </div>
          </div>

          {/* Card 4: Session Information Card */}
          <div className="scanner-panel-card" style={{ borderLeft: '4px solid var(--color-primary)' }}>
            <h3 style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', margin: 0 }}>
              Active Session Details
            </h3>
            {activeSession ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.25rem', fontSize: '0.875rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--color-text-secondary)', fontWeight: 500 }}>Subject:</span>
                  <span style={{ fontWeight: 700 }}>{activeSession.subject}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--color-text-secondary)', fontWeight: 500 }}>Section:</span>
                  <span style={{ fontWeight: 700 }}>{activeSession.class || 'No Section'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--color-text-secondary)', fontWeight: 500 }}>Slot Period:</span>
                  <span style={{ fontWeight: 700 }}>Period {activeSession.period || '1'}</span>
                </div>
              </div>
            ) : (
              <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)', fontWeight: 500, margin: '0.25rem 0 0' }}>
                No live tracking sessions active. Wait for instructor.
              </p>
            )}
          </div>

          {/* Card 5: Recent Scans Log */}
          <div className="scanner-panel-card" style={{ flex: 1, minHeight: '220px' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--color-text)', margin: 0 }}>Recent Activity</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.25rem' }}>
              {recentScans.length > 0 ? (
                recentScans.map((scan, idx) => (
                  <div key={idx} className="scan-log-row">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div className="scan-log-initials">{getInitials(scan.name)}</div>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontWeight: 700 }}>{scan.name}</span>
                        <span style={{ fontSize: '0.7rem', color: 'var(--color-text-secondary)' }}>{scan.rollNumber}</span>
                      </div>
                    </div>
                    <span style={{ color: 'var(--color-text-secondary)', fontSize: '0.75rem', fontWeight: 500 }}>{scan.time}</span>
                  </div>
                ))
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, minHeight: '120px', gap: '0.5rem' }}>
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-secondary)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                  <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)', fontWeight: 500 }}>Awaiting successful scans...</span>
                </div>
              )}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}

export default App;
