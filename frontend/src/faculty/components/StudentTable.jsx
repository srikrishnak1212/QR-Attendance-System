import React, { useState, useEffect } from 'react';
import { Download } from 'lucide-react';
import { api } from '../../api';

const StudentTable = ({ view = 'realtime' }) => // views: 'realtime' or 'fullList'
{
  const [students, setStudents] = useState([]);
  const [filter, setFilter] = useState('All'); // 'All', 'Present', 'Absent'
  const [sessionInfo, setSessionInfo] = useState(null);
  
  // Manual Entry State
  const [manualRollNumber, setManualRollNumber] = useState('');
  const [manualLoading, setManualLoading] = useState(false);

  // Fetch real-time data from backend
  useEffect(() => {
    const fetchAttendance = async () => {
      try {
        const token = localStorage.getItem('facultyToken');
        if (!token) return;

        // 1. Get active session, if not active get latest session
        let sessionRes = await api.getActiveSession();
        let isActive = true;
        
        if (!sessionRes.ok) {
           sessionRes = await api.getLatestSession();
           isActive = false;
        }

        if (!sessionRes.ok) {
           if (view === 'realtime') setStudents([]);
           setSessionInfo(null);
           return;
        }
        
        const sessionData = await sessionRes.json();
        const sessionId = sessionData._id;
        
        setSessionInfo({
          id: sessionId,
          subject: sessionData.subject,
          class: sessionData.class,
          status: sessionData.status,
          isActive
        });

        // 2. Fetch attendance for the session
        const attendanceRes = await api.getSessionAttendance(sessionId);

        if (attendanceRes.ok) {
           const attendanceData = await attendanceRes.json();
           const mapped = attendanceData.map((record, index) => ({
              id: `${record.department} ${record.section !== '-' ? `Sec ${record.section}` : ''} - Yr ${record.year}`,
              name: record.studentName,
              status: 'Present',
              scanTime: record.time
           }));
           setStudents(mapped);
        }
      } catch(err) {
        console.error("Failed to fetch attendance:", err);
      }
    };

    fetchAttendance();

    if (view === 'realtime') {
      const interval = setInterval(fetchAttendance, 3000);
      return () => clearInterval(interval);
    }
  }, [view]);

  const filteredStudents = students.filter(student => {
    if (filter === 'All') return true;
    return student.status === filter;
  });

  const handleExportCSV = () => {
    // Basic CSV Export logic placeholder
    alert('Exporting to CSV... (API placeholder: GET /api/attendance/export)');
  };

  const handleManualEntry = async (e) => {
    e.preventDefault();
    if (!manualRollNumber.trim() || !sessionInfo) return;

    setManualLoading(true);
    try {
      const res = await api.markManualAttendance(sessionInfo.id, manualRollNumber);
      const data = await res.json();
      if (res.ok) {
        // Clear input, list will auto-update on next poll
        setManualRollNumber('');
      } else {
        alert(data.message || 'Error marking manual attendance');
      }
    } catch (err) {
      console.error(err);
      alert('Failed to connect to server.');
    } finally {
      setManualLoading(false);
    }
  };

  return (
    <div className="card">
      <div className="flex justify-between items-center mb-4">
        <h2 className="section-title mb-0">
          {view === 'realtime' ? 'Live Scan Monitor' : 'Attendance List View'}
        </h2>
        
        {view === 'fullList' ? (
          <div className="flex gap-2 items-center">
            <select 
              value={filter} 
              onChange={(e) => setFilter(e.target.value)}
              className="form-input py-1 text-sm w-auto"
            >
              <option value="All">Show All</option>
              <option value="Present">Show Present</option>
              <option value="Absent">Show Absent</option>
            </select>
            <button className="btn btn-primary ml-2 py-1 px-3 text-sm" onClick={handleExportCSV}>
              <Download size={14} /> Export
            </button>
          </div>
        ) : (
          <span className="text-sm px-3 py-1 bg-green-100 text-green-700 rounded-full font-medium flex items-center gap-1 border border-green-200 shadow-sm animate-pulse">
            <span className="h-2 w-2 bg-green-500 rounded-full"></span> Live Updates
          </span>
        )}
      </div>

      {view === 'realtime' && sessionInfo && (
        <div className="bg-gray-50 border border-gray-200 rounded p-4 mb-4 flex flex-col md:flex-row gap-4 justify-between items-center">
          <div>
            <h3 className="font-semibold text-gray-800">
              {sessionInfo.subject} {sessionInfo.class ? `(${sessionInfo.class})` : ''} 
              {!sessionInfo.isActive && <span className="ml-2 text-xs bg-gray-200 text-gray-600 px-2 py-1 rounded">Ended</span>}
            </h3>
            <p className="text-sm text-gray-500">Session ID: {sessionInfo.id}</p>
          </div>
          
          <form onSubmit={handleManualEntry} className="flex gap-2 w-full md:w-auto">
            <input 
              type="text" 
              placeholder="Roll No. (e.g. CS101)" 
              className="form-input py-1.5 text-sm m-0"
              value={manualRollNumber}
              onChange={(e) => setManualRollNumber(e.target.value)}
              required
            />
            <button 
              type="submit" 
              className="btn btn-primary py-1.5 px-3 text-sm flex-shrink-0"
              disabled={manualLoading}
            >
              {manualLoading ? 'Adding...' : 'Mark Present'}
            </button>
          </form>
        </div>
      )}

      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Student ID</th>
              <th>Name</th>
              <th>Status</th>
              <th>Scan Time</th>
            </tr>
          </thead>
          <tbody>
            {filteredStudents.length > 0 ? (
              filteredStudents.map((student) => (
                <tr key={student.id} className="transition-colors hover:bg-gray-50">
                  <td className="font-medium text-gray-700">{student.id}</td>
                  <td>{student.name}</td>
                  <td>
                    <span className={`status-badge ${student.status === 'Present' ? 'status-present' : 'status-absent'}`}>
                      {student.status}
                    </span>
                  </td>
                  <td className="text-gray-500">{student.scanTime}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="4" className="text-center py-6 text-gray-500">
                  No records found for "{filter}".
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default StudentTable;
