import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { QrCode, LogIn, Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { api } from '../../api';
import '../../styles/login.css';

const FacultyLogin = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (error) setError('');
  };

  const togglePasswordVisibility = (e) => {
    e.preventDefault();
    setShowPassword(!showPassword);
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
    <div className="login-page-container">
      {/* Left Promo Panel (40% width) - Hidden on Mobile */}
      <div className="login-promo-panel">
        <div className="login-promo-shapes">
          <div className="promo-shape shape-1"></div>
          <div className="promo-shape shape-2"></div>
        </div>
        <div className="login-promo-content">
          <div className="login-logo-container">
            <QrCode size={36} color="#ffffff" />
          </div>
          <h1 className="login-promo-title">QR Attendance</h1>
          <p className="login-promo-tagline">Smart • Secure • Location Verified</p>
          <p className="login-promo-desc">
            Manage attendance using secure QR verification, real-time scanning, and live dashboard analytics.
          </p>
        </div>
      </div>

      {/* Right Form Panel (60% width) */}
      <div className="login-form-panel">
        <div className="login-card">
          <div className="login-header">
            <h1 className="login-title">Faculty Portal</h1>
            <p className="login-subtitle">Sign in to manage your classes</p>
          </div>

          {error && <div className="error-message">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="email">Email Address</label>
              <div className="form-input-container">
                <Mail size={18} className="form-input-icon" />
                <input
                  type="email"
                  id="email"
                  name="email"
                  className="form-input"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="faculty@college.edu"
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: '1.25rem' }}>
              <label className="form-label" htmlFor="password">Password</label>
              <div className="form-input-container">
                <Lock size={18} className="form-input-icon" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  name="password"
                  className="form-input"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  required
                />
                <button 
                  type="button" 
                  onClick={togglePasswordVisibility} 
                  className="form-input-icon-right"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="login-options-row">
              <label className="remember-me" htmlFor="remember">
                <input type="checkbox" id="remember" name="remember" />
                <span>Remember me</span>
              </label>
              <a href="#" className="forgot-password-link" onClick={(e) => e.preventDefault()}>
                Forgot password?
              </a>
            </div>

            <button 
              type="submit" 
              className="btn-login"
              disabled={isLoading}
            >
              {isLoading ? (
                <span>Signing in...</span>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                  <LogIn size={16} />
                  <span>Sign In</span>
                </div>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default FacultyLogin;
