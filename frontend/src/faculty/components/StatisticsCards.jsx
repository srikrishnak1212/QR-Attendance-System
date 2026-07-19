import React, { useState, useEffect } from 'react';
import { Users, UserCheck, UserX, Percent } from 'lucide-react';
import { api } from '../../api';

const StatisticsCards = () => {
  const [presentCount, setPresentCount] = useState(0);
  const TOTAL_STUDENTS = 120; // Default class size baseline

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
        
        const payload = await sessionRes.json();
        if (!payload.active || !payload.session) {
           setPresentCount(0);
           return;
        }
        
        const sessionData = payload.session;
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

  const absentCount = Math.max(0, TOTAL_STUDENTS - presentCount);
  const percentage = ((presentCount / TOTAL_STUDENTS) * 100).toFixed(1);

  const stats = [
    {
      title: 'Total Students',
      value: TOTAL_STUDENTS,
      description: 'Total enrolled roster',
      icon: Users,
      colorClass: 'icon-blue'
    },
    {
      title: 'Present Today',
      value: presentCount,
      description: 'Marked present in class',
      icon: UserCheck,
      colorClass: 'icon-green'
    },
    {
      title: 'Absent Today',
      value: absentCount,
      description: 'Missing/unscanned students',
      icon: UserX,
      colorClass: 'icon-danger'
    },
    {
      title: 'Attendance %',
      value: `${percentage}%`,
      description: 'Session compliance rate',
      icon: Percent,
      colorClass: 'icon-purple'
    }
  ];

  return (
    <div className="stats-grid">
      {stats.map((stat, index) => {
        const IconComponent = stat.icon;
        return (
          <div key={index} className="card stat-card">
            <div className="stat-info">
              <span className="stat-title">{stat.title}</span>
              <span className="stat-value">{stat.value}</span>
              <span style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', fontWeight: 500 }}>
                {stat.description}
              </span>
            </div>
            <div className={`stat-icon ${stat.colorClass}`}>
              <IconComponent size={20} />
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default StatisticsCards;
