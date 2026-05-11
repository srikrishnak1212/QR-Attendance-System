document.addEventListener("DOMContentLoaded", () => {
    // State metrics
    let totalScanned = 0;
    let lastScannedData = null;
    let lastScannedTime = 0;
    
    // UI Elements
    const statusBox = document.getElementById('status-box');
    const statusMessage = document.getElementById('status-message');
    const studentName = document.getElementById('student-name');
    const counterEl = document.getElementById('counter');
    
    // Initialize Web Audio API context on demand for browser compatibility
    let audioCtx = null;
    function initAudio() {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
    }

    // Play a beep sound using Oscillator
    function playBeep() {
        initAudio();
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
        
        // Create audio nodes
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        
        // Configure sound (A5 note, Sine wave)
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(880, audioCtx.currentTime); 
        
        // Define volume envelope (sharp attack, exponential decay)
        gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.15);
        
        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.15);
    }

    // Process the QR data, send to backend, update frontend
    async function processScan(qrData) {
        // Debounce block handles duplicate rapid scans
        const currentTime = new Date().getTime();
        if (qrData === lastScannedData && (currentTime - lastScannedTime) < 3000) {
            console.log("Ignored duplicate scan within 3 seconds.");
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
            statusBox.className = 'status-box error';
            statusMessage.textContent = 'Invalid QR Code Format';
            studentName.textContent = 'Not a valid attendance QR';
            
            // Allow rescanning soon
            lastScannedData = qrData;
            lastScannedTime = currentTime - 2000; // Let it scan again in 1s
            setTimeout(resetUI, 2000);
            return;
        }

        // Play scan beep
        playBeep();
        
        lastScannedData = qrData;
        lastScannedTime = currentTime;
        
        // Set UI to Scanning state
        statusBox.className = 'status-box scanning';
        statusMessage.textContent = 'Verifying Attendance...';
        studentName.textContent = 'Please wait';
        
        try {
            // Post structured JSON payload directly to backend API
            const response = await fetch('http://localhost:5000/api/attendance/scan', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(parsedData)
            });
            
            // Check if response is valid JSON, fallback handling otherwise
            let data;
            try {
                data = await response.json();
            } catch (jsonErr) {
                throw new Error("Invalid backend response");
            }
            
            // Expected backend response: { status: 'success' | 'error', message: string, studentName?: string }
            if (data.status === 'success') {
                statusBox.className = 'status-box success';
                statusMessage.textContent = data.message || 'Attendance Marked Successfully';
                studentName.textContent = data.studentName ? `Student: ${data.studentName}` : 'Verification Success';
                
                // Update live counter
                totalScanned++;
                counterEl.textContent = totalScanned;
            } else {
                statusBox.className = 'status-box error';
                // E.g 'Attendance already marked' or 'Invalid QR'
                statusMessage.textContent = data.message || 'Verification Failed';
                studentName.textContent = 'Please check the QR Code';
            }
        } catch (error) {
            console.error('Backend not reachable:', error);
            statusBox.className = 'status-box error';
            statusMessage.textContent = 'Server Error - Backend not reachable';
            studentName.textContent = 'Unable to connect to backend';
        }
        
        // Schedule auto-reset of the status box after 3 seconds 
        // if no subsequent scan happened
        setTimeout(() => {
            if (new Date().getTime() - lastScannedTime >= 2900) {
                resetUI();
            }
        }, 3000);
    }
    
    function resetUI() {
        statusBox.className = 'status-box default';
        statusMessage.textContent = 'Scanning for QR Code...';
        studentName.textContent = 'Please point the camera at a QR code';
    }

    function onScanSuccess(decodedText, decodedResult) {
        // Direct handling of detected string to processScan
        processScan(decodedText);
    }

    function onScanFailure(error) {
        // Expected to fail often because it continuously scans all frames without a QR
        // console.warn(`Code scan error = ${error}`);
    }

    // Initialize html5-qrcode instance for complete control
    const html5QrCode = new Html5Qrcode("reader");

    const config = { 
        fps: 10, 
        qrbox: { width: 250, height: 250 },
        aspectRatio: 1.0 // Usually good for a squarish scanning window
    };

    // Start scanner with the environment-facing (back) camera.
    html5QrCode.start(
        { facingMode: "environment" }, 
        config, 
        onScanSuccess, 
        onScanFailure
    ).catch((err) => {
        console.error("Camera startup error:", err);
        statusBox.className = 'status-box error';
        statusMessage.textContent = 'Camera start failed';
        studentName.textContent = 'Please ensure camera permissions are granted';
    });
});
