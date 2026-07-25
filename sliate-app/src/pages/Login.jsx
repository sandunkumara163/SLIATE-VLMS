import React, { useState, useEffect } from 'react';
import ThemeToggle from '../components/ThemeToggle';
import { Link, useNavigate } from 'react-router-dom';
import '../assets/style.css'; 

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [scrolled, setScrolled] = useState(false);
  
  // --- ALUTH: Mobile menu eka open/close karanna state eka ---
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg(''); 

    try {
      const response = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, psw: password }),
      });

      const data = await response.json();

      if (response.ok) {
        localStorage.setItem('user', JSON.stringify(data.user));
        localStorage.setItem('token', data.token); 
        
        const userRole = data.user.role;
        
        if (userRole === 'lecturer') {
          navigate('/lecturers');
        } else if (userRole === 'hod') {
          navigate('/hodDash');
        } else if (userRole === 'admin') {
          navigate('/adminDash');
        } else if (userRole === 'registrar') {
          navigate('/registrarDash');
        } else {
          navigate('/'); 
        }
      } else {
        setErrorMsg(data.message || 'Invalid credentials');
      }
    } catch (error) {
      console.error("Fetch error:", error);
      setErrorMsg("Failed to connect to the server. Please check if the backend is running.");
    }
  };

  const handleReset = () => {
    setEmail('');
    setPassword('');
    setErrorMsg('');
  };

  return (
    <>
      <nav className={`navbar navbar-solid ${scrolled ? 'scrolled' : ''}`}>
        <div className="navbarul">
          
          {/* --- ALUTH: Logo ekayi Hamburger icon ekayi ekata damma --- */}
          <div className="nav-mobile-header">
            <Link to="/">
              <img src="/images/logo.png" alt="SLIATE Logo" className="nav-logo" />
            </Link>
            {/* Hamburger Icon eka */}
            <div className="mobile-menu-icon" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
              {isMobileMenuOpen ? '✖' : '☰'}
            </div>
          </div>
          
          <div className="nav-links">
            <Link to="/">Home</Link>
            <a href="/#about">About</a>
            <a href="/#gallery">Gallery</a>
            <Link to="/vacancies">Vacancies</Link>
          </div>
          
          <div className="nav-btn-container">
            <Link to="/login" className="login-btn-modern">Login Portal</Link>
          
            <ThemeToggle />
          </div>

          {/* Mobile Sidebar (Phone ekedi slide wela ena eka) */}
          <div className={`nav-sidebar ${isMobileMenuOpen ? 'open' : ''}`}>
            <div className="sidebar-top">
              <img src="/images/logo.png" alt="SLIATE" className="sidebar-logo-img" />
              <span className="close-sidebar" onClick={() => setIsMobileMenuOpen(false)}>×</span>
            </div>
            <div className="nav-links-container">
              <Link to="/" onClick={() => setIsMobileMenuOpen(false)}>Home</Link>
              <a href="/#about" onClick={() => setIsMobileMenuOpen(false)}>About</a>
              <a href="/#gallery" onClick={() => setIsMobileMenuOpen(false)}>Gallery</a>
              <Link to="/vacancies" onClick={() => setIsMobileMenuOpen(false)}>Vacancies</Link> 
              <Link to="/login" className="sidebar-login-btn" onClick={() => setIsMobileMenuOpen(false)}>Login Portal</Link>
            </div>
          </div>

          {/* Mobile Overlay */}
          {isMobileMenuOpen && <div className="menu-overlay" onClick={() => setIsMobileMenuOpen(false)}></div>}
          
        </div>
      </nav>

      <div className="login-wrapper">
        <div className="loginfrm reveal active">
          <div className="login-header">
            <h2>Welcome Back</h2>
            <p>Please enter your credentials to sign in</p>
          </div>
          
          {errorMsg && (
            <div className="error-alert">
              <i className="fas fa-exclamation-circle"></i> {errorMsg}
            </div>
          )}

          <form onSubmit={handleLogin} onReset={handleReset}>
            <div className="input-group">
              <label htmlFor="email">Email Address</label>
              <div className="input-icon">
                <i className="fas fa-envelope"></i>
                <input 
                  type="email" 
                  id="email" 
                  placeholder="Enter your email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required 
                />
              </div>
            </div>

            <div className="input-group">
              <label htmlFor="psw">Password</label>
              <div className="input-icon">
                <i className="fas fa-lock"></i>
                <input 
                  type="password" 
                  id="psw" 
                  placeholder="Enter your password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required 
                />
              </div>
            </div>

            <div className="login-options">
              <label className="checkbox-container">
                <input type="checkbox" defaultChecked name="remember" />
                <span className="checkmark"></span>
                Remember me
              </label>
              <a href="mailto:info@sliate.lk?subject=Password Reset Request" className="forgot-psw">Forgot password?</a>
            </div>

            <div className="btn-group2">
              <button type="reset" className="btn-primary" style={{ backgroundColor: "#ffffff", color: "#001f4d", border: "1px solid #cbd5e1", marginRight: "15px" }}>Clear</button>
              <button type="submit" className="btn-primary">Sign In</button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}

export default Login;