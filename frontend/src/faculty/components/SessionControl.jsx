import React, { useState, useEffect } from 'react';
import { Play, Square, Pause } from 'lucide-react';
import { api } from '../../api';

const SessionControl = () => {
  const [sessionState, setSessionState] = useState('idle'); // idle, active, paused
  const [formData, setFormData] = useState({
    class: '',
    subject: '',
    period: ''
  });

  const [sessionDetails, setSessionDetails] = useState(null);

  useEffect(() => {
    // Restore active session if one exists on the backend
    const fetchActiveSession = async () => {
      try {
        const response = await api.getActiveSession();
        if (response.ok) {
          const data = await response.json();
          setSessionState('active');
          setSessionDetails({
            id: data._id,
            startTime: new Date(data.startTime).toLocaleTimeString(),
            class: data.class || '',
            subject: data.subject || '',
            period: data.period || ''
          });
        }
      } catch (err) {
        console.error("Failed to check active session on mount:", err);
      }
    };
    fetchActiveSession();
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleStart = async (e) => {
    e.preventDefault();
    if (!formData.class || !formData.subject || !formData.period) {
      alert('Please fill out all fields to start a session.');
      return;
    }

    try {
      if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition(
          async (position) => {
            const { latitude, longitude } = position.coords;
            try {
              const response = await api.startSession(formData.subject, formData.class, formData.period, latitude, longitude);
              const data = await response.json();
              if (response.ok) {
                setSessionState('active');
                setSessionDetails({
                  id: data.sessionId,
                  startTime: new Date().toLocaleTimeString(),
                  ...formData
                });
              } else {
                alert(data.msg || 'Error starting session');
              }
            } catch(err) {
              console.error(err);
              alert('Failed to connect to backend.');
            }
          },
          (error) => {
            console.error("Geolocation error:", error);
            alert("Error obtaining location. Please ensure location services are enabled for smart attendance verification.");
          },
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
        );
      } else {
        alert("Geolocation is not supported by your browser. Location verification will be disabled.");
        try {
          const response = await api.startSession(formData.subject, formData.class, formData.period);
          const data = await response.json();
          if (response.ok) {
            setSessionState('active');
            setSessionDetails({
              id: data.sessionId,
              startTime: new Date().toLocaleTimeString(),
              ...formData
            });
          } else {
            alert(data.msg || 'Error starting session');
          }
        } catch(err) {
          console.error(err);
          alert('An unexpected error occurred.');
        }
      }
    } catch(err) {
      console.error(err);
      alert('An unexpected error occurred.');
    }
  };

  const handleEnd = async () => {
    try {
      const response = await api.endSession(sessionDetails.id);
      
      if (response.ok) {
        setSessionState('idle');
        setSessionDetails(null);
        setFormData({ class: '', subject: '', period: '' });
      } else {
        alert('Error ending session');
      }
    } catch(err) {
      console.error(err);
    }
  };

  return (
    <div className="card mb-6">
      <h2 className="section-title">Session Control</h2>
      
      {sessionState === 'idle' ? (
        <form onSubmit={handleStart} className="session-form">
          <div className="grid md:grid-cols-3 gap-4 mb-4">
            <div className="form-group">
              <label className="form-label">Class</label>
              <input 
                type="text" 
                name="class"
                value={formData.class}
                onChange={handleChange}
                placeholder="e.g. CSE 3rd Year" 
                className="form-input" 
              />
            </div>
            <div className="form-group">
              <label className="form-label">Subject</label>
              <input 
                type="text" 
                name="subject"
                value={formData.subject}
                onChange={handleChange}
                placeholder="e.g. Database Systems" 
                className="form-input" 
              />
            </div>
            <div className="form-group">
              <label className="form-label">Period</label>
              <input 
                type="number" 
                name="period"
                value={formData.period}
                onChange={handleChange}
                placeholder="e.g. 2" 
                className="form-input" 
              />
            </div>
          </div>
          <button type="submit" className="btn btn-primary">
            <Play size={18} />
            Start Attendance
          </button>
        </form>
      ) : (
        <div className="active-session-info bg-indigo-50 border border-indigo-100 p-4 rounded-md mb-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
              </span>
              <h3 className="font-semibold text-lg text-indigo-900">Active Session</h3>
            </div>
            <p className="text-sm text-indigo-700">
              <strong>ID:</strong> {sessionDetails?.id} | <strong>Started:</strong> {sessionDetails?.startTime}
            </p>
            <p className="text-sm text-indigo-700 mt-1">
              {sessionDetails?.class} - {sessionDetails?.subject} (Period {sessionDetails?.period})
            </p>
          </div>
          <div className="flex gap-2">
            <button className="btn bg-amber-500 hover:bg-amber-600 text-white">
              <Pause size={18} />
              Pause
            </button>
            <button onClick={handleEnd} className="btn btn-danger">
              <Square size={18} />
              End Session
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default SessionControl;
