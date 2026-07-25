import React, { useState } from 'react';
import Papa from 'papaparse';
import Swal from 'sweetalert2';

const BiometricUpload = ({ onUploadSuccess }) => {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleUpload = () => {
    if (!file) {
      Swal.fire('Warning', 'Please select a CSV file first.', 'warning');
      return;
    }

    setLoading(true);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        // Expected columns: LecturerID, Date, InTime, OutTime
        const logs = results.data.map(row => ({
          lecturerId: row.LecturerID,
          date: row.Date, // Expecting YYYY-MM-DD or parseable string
          punchInTime: row.InTime,
          punchOutTime: row.OutTime
        }));

        try {
          const response = await fetch('http://localhost:5000/api/biometric/upload', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ logs })
          });

          if (response.ok) {
            Swal.fire('Success', 'Biometric logs uploaded successfully.', 'success');
            setFile(null);
            if (onUploadSuccess) onUploadSuccess();
          } else {
            const err = await response.json();
            Swal.fire('Error', err.message || 'Failed to upload logs.', 'error');
          }
        } catch (error) {
          console.error(error);
          Swal.fire('Error', 'Server connection failed.', 'error');
        } finally {
          setLoading(false);
        }
      },
      error: (err) => {
        setLoading(false);
        Swal.fire('Error', 'Failed to parse CSV file: ' + err.message, 'error');
      }
    });
  };

  return (
    <div style={{ background: 'var(--card-bg)', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)', marginBottom: '20px' }}>
      <h3 style={{ color: '#065f46', marginTop: 0 }}><i className="fas fa-fingerprint" style={{ marginRight: '10px' }}></i> Upload Biometric Logs (CSV)</h3>
      <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
        <input 
          type="file" 
          accept=".csv" 
          onChange={handleFileChange} 
          style={{ padding: '10px', borderRadius: '5px', border: '1px dashed var(--border-color)', flex: 1, cursor: 'pointer' }} 
        />
        <button 
          onClick={handleUpload} 
          disabled={loading || !file}
          style={{ 
            background: loading || !file ? '#94a3b8' : '#065f46', 
            color: 'white', 
            border: 'none', 
            padding: '10px 20px', 
            borderRadius: '5px', 
            fontWeight: 'bold', 
            cursor: loading || !file ? 'not-allowed' : 'pointer' 
          }}
        >
          {loading ? 'Uploading...' : 'Upload CSV'}
        </button>
      </div>
      <small style={{ color: 'var(--text-secondary)', display: 'block', marginTop: '10px' }}>
        Expected CSV Columns: <strong>LecturerID, Date, InTime, OutTime</strong>
      </small>
    </div>
  );
};

export default BiometricUpload;
