import React, { useState, useEffect } from 'react';
import { Download, Search, Filter, Plus, ChevronLeft, ChevronRight, RotateCw, User, QrCode, Edit2, Calendar } from 'lucide-react';
import { api } from '../../api';

const Toast = ({ message, type = 'info', onClose }) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 4000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div style={{
      position: 'fixed',
      bottom: '24px',
      right: '24px',
      backgroundColor: type === 'error' ? 'var(--color-danger)' : type === 'success' ? 'var(--color-success)' : 'var(--color-primary)',
      color: '#ffffff',
      padding: '0.875rem 1.25rem',
      borderRadius: '12px',
      boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1)',
      display: 'flex',
      alignItems: 'center',
      gap: '0.5rem',
      zIndex: 1000,
      fontSize: '0.875rem',
      fontWeight: 600,
      animation: 'slideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards'
    }}>
      {type === 'error' ? (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>
      ) : (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
      )}
      <span>{message}</span>
    </div>
  );
};

// Static demo student roster matching seed.js
const DEMO_ROSTER = [
  { name: "Alice Smith", rollNumber: "CS101", department: "Computer Science", section: "Section A", year: "1" },
  { name: "Bob Jones", rollNumber: "CS102", department: "Computer Science", section: "Section A", year: "1" },
  { name: "Charlie Brown", rollNumber: "CS103", department: "Computer Science", section: "Section A", year: "1" },
  { name: "Diana Prince", rollNumber: "CS104", department: "Computer Science", section: "Section A", year: "1" }
];

const StudentTable = ({ view = 'realtime' }) => {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sessionInfo, setSessionInfo] = useState(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [toast, setToast] = useState(null);

  // Filters State
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All'); // 'All', 'Present', 'Late', 'Absent'
  const [subjectFilter, setSubjectFilter] = useState('All'); // 'All', preset values
  const [dateFilter, setDateFilter] = useState('');

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Manual Entry State
  const [manualRollNumber, setManualRollNumber] = useState('');
  const [manualLoading, setManualLoading] = useState(false);

  // Fetch data from backend
  useEffect(() => {
    const fetchAttendance = async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem('facultyToken');
        if (!token) {
          setLoading(false);
          return;
        }

        // 1. Get active session, if not active get latest session
        let sessionRes = await api.getActiveSession();
        let isActive = true;
        let sessionData = null;
        
        if (sessionRes.ok) {
          const payload = await sessionRes.json();
          if (payload.active && payload.session) {
            sessionData = payload.session;
            isActive = true;
          }
        }
        
        if (!sessionData) {
          sessionRes = await api.getLatestSession();
          if (sessionRes.ok) {
            sessionData = await sessionRes.json();
            isActive = false;
          }
        }

        if (!sessionData) {
           if (view === 'realtime') setStudents([]);
           setSessionInfo(null);
           setLoading(false);
           return;
        }
        
        const sessionId = sessionData._id;
        
        setSessionInfo({
          id: sessionId,
          subject: sessionData.subject,
          class: sessionData.class,
          status: sessionData.status,
          startTime: sessionData.startTime,
          isActive
        });

        // 2. Fetch attendance for the session
        const attendanceRes = await api.getSessionAttendance(sessionId);

        if (attendanceRes.ok) {
          const attendanceData = await attendanceRes.json();
          
          if (view === 'realtime') {
             // Realtime view: Just show the actual check-in records
             const mapped = attendanceData.map((record) => ({
                rollNumber: record.department === 'CS' ? 'CS101' : 'Checked In', // placeholder or class prefix
                name: record.studentName,
                status: 'Present',
                scanTime: record.time,
                id: `${record.department} ${record.section !== '-' ? `Sec ${record.section}` : ''} - Yr ${record.year}`,
                method: record.department !== '-' ? 'Manual' : 'QR Scan'
             }));
             setStudents(mapped);
          } else {
             // Full Archive View: Map full roster to Present, Late, or Absent
             const sessionStartTime = new Date(sessionData.startTime);
             
             const mappedRoster = DEMO_ROSTER.map((rosterItem) => {
                // Find matching record by student name
                const checkInRecord = attendanceData.find(
                   (rec) => rec.studentName.toLowerCase() === rosterItem.name.toLowerCase()
                );

                if (checkInRecord) {
                   // Calculate Late status (more than 5 mins after session start)
                   let status = 'Present';
                   if (checkInRecord.scannedAt) {
                      const diff = new Date(checkInRecord.scannedAt) - sessionStartTime;
                      if (diff > 5 * 60 * 1000) {
                         status = 'Late';
                      }
                   }
                   
                   // Differentiate scan methods: Student QR has no department info, sets it to '-'
                   const method = checkInRecord.department !== '-' ? 'Manual' : 'QR Scan';

                   return {
                      rollNumber: rosterItem.rollNumber,
                      name: rosterItem.name,
                      status: status,
                      scanTime: checkInRecord.time,
                      id: `${rosterItem.department} Sec ${rosterItem.section} - Yr ${rosterItem.year}`,
                      method: method
                   };
                } else {
                   // Absent state
                   return {
                      rollNumber: rosterItem.rollNumber,
                      name: rosterItem.name,
                      status: 'Absent',
                      scanTime: '-',
                      id: `${rosterItem.department} Sec ${rosterItem.section} - Yr ${rosterItem.year}`,
                      method: '-'
                   };
                }
             });
             
             setStudents(mappedRoster);
          }
        }
      } catch(err) {
        console.error("Failed to fetch attendance:", err);
      } finally {
        // Delay loading indicator slightly for smooth skeleton transition
        setTimeout(() => setLoading(false), 400);
      }
    };

    fetchAttendance();
  }, [view, refreshTrigger]);

  // Reset pagination on filter or search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, subjectFilter, dateFilter]);

  const handleRefresh = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  const handleExportCSV = () => {
    if (searchedStudents.length === 0) {
      setToast({ message: "No data available to export.", type: "error" });
      return;
    }
    
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Roll Number,Student Name,Class Details,Status,Check-in Time,Method\n";
    
    searchedStudents.forEach(s => {
      csvContent += `"${s.rollNumber}","${s.name}","${s.id}","${s.status}","${s.scanTime}","${s.method}"\n`;
    });
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `attendance_archive_${sessionInfo?.subject || 'session'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleManualEntry = async (e) => {
    e.preventDefault();
    if (!manualRollNumber.trim() || !sessionInfo) return;

    setManualLoading(true);
    try {
      const res = await api.markManualAttendance(sessionInfo.id, manualRollNumber);
      const data = await res.json();
      if (res.ok) {
        setManualRollNumber('');
        handleRefresh();
        setToast({ message: 'Manual attendance recorded successfully!', type: 'success' });
      } else {
        setToast({ message: data.message || 'Error marking manual attendance', type: 'error' });
      }
    } catch (err) {
      console.error(err);
      setToast({ message: 'Failed to connect to server.', type: 'error' });
    } finally {
      setManualLoading(false);
    }
  };

  // Extract initials for avatars
  const getInitials = (name) => {
    const parts = name.split(' ');
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  // Multi-level Filtering Logic
  const filteredStudents = students.filter(student => {
    // 1. Status Filter
    if (statusFilter !== 'All' && student.status !== statusFilter) return false;
    
    // 2. Subject Filter
    if (subjectFilter !== 'All' && sessionInfo && sessionInfo.subject !== subjectFilter) {
      // If filtering by non-matching subject, return empty (simulating different subjects logs)
      return false;
    }

    // 3. Date Filter (Check if session startTime date matches chosen filter)
    if (dateFilter && sessionInfo) {
      const sessionDate = new Date(sessionInfo.startTime).toISOString().split('T')[0];
      if (sessionDate !== dateFilter) return false;
    }

    return true;
  });

  // Local Search filter (Roster ID, Name, or Roll Number)
  const searchedStudents = filteredStudents.filter(student => 
    student.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    student.rollNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
    student.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Pagination bounds
  const totalPages = Math.ceil(searchedStudents.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = searchedStudents.slice(indexOfFirstItem, indexOfLastItem);

  return (
    <div className="card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', borderRadius: '16px' }}>
      
      {/* Table Toolbar Header */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 className="section-title" style={{ margin: 0 }}>
            {view === 'realtime' ? 'Live Attendance Scan Feed' : 'Attendance Database Log'}
          </h2>
          <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)', fontWeight: 500, marginTop: '2px' }}>
            {searchedStudents.length} record(s) matching queries
          </p>
        </div>
        
        {/* Header Options */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
          
          {/* Refresh Action */}
          <button onClick={handleRefresh} className="btn" style={{ padding: '0.5rem', border: '1px solid var(--color-border)', backgroundColor: 'var(--color-card)', color: 'var(--color-text)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <RotateCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>

          {/* Export CSV Trigger */}
          <button className="btn btn-primary" style={{ height: '38px', fontSize: '0.8125rem', fontWeight: 700 }} onClick={handleExportCSV}>
            <Download size={14} style={{ marginRight: '4px' }} /> Export CSV
          </button>
        </div>
      </div>

      {/* Roster Filter Bar (Only for full list archive) */}
      {view === 'fullList' && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', padding: '1rem', backgroundColor: 'var(--color-background-secondary)', border: '1px solid var(--color-border)', borderRadius: '12px' }}>
          
          {/* Live Search bar */}
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', flex: '1 1 200px' }}>
            <Search size={16} style={{ position: 'absolute', left: '0.75rem', color: 'var(--color-text-secondary)' }} />
            <input 
              type="text" 
              placeholder="Search roll, name..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="form-input"
              style={{ paddingLeft: '2.25rem', margin: 0, height: '38px' }}
            />
          </div>

          {/* Subject Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', backgroundColor: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: '12px', padding: '0 0.5rem', height: '38px' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', fontWeight: 700 }}>Subject:</span>
            <select 
              value={subjectFilter} 
              onChange={(e) => setSubjectFilter(e.target.value)}
              style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '0.8125rem', color: 'var(--color-text)', fontWeight: 600, cursor: 'pointer' }}
            >
              <option value="All">All Subjects</option>
              <option value="Database Systems">Database Systems</option>
              <option value="Software Engineering">Software Engineering</option>
              <option value="Computer Networks">Computer Networks</option>
              <option value="Machine Learning">Machine Learning</option>
              <option value="Web Technologies">Web Technologies</option>
            </select>
          </div>

          {/* Date Selector Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', backgroundColor: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: '12px', padding: '0 0.5rem', height: '38px' }}>
            <Calendar size={14} style={{ color: 'var(--color-text-secondary)' }} />
            <span style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', fontWeight: 700 }}>Date:</span>
            <input 
              type="date" 
              value={dateFilter} 
              onChange={(e) => setDateFilter(e.target.value)}
              style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '0.8125rem', color: 'var(--color-text)', fontWeight: 600, cursor: 'pointer' }}
            />
          </div>

          {/* Status Badge Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', backgroundColor: 'var(--color-card)', border: '1px solid var(--color-border)', borderRadius: '12px', padding: '0 0.5rem', height: '38px' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', fontWeight: 700 }}>Status:</span>
            <select 
              value={statusFilter} 
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: '0.8125rem', color: 'var(--color-text)', fontWeight: 600, cursor: 'pointer' }}
            >
              <option value="All">All Statuses</option>
              <option value="Present">Present</option>
              <option value="Late">Late</option>
              <option value="Absent">Absent</option>
            </select>
          </div>
        </div>
      )}

      {/* Manual Entry bar for teachers (only in realtime feed) */}
      {view === 'realtime' && sessionInfo && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', padding: '1rem', backgroundColor: 'var(--color-background-secondary)', border: '1px solid var(--color-border)', borderRadius: '12px', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h3 style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--color-text)' }}>
              {sessionInfo.subject} ({sessionInfo.class || 'No Class'})
              {!sessionInfo.isActive && <span style={{ marginLeft: '8px', fontSize: '0.75rem', fontWeight: 600, backgroundColor: 'var(--color-border)', color: 'var(--color-text-secondary)', padding: '2px 6px', borderRadius: '4px' }}>Ended</span>}
            </h3>
            <p style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', fontWeight: 500 }}>ID: {sessionInfo.id}</p>
          </div>
          
          <form onSubmit={handleManualEntry} style={{ display: 'flex', gap: '0.5rem', width: '100%', maxWidth: '340px' }}>
            <input 
              type="text" 
              placeholder="Roll No. (e.g. CS101)" 
              className="form-input"
              value={manualRollNumber}
              onChange={(e) => setManualRollNumber(e.target.value)}
              required
              style={{ margin: 0 }}
            />
            <button 
              type="submit" 
              className="btn btn-primary"
              disabled={manualLoading}
              style={{ flexShrink: 0 }}
            >
              <Plus size={16} />
              Mark Present
            </button>
          </form>
        </div>
      )}

      {/* Main Table Container */}
      <div 
        className="table-container" 
        style={{ maxHeight: '420px', overflowY: 'auto' }}
        tabIndex={0}
        aria-label="Attendance records scrollable data table container"
      >
        <table className="data-table" style={{ minWidth: '750px' }}>
          <thead style={{ position: 'sticky', top: 0, zIndex: 1, backgroundColor: 'var(--color-background-secondary)' }}>
            <tr>
              <th style={{ width: '80px' }}>Avatar</th>
              <th>Roll Number</th>
              <th>Student Name</th>
              <th>Check-in Time</th>
              <th>Status</th>
              <th>Method</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              /* ==================== LOADING SKELETON ==================== */
              Array.from({ length: 5 }).map((_, idx) => (
                <tr key={idx} style={{ animate: 'pulse 1.5s infinite' }}>
                  <td>
                    <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: 'var(--color-border)', animation: 'pulse 1.5s infinite' }}></div>
                  </td>
                  <td>
                    <div style={{ width: '70px', height: '14px', backgroundColor: 'var(--color-border)', borderRadius: '4px', animation: 'pulse 1.5s infinite' }}></div>
                  </td>
                  <td>
                    <div style={{ width: '140px', height: '14px', backgroundColor: 'var(--color-border)', borderRadius: '4px', animation: 'pulse 1.5s infinite' }}></div>
                  </td>
                  <td>
                    <div style={{ width: '60px', height: '14px', backgroundColor: 'var(--color-border)', borderRadius: '4px', animation: 'pulse 1.5s infinite' }}></div>
                  </td>
                  <td>
                    <div style={{ width: '70px', height: '22px', backgroundColor: 'var(--color-border)', borderRadius: '12px', animation: 'pulse 1.5s infinite' }}></div>
                  </td>
                  <td>
                    <div style={{ width: '80px', height: '14px', backgroundColor: 'var(--color-border)', borderRadius: '4px', animation: 'pulse 1.5s infinite' }}></div>
                  </td>
                </tr>
              ))
            ) : currentItems.length > 0 ? (
              /* ==================== TABLE ROWS ==================== */
              currentItems.map((student, idx) => (
                <tr key={idx} style={{ backgroundColor: idx % 2 === 1 ? 'var(--color-background-secondary)' : 'transparent' }}>
                  
                  {/* Initials Avatar Placeholder */}
                  <td>
                    <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: student.status === 'Absent' ? 'rgba(239, 68, 68, 0.08)' : 'rgba(37, 99, 235, 0.08)', color: student.status === 'Absent' ? 'var(--color-danger)' : 'var(--color-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem', fontWeight: 800 }}>
                      {getInitials(student.name)}
                    </div>
                  </td>
                  
                  {/* Roll number or department metadata */}
                  <td style={{ fontWeight: 700, color: 'var(--color-text)' }}>
                    {student.rollNumber || student.id}
                  </td>
                  
                  {/* Student Name */}
                  <td style={{ fontWeight: 600 }}>{student.name}</td>
                  
                  {/* Check-in Time */}
                  <td style={{ color: 'var(--color-text-secondary)', fontWeight: 500 }}>{student.scanTime}</td>
                  
                  {/* Present, Late, Absent Status Badge */}
                  <td>
                    <span className={`status-badge ${
                      student.status === 'Present' ? 'status-present' : 
                      student.status === 'Late' ? 'status-badge' : 'status-absent'
                    }`} style={{
                      backgroundColor: student.status === 'Late' ? 'rgba(245, 158, 11, 0.1)' : undefined,
                      color: student.status === 'Late' ? 'var(--color-warning)' : undefined,
                      border: student.status === 'Late' ? '1px solid rgba(245, 158, 11, 0.2)' : undefined
                    }}>
                      {student.status}
                    </span>
                  </td>

                  {/* Method Checked In */}
                  <td>
                    {student.method === 'QR Scan' ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8125rem', color: 'var(--color-primary)', fontWeight: 600 }}>
                        <QrCode size={14} />
                        <span>QR Scan</span>
                      </div>
                    ) : student.method === 'Manual' ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8125rem', color: 'var(--color-success)', fontWeight: 600 }}>
                        <Edit2 size={14} />
                        <span>Manual</span>
                      </div>
                    ) : (
                      <span style={{ color: 'var(--color-text-secondary)' }}>-</span>
                    )}
                  </td>
                </tr>
              ))
            ) : (
              /* ==================== EMPTY STATE ==================== */
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', padding: '3.5rem 0' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ padding: '0.75rem', backgroundColor: 'var(--color-background-secondary)', borderRadius: '50%', color: 'var(--color-text-secondary)' }}>
                      <User size={24} />
                    </div>
                    <span style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--color-text)' }}>No Attendance Logs</span>
                    <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)', fontWeight: 500, maxWidth: '280px', lineHeight: 1.5 }}>
                      We couldn't find any records matching the filters. Check selected subject, date, or refresh database feeds.
                    </span>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.5rem', borderTop: '1px solid var(--color-border)' }}>
          <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)', fontWeight: 500 }}>
            Showing {indexOfFirstItem + 1}-{Math.min(indexOfLastItem, searchedStudents.length)} of {searchedStudents.length} entries
          </span>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button 
              className="btn" 
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              style={{ padding: '0.5rem 0.75rem', border: '1px solid var(--color-border)', backgroundColor: 'var(--color-card)', color: currentPage === 1 ? 'var(--color-text-secondary)' : 'var(--color-text)', opacity: currentPage === 1 ? 0.5 : 1 }}
            >
              <ChevronLeft size={16} />
            </button>
            <button 
              className="btn" 
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              style={{ padding: '0.5rem 0.75rem', border: '1px solid var(--color-border)', backgroundColor: 'var(--color-card)', color: currentPage === totalPages ? 'var(--color-text-secondary)' : 'var(--color-text)', opacity: currentPage === totalPages ? 0.5 : 1 }}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
};

export default StudentTable;
