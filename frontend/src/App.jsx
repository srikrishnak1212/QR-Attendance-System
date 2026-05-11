import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import FacultyLogin from './faculty/pages/FacultyLogin';
import FacultyDashboard from './faculty/pages/FacultyDashboard';
import './index.css'; // Global styles

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<FacultyLogin />} />
        {/* The dashboard handles its own sub-routing */}
        <Route path="/dashboard/*" element={<FacultyDashboard />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
