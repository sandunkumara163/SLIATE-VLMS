import React from 'react';
import { useNavigate } from 'react-router-dom';

function LecturerDash() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user'));

  const handleLogout = () => {
    localStorage.removeItem('user');
    navigate('/login');
  };

  return (
    <div style={{ padding: '50px', textAlign: 'center' }}>
      <h1 style={{ color: 'blue' }}>Lecturer Dashboard 👨‍🏫</h1>
      <h3>Welcome, {user?.name}</h3>
      <p>Only Lecturers can see this page!</p>
      <button onClick={handleLogout} style={{ padding: '10px', marginTop: '20px', cursor: 'pointer' }}>Logout</button>
    </div>
  );
}

export default LecturerDash;