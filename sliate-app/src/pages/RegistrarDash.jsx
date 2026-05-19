import React from 'react';
import { useNavigate } from 'react-router-dom';

function RegistrarDash() {
  const navigate = useNavigate();
  // LocalStorage eken user ge data gannawa
  const user = JSON.parse(localStorage.getItem('user'));

  const handleLogout = () => {
    localStorage.removeItem('user');
    navigate('/login');
  };

  return (
    <div style={{ padding: '50px', textAlign: 'center', backgroundColor: '#fdfbfb', minHeight: '100vh' }}>
      <div style={{ maxWidth: '600px', margin: '0 auto', background: 'white', padding: '30px', borderRadius: '15px', boxShadow: '0 4px 8px rgba(0,0,0,0.1)' }}>
        
        <h1 style={{ color: '#27ae60', borderBottom: '3px solid #2ecc71', paddingBottom: '10px' }}>
          📋 Registrar Dashboard
        </h1>
        
        <h3 style={{ color: '#2c3e50', marginTop: '20px' }}>
          Welcome, {user?.name || "Registrar"}
        </h3>
        
        <div style={{ margin: '30px 0', padding: '20px', backgroundColor: '#eafaf1', borderRadius: '10px', textAlign: 'left' }}>
          <h4 style={{ margin: '0 0 10px 0', color: '#27ae60' }}>Pending Tasks:</h4>
          <ul style={{ margin: 0, color: '#555', lineHeight: '1.6' }}>
            <li>Verify new student registrations (12 Pending)</li>
            <li>Issue official transcripts for 3rd year</li>
            <li>Update academic calendar for the new semester</li>
          </ul>
        </div>

        <button 
          onClick={handleLogout} 
          style={{ 
            padding: '10px 25px', 
            backgroundColor: '#34495e', 
            color: 'white', 
            border: 'none', 
            borderRadius: '5px', 
            fontSize: '16px',
            cursor: 'pointer',
            transition: 'background 0.3s'
          }}
          onMouseOver={(e) => e.target.style.backgroundColor = '#2c3e50'}
          onMouseOut={(e) => e.target.style.backgroundColor = '#34495e'}
        >
          Logout
        </button>

      </div>
    </div>
  );
}

export default RegistrarDash;