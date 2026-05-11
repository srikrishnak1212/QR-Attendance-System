import React, { useState, useEffect } from 'react';
import { useNavigate, Routes, Route, Navigate } from 'react-router-dom';
import { Menu } from 'lucide-react';

import Sidebar from '../components/Sidebar';
import SessionControl from '../components/SessionControl';
import StudentTable from '../components/StudentTable';
import StatisticsCards from '../components/StatisticsCards';
import AnalyticsChart from '../components/AnalyticsChart';

// Styles
import '../../styles/dashboard.css';

const FacultyDashboard = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const navigate = useNavigate();

  // Basic Auth Check Wrapper
  useEffect(() => {
    const token = localStorage.getItem('facultyToken');
    if (!token) {
      navigate('/');
    }
  }, [navigate]);

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

  // Sub-page components logic
  const Overview = () => (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard Overview</h1>
          <p className="page-subtitle">Welcome back, Prof. Smith. Here is today's overview.</p>
        </div>
      </div>
      <StatisticsCards />
      <div className="dashboard-grid">
        <SessionControl />
        <div className="card h-full"> 
           {/* Space for future small widgets, e.g., quick notifications */}
           <h2 className="section-title">Recent Activity</h2>
           <p className="text-sm text-gray-500">No recent activity.</p>
        </div>
      </div>
    </>
  );

  const SessionPage = () => (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Active Session Control</h1>
          <p className="page-subtitle">Start and monitor live attendance tracking.</p>
        </div>
      </div>
      <SessionControl />
      <div className="mt-8">
        <StudentTable view="realtime" />
      </div>
    </>
  );

  const RecordsPage = () => (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Attendance Records</h1>
          <p className="page-subtitle">View and export class attendance histories.</p>
        </div>
      </div>
      <StudentTable view="fullList" />
    </>
  );

  const AnalyticsPage = () => (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Class Analytics</h1>
          <p className="page-subtitle">Visual breakdowns of student attendance data.</p>
        </div>
      </div>
      <StatisticsCards />
      <div className="grid md:grid-cols-2 gap-6 mt-6">
        <AnalyticsChart />
      </div>
    </>
  );

  return (
    <div className="dashboard-container">
      <Sidebar isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} />
      
      <main className="main-content">
        {/* Top Header */}
        <header className="topbar flex justify-between">
          <button className="mobile-menu-btn" onClick={toggleSidebar}>
            <Menu size={24} />
          </button>
          
          <div className="flex-1"></div> {/* Spacer */}

          <div className="user-profile">
            <div className="user-info text-right hidden sm:flex">
              <span className="user-name">Prof. John Smith</span>
              <span className="user-role">Computer Science</span>
            </div>
            <div className="user-avatar">
              JS
            </div>
          </div>
        </header>

        {/* Dynamic Page Content */}
        <div className="content-area">
          <Routes>
            <Route path="/" element={<Overview />} />
            <Route path="/session" element={<SessionPage />} />
            <Route path="/records" element={<RecordsPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            {/* Fallback */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </div>
      </main>
    </div>
  );
};

export default FacultyDashboard;
