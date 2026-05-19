import React, { useState, useEffect } from 'react';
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
          
          {/* --- ALUTH: Menu eka open nam 'active' class eka add wenawa --- */}
          <div className={`nav-links ${isMobileMenuOpen ? 'active' : ''}`}>
            {/* onClick damma link ekak obuwama menu eka auto close wenna */}
            <Link to="/" onClick={() => setIsMobileMenuOpen(false)}>Home</Link>
            <a href="/#about" onClick={() => setIsMobileMenuOpen(false)}>About</a>
            <a href="/#gallery" onClick={() => setIsMobileMenuOpen(false)}>Gallery</a>
            <Link to="/vacancies" onClick={() => setIsMobileMenuOpen(false)}>Vacancies</Link>
          </div>
          
          <div className={`nav-btn-container ${isMobileMenuOpen ? 'active' : ''}`}>
            <Link to="/login" className="login-btn-modern" onClick={() => setIsMobileMenuOpen(false)}>Login Portal</Link>
          </div>
          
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
              <a href="#" className="forgot-psw">Forgot password?</a>
            </div>

            <div className="btn-group2">
              <button type="reset" className="btn-outline">Clear</button>
              <button type="submit" className="btn-primary">Sign In</button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}

export default Login;