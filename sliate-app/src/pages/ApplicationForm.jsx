import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

function ApplicationForm() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1); 
  const [loading, setLoading] = useState(false);
  
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [appNumber, setAppNumber] = useState('');
  
  const [atis, setAtis] = useState([]);

  // subjects: [''] he array madhye ghetla ahe karan multiple subjects add karta yetil
  const [formData, setFormData] = useState({
    firstName: '', lastName: '', email: '', phone: '', address: '',
    district: '', nic: '', dob: '', gender: '', targetATI: '',
    university: '', highestQualification: '', specialization: '',
    experienceYears: '', experienceMonths: '', subjects: [''], department: '' 
  });

  const [cvFile, setCvFile] = useState(null); 
  const [errors, setErrors] = useState({});

  const [showErrorPopup, setShowErrorPopup] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Sri Lanka 25 Districts List
  const slDistricts = [
    "Ampara", "Anuradhapura", "Badulla", "Batticaloa", "Colombo", "Galle", "Gampaha", 
    "Hambantota", "Jaffna", "Kalutara", "Kandy", "Kegalle", "Kilinochchi", "Kurunegala", 
    "Mannar", "Matale", "Matara", "Moneragala", "Mullaitivu", "Nuwara Eliya", 
    "Polonnaruwa", "Puttalam", "Ratnapura", "Trincomalee", "Vavuniya"
  ];

  useEffect(() => {
    const fetchAtis = async () => {
      try {
        const response = await fetch('http://localhost:5000/api/auth/atis');
        if (response.ok) {
          const data = await response.json();
          setAtis(data.filter(ati => ati.isActive));
        }
      } catch (error) {
        console.error("Failed to load ATIs", error);
      }
    };
    fetchAtis();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setErrors({ ...errors, [name]: '' });
    
    if (name === 'targetATI') {
        setFormData({ ...formData, [name]: value, department: '' });
    } else {
        setFormData({ ...formData, [name]: value });
    }
  };

  // --- ALUTH: Dynamic Subjects Handlers ---
  const handleSubjectChange = (index, value) => {
    const newSubjects = [...formData.subjects];
    newSubjects[index] = value;
    setFormData({ ...formData, subjects: newSubjects });
  };

  const addSubject = () => {
    if (formData.subjects.length < 5) {
      setFormData({ ...formData, subjects: [...formData.subjects, ''] });
    }
  };

  const removeSubject = (index) => {
    const newSubjects = formData.subjects.filter((_, i) => i !== index);
    setFormData({ ...formData, subjects: newSubjects });
  };
  // ------------------------------------------

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file && file.type !== 'application/pdf') {
      triggerError("Please upload only PDF files.");
      e.target.value = null; 
      return;
    }
    setCvFile(file);
  };

  const validateStep1 = () => {
    let tempErrors = {};
    let isValid = true;

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) { tempErrors.email = "Invalid email"; isValid = false; }

    const phoneRegex = /^\d{10}$/;
    if (!phoneRegex.test(formData.phone)) { tempErrors.phone = "Must be exactly 10 digits"; isValid = false; }

    const nicRegex = /^([0-9]{9}[vV]|[0-9]{12})$/;
    if (!nicRegex.test(formData.nic)) { tempErrors.nic = "Invalid NIC"; isValid = false; }

    if (formData.dob) {
      const dobDate = new Date(formData.dob);
      const targetDate = new Date('2026-08-01'); 
      let age = targetDate.getFullYear() - dobDate.getFullYear();
      const monthDiff = targetDate.getMonth() - dobDate.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && targetDate.getDate() < dobDate.getDate())) age--;
      if (age < 25) { tempErrors.dob = "Must be at least 25 years old"; isValid = false; }
    } else { tempErrors.dob = "Date of Birth required"; isValid = false; }

    setErrors(tempErrors);
    return isValid;
  };

  const handleNextStep = (e) => {
    e.preventDefault();
    if (validateStep1()) setStep(2);
  };

  const triggerError = (msg) => {
    setErrorMessage(msg);
    setShowErrorPopup(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!cvFile) { triggerError("Please upload your CV (PDF)."); return; }
    if (!formData.department) { triggerError("Please select a department."); return; }

    // Check if at least one subject is entered
    const validSubjects = formData.subjects.filter(s => s.trim() !== '');
    if (validSubjects.length === 0) { triggerError("Please enter at least one subject."); return; }

    setLoading(true);

    try {
      const submitData = new FormData();
      Object.keys(formData).forEach(key => {
        if (key === 'subjects') {
          // Join the array into a string for backend (e.g., "Maths, Science")
          submitData.append('subjects', validSubjects.join(', '));
        } else {
          submitData.append(key, formData[key]);
        }
      });
      submitData.append('cvFile', cvFile); 

      const response = await fetch('http://localhost:5000/api/applications/submit', {
        method: 'POST',
        body: submitData
      });

      const data = await response.json();

      if (response.ok) {
        const randomId = 'APP-' + Math.floor(1000 + Math.random() * 9000);
        setAppNumber(randomId);
        setIsSubmitted(true); 
      } else {
        triggerError(data.message || "Something went wrong!"); 
      }
    } catch (error) {
      triggerError("Error connecting to server! Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (isSubmitted) {
    return (
      <div style={{ backgroundColor: '#f0fdf4', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ background: '#fff', padding: '50px', borderRadius: '15px', textAlign: 'center', boxShadow: '0 10px 25px rgba(0,0,0,0.1)', maxWidth: '500px' }}>
          <div style={{ fontSize: '60px', color: '#22c55e', marginBottom: '20px' }}>✅</div>
          <h2 style={{ color: '#166534', marginBottom: '10px' }}>Application Successful, {formData.firstName}!</h2>
          <p style={{ color: '#4b5563', fontSize: '1.1rem', marginBottom: '20px' }}>You have successfully applied for the <strong>{formData.department}</strong> department at <strong>{formData.targetATI}</strong>.</p>
          <div style={{ background: '#f8fafc', padding: '15px', borderRadius: '8px', border: '1px dashed #cbd5e1', marginBottom: '30px' }}>
            <p style={{ margin: 0, fontSize: '0.9rem', color: '#64748b' }}>Your Application Number:</p>
            <h3 style={{ margin: '5px 0 0 0', color: '#0f172a', letterSpacing: '2px' }}>{appNumber}</h3>
          </div>
          <button onClick={() => window.location.reload()} style={{ padding: '12px 30px', backgroundColor: '#004080', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '1rem', marginRight: '10px' }}>Submit Another</button>
          <button onClick={() => navigate('/')} style={{ padding: '12px 30px', backgroundColor: '#64748b', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '1rem' }}>Home</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ backgroundColor: '#ddd', minHeight: '100vh', padding: '40px 20px', fontFamily: 'Arial, sans-serif', position: 'relative' }}>
      
      {/* ================= Custom Error Popup ================= */}
      {showErrorPopup && (
        <div style={{
          position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
          backgroundColor: '#fff', borderLeft: '6px solid #dc2626', padding: '30px 40px',
          borderRadius: '12px', boxShadow: '0 15px 35px rgba(0,0,0,0.2)', zIndex: 10000,
          textAlign: 'center', minWidth: '350px', maxWidth: '80%', animation: 'popIn 0.3s ease-out forwards'
        }}>
          <style>{`@keyframes popIn { 0% { opacity: 0; transform: translate(-50%, -40%) scale(0.9); } 100% { opacity: 1; transform: translate(-50%, -50%) scale(1); } }`}</style>
          <div style={{ color: '#dc2626', fontSize: '45px', marginBottom: '15px' }}><i className="fas fa-exclamation-triangle"></i></div>
          <h3 style={{ margin: '0 0 10px 0', color: '#111827', fontSize: '1.4rem' }}>Application Failed</h3>
          <p style={{ margin: 0, color: '#4b5563', fontSize: '1rem', lineHeight: '1.5', marginBottom: '25px' }}>{errorMessage}</p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '15px' }}>
            <button onClick={() => setShowErrorPopup(false)} style={{ padding: '10px 20px', backgroundColor: '#f1f5f9', color: '#475569', border: '1px solid #cbd5e1', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>Try Again</button>
            <button onClick={() => navigate('/')} style={{ padding: '10px 20px', backgroundColor: '#004080', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}><i className="fas fa-home"></i> Go to Home</button>
          </div>
        </div>
      )}
      {showErrorPopup && <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.4)', zIndex: 9999, transition: 'all 0.3s' }}></div>}
      
      <div style={{ maxWidth: '800px', margin: '0 auto', background: '#ffffff', padding: '40px', borderRadius: '8px', boxShadow: '0 0 10px rgba(0, 0, 0, 0.1)' }}>
        
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #004080', paddingBottom: '10px', marginBottom: '30px' }}>
          <h2 style={{ color: '#004080', margin: 0 }}>{step === 1 ? 'Personal Details' : 'Educational Details'} Form</h2>
          <span style={{ fontWeight: 'bold', color: '#666' }}>Step {step} of 2</span>
        </div>

        <form onSubmit={step === 2 ? handleSubmit : handleNextStep}>
          
          {step === 1 && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                <div><label>First Name</label><input type="text" name="firstName" value={formData.firstName} onChange={handleChange} required style={inputStyle()} /></div>
                <div><label>Last Name</label><input type="text" name="lastName" value={formData.lastName} onChange={handleChange} required style={inputStyle()} /></div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginTop: '15px' }}>
                <div><label>Email</label><input type="email" name="email" value={formData.email} onChange={handleChange} required style={inputStyle(errors.email)} />{errors.email && <span style={errorTextStyle}>{errors.email}</span>}</div>
                <div><label>Phone Number</label><input type="tel" name="phone" value={formData.phone} onChange={handleChange} required style={inputStyle(errors.phone)} />{errors.phone && <span style={errorTextStyle}>{errors.phone}</span>}</div>
              </div>
              <div style={{ marginTop: '15px' }}><label>Address</label><input type="text" name="address" value={formData.address} onChange={handleChange} required style={inputStyle()} /></div>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '15px', marginTop: '15px' }}>
                <div>
                  <label>District</label>
                  <select name="district" value={formData.district} onChange={handleChange} required style={inputStyle()}>
                    <option value="">Select district</option>
                    {/* Sri Lanka 25 Districts load kele ahet */}
                    {slDistricts.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                
                <div><label>NIC</label><input type="text" name="nic" value={formData.nic} onChange={handleChange} required style={inputStyle(errors.nic)} />{errors.nic && <span style={errorTextStyle}>{errors.nic}</span>}</div>
                <div><label>Date of Birth</label><input type="date" name="dob" value={formData.dob} onChange={handleChange} required style={inputStyle(errors.dob)} />{errors.dob && <span style={errorTextStyle}>{errors.dob}</span>}</div>
              </div>

              <div style={{ marginTop: '20px', padding: '15px', background: '#f8f9fa', borderRadius: '8px', border: '1px solid #004080' }}>
                <label style={{ fontWeight: 'bold', color: '#004080' }}>Select the SLIATE Institute you are applying to <span style={{color:'red'}}>*</span></label>
                <select name="targetATI" value={formData.targetATI} onChange={handleChange} required style={{ width: '100%', padding: '10px', marginTop: '10px', borderRadius: '4px', border: '1px solid #ccc' }}>
                  <option value="">-- Select ATI Campus --</option>
                  {atis.map(ati => (
                    <option key={ati._id} value={ati.name}>{ati.name}</option>
                  ))}
                </select>
              </div>

              <div style={{ marginTop: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px' }}>Gender</label>
                <input type="radio" name="gender" value="Male" onChange={handleChange} required /> <span style={{ marginRight: '15px' }}>Male</span>
                <input type="radio" name="gender" value="Female" onChange={handleChange} required /> <span>Female</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '30px' }}>
                <button type="submit" style={btnStyle}>Next step ➔</button>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div style={{ marginTop: '15px' }}><label>Affiliated university/institution</label><input type="text" name="university" value={formData.university} onChange={handleChange} required style={inputStyle()} /></div>
              <div style={{ marginTop: '15px' }}><label>Highest Qualification</label><input type="text" name="highestQualification" value={formData.highestQualification} onChange={handleChange} required style={inputStyle()} /></div>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginTop: '15px' }}>
                <div><label>Specialization</label><input type="text" name="specialization" value={formData.specialization} onChange={handleChange} required style={inputStyle()} /></div>
                
                {/* WENAS KALA: Teaching Experience (Years and Months) */}
                <div>
                  <label>Teaching Experience <span style={{color:'red'}}>*</span></label>
                  <div style={{ display: 'flex', gap: '10px', marginTop: '5px' }}>
                    <div style={{ flex: 1 }}>
                      <input type="number" name="experienceYears" placeholder="Years" value={formData.experienceYears} onChange={handleChange} min="0" required style={{...inputStyle(), marginTop: 0}} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <input type="number" name="experienceMonths" placeholder="Months" value={formData.experienceMonths} onChange={handleChange} min="0" max="11" required style={{...inputStyle(), marginTop: 0}} />
                    </div>
                  </div>
                </div>
              </div>

              {/* WENAS KALA: Dynamic Subjects 5 paryant add karnyachi soy */}
              <div style={{ marginTop: '15px' }}>
                <label>Subjects You Can Teach (Max 5) <span style={{color:'red'}}>*</span></label>
                {formData.subjects.map((sub, index) => (
                  <div key={index} style={{ display: 'flex', gap: '10px', marginTop: '5px' }}>
                    <input type="text" value={sub} onChange={(e) => handleSubjectChange(index, e.target.value)} required style={{...inputStyle(), flex: 1, marginTop: 0}} placeholder={`Subject ${index + 1}`} />
                    {formData.subjects.length > 1 && (
                      <button type="button" onClick={() => removeSubject(index)} style={{ padding: '0 15px', background: '#dc2626', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>X</button>
                    )}
                  </div>
                ))}
                {formData.subjects.length < 5 && (
                  <button type="button" onClick={addSubject} style={{ marginTop: '10px', padding: '8px 15px', background: '#0ea5e9', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 'bold' }}>
                    + Add Another Subject
                  </button>
                )}
              </div>

              <div style={{ marginTop: '20px', padding: '15px', background: '#e3f2fd', border: '1px dashed #004080', borderRadius: '8px' }}>
                <label style={{ fontWeight: 'bold', color: '#004080' }}>Upload your CV (PDF Only) <span style={{color:'red'}}>*</span></label>
                <input type="file" accept=".pdf" onChange={handleFileChange} required style={{ width: '100%', marginTop: '10px' }} />
              </div>

              <div style={{ marginTop: '20px', padding: '15px', background: '#f5f5f5', borderRadius: '8px' }}>
                <label style={{ display: 'block', marginBottom: '10px', fontWeight: 'bold' }}>Department you are applying for <span style={{color:'red'}}>*</span></label>
                <select name="department" value={formData.department} onChange={handleChange} required style={inputStyle()}>
                  <option value="">-- Select Department --</option>
                  {atis.find(a => a.name === formData.targetATI)?.departments?.map((dept, index) => (
                    <option key={index} value={dept}>{dept}</option>
                  ))}
                </select>
                <small style={{display: 'block', marginTop: '5px', color: '#666'}}>Note: You can apply for only one department per form submission.</small>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '30px' }}>
                <button type="button" onClick={() => setStep(1)} style={{ ...btnStyle, backgroundColor: '#666' }}>🡨 Back</button>
                <button type="submit" disabled={loading} style={{ ...btnStyle, backgroundColor: loading ? '#ccc' : '#28a745' }}>
                  {loading ? 'Submitting...' : 'Submit Application ✔'}
                </button>
              </div>
            </>
          )}

        </form>
      </div>
    </div>
  );
}

const inputStyle = (hasError) => ({ width: '100%', padding: '10px', marginTop: '5px', borderRadius: '4px', border: hasError ? '2px solid red' : '1px solid #ccc', boxSizing: 'border-box'});
const errorTextStyle = { color: 'red', fontSize: '12px', marginTop: '3px', display: 'block' };
const btnStyle = { backgroundColor: '#004080', color: 'white', padding: '10px 20px', border: 'none', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' };

export default ApplicationForm;