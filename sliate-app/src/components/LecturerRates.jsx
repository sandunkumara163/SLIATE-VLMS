import React, { useState, useEffect } from 'react';
import Swal from 'sweetalert2';



const LecturerRates = ({ department, ati }) => {
  const [lecturers, setLecturers] = useState([]);
  const [sliateCategories, setSliateCategories] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedLecturer, setSelectedLecturer] = useState(null);
  const [formData, setFormData] = useState({
    highestQualification: '',
    experienceYears: 0,
    experienceMonths: 0,
    qualificationCategory: '',
    hourlyRate: 0,
    reason: ''
  });

  const fetchLecturers = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5000/api/lecturer?department=${encodeURIComponent(department)}&ati=${encodeURIComponent(ati)}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setLecturers(data);
      }
    } catch (error) {
      console.error("Error fetching lecturers:", error);
    }
  };

  const fetchGlobalSettings = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/auth/settings/gazette');
      if (res.ok) {
        const data = await res.json();
        if (data && data.paymentRates) {
          const mappedCategories = data.paymentRates.map(pr => ({
            label: pr.criteria,
            rate: Number(pr.rate)
          }));
          setSliateCategories(mappedCategories);
        }
      }
    } catch (err) { console.error("Error fetching global settings:", err); }
  };

  useEffect(() => {
    fetchGlobalSettings();
    if (department && ati) {
      fetchLecturers();
    }
  }, [department, ati]);

  const openModal = (lecturer) => {
    setSelectedLecturer(lecturer);
    setFormData({
      highestQualification: lecturer.highestQualification || '',
      experienceYears: lecturer.experienceYears || 0,
      experienceMonths: lecturer.experienceMonths || 0,
      qualificationCategory: lecturer.qualificationCategory || '',
      hourlyRate: lecturer.hourlyRate || 0,
      reason: ''
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedLecturer(null);
  };

  const handleCategoryChange = (e) => {
    const categoryLabel = e.target.value;
    const categoryInfo = sliateCategories.find(c => c.label === categoryLabel);
    setFormData({
      ...formData,
      qualificationCategory: categoryLabel,
      hourlyRate: categoryInfo ? categoryInfo.rate : 0
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5000/api/lecturer/assign-rate/${selectedLecturer._id}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify(formData)
      });
      
      if (response.ok) {
        Swal.fire("Success", "Rate assigned successfully!", "success");
        closeModal();
        fetchLecturers();
      } else {
        const err = await response.json();
        Swal.fire("Error", err.message || "Failed to update rate", "error");
      }
    } catch (error) {
      console.error("Error saving rate:", error);
      Swal.fire("Error", "Server error", "error");
    }
  };

  const isAlreadyAssigned = Boolean(selectedLecturer && selectedLecturer.hourlyRate > 0);
  const isEditing = Boolean(isAlreadyAssigned && selectedLecturer.hourlyRate !== formData.hourlyRate);
  const isSaveDisabled = isEditing && !formData.reason.trim();

  // Styles reused from existing design
  const contentStyle = {
    padding: '20px',
    background: 'var(--bg-primary)',
    minHeight: '100vh',
    color: 'var(--text-primary)'
  };

  const thStyle = { padding: '15px', color: 'var(--text-secondary)', fontWeight: 'bold' };
  const tdStyle = { padding: '15px', color: 'var(--text-primary)' };
  
  const modalOverlayStyle = {
    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
  };
  const modalContentStyle = {
    background: 'var(--bg-primary)', padding: '30px', borderRadius: '12px',
    maxWidth: '600px', width: '90%', maxHeight: '90vh', overflowY: 'auto',
    boxShadow: '0 10px 25px rgba(0,0,0,0.2)'
  };
  const inputStyle = { width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid var(--border-color)', outline: 'none', background: 'var(--bg-secondary)', color: 'var(--text-primary)', marginBottom: '15px', boxSizing: 'border-box' };

  return (
    <div style={contentStyle}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ color: '#0f766e', margin: 0 }}>Lecturer Salary Rates</h2>
      </div>

      <div style={{ backgroundColor: 'var(--card-bg)', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ backgroundColor: 'var(--bg-secondary)', borderBottom: '2px solid var(--border-color)' }}>
              <th style={thStyle}>Name</th>
              <th style={thStyle}>Email</th>
              <th style={thStyle}>Highest Qualification</th>
              <th style={thStyle}>Experience</th>
              <th style={thStyle}>Current Hourly Rate</th>
              <th style={thStyle}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {lecturers.map(lect => (
              <tr key={lect._id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                <td style={tdStyle}><strong>{lect.name}</strong></td>
                <td style={tdStyle}>{lect.email}</td>
                <td style={tdStyle}>{lect.highestQualification || 'Not Set'}</td>
                <td style={tdStyle}>
                  {lect.experienceYears || 0} Yrs, {lect.experienceMonths || 0} Mos
                </td>
                <td style={{...tdStyle, fontWeight: 'bold', color: '#0f766e'}}>
                  {lect.hourlyRate ? `Rs. ${lect.hourlyRate}` : 'Not Assigned'}
                </td>
                <td style={tdStyle}>
                  <button 
                    onClick={() => openModal(lect)}
                    style={{ background: '#0f766e', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}
                  >
                    Assign/Edit Rate
                  </button>
                </td>
              </tr>
            ))}
            {lecturers.length === 0 && (
              <tr><td colSpan="6" style={{ textAlign: 'center', padding: '30px', color: 'var(--text-secondary)' }}>No lecturers found in this department.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div style={modalOverlayStyle}>
          <div style={modalContentStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid var(--border-color)', paddingBottom: '10px', marginBottom: '20px' }}>
              <h2 style={{ margin: 0, color: '#0f766e' }}>Assign/Edit Rate - {selectedLecturer.name}</h2>
              <button onClick={closeModal} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-secondary)' }}>&times;</button>
            </div>

            <form onSubmit={handleSave}>
              <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '5px', color: 'var(--text-secondary)' }}>Highest Qualification</label>
              <input type="text" value={formData.highestQualification} onChange={(e) => setFormData({...formData, highestQualification: e.target.value})} style={{...inputStyle, opacity: !isAlreadyAssigned ? 0.7 : 1, cursor: !isAlreadyAssigned ? 'not-allowed' : 'text'}} disabled={!isAlreadyAssigned} required />

              <div style={{ display: 'flex', gap: '15px' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '5px', color: 'var(--text-secondary)' }}>Experience (Years)</label>
                  <input type="number" min="0" value={formData.experienceYears} onChange={(e) => setFormData({...formData, experienceYears: e.target.value})} style={{...inputStyle, opacity: !isAlreadyAssigned ? 0.7 : 1, cursor: !isAlreadyAssigned ? 'not-allowed' : 'text'}} disabled={!isAlreadyAssigned} required />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '5px', color: 'var(--text-secondary)' }}>Experience (Months)</label>
                  <input type="number" min="0" max="11" value={formData.experienceMonths} onChange={(e) => setFormData({...formData, experienceMonths: e.target.value})} style={{...inputStyle, opacity: !isAlreadyAssigned ? 0.7 : 1, cursor: !isAlreadyAssigned ? 'not-allowed' : 'text'}} disabled={!isAlreadyAssigned} required />
                </div>
              </div>

              <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '5px', color: 'var(--text-secondary)' }}>Qualification Category (SLIATE Criteria)</label>
              <select value={formData.qualificationCategory} onChange={handleCategoryChange} style={inputStyle} required>
                <option value="">-- Select Category --</option>
                {sliateCategories.map((cat, idx) => (
                  <option key={idx} value={cat.label}>{cat.label}</option>
                ))}
              </select>

              <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '5px', color: 'var(--text-secondary)' }}>Hourly Rate (Auto-filled)</label>
              <div style={{ position: 'relative', marginBottom: '15px' }}>
                <span style={{ position: 'absolute', left: '10px', top: '10px', fontWeight: 'bold', color: 'var(--text-primary)' }}>Rs.</span>
                <input type="number" value={formData.hourlyRate} disabled style={{...inputStyle, paddingLeft: '40px', fontWeight: 'bold', color: '#0f766e', backgroundColor: 'var(--bg-primary)', opacity: 0.8 }} />
              </div>

              {isEditing && (
                <>
                  <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '5px', color: '#dc2626' }}>Reason for Change (Required)</label>
                  <textarea 
                    value={formData.reason} 
                    onChange={(e) => setFormData({...formData, reason: e.target.value})} 
                    style={{...inputStyle, height: '80px', resize: 'vertical', borderColor: '#fca5a5'}} 
                    placeholder="Provide a valid reason for changing the rate..."
                    required
                  ></textarea>
                </>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button type="button" onClick={closeModal} style={{ padding: '10px 20px', borderRadius: '5px', border: '1px solid var(--border-color)', background: 'transparent', cursor: 'pointer', color: 'var(--text-primary)' }}>Cancel</button>
                <button type="submit" disabled={isSaveDisabled} style={{ background: '#0f766e', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '5px', fontWeight: 'bold', cursor: isSaveDisabled ? 'not-allowed' : 'pointer', opacity: isSaveDisabled ? 0.5 : 1 }}>
                  Save Rate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default LecturerRates;
