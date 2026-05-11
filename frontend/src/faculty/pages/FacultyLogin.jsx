import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { QrCode, LogIn } from 'lucide-react';
import { api } from '../../api';
import '../../styles/login.css';

const FacultyLogin = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    if (!formData.email || !formData.password) {
      setError('Please fill in all fields.');
      setIsLoading(false);
      return;
    }

    if (!/\S+@\S+\.\S+/.test(formData.email)) {
      setError('Please enter a valid email address.');
      setIsLoading(false);
      return;
    }

    try {
      const response = await api.facultyLogin(formData.email, formData.password);
      const data = await response.json();

      if (response.ok) {
        localStorage.setItem('facultyToken', data.token);
        localStorage.setItem('facultyName', data.faculty?.name || 'Faculty');
        navigate('/dashboard');
      } else {
        setError(data.msg || 'Invalid credentials');
        setIsLoading(false);
      }
    } catch (err) {
      setError('Cannot connect to server. Make sure the backend is running on port 5000.');
      setIsLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <div className="login-icon">
            <QrCode size={24} />
          </div>
          <h1 className="login-title">Faculty Portal</h1>
          <p className="login-subtitle">Secure Smart Attendance System</p>
        </div>

        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="email">Email Address</label>
            <input
              type="email"
              id="email"
              name="email"
              className="form-input"
              value={formData.email}
              onChange={handleChange}
              placeholder="faculty@college.edu"
              autoComplete="email"
            />
          </div>

          <div className="form-group mb-2">
            <label className="form-label" htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              name="password"
              className="form-input"
              value={formData.password}
              onChange={handleChange}
              placeholder="••••••••"
              autoComplete="current-password"
            />
          </div>

          <div className="remember-me">
            <input type="checkbox" id="remember" name="remember" />
            <label htmlFor="remember">Remember me for 30 days</label>
          </div>

          <div className="form-actions">
            <button 
              type="submit" 
              className="btn btn-primary btn-login"
              disabled={isLoading}
            >
              {isLoading ? (
                <span>Signing in...</span>
              ) : (
                <>
                  <LogIn size={18} /> Sign In
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default FacultyLogin;
