import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Swal from 'sweetalert2';

const SubjectManagement = ({ department, ati }) => {
  const [subjects, setSubjects] = useState([]);
  const [expandedGroups, setExpandedGroups] = useState({});
  const [formData, setFormData] = useState({
    subjectName: '',
    subjectCode: '',
    year: '1st Year',
    semester: 'Semester 1',
    requiredLecturers: 1,
    totalSemesterHours: 60
  });

  const fetchSubjects = async () => {
    try {
      const res = await axios.get(`http://localhost:5000/api/subjects?department=${department}&ati=${ati}`);
      setSubjects(res.data);
    } catch (err) {
      console.error(err);
      Swal.fire('Error', 'Failed to fetch subjects', 'error');
    }
  };

  useEffect(() => {
    if (department && ati) {
      fetchSubjects();
    }
  }, [department, ati]);

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:5000/api/subjects', { ...formData, department, ati });
      Swal.fire('Success', 'Subject created successfully', 'success');
      setFormData({ subjectName: '', subjectCode: '', year: '1st Year', semester: 'Semester 1', requiredLecturers: 1, totalSemesterHours: 60 });
      fetchSubjects();
    } catch (err) {
      const msg = err.response?.data?.message || 'Error creating subject';
      Swal.fire('Error', msg, 'error');
    }
  };

  const handleDelete = async (id) => {
    const confirm = await Swal.fire({ title: 'Are you sure?', icon: 'warning', showCancelButton: true, confirmButtonColor: '#dc2626' });
    if (confirm.isConfirmed) {
      try {
        await axios.delete(`http://localhost:5000/api/subjects/${id}`);
        fetchSubjects();
        Swal.fire('Deleted', 'Subject deleted', 'success');
      } catch (err) {
        Swal.fire('Error', 'Failed to delete subject', 'error');
      }
    }
  };

  const handleTogglePermanent = async (id) => {
    try {
      await axios.put(`http://localhost:5000/api/subjects/${id}/toggle-permanent`);
      fetchSubjects();
      Swal.fire({ title: 'Updated!', text: 'Coverage status updated.', icon: 'success', timer: 1000, showConfirmButton: false });
    } catch (err) {
      Swal.fire('Error', 'Failed to update subject', 'error');
    }
  };

  const toggleGroup = (key) => {
    setExpandedGroups(prev => ({...prev, [key]: !prev[key]}));
  };

  // Group subjects by Year -> Semester
  const groupedSubjects = subjects.reduce((acc, sub) => {
    const key = `${sub.year} - ${sub.semester}`;
    if (!acc[key]) acc[key] = [];
    acc[key].push(sub);
    return acc;
  }, {});

  const renderProgressBar = (assigned, required, isPermanent) => {
    const effectiveAssigned = isPermanent ? required : assigned;
    const percentage = Math.min((effectiveAssigned / required) * 100, 100);
    const color = percentage >= 100 ? '#16a34a' : percentage >= 50 ? '#f59e0b' : '#ef4444';
    
    return (
      <div style={{ marginTop: '10px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: '#64748b', marginBottom: '5px' }}>
          <span>{isPermanent ? 'Covered by Permanent Staff' : `Assigned: ${assigned} / ${required}`}</span>
          <span style={{ fontWeight: 'bold', color }}>{percentage >= 100 ? (isPermanent ? '🟢 OK (Perm)' : '🟢 OK') : '🔴 Needs Attention'}</span>
        </div>
        <div style={{ width: '100%', backgroundColor: '#e2e8f0', borderRadius: '10px', height: '8px', overflow: 'hidden' }}>
          <div style={{ width: `${percentage}%`, backgroundColor: color, height: '100%', transition: 'width 0.5s ease-in-out' }}></div>
        </div>
      </div>
    );
  };

  // Calculate Dashboard Stats
  const totalSubjects = subjects.length;
  let totalRequired = 0;
  let totalAssigned = 0;
  let totalVacancies = 0;

  subjects.forEach(sub => {
    totalRequired += sub.requiredLecturers;
    if (sub.coveredByPermanent) {
      totalAssigned += sub.requiredLecturers;
    } else {
      totalAssigned += sub.assignedLecturers;
      totalVacancies += Math.max(0, sub.requiredLecturers - sub.assignedLecturers);
    }
  });


  return (
    <div style={{ padding: '20px', background: 'var(--card-bg)', borderRadius: '12px', boxShadow: 'var(--shadow-sm)', color: 'var(--text-primary)' }}>
      <h2 style={{ color: 'var(--accent-blue)', marginBottom: '20px', borderBottom: '2px solid var(--border-color)', paddingBottom: '10px' }}>Subject & Vacancy Management</h2>
      
      {/* Stats Dashboard */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '30px' }}>
        <div style={{ background: 'var(--bg-secondary)', padding: '20px', borderRadius: '8px', border: '1px solid var(--border-color)', textAlign: 'center' }}>
          <h3 style={{ margin: '0 0 10px 0', color: 'var(--text-secondary)', fontSize: '1rem' }}>Total Subjects</h3>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--accent-blue)' }}>{totalSubjects}</div>
        </div>
        <div style={{ background: 'var(--bg-secondary)', padding: '20px', borderRadius: '8px', border: '1px solid var(--border-color)', textAlign: 'center' }}>
          <h3 style={{ margin: '0 0 10px 0', color: 'var(--text-secondary)', fontSize: '1rem' }}>Required Lecturers</h3>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--accent-blue)' }}>{totalRequired}</div>
        </div>
        <div style={{ background: 'var(--bg-secondary)', padding: '20px', borderRadius: '8px', border: '1px solid var(--border-color)', textAlign: 'center' }}>
          <h3 style={{ margin: '0 0 10px 0', color: 'var(--text-secondary)', fontSize: '1rem' }}>Total Assigned</h3>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--accent-green)' }}>{totalAssigned}</div>
        </div>
        <div style={{ background: 'var(--bg-secondary)', padding: '20px', borderRadius: '8px', border: '1px solid var(--border-color)', textAlign: 'center' }}>
          <h3 style={{ margin: '0 0 10px 0', color: 'var(--text-secondary)', fontSize: '1rem' }}>Vacancies Left</h3>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--accent-red)' }}>{totalVacancies}</div>
        </div>
      </div>
      
      {/* Form to Add Subject */}
      <form onSubmit={handleSubmit} style={{ background: 'var(--bg-secondary)', padding: '20px', borderRadius: '8px', marginBottom: '30px', border: '1px solid var(--border-color)' }}>
        <h3 style={{ marginTop: 0, color: 'var(--text-primary)' }}>Add New Subject</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Subject Name</label>
            <input type="text" name="subjectName" value={formData.subjectName} onChange={handleInputChange} required style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid var(--border-color)', background: 'var(--card-bg)', color: 'var(--text-primary)' }} />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Subject Code</label>
            <input type="text" name="subjectCode" value={formData.subjectCode} onChange={handleInputChange} required style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid var(--border-color)', background: 'var(--card-bg)', color: 'var(--text-primary)' }} />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Year</label>
            <select name="year" value={formData.year} onChange={handleInputChange} style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid var(--border-color)', background: 'var(--card-bg)', color: 'var(--text-primary)' }}>
              <option value="1st Year">1st Year</option>
              <option value="2nd Year">2nd Year</option>
              <option value="3rd Year">3rd Year</option>
              <option value="4th Year">4th Year</option>
            </select>
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Semester</label>
            <select name="semester" value={formData.semester} onChange={handleInputChange} style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid var(--border-color)', background: 'var(--card-bg)', color: 'var(--text-primary)' }}>
              <option value="Semester 1">Semester 1</option>
              <option value="Semester 2">Semester 2</option>
            </select>
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Required Lecturers</label>
            <input type="number" min="1" name="requiredLecturers" value={formData.requiredLecturers} onChange={handleInputChange} required style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid var(--border-color)', background: 'var(--card-bg)', color: 'var(--text-primary)' }} />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Total Semester Hours</label>
            <input type="number" min="15" name="totalSemesterHours" value={formData.totalSemesterHours} onChange={handleInputChange} required style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid var(--border-color)', background: 'var(--card-bg)', color: 'var(--text-primary)' }} />
          </div>
        </div>
        <div style={{ marginTop: '15px', textAlign: 'right' }}>
          <button type="submit" style={{ background: 'var(--accent-blue)', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '5px', fontWeight: 'bold', cursor: 'pointer' }}>+ Add Subject</button>
        </div>
      </form>

      {/* List of Subjects */}
      <div>
        {Object.keys(groupedSubjects).sort().map(groupKey => {
          const isExpanded = expandedGroups[groupKey] !== false; // Default to true if undefined
          return (
            <div key={groupKey} style={{ marginBottom: '15px', background: 'var(--card-bg)', borderRadius: '8px', border: '1px solid var(--border-color)', overflow: 'hidden' }}>
              <div 
                onClick={() => toggleGroup(groupKey)} 
                style={{ background: 'var(--bg-secondary)', padding: '15px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', borderBottom: isExpanded ? '1px solid var(--border-color)' : 'none' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <i className={`fas fa-chevron-${isExpanded ? 'down' : 'right'}`} style={{ color: 'var(--text-secondary)', width: '15px', textAlign: 'center' }}></i>
                  <h3 style={{ margin: 0, color: 'var(--accent-blue)', fontSize: '1.1rem' }}>{groupKey}</h3>
                </div>
                <span style={{ background: 'rgba(56, 189, 248, 0.1)', color: 'var(--accent-blue)', padding: '4px 10px', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 'bold' }}>{groupedSubjects[groupKey].length} Subjects</span>
              </div>
              
              {isExpanded && (
                <div style={{ padding: '20px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '15px' }}>
                    {groupedSubjects[groupKey].map(sub => (
                      <div key={sub._id} style={{ background: 'var(--bg-primary)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '15px', position: 'relative' }}>
                        <button onClick={() => handleDelete(sub._id)} style={{ position: 'absolute', top: '10px', right: '10px', background: 'transparent', border: 'none', color: 'var(--accent-red)', cursor: 'pointer', fontSize: '1.2rem' }}><i className="fas fa-trash"></i></button>
                        <div style={{ fontWeight: 'bold', fontSize: '1.1rem', color: 'var(--text-primary)', marginBottom: '5px' }}>{sub.subjectName}</div>
                        <div style={{ display: 'flex', gap: '10px', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '10px', flexWrap: 'wrap' }}>
                          <span style={{ background: 'var(--bg-secondary)', padding: '3px 8px', borderRadius: '4px', border: '1px solid var(--border-color)' }}>Code: {sub.subjectCode}</span>
                          <span style={{ background: 'var(--bg-secondary)', padding: '3px 8px', borderRadius: '4px', border: '1px solid var(--border-color)' }}>Total Hours: {sub.totalSemesterHours || 60}</span>
                        </div>
                        {renderProgressBar(sub.assignedLecturers, sub.requiredLecturers, sub.coveredByPermanent)}
                        
                        <button 
                          onClick={() => handleTogglePermanent(sub._id)} 
                          style={{ marginTop: '15px', width: '100%', padding: '8px', background: sub.coveredByPermanent ? 'var(--bg-secondary)' : 'rgba(56, 189, 248, 0.1)', color: sub.coveredByPermanent ? 'var(--text-secondary)' : 'var(--accent-blue)', border: '1px solid var(--border-color)', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.85rem', transition: 'background 0.2s' }}
                        >
                          <i className={`fas ${sub.coveredByPermanent ? 'fa-times' : 'fa-check'}`} style={{ marginRight: '5px' }}></i>
                          {sub.coveredByPermanent ? 'Remove Perm Override' : 'Mark Covered by Perm Staff'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {subjects.length === 0 && <p style={{ color: '#64748b' }}>No subjects added yet.</p>}
      </div>
    </div>
  );
};

export default SubjectManagement;
