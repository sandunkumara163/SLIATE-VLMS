import React, { useState, useEffect } from 'react';
import ThemeToggle from '../components/ThemeToggle';
import { useNavigate } from 'react-router-dom';

function Vacancies() {
  const navigate = useNavigate();

  const [gazetteData, setGazetteData] = useState({
    year: '2025',
    semester: '2nd Semester',
    closingDate: '28th February 2026',
    pdfUrl: '/Visiting-Lecturer-SLIATE.pdf',
    paymentRates: [
      { criteria: "Minimum 5 years teaching experience without a basic degree", rate: "Rs. 350/=" }
    ]
  });

  // Backend API eken real-time data gannawa
  useEffect(() => {
    fetch('http://localhost:5000/api/auth/settings/gazette')
      .then(res => res.json())
      .then(data => {
        if(data) {
           setGazetteData({
             year: data.year || '2025',
             semester: data.semester || '2nd Semester',
             closingDate: data.closingDate || '28th February 2026',
             pdfUrl: data.pdfUrl || '/Visiting-Lecturer-SLIATE.pdf',
             paymentRates: data.paymentRates && data.paymentRates.length > 0 ? data.paymentRates : [
               { criteria: "Minimum 5 years teaching experience without a basic degree", rate: "Rs. 350/=" }
             ]
           });
        }
      })
      .catch(err => console.error(err));
  }, []);

  const programmes = [
    "Accountancy (HNDA)", "Business Administration (HNDBA)", "Business Finance (HNDBF)",
    "Building Services Engineering (HNDBSE)", "Engineering - Civil (HNDE)", 
    "Engineering - Electrical & Electronics", "Engineering - Mechanical", 
    "English (HND in English)", "Food Technology (HNDFT)", "Information Technology (HNDIT)", 
    "Management (HNDM)", "Project Management (HNDPM)", "Quantity Surveying (HNDQS)", 
    "Technology - Agriculture (HNDT-Agri)", "Tourism & Hospitality Management (HNDTHM)"
  ];

  const atis = [
    { name: "ATI Ampara", phone: "063-2222056" }, { name: "ATI Anuradhapura", phone: "025-2234417" },
    { name: "ATI Badulla", phone: "055-2230218" }, { name: "ATI Batticaloa", phone: "065-2247519" },
    { name: "ATI Colombo", phone: "011-2521152" }, { name: "ATI Dehiwala", phone: "011-2738349" },
    { name: "ATI Galle", phone: "091-2246179" }, { name: "ATI Gampaha", phone: "033-2287519" },
    { name: "ATI Jaffna", phone: "021-2222595" }, { name: "ATI Kandy", phone: "081-2232097" },
    { name: "ATI Kegalle", phone: "035-2221297" }, { name: "ATI Kurunegala", phone: "037-2229583" },
    { name: "ATI Mannar", phone: "023-2223045" }, { name: "ATI Nawalapitiya", phone: "077-6594248" },
    { name: "ATI Rathnapura", phone: "045-2231492" }, { name: "ATI Sammanthurai", phone: "067-2261304" },
    { name: "ATI Tangalle", phone: "047-2241845" }, { name: "ATI Trincomalee", phone: "026-2223232" },
    { name: "ATI Vavuniya", phone: "024-2052733" }
  ];

  return (
    <div style={{ backgroundColor: 'var(--bg-primary)', minHeight: '100vh', paddingBottom: '50px', fontFamily: 'Arial, sans-serif' }}>
      
      <div style={{ padding: '20px', maxWidth: '85%', margin: '0 auto' }}>
        <button onClick={() => navigate('/')} style={{ padding: '10px 20px', backgroundColor: 'var(--card-bg)', color: 'var(--text-primary)', border: '2px solid #004080', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span>⬅</span> Back to Home
        </button>
      </div>

      <h1 style={{ textAlign: 'center', fontSize: '2.5rem', color: 'var(--text-primary)', marginTop: 0 }}>Visiting Lecturer Management System</h1>
      
      <div style={{ textAlign: 'center', backgroundColor: '#e0f2fe', padding: '15px', borderRadius: '8px', maxWidth: '60%', margin: '0 auto 2rem auto', border: '2px dashed #0284c7' }}>
        <h3 style={{ fontSize: '1.4rem', margin: 0, color: 'var(--accent-blue)' }}>
          Academic Year {gazetteData.year} - {gazetteData.semester}
        </h3>
        <p style={{ margin: '5px 0 0 0', color: 'var(--text-secondary)', fontWeight: 'bold' }}>Call for Visiting Lecturers</p>
      </div>

      <div style={{ textAlign: 'center', margin: '2rem 0 3rem 0' }}>
        <button 
          onClick={() => navigate('/apply')}
          style={{ padding: '15px 40px', fontSize: '1.2rem', color: 'white', backgroundColor: '#22c55e', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', boxShadow: '0 4px 6px rgba(34, 197, 94, 0.3)', transition: 'all 0.3s' }}
          onMouseOver={(e) => { e.target.style.transform = 'scale(1.05)'; e.target.style.backgroundColor = '#16a34a'; }}
          onMouseOut={(e) => { e.target.style.transform = 'scale(1)'; e.target.style.backgroundColor = '#22c55e'; }}
        >
          Apply Now For Visiting Lecturer ➔
        </button>
      </div>

      <div style={{ maxWidth: '80%', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '30px' }}>
        
        <div style={{ background: 'var(--card-bg)', borderLeft: '6px solid #d4af37', padding: '25px', borderRadius: '8px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
          <h2 style={{ color: 'var(--text-primary)', marginTop: 0 }}>📌 Important Instructions</h2>
          <ul style={{ color: 'var(--text-secondary)', lineHeight: '1.8', fontSize: '1.05rem', paddingLeft: '20px' }}>
            <li><strong>Closing Date:</strong> Applications must be submitted on or before <strong style={{color: '#dc2626'}}>{gazetteData.closingDate}</strong>.</li>
            <li><strong>Submission Method:</strong> Send duly completed applications by registered post to the relevant ATI and email a copy to <strong>visitinglec@sliate.ac.lk</strong>.</li>
            <li><strong>Priority:</strong> Given to qualified degree holders from the District/Province of the relevant ATI.</li>
            <li><strong>Foreign Degrees:</strong> It is compulsory to attach the accreditation of the University Grants Commission (UGC).</li>
          </ul>
        </div>

        <div style={{ background: 'var(--card-bg)', padding: '25px', borderRadius: '8px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
          <h2 style={{ color: 'var(--text-primary)', marginTop: 0 }}>💰 Approved Payment Rates (Per Hour)</h2>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ background: 'var(--bg-secondary)', borderBottom: '2px solid var(--border-color)' }}>
                  <th style={{ padding: '15px', color: 'var(--text-primary)' }}>Qualification Category</th>
                  <th style={{ padding: '15px', color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>Allowance</th>
                </tr>
              </thead>
              <tbody>
                {/* WENAS KALA: Database eken ena rates map karanawa */}
                {gazetteData.paymentRates.map((rateObj, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '15px', color: 'var(--text-secondary)' }}>{rateObj.criteria}</td>
                    <td style={{ padding: '15px', fontWeight: 'bold', color: 'var(--text-primary)' }}>{rateObj.rate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div style={{ background: 'var(--card-bg)', padding: '25px', borderRadius: '8px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
          <h2 style={{ color: 'var(--text-primary)', marginTop: 0 }}>🎓 Available Study Programmes</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '15px' }}>
            {programmes.map((prog, idx) => (
              <div key={idx} style={{ background: 'var(--bg-primary)', padding: '12px 15px', borderRadius: '6px', border: '1px solid var(--border-color)', color: 'var(--text-primary)', fontWeight: '500', fontSize: '0.95rem' }}>
                <i className="fas fa-check-circle" style={{ color: '#22c55e', marginRight: '8px' }}></i> {prog}
              </div>
            ))}
          </div>
        </div>

        <div style={{ background: 'var(--card-bg)', padding: '25px', borderRadius: '8px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
          <h2 style={{ color: 'var(--text-primary)', marginTop: 0 }}>🏢 ATI Branches & Contact Numbers</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '15px' }}>
            {atis.map((ati, idx) => (
              <div key={idx} style={{ background: 'var(--card-bg)', padding: '15px', borderRadius: '6px', borderLeft: '4px solid #0284c7' }}>
                <h4 style={{ margin: '0 0 5px 0', color: 'var(--text-primary)' }}>{ati.name}</h4>
                <p style={{ margin: 0, color: 'var(--accent-blue)', fontSize: '0.9rem', fontWeight: 'bold' }}>📞 {ati.phone}</p>
              </div>
            ))}
          </div>
        </div>

        <div style={{ textAlign: 'center', margin: '20px 0', padding: '40px', background: 'var(--card-bg)', borderRadius: '12px', boxShadow: '0 4px 15px rgba(0,0,0,0.2)' }}>
          <h2 style={{ color: '#d4af37', marginTop: 0, fontSize: '1.8rem' }}>View Full Gazette Document</h2>
          <p style={{ color: 'var(--border-color)', marginBottom: '25px', fontSize: '1.1rem' }}>Please download and read the official gazette for complete terms and conditions before applying.</p>
          <a 
            href={gazetteData.pdfUrl} 
            target="_blank" 
            rel="noopener noreferrer" 
            style={{ 
              display: 'inline-block', padding: '15px 35px', backgroundColor: '#d4af37', color: '#001f4d', 
              textDecoration: 'none', borderRadius: '8px', fontWeight: 'bold', fontSize: '1.2rem',
              transition: 'transform 0.2s', boxShadow: '0 4px 6px rgba(0,0,0,0.3)'
            }}
            onMouseOver={(e) => e.target.style.transform = 'scale(1.05)'}
            onMouseOut={(e) => e.target.style.transform = 'scale(1)'}
          >
            <i className="fas fa-file-pdf" style={{ marginRight: '10px' }}></i> Download & View PDF
          </a>
        </div>

      </div>
    </div>
  );
}

export default Vacancies;