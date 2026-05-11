import React, { useState, useEffect, useRef } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';

function App() {
  const [totalScanned, setTotalScanned] = useState(0);
  const [status, setStatus] = useState('default');
  const [message, setMessage] = useState('Waiting for scan...');
  const [studentName, setStudentName] = useState('');
  
  const lastScannedData = useRef(null);
  const lastScannedTime = useRef(0);
  const audioCtx = useRef(null);
  
  // Create a ref to prevent double initialization in some environments
  const scannerInitialized = useRef(false);

  useEffect(() => {
    if (scannerInitialized.current) return;
    scannerInitialized.current = true;

    // Use Html5QrcodeScanner to automatically handle camera permissions and selection
    const html5QrcodeScanner = new Html5QrcodeScanner(
      "reader",
      { fps: 15, qrbox: { width: 300, height: 300 }, rememberLastUsedCamera: true },
      /* verbose= */ false
    );
      
    html5QrcodeScanner.render(onScanSuccess, onScanFailure);

    return () => {
        html5QrcodeScanner.clear().catch(error => {
            console.error("Failed to clear scanner: ", error);
        });
        scannerInitialized.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      setStudentName('');
  };

  const onScanFailure = (error) => {
      // Ignore background scanning errors naturally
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
              throw new Error("Missing required fields");
          }
      } catch (e) {
          console.error("Invalid QR code format:", e);
          setStatus('error');
          setMessage('Invalid QR Code Format');
          setStudentName('Not a valid attendance QR');
          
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
              throw new Error("Invalid backend response");
          }
          
          if (data.status === 'success') {
              setStatus('success');
              setMessage(data.message || 'Attendance Marked Successfully');
              setStudentName(data.studentName ? `Student: ${data.studentName}` : 'Verification Success');
              setTotalScanned(prev => prev + 1);
          } else {
              setStatus('error');
              setMessage(data.message || 'Verification Failed');
              setStudentName('Please check the QR Code');
          }
      } catch (error) {
          setStatus('error');
          setMessage('Server Error');
          setStudentName('Unable to connect to backend');
      }
      
      setTimeout(() => {
          if (new Date().getTime() - lastScannedTime.current >= 2900) {
              resetUI();
          }
      }, 4000);
  };

  return (
    <div className="scanner-container">
        <div className="header">
            <h2>Live Attendance Scanner</h2>
            <div className="scan-stats">
                Scanned today: <span id="counter">{totalScanned}</span>
            </div>
        </div>

        {/* The scanner component injects its dropdowns and layout here safely */}
        <div style={{ padding: '20px', backgroundColor: 'var(--card-bg)' }}>
            <div id="reader"></div>
        </div>

        <div id="status-box" className={`status-box ${status}`}>
            <h3 id="status-message">{message}</h3>
            <p id="student-name" className="student-name" style={{ minHeight: '1.5em' }}>{studentName}</p>
        </div>
    </div>
  );
}

export default App;
