import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Swal from 'sweetalert2';

function UploadNotes({ uniqueSubjects, allSubjectsMap, lecturerId, department }) {
  const [selectedSubject, setSelectedSubject] = useState('');
  const [title, setTitle] = useState('');
  const [file, setFile] = useState(null);
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (lecturerId) {
      fetchMaterials();
    }
  }, [lecturerId, department]);

  const fetchMaterials = async () => {
    try {
      const url = department
        ? `http://localhost:5000/api/study-materials/${lecturerId}?department=${department}`
        : `http://localhost:5000/api/study-materials/${lecturerId}`;
      const res = await axios.get(url);
      setMaterials(res.data);
    } catch (err) {
      console.error('Error fetching materials', err);
    }
  };

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selectedSubject || !title || !file) {
      Swal.fire('Error', 'Please fill all fields and select a file.', 'error');
      return;
    }

    const formData = new FormData();
    formData.append('title', title);
    formData.append('subject', selectedSubject);
    formData.append('lecturerId', lecturerId);
    if (department) {
      formData.append('department', department);
    }
    formData.append('file', file);

    setLoading(true);
    try {
      await axios.post('http://localhost:5000/api/study-materials', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      Swal.fire('Success', 'Material uploaded successfully!', 'success');
      setTitle('');
      setFile(null);
      // Reset file input visually
      document.getElementById('file-upload').value = '';
      fetchMaterials();
    } catch (err) {
      console.error('Error uploading', err);
      Swal.fire('Error', 'Failed to upload material.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    const confirm = await Swal.fire({
      title: 'Are you sure?',
      text: "You won't be able to revert this!",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#3b82f6',
      confirmButtonText: 'Yes, delete it!'
    });

    if (confirm.isConfirmed) {
      try {
        await axios.delete(`http://localhost:5000/api/study-materials/${id}`);
        Swal.fire('Deleted!', 'Your file has been deleted.', 'success');
        fetchMaterials();
      } catch (err) {
        console.error('Error deleting', err);
        Swal.fire('Error', 'Failed to delete material.', 'error');
      }
    }
  };

  // Group materials by subject
  const groupedMaterials = materials.reduce((acc, curr) => {
    if (!acc[curr.subject]) acc[curr.subject] = [];
    acc[curr.subject].push(curr);
    return acc;
  }, {});

  const inputStyle = {
    width: '100%', padding: '12px', border: '1px solid var(--border-color)', 
    borderRadius: '6px', fontSize: '1rem', backgroundColor: 'var(--bg-color)', color: 'var(--text-primary)'
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ margin: 0, color: 'var(--text-primary)' }}>Upload Study Materials</h2>
      </div>

      <div style={{ background: 'var(--card-bg)', padding: '25px', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', marginBottom: '30px' }}>
        <form onSubmit={handleUpload}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', color: 'var(--text-secondary)' }}>Select Subject</label>
              <select 
                value={selectedSubject} 
                onChange={(e) => setSelectedSubject(e.target.value)}
                style={inputStyle}
                required
              >
                <option value="">-- Choose Subject --</option>
                {uniqueSubjects.map((sub, idx) => (
                  <option key={idx} value={sub.subject}>
                    {sub.subject} {allSubjectsMap[sub.subject] ? `- ${allSubjectsMap[sub.subject]}` : ''} ({sub.year})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', color: 'var(--text-secondary)' }}>Material Title / Description</label>
              <input 
                type="text" 
                value={title} 
                onChange={(e) => setTitle(e.target.value)} 
                placeholder="e.g., Chapter 1: Introduction to Networks" 
                style={inputStyle}
                required 
              />
            </div>
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', color: 'var(--text-secondary)' }}>Upload File (PDF, PPT, DOC, EXCEL)</label>
            <div style={{ 
              border: '2px dashed #cbd5e1', padding: '30px', textAlign: 'center', 
              borderRadius: '8px', backgroundColor: 'rgba(255,255,255,0.02)', cursor: 'pointer',
              position: 'relative'
            }}>
              <input 
                type="file" 
                id="file-upload"
                accept=".pdf,.ppt,.pptx,.doc,.docx,.xls,.xlsx"
                onChange={handleFileChange}
                style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }}
                required
              />
              <i className="fas fa-cloud-upload-alt" style={{ fontSize: '3rem', color: '#3b82f6', marginBottom: '15px' }}></i>
              <p style={{ margin: 0, color: 'var(--text-primary)', fontWeight: 'bold' }}>
                {file ? file.name : 'Drag & Drop or Click to Select File'}
              </p>
              {!file && <p style={{ margin: '5px 0 0 0', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Maximum file size: 50MB</p>}
            </div>
          </div>

          <button 
            type="submit" 
            disabled={loading}
            style={{ 
              background: '#8b5cf6', color: 'white', border: 'none', padding: '12px 25px', 
              borderRadius: '6px', fontSize: '1rem', fontWeight: 'bold', cursor: loading ? 'not-allowed' : 'pointer',
              display: 'flex', alignItems: 'center', gap: '8px'
            }}
          >
            {loading ? <i className="fas fa-spinner fa-spin"></i> : <i className="fas fa-upload"></i>}
            {loading ? 'Uploading...' : 'Upload Material'}
          </button>
        </form>
      </div>

      <h3 style={{ margin: '0 0 15px 0', color: 'var(--text-primary)' }}>My Uploaded Materials</h3>

      {Object.keys(groupedMaterials).length === 0 ? (
        <div style={{ textAlign: 'center', padding: '40px', background: 'var(--card-bg)', borderRadius: '8px', color: 'var(--text-secondary)' }}>
          <i className="fas fa-folder-open" style={{ fontSize: '3rem', color: '#cbd5e1', marginBottom: '15px' }}></i>
          <p>You haven't uploaded any study materials yet.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {Object.keys(groupedMaterials).map(subjectCode => (
            <div key={subjectCode} style={{ background: 'var(--card-bg)', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
              <div style={{ background: '#f8fafc', padding: '15px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h4 style={{ margin: 0, color: '#334155' }}>
                  {subjectCode} {allSubjectsMap[subjectCode] ? `- ${allSubjectsMap[subjectCode]}` : ''}
                </h4>
                <span style={{ background: '#e0e7ff', color: '#4f46e5', padding: '4px 10px', borderRadius: '12px', fontSize: '0.8rem', fontWeight: 'bold' }}>
                  {groupedMaterials[subjectCode].length} Files
                </span>
              </div>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                {groupedMaterials[subjectCode].map(mat => (
                  <li key={mat._id} style={{ padding: '15px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                      <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: mat.fileUrl.endsWith('.pdf') ? 'rgba(239,68,68,0.1)' : mat.fileUrl.match(/\.xlsx?$/) ? 'rgba(16,185,129,0.1)' : 'rgba(59,130,246,0.1)', color: mat.fileUrl.endsWith('.pdf') ? '#ef4444' : mat.fileUrl.match(/\.xlsx?$/) ? '#10b981' : '#3b82f6', display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: '1.2rem' }}>
                        <i className={mat.fileUrl.endsWith('.pdf') ? "fas fa-file-pdf" : mat.fileUrl.match(/\.xlsx?$/) ? "fas fa-file-excel" : mat.fileUrl.match(/\.docx?$/) ? "fas fa-file-word" : "fas fa-file-powerpoint"}></i>
                      </div>
                      <div>
                        <p style={{ margin: '0 0 5px 0', fontWeight: 'bold', color: 'var(--text-primary)' }}>{mat.title}</p>
                        <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                          Uploaded on: {new Date(mat.uploadDate).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '10px' }}>
                      <a 
                        href={`http://localhost:5000${mat.fileUrl}`} 
                        target="_blank" 
                        rel="noreferrer"
                        style={{ background: '#10b981', color: 'white', padding: '8px 15px', borderRadius: '5px', textDecoration: 'none', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '5px' }}
                      >
                        <i className="fas fa-download"></i> Download
                      </a>
                      <button 
                        onClick={() => handleDelete(mat._id)}
                        style={{ background: '#ef4444', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '5px', cursor: 'pointer', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '5px' }}
                      >
                        <i className="fas fa-trash"></i> Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default UploadNotes;
