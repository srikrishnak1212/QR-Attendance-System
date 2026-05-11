import React, { useState, useEffect } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { api } from '../../api';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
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
        
        const sessionData = await sessionRes.json();
        const sessionId = sessionData._id;

        const attendanceRes = await api.getSessionAttendance(sessionId);

        if (attendanceRes.ok) {
           const attendanceData = await attendanceRes.json();
           setPresentCount(attendanceData.length);
        }
      } catch(err) {
        console.error("Failed to fetch analytics:", err);
      }
    };

    fetchStats();
    const interval = setInterval(fetchStats, 5000);
    return () => clearInterval(interval);
  }, []);

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
      },
      title: {
        display: false,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          stepSize: 10
        }
      }
    }
  };

  const labels = ['Present', 'Absent'];

  const data = {
    labels,
    datasets: [
      {
        label: 'Number of Students',
        data: [presentCount, TOTAL_STUDENTS - presentCount],
        backgroundColor: [
          'rgba(16, 185, 129, 0.8)', // Success green
          'rgba(239, 68, 68, 0.8)', // Danger red
        ],
        borderRadius: 6,
      }
    ],
  };

  return (
    <div className="card h-[300px] flex flex-col">
      <h2 className="section-title">Attendance Overview</h2>
      <div className="flex-1 relative w-full h-full min-h-[200px]">
        <Bar options={options} data={data} />
      </div>
    </div>
  );
};

export default AnalyticsChart;
