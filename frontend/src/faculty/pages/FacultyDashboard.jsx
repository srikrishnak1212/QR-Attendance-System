import React, { useState, useEffect } from 'react';
import { useNavigate, Routes, Route, Navigate } from 'react-router-dom';
import { Menu, Bell, User as UserIcon, FileText, Settings as SettingsIcon, ShieldAlert } from 'lucide-react';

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
  const [currentDate, setCurrentDate] = useState('');

  // Basic Auth Check Wrapper
  useEffect(() => {
    const token = localStorage.getItem('facultyToken');
    if (!token) {
      navigate('/');
    }
    
    // Set formatted current date
    const dateStr = new Date().toLocaleDateString('en-US', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
    setCurrentDate(dateStr);
  }, [navigate]);

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

  // Sub-page components logic
  const Overview = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <StatisticsCards />
      <div className="dashboard-grid">
        <SessionControl />
        <AnalyticsChart />
      </div>
      <StudentTable view="realtime" />
    </div>
  );

  const SessionPage = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
          <span>Dashboard</span>
          <span>/</span>
          <span style={{ color: 'var(--color-primary)' }}>Sessions</span>
        </div>
        <div className="page-header" style={{ margin: 0, alignItems: 'flex-start' }}>
          <div>
            <h1 className="page-title" style={{ fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-0.03em', margin: 0 }}>
              Session Control Center
            </h1>
            <p className="page-subtitle" style={{ fontSize: '0.9rem', color: 'var(--color-text-secondary)', marginTop: '4px' }}>
              {currentDate} • Start, view, and close live check-in windows.
            </p>
          </div>
        </div>
      </div>
      <SessionControl />
      <StudentTable view="realtime" />
    </div>
  );

  const RecordsPage = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
          <span>Dashboard</span>
          <span>/</span>
          <span style={{ color: 'var(--color-primary)' }}>Attendance Logs</span>
        </div>
        <div className="page-header" style={{ margin: 0, alignItems: 'flex-start' }}>
          <div>
            <h1 className="page-title" style={{ fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-0.03em', margin: 0 }}>
              Attendance Archives
            </h1>
            <p className="page-subtitle" style={{ fontSize: '0.9rem', color: 'var(--color-text-secondary)', marginTop: '4px' }}>
              {currentDate} • Detailed logs, filter queries, scan indicators, and report downloads.
            </p>
          </div>
        </div>
      </div>
      <StudentTable view="fullList" />
    </div>
  );

  const AnalyticsPage = () => {
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');

    const handleExportPDF = () => {
      window.print();
    };

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }} className="no-print">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem', color: 'var(--color-text-secondary)', fontWeight: 600 }}>
              <span>Dashboard</span>
              <span>/</span>
              <span style={{ color: 'var(--color-primary)' }}>Analytics</span>
            </div>
            <h1 className="page-title" style={{ fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-0.03em', margin: 0 }}>
              Performance Insights
            </h1>
            <p className="page-subtitle" style={{ fontSize: '0.9rem', color: 'var(--color-text-secondary)', marginTop: '4px', margin: 0 }}>
              {currentDate} • Class attendance performance metrics.
            </p>
          </div>
          
          {/* Action Row */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
            {/* Start Date */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', backgroundColor: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: '12px', padding: '0 0.5rem', height: '38px' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', fontWeight: 700 }}>From:</span>
              <input 
                type="date" 
                value={startDate} 
                onChange={(e) => setStartDate(e.target.value)}
                style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '0.8125rem', color: 'var(--color-text)', fontWeight: 600, cursor: 'pointer' }}
              />
            </div>
            {/* End Date */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', backgroundColor: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: '12px', padding: '0 0.5rem', height: '38px' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', fontWeight: 700 }}>To:</span>
              <input 
                type="date" 
                value={endDate} 
                onChange={(e) => setEndDate(e.target.value)}
                style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '0.8125rem', color: 'var(--color-text)', fontWeight: 600, cursor: 'pointer' }}
              />
            </div>
            {/* Export Trigger */}
            <button className="btn btn-primary" onClick={handleExportPDF} style={{ height: '38px', fontSize: '0.8125rem', fontWeight: 700 }}>
              Export PDF Report
            </button>
          </div>
        </div>

        <StatisticsCards />
        <AnalyticsChart />
      </div>
    );
  };

  // Placeholder components for new sidebar links
  const PlaceholderPage = ({ title, description, icon: Icon }) => (
    <div className="card text-center" style={{ padding: '3rem 2rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', maxWidth: '500px', margin: '2rem auto' }}>
      <div style={{ padding: '1rem', backgroundColor: 'rgba(37, 99, 235, 0.08)', color: 'var(--color-primary)', borderRadius: '12px' }}>
        <Icon size={36} />
      </div>
      <h1 className="page-title" style={{ margin: 0 }}>{title}</h1>
      <p className="page-subtitle" style={{ margin: 0 }}>{description}</p>
      <button className="btn btn-primary" onClick={() => navigate('/dashboard')} style={{ marginTop: '1rem' }}>
        Back to Dashboard
      </button>
    </div>
  );

  return (
    <div className="dashboard-container">
      <Sidebar isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} />
      
      <main className="main-content">
        {/* Top Header */}
        <header className="topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <button 
              className="mobile-menu-btn" 
              onClick={toggleSidebar}
              aria-label="Toggle navigation menu"
              aria-expanded={isSidebarOpen}
            >
              <Menu size={20} />
            </button>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span className="sidebar-title" style={{ fontSize: '1.15rem' }}>Smart Attend</span>
              <span className="text-sm text-gray-500 hidden md:inline" style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)' }}>
                {currentDate}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
            {/* Notification Icon */}
            <button style={{ background: 'none', border: 'none', position: 'relative', color: 'var(--color-text)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Bell size={20} />
              <span style={{ position: 'absolute', top: '-2px', right: '-2px', width: '8px', height: '8px', backgroundColor: 'var(--color-primary)', borderRadius: '50%' }}></span>
            </button>

            {/* User Profile */}
            <div className="user-profile">
              <div className="user-info text-right hidden sm:flex">
                <span className="user-name">Prof. John Smith</span>
                <span className="user-role">Computer Science</span>
              </div>
              <div className="user-avatar">
                JS
              </div>
            </div>
          </div>
        </header>

        {/* Dynamic Page Content */}
        <div className="content-area">
          <Routes>
            <Route path="/" element={<Overview />} />
            <Route path="/session" element={<SessionPage />} />
            {/* Map both /students and /records to records view */}
            <Route path="/students" element={<RecordsPage />} />
            <Route path="/records" element={<RecordsPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            
            {/* Placeholder routes */}
            <Route path="/reports" element={
              <PlaceholderPage 
                title="Reports Generator" 
                description="Export premium PDF records, Excel attendance matrices, and detailed student-by-student analysis." 
                icon={FileText}
              />
            } />
            <Route path="/settings" element={
              <PlaceholderPage 
                title="Portal Settings" 
                description="Manage class configurations, coordinate thresholds, and authentication policies." 
                icon={SettingsIcon}
              />
            } />
            <Route path="/profile" element={
              <PlaceholderPage 
                title="Faculty Profile" 
                description="Update professional credentials, security keys, and email notifications preferences." 
                icon={UserIcon}
              />
            } />
            
            {/* Fallback */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </div>
      </main>
    </div>
  );
};

export default FacultyDashboard;
