import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import '../assets/style.css'; 

function Home() {
  const [modalData, setModalData] = useState({ isOpen: false, src: '', alt: '' });
  const [showTopBtn, setShowTopBtn] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // --- ALUTH: News bar ekata data ganna state eka ---
  const [newsText, setNewsText] = useState("Loading latest updates...");

  // API eken settings genna ganna effect eka
  useEffect(() => {
    fetch('http://localhost:5000/api/auth/settings/gazette')
      .then(res => res.json())
      .then(data => {
        if (data && data.year && data.semester) {
          // Admin save karapu data walin lassanata text eka hadanawa
          setNewsText(`🚨 New Vacancies Updated for Visiting Lecturers — Academic Year ${data.year} (${data.semester}). Apply on or before ${data.closingDate}! 🚨`);
        } else {
          setNewsText("New vacancies updated for Visiting Lecturers. Check the Vacancies portal for more info.");
        }
      })
      .catch(err => {
        console.error("Failed to load settings:", err);
        setNewsText("New vacancies updated for Visiting Lecturers.");
      });
  }, []);

  // Scroll animations effect eka
  useEffect(() => {
    const handleScroll = () => {
      setShowTopBtn(window.scrollY > 300);
      setScrolled(window.scrollY > 50); 
      
      const reveals = document.querySelectorAll('.reveal');
      for (let i = 0; i < reveals.length; i++) {
        const windowHeight = window.innerHeight;
        const elementTop = reveals[i].getBoundingClientRect().top;
        const elementVisible = 150;
        
        if (elementTop < windowHeight - elementVisible) {
          reveals[i].classList.add('active');
        }
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const openModal = (src, alt) => setModalData({ isOpen: true, src, alt });
  const closeModal = () => setModalData({ isOpen: false, src: '', alt: '' });
  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  return (
    <>
   {/* Modern Dynamic Navbar */}
      <nav className={`navbar ${scrolled ? 'scrolled' : ''}`}>
        <div className="navbarul"> 
          
          {/* Logo & Mobile Hamburger */}
          <div className="nav-mobile-header">
            <Link to="/"><img src="/images/logo.png" alt="SLIATE Logo" className="nav-logo" /></Link>
            <div className="mobile-menu-icon" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
              {isMobileMenuOpen ? '✖' : '☰'}
            </div>
          </div>

          {/* ========================================================= */}
          {/* ME KALLA THAMA MISS WELA THIBBE! (Desktop Nav Links) */}
          {/* ========================================================= */}
          <div className="nav-links">
            <Link to="/">Home</Link>
            <a href="#about">About</a>
            <a href="#gallery">Gallery</a>
            <Link to="/vacancies">Vacancies</Link>
          </div>
          <div className="nav-btn-container">
            <Link to="/login" className="login-btn-modern">Login Portal</Link>
          </div>
          {/* ========================================================= */}

          {/* Mobile Sidebar (Phone ekedi slide wela ena eka) */}
          <div className={`nav-sidebar ${isMobileMenuOpen ? 'open' : ''}`}>
            <div className="sidebar-top">
              <img src="/images/logo.png" alt="SLIATE" className="sidebar-logo-img" />
              <span className="close-sidebar" onClick={() => setIsMobileMenuOpen(false)}>×</span>
            </div>
            <div className="nav-links-container">
              <Link to="/" onClick={() => setIsMobileMenuOpen(false)}>Home</Link>
              <a href="#about" onClick={() => setIsMobileMenuOpen(false)}>About</a>
              <a href="#gallery" onClick={() => setIsMobileMenuOpen(false)}>Gallery</a>
              <Link to="/vacancies" onClick={() => setIsMobileMenuOpen(false)}>Vacancies</Link> 
              <Link to="/login" className="sidebar-login-btn" onClick={() => setIsMobileMenuOpen(false)}>Login Portal</Link>
            </div>
          </div>

          {/* Mobile Overlay */}
          {isMobileMenuOpen && <div className="menu-overlay" onClick={() => setIsMobileMenuOpen(false)}></div>}
        
        </div>
      </nav>

      {/* Modern Hero Section with Background */}
      <section className="hero-section">
        <div className="hero-overlay"></div>
        <div className="hero-content">
          <div className="badge">Welcome to Excellence</div>
          <h1 className="hero-title">Visiting Lecturers <br/><span className="text-gold">Management System</span></h1>
          <p className="hero-subtitle">To Become the Centre of Excellence in Technological Education</p>
          <div className="hero-buttons">
            <Link to="/login" className="btn-primary">Get Started</Link>
            <a href="#about" className="btn-secondary">Explore More</a>
          </div>
        </div>
      </section>

      {/* Floating Quick Stats */}
      <div className="floating-stats container reveal">
        <div className="stat-card">
          <h2>10+</h2>
          <p>Campuses</p>
        </div>
        <div className="stat-card">
          <h2>500+</h2>
          <p>Lecturers</p>
        </div>
        <div className="stat-card">
          <h2>10k+</h2>
          <p>Students</p>
        </div>
      </div>

      {/* Glassmorphism About Section */}
      <section id="about" className="about-modern container reveal">
        <div className="about-text">
          <span className="section-subtitle">Discover SLIATE</span>
          <h2>Empowering The Next Generation</h2>
          <p>SLIATE.lk is your premium online portal to explore the Sri Lanka Institute of Advanced Technological Education. We connect students, faculty, and stakeholders through a seamless digital experience, fostering innovation and academic brilliance.</p>
          <div className="quick-access-grid">
            <a href="https://sliate.ac.lk" target="_blank" rel="noopener noreferrer" className="quick-card">
              <i className="fas fa-globe icon-gold"></i>
              <span>Main Website</span>
            </a>
            <a href="https://lms.sliate.ac.lk" target="_blank" rel="noopener noreferrer" className="quick-card">
              <i className="fas fa-laptop-code icon-blue"></i>
              <span>LMS Portal</span>
            </a>
          </div>
        </div>
        <div className="about-image">
          <img src="/images/image5.jpg" alt="SLIATE Campus" className="rounded-image shadow-lg" />
        </div>
      </section>

      {/* Modern Grid Gallery */}
 {/* Modern Grid Gallery */}
<section id="gallery" className="gallery-modern container reveal">
  <div className="section-header text-center">
    <span className="section-subtitle">Our Environment</span>
    <h2>Campus Gallery</h2>
  </div>
  
  <div className="bento-grid">
    {/* WENAS KALA: 
        e.target wenuwata kelinma image path eka openModal function ekata damma.
        Ethakota overlay eka click kalath image eka lassanata open wenawa.
    */}
    <div className="bento-item item-1" onClick={() => openModal('/images/image.jpeg', 'Campus Event')}>
      <img src="/images/image.jpeg" alt="Campus Event" />
      <div className="bento-overlay"><span>View Image</span></div>
    </div>

    <div className="bento-item item-2" onClick={() => openModal('/images/image2.jpeg', 'Students')}>
      <img src="/images/image2.jpeg" alt="Students" />
      <div className="bento-overlay"><span>View Image</span></div>
    </div>

    <div className="bento-item item-3" onClick={() => openModal('/images/image3.jpg', 'Building')}>
      <img src="/images/image3.jpg" alt="Building" />
      <div className="bento-overlay"><span>View Image</span></div>
    </div>

    <div className="bento-item item-4" onClick={() => openModal('/images/image4.jpg', 'Lab')}>
      <img src="/images/image4.jpg" alt="Lab" />
      <div className="bento-overlay"><span>View Image</span></div>
    </div>
  </div>
</section>

      {/* Modal */}
      {modalData.isOpen && (
        <div className="modal-glass" onClick={closeModal}>
          <span className="close-modern" onClick={closeModal}>&times;</span>
          <img className="modal-img-modern" src={modalData.src} alt={modalData.alt} onClick={(e) => e.stopPropagation()} />
        </div>
      )}

      {/* Modern Footer */}
      <footer className="footer-modern">
        {/* ========================================================= */}
        {/* WENAS KALA: Dynamic News Ticker Section */}
        {/* ========================================================= */}
        <div className="news-ticker-modern">
          <div className="ticker-content">
            <span className="ticker-badge">LATEST</span>
            {/* Hardcoded text eka wenuwata newsText state eka damma */}
            <marquee>{newsText}</marquee>
          </div>
        </div>

        <div className="container footer-grid">
          <div className="footer-brand">
            <img src="/images/logo.png" alt="SLIATE" className="footer-logo" />
            <p>Your technical education partner in Sri Lanka. Connect with us for the latest updates.</p>
            <div className="social-circles">
              <a href="https://web.facebook.com/sliate.ac.lk"><i className="fab fa-facebook-f"></i></a>
              <a href="https://x.com/sliateofficial"><i className="fab fa-twitter"></i></a>
              <a href="https://www.linkedin.com"><i className="fab fa-linkedin-in"></i></a>
            </div>
          </div>
          
          <div className="footer-links">
            <h3>Quick Links</h3>
            <ul>
              <li><a href="#about">About Us</a></li>
              <li><a href="/vacancies">Careers</a></li>
              <li><a href="/login">Lecturer Portal</a></li>
            </ul>
          </div>

          <div className="footer-contact">
    <h3>Contact Us</h3>
    <p>
        <i className="fas fa-envelope"></i> 
        <a href="mailto:info@sliate.lk">info@sliate.lk</a>
    </p>
    <p><i className="fas fa-phone"></i> +94 11 123 4567</p>
    <p><i className="fas fa-map-marker-alt"></i> Colombo, Sri Lanka</p>
</div>
        </div>
        <div className="footer-bottom">
          <p>&copy; 2026 SLIATE.lk. @Bhagya Creation.</p>
        </div>
      </footer>

      {/* Magic Top Button */}
      <button 
        id="magicTopBtn" 
        className={showTopBtn ? 'visible' : ''} 
        onClick={scrollToTop}
      >
        <i className="fas fa-arrow-up"></i>
      </button>
    </>
  );
}

export default Home;