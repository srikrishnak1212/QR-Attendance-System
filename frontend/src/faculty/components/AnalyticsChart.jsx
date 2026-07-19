import React, { useState, useEffect } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Bar, Line, Doughnut } from 'react-chartjs-2';
import { api } from '../../api';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const AnalyticsChart = () => {
  const [presentCount, setPresentCount] = useState(0);
  const TOTAL_STUDENTS = 120;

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
        console.error("Failed to fetch active stats:", err);
      }
    };

    fetchStats();
    const interval = setInterval(fetchStats, 6000);
    return () => clearInterval(interval);
  }, []);

  // Standard Option Scales for Line/Bar charts
  const baseOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: {
          font: { family: 'Inter', weight: 'bold', size: 11 },
          color: '#6B7280'
        }
      }
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { font: { family: 'Inter', weight: 600, size: 10 }, color: '#4B5563' }
      },
      y: {
        grid: { borderDash: [5, 5], color: '#E5E7EB' },
        beginAtZero: true,
        ticks: { font: { family: 'Inter', weight: 500, size: 10 }, color: '#9CA3AF' }
      }
    }
  };

  const percentageOptions = {
    ...baseOptions,
    scales: {
      ...baseOptions.scales,
      y: {
        ...baseOptions.scales.y,
        min: 0,
        max: 100,
        ticks: {
          ...baseOptions.scales.y.ticks,
          callback: (value) => `${value}%`
        }
      }
    }
  };

  // 1. Daily Attendance (Mon - Sat)
  const dailyData = {
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    datasets: [
      {
        label: 'Attendance Rate',
        data: [92, 88, 95, 89, 91, 85],
        borderColor: '#2563EB',
        backgroundColor: 'rgba(37, 99, 235, 0.1)',
        tension: 0.3,
        fill: true,
        pointBackgroundColor: '#2563EB',
        pointBorderColor: '#ffffff',
        pointHoverRadius: 6
      }
    ]
  };

  // 2. Weekly Trend (Past 4 Weeks)
  const weeklyData = {
    labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
    datasets: [
      {
        label: 'Weekly Avg',
        data: [86, 89, 91, 93],
        borderColor: '#10B981',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        tension: 0.3,
        fill: true,
        pointBackgroundColor: '#10B981',
        pointBorderColor: '#ffffff',
        pointHoverRadius: 6
      }
    ]
  };

  // 3. Monthly Trend (Past 6 Months)
  const monthlyData = {
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
    datasets: [
      {
        label: 'Monthly Compliance',
        data: [88, 90, 92, 89, 94, 91],
        borderColor: '#F59E0B',
        backgroundColor: 'rgba(245, 158, 11, 0.1)',
        tension: 0.3,
        fill: true,
        pointBackgroundColor: '#F59E0B',
        pointBorderColor: '#ffffff',
        pointHoverRadius: 6
      }
    ]
  };

  // 4. Subject-wise Attendance
  const subjectData = {
    labels: ['DB Systems', 'Soft Eng', 'Networks', 'ML', 'Web Tech'],
    datasets: [
      {
        label: 'Avg Attendance %',
        data: [94, 88, 91, 95, 90],
        backgroundColor: 'rgba(37, 99, 235, 0.85)',
        hoverBackgroundColor: '#2563EB',
        borderRadius: 6,
        barThickness: 18
      }
    ]
  };

  // 5. Department-wise Check-ins
  const deptData = {
    labels: ['CS', 'IT', 'ECE', 'EE'],
    datasets: [
      {
        data: [45, 30, 15, 10],
        backgroundColor: [
          '#2563EB', // Blue
          '#10B981', // Green
          '#F59E0B', // Amber
          '#EF4444'  // Red
        ],
        borderWidth: 2,
        borderColor: '#ffffff'
      }
    ]
  };

  const deptOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right',
        labels: {
          font: { family: 'Inter', weight: 'bold', size: 11 },
          color: '#6B7280'
        }
      }
    }
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.5rem', width: '100%', marginTop: '1.5rem' }}>
      
      {/* Daily Attendance Card */}
      <div className="card" style={{ height: '300px', display: 'flex', flexDirection: 'column', padding: '1.5rem' }}>
        <h3 style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--color-text)', marginBottom: '1rem', letterSpacing: '-0.02em' }}>
          Daily Attendance
        </h3>
        <div style={{ flex: 1, position: 'relative', width: '100%', height: '100%' }}>
          <Line options={percentageOptions} data={dailyData} />
        </div>
      </div>

      {/* Weekly Trend Card */}
      <div className="card" style={{ height: '300px', display: 'flex', flexDirection: 'column', padding: '1.5rem' }}>
        <h3 style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--color-text)', marginBottom: '1rem', letterSpacing: '-0.02em' }}>
          Weekly Trend
        </h3>
        <div style={{ flex: 1, position: 'relative', width: '100%', height: '100%' }}>
          <Line options={percentageOptions} data={weeklyData} />
        </div>
      </div>

      {/* Monthly Trend Card */}
      <div className="card" style={{ height: '300px', display: 'flex', flexDirection: 'column', padding: '1.5rem' }}>
        <h3 style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--color-text)', marginBottom: '1rem', letterSpacing: '-0.02em' }}>
          Monthly Trend
        </h3>
        <div style={{ flex: 1, position: 'relative', width: '100%', height: '100%' }}>
          <Line options={percentageOptions} data={monthlyData} />
        </div>
      </div>

      {/* Subject-wise Attendance Card */}
      <div className="card" style={{ height: '300px', display: 'flex', flexDirection: 'column', padding: '1.5rem' }}>
        <h3 style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--color-text)', marginBottom: '1rem', letterSpacing: '-0.02em' }}>
          Subject-wise Attendance
        </h3>
        <div style={{ flex: 1, position: 'relative', width: '100%', height: '100%' }}>
          <Bar options={percentageOptions} data={subjectData} />
        </div>
      </div>

      {/* Department-wise Check-ins Card */}
      <div className="card" style={{ height: '300px', display: 'flex', flexDirection: 'column', padding: '1.5rem' }}>
        <h3 style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--color-text)', marginBottom: '1rem', letterSpacing: '-0.02em' }}>
          Department-wise Distribution (%)
        </h3>
        <div style={{ flex: 1, position: 'relative', width: '100%', height: '100%' }}>
          <Doughnut options={deptOptions} data={deptData} />
        </div>
      </div>

    </div>
  );
};

export default AnalyticsChart;
