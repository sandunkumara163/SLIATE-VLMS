import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

function HodDash() {
  const navigate = useNavigate();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Modal eka (Popup eka) handle karanna
  const [selectedApp, setSelectedApp] = useState(null);

  // User ge details localStorage eken gannawa
  const user = JSON.parse(localStorage.getItem('user')) || {};
  const department = user.department || 'Your Department';

  useEffect(() => {
    fetchApplications();
  }, []);

  const fetchApplications = async () => {
    try {
      const token = localStorage.getItem('token');
      
      const response = await fetch('http://localhost:5000/api/applications/hod-applications', {
        headers: {
          'Authorization': `Bearer ${token}` // Guard ta token eka yawanawa
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch applications');
      }

      const data = await response.json();
      setApplications(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  return (
    <div style={{ backgroundColor: '#f4f6f9', minHeight: '100vh', fontFamily: 'Arial, sans-serif' }}>
      
      {/* ---------------- NAVBAR ---------------- */}
      <nav style={{ backgroundColor: '#004080', padding: '15px 30px', color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ margin: 0 }}>SLIATE HOD Portal</h2>
          <span style={{ fontSize: '14px', color: '#d4af37' }}>{department} Department</span>
        </div>
        <div>
          <span style={{ marginRight: '20px' }}>Welcome, {user.name}</span>
          <button onClick={handleLogout} style={logoutBtnStyle}>Logout</button>
        </div>
      </nav>

      {/* ---------------- MAIN CONTENT ---------------- */}
      <div style={{ padding: '30px', maxWidth: '1200px', margin: '0 auto' }}>
        <h2 style={{ color: '#333', marginBottom: '20px' }}>Visiting Lecturer Applications</h2>

        {loading ? (
          <p>Loading applications...</p>
        ) : error ? (
          <p style={{ color: 'red' }}>{error}</p>
        ) : applications.length === 0 ? (
          <div style={{ background: '#fff', padding: '30px', textAlign: 'center', borderRadius: '8px' }}>
            <p style={{ color: '#666', fontSize: '18px' }}>No applications received for your department yet.</p>
          </div>
        ) : (
          <div style={{ backgroundColor: '#fff', borderRadius: '8px', boxShadow: '0 2px 10px rgba(0,0,0,0.1)', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ backgroundColor: '#f8f9fa', borderBottom: '2px solid #dee2e6' }}>
                  <th style={thStyle}>Date</th>
                  <th style={thStyle}>Name</th>
                  <th style={thStyle}>Highest Qualification</th>
                  <th style={thStyle}>Experience</th>
                  <th style={thStyle}>Status</th>
                  <th style={thStyle}>Action</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((app) => (
                  <tr key={app._id} style={{ borderBottom: '1px solid #eee' }}>
                    <td style={tdStyle}>{new Date(app.appliedDate).toLocaleDateString()}</td>
                    <td style={tdStyle}>{app.firstName} {app.lastName}</td>
                    <td style={tdStyle}>{app.highestQualification}</td>
                    <td style={tdStyle}>{app.experienceYears} Years</td>
                    <td style={tdStyle}>
                      <span style={statusBadgeStyle(app.status)}>{app.status}</span>
                    </td>
                    <td style={tdStyle}>
                      <button onClick={() => setSelectedApp(app)} style={viewBtnStyle}>View Details</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ---------------- MODAL / POPUP ---------------- */}
      {/* ---------------- MODAL / POPUP ---------------- */}
      {selectedApp && (
        <div style={modalOverlayStyle}>
          <div style={modalContentStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #ccc', paddingBottom: '10px', marginBottom: '20px' }}>
              <h2 style={{ margin: 0, color: '#004080' }}>Application Details</h2>
              <button onClick={() => setSelectedApp(null)} style={closeBtnStyle}>✖</button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
              <div>
                <p><strong>Name:</strong> {selectedApp.firstName} {selectedApp.lastName}</p>
                <p><strong>Email:</strong> {selectedApp.email}</p>
                <p><strong>Phone:</strong> {selectedApp.phone}</p>
                <p><strong>NIC:</strong> {selectedApp.nic}</p>
              </div>
              <div>
                <p><strong>Qualification:</strong> {selectedApp.highestQualification}</p>
                <p><strong>University:</strong> {selectedApp.university}</p>
                <p><strong>Experience:</strong> {selectedApp.experienceYears} Years</p>
                <p><strong>Subjects:</strong> {selectedApp.subjects}</p>
              </div>
            </div>

            {/* --- ALUTH: View CV Kalla --- */}
            <div style={{ marginTop: '20px', padding: '15px', backgroundColor: '#f8f9fa', borderRadius: '8px', borderLeft: '4px solid #004080', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 'bold', color: '#333' }}>Applicant's CV Document:</span>
              <a 
                href={`http://localhost:5000/uploads/${selectedApp.cvFile}`} 
                target="_blank" 
                rel="noopener noreferrer"
                style={{ backgroundColor: '#17a2b8', color: 'white', padding: '8px 15px', textDecoration: 'none', borderRadius: '5px', fontWeight: 'bold' }}
              >
                📄 View / Download CV
              </a>
            </div>

            <div style={{ marginTop: '25px', display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button style={{ ...actionBtnStyle, backgroundColor: '#28a745' }}>Accept for Interview</button>
              <button style={{ ...actionBtnStyle, backgroundColor: '#dc3545' }}>Reject</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

// ---- STYLES ----
const thStyle = { padding: '15px', color: '#495057', fontWeight: 'bold' };
const tdStyle = { padding: '15px', color: '#333' };

const statusBadgeStyle = (status) => ({
  padding: '5px 10px',
  borderRadius: '20px',
  fontSize: '12px',
  fontWeight: 'bold',
  backgroundColor: status === 'Pending' ? '#fff3cd' : status === 'Accepted' ? '#d1e7dd' : '#f8d7da',
  color: status === 'Pending' ? '#856404' : status === 'Accepted' ? '#0f5132' : '#842029',
});

const logoutBtnStyle = { backgroundColor: 'transparent', border: '1px solid white', color: 'white', padding: '5px 15px', borderRadius: '5px', cursor: 'pointer' };
const viewBtnStyle = { backgroundColor: '#004080', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '5px', cursor: 'pointer' };
const closeBtnStyle = { background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: '#666' };
const actionBtnStyle = { color: 'white', border: 'none', padding: '10px 20px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' };

const modalOverlayStyle = { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center' };
const modalContentStyle = { backgroundColor: '#fff', padding: '30px', borderRadius: '10px', width: '600px', maxWidth: '90%' };

export default HodDash;