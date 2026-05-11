import React, { useState, useEffect } from 'react';
import { api } from '../../api';

const StatisticsCards = () => {
  const [presentCount, setPresentCount] = useState(0);
  const TOTAL_STUDENTS = 120; // Hardcoded for this prototype since backend has no student registry API

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const token = localStorage.getItem('facultyToken');
        if (!token) return;

        const sessionRes = await api.getActiveSession();
        
        if (!sessionRes.ok) {
           setPresentCount(0);
           return;
        }
        
        const sessionData = await sessionRes.json();
        const sessionId = sessionData._id;

        const attendanceRes = await api.getSessionAttendance(sessionId);

        if (attendanceRes.ok) {
           const attendanceData = await attendanceRes.json();
           setPresentCount(attendanceData.length);
        }
      } catch(err) {
        console.error("Failed to fetch statistics:", err);
      }
    };

    fetchStats();
    const interval = setInterval(fetchStats, 5000);
    return () => clearInterval(interval);
  }, []);

  const percentage = ((presentCount / TOTAL_STUDENTS) * 100).toFixed(1);

  const stats = [
    {
      title: 'Total Students',
      value: TOTAL_STUDENTS,
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      ),
      colorClass: 'icon-blue'
    },
    {
      title: 'Students Present',
      value: presentCount,
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
          <polyline points="22 4 12 14.01 9 11.01" />
        </svg>
      ),
      colorClass: 'icon-green'
    },
    {
      title: 'Students Scanned',
      value: presentCount,
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
          <rect width="8" height="8" x="8" y="8" />
          <path d="M8 8v8" />
          <path d="M16 8v8" />
          <path d="M8 12h8" />
        </svg>
      ),
      colorClass: 'icon-indigo'
    },
    {
      title: 'Attendance %',
      value: `${percentage}%`,
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 3v18h18" />
          <rect width="4" height="7" x="7" y="10" rx="1" />
          <rect width="4" height="12" x="15" y="5" rx="1" />
        </svg>
      ),
      colorClass: 'icon-purple'
    }
  ];

  return (
    <div className="stats-grid">
      {stats.map((stat, index) => (
        <div key={index} className="card stat-card">
          <div className="stat-info">
            <span className="stat-title">{stat.title}</span>
            <span className="stat-value">{stat.value}</span>
          </div>
          <div className={`stat-icon ${stat.colorClass}`}>
            {stat.icon}
          </div>
        </div>
      ))}
    </div>
  );
};

export default StatisticsCards;
