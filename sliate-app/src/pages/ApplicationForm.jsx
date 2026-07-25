import React, { useState, useEffect } from 'react';
import ThemeToggle from '../components/ThemeToggle';
import { useNavigate } from 'react-router-dom';

const extractInfoFromNIC = (nic) => {
  let year, dayText;

  if (nic.length === 10 && /^[0-9]{9}[vVxX]$/.test(nic)) {
    year = "19" + nic.substring(0, 2);
    dayText = nic.substring(2, 5);
  } else if (nic.length === 12 && /^[0-9]{12}$/.test(nic)) {
    year = nic.substring(0, 4);
    dayText = nic.substring(4, 7);
  } else {
    return null;
  }

  let dayList = parseInt(dayText, 10);
  if (isNaN(dayList)) return null;

  let gender = "Male";
  if (dayList > 500) {
    gender = "Female";
    dayList -= 500;
  }

  if (dayList < 1 || dayList > 366) return null;

  if (dayList > 59) {
    const isLeapYear = (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
    if (!isLeapYear) {
      dayList--;
    }
  }

  const dobDate = new Date(year, 0, dayList);
  
  const yyyy = dobDate.getFullYear();
  const mm = String(dobDate.getMonth() + 1).padStart(2, '0');
  const dd = String(dobDate.getDate()).padStart(2, '0');
  
  return { dob: `${yyyy}-${mm}-${dd}`, gender };
};

function ApplicationForm() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1); 
  const [loading, setLoading] = useState(false);
  
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [appNumber, setAppNumber] = useState('');
  
  const [atis, setAtis] = useState([]);

  const [formData, setFormData] = useState({
    firstName: '', lastName: '', email: '', phone: '', address: '',
    district: '', nic: '', dob: '', gender: '', targetATI: '',
    university: '', highestQualification: '', specialization: '',
    experienceYears: '', experienceMonths: '', department: '' 
  });
  const [selectedDepartments, setSelectedDepartments] = useState([]);
  const [departmentSubjects, setDepartmentSubjects] = useState({});
  const [availableSubjects, setAvailableSubjects] = useState({});
  const [currentSemester, setCurrentSemester] = useState('');

  const [showSuggestions, setShowSuggestions] = useState(false);
  const [filteredSpecializations, setFilteredSpecializations] = useState([]);

  const specializationsList = [
    "Software Engineering",
    "Network Engineering",
    "Cyber Security",
    "Financial Accounting",
    "Management",
    "Structural Engineering",
    "Telecommunications",
    "Information Technology",
    "Civil Engineering",
    "Electrical Engineering",
    "Mechanical Engineering",
    "Business Administration",
    "Human Resource Management",
    "Marketing Management",
    "English Language",
    "Tourism and Hospitality Management",
    "Agriculture"
  ];

  const sriLankanInstitutions = [
    "University of Colombo",
    "University of Peradeniya",
    "University of Moratuwa",
    "University of Kelaniya",
    "University of Sri Jayewardenepura",
    "University of Ruhuna",
    "University of Jaffna",
    "Rajarata University of Sri Lanka",
    "Wayamba University of Sri Lanka",
    "Sabaragamuwa University of Sri Lanka",
    "Eastern University, Sri Lanka",
    "South Eastern University of Sri Lanka",
    "Uva Wellassa University",
    "SLIATE (Sri Lanka Institute of Advanced Technological Education)",
    "SLIIT",
    "NSBM",
    "KDU",
    "NIBM",
    "ESOFT",
    "Other (Please Specify)"
  ];

  const highestQualifications = [
    "Ph.D. (Doctor of Philosophy)",
    "M.Phil. (Master of Philosophy)",
    "M.Sc. (Master of Science)",
    "M.A. (Master of Arts)",
    "MBA (Master of Business Administration)",
    "B.Sc. Special (Hons)",
    "B.Sc. General",
    "Higher National Diploma (HND)",
    "Postgraduate Diploma (PGDip)",
    "Other"
  ];

  const [cvFile, setCvFile] = useState(null); 
  const [errors, setErrors] = useState({});
  const [showErrorPopup, setShowErrorPopup] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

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

    const fetchSettings = async () => {
      try {
        const response = await fetch('http://localhost:5000/api/auth/settings/gazette');
        if (response.ok) {
          const data = await response.json();
          setCurrentSemester(data.currentActiveSemester || data.semester || 'Semester 1');
        }
      } catch (error) {
        console.error("Failed to load settings", error);
      }
    };

    fetchAtis();
    fetchSettings();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setErrors({ ...errors, [name]: '' });
    
    if (name === 'targetATI') {
        setFormData({ ...formData, [name]: value, department: '' });
        setSelectedDepartments([]);
        setDepartmentSubjects({});
        setAvailableSubjects({});
    } else if (name === 'nic') {
        let updatedFormData = { ...formData, [name]: value };
        if (value.length === 10 || value.length === 12) {
            const extracted = extractInfoFromNIC(value);
            if (extracted) {
                updatedFormData = {
                    ...updatedFormData,
                    dob: extracted.dob,
                    gender: extracted.gender
                };
            }
        }
        setFormData(updatedFormData);
    } else {
        setFormData({ ...formData, [name]: value });
    }
  };

  const handleSpecializationChange = (e) => {
    const value = e.target.value;
    setFormData({ ...formData, specialization: value });
    
    if (value.trim().length > 0) {
      const filtered = specializationsList.filter(spec => 
        spec.toLowerCase().includes(value.toLowerCase())
      );
      setFilteredSpecializations(filtered);
      setShowSuggestions(true);
    } else {
      setShowSuggestions(false);
    }
  };

  const selectSpecialization = (spec) => {
    setFormData({ ...formData, specialization: spec });
    setShowSuggestions(false);
  };

  const handleDepartmentSelect = async (e) => {
    const dept = e.target.value;
    if (dept && !selectedDepartments.includes(dept)) {
      setSelectedDepartments([...selectedDepartments, dept]);
      setDepartmentSubjects({ ...departmentSubjects, [dept]: [''] });

      try {
        const res = await fetch(`http://localhost:5000/api/subjects?department=${dept}&ati=${formData.targetATI}`);
        if (res.ok) {
          const data = await res.json();
          const semesterSubjects = data.filter(sub => sub.semester === currentSemester);
          setAvailableSubjects(prev => ({ ...prev, [dept]: semesterSubjects.map(s => s.subjectName) }));
        }
      } catch (err) {
        console.error("Failed to fetch subjects", err);
      }
    }
    setFormData({ ...formData, department: '' });
  };

  const removeDepartment = (dept) => {
    const newDepts = selectedDepartments.filter(d => d !== dept);
    setSelectedDepartments(newDepts);
    const newSubjects = { ...departmentSubjects };
    delete newSubjects[dept];
    setDepartmentSubjects(newSubjects);
    
    const newAvailable = { ...availableSubjects };
    delete newAvailable[dept];
    setAvailableSubjects(newAvailable);
  };

  const handleSubjectChange = (dept, index, value) => {
    const newSubjects = [...departmentSubjects[dept]];
    newSubjects[index] = value;
    setDepartmentSubjects({ ...departmentSubjects, [dept]: newSubjects });
  };

  const addSubject = (dept) => {
    if (departmentSubjects[dept].length < 5) {
      setDepartmentSubjects({ ...departmentSubjects, [dept]: [...departmentSubjects[dept], ''] });
    }
  };

  const removeSubject = (dept, index) => {
    const newSubjects = departmentSubjects[dept].filter((_, i) => i !== index);
    setDepartmentSubjects({ ...departmentSubjects, [dept]: newSubjects });
  };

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
    if (selectedDepartments.length === 0) { triggerError("Please select at least one department."); return; }
    
    for (let dept of selectedDepartments) {
      const validSubjects = departmentSubjects[dept].filter(s => s.trim() !== '');
      if (validSubjects.length === 0) { triggerError(`Please enter at least one subject for ${dept}.`); return; }
    }

    setLoading(true);
    try {
      const submitData = new FormData();
      Object.keys(formData).forEach(key => {
        if (key !== 'subjects' && key !== 'department') {
          submitData.append(key, formData[key]);
        }
      });
      submitData.append('departments', JSON.stringify(selectedDepartments));
      
      const deptSubjectsArray = selectedDepartments.map(dept => ({
        department: dept,
        subjects: departmentSubjects[dept].filter(s => s.trim() !== '')
      }));
      submitData.append('departmentSubjects', JSON.stringify(deptSubjectsArray));

      submitData.append('cvFile', cvFile);

      const response = await fetch('http://localhost:5000/api/applications/submit', {
        method: 'POST',
        body: submitData
      });

      const data = await response.json();
      if (response.ok) {
        setAppNumber(data.referenceNumbers || []);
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
      <div style={{ backgroundColor: 'var(--bg-primary)', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ background: 'var(--card-bg)', padding: '50px', borderRadius: '15px', textAlign: 'center', boxShadow: '0 10px 25px rgba(0,0,0,0.1)', maxWidth: '500px' }}>
          <div style={{ fontSize: '60px', color: '#22c55e', marginBottom: '20px' }}>✅</div>
          <h2 style={{ color: 'var(--accent-green)', marginBottom: '10px' }}>Application Successful, {formData.firstName}!</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', marginBottom: '20px' }}>You have successfully applied for the <strong>{selectedDepartments.join(', ')}</strong> department(s) at <strong>{formData.targetATI}</strong>.</p>
          <div style={{ background: 'var(--bg-primary)', padding: '15px', borderRadius: '8px', border: '1px dashed #cbd5e1', marginBottom: '30px', textAlign: 'left' }}>
            <p style={{ margin: '0 0 10px 0', fontSize: '0.9rem', color: 'var(--text-secondary)', textAlign: 'center' }}>Your Reference Numbers:</p>
            {Array.isArray(appNumber) ? (
              appNumber.map((refObj, idx) => (
                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 10px', borderBottom: idx !== appNumber.length - 1 ? '1px solid var(--border-color)' : 'none' }}>
                  <span style={{ fontWeight: 'bold', color: 'var(--text-secondary)' }}>{refObj.department}:</span>
                  <span style={{ color: 'var(--text-primary)', letterSpacing: '1px', fontWeight: 'bold' }}>{refObj.ref}</span>
                </div>
              ))
            ) : (
              <h3 style={{ margin: '5px 0 0 0', color: 'var(--text-primary)', letterSpacing: '2px', textAlign: 'center' }}>{appNumber}</h3>
            )}
          </div>
          <button onClick={() => navigate('/')} style={{ padding: '12px 30px', backgroundColor: '#e2e8f0', color: '#0f172a', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '1rem', fontWeight: '500' }}>Home</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ backgroundColor: 'var(--bg-primary)', minHeight: '100vh', padding: '40px 20px', fontFamily: 'Arial, sans-serif', position: 'relative' }}>
      
      {showErrorPopup && (
        <div style={{
          position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
          backgroundColor: 'var(--card-bg)', borderLeft: '6px solid #dc2626', padding: '30px 40px',
          borderRadius: '12px', boxShadow: '0 15px 35px rgba(0,0,0,0.2)', zIndex: 10000,
          textAlign: 'center', minWidth: '350px', maxWidth: '80%', animation: 'popIn 0.3s ease-out forwards'
        }}>
          <style>{`@keyframes popIn { 0% { opacity: 0; transform: translate(-50%, -40%) scale(0.9); } 100% { opacity: 1; transform: translate(-50%, -50%) scale(1); } }`}</style>
          <div style={{ color: '#dc2626', fontSize: '45px', marginBottom: '15px' }}><i className="fas fa-exclamation-triangle"></i></div>
          <h3 style={{ margin: '0 0 10px 0', color: 'var(--text-primary)', fontSize: '1.4rem' }}>Application Failed</h3>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '1rem', lineHeight: '1.5', marginBottom: '25px' }}>{errorMessage}</p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '15px' }}>
            <button onClick={() => setShowErrorPopup(false)} style={{ padding: '10px 20px', backgroundColor: 'var(--bg-secondary)', color: 'var(--text-secondary)', border: '1px solid var(--border-color)', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>Try Again</button>
            <button onClick={() => navigate('/')} style={{ padding: '10px 20px', backgroundColor: '#004080', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}><i className="fas fa-home"></i> Go to Home</button>
          </div>
        </div>
      )}
      {showErrorPopup && <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.4)', zIndex: 9999, transition: 'all 0.3s' }}></div>}
      
      <div style={{ maxWidth: '800px', margin: '0 auto', background: 'var(--card-bg)', padding: '40px', borderRadius: '8px', boxShadow: '0 0 10px rgba(0, 0, 0, 0.1)' }}>
        
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #004080', paddingBottom: '10px', marginBottom: '30px', flexWrap: 'wrap', gap: '10px' }}>
          <h2 style={{ color: 'var(--text-primary)', margin: 0 }}>{step === 1 ? 'Personal Details' : 'Educational Details'} Form</h2>
          <span style={{ fontWeight: 'bold', color: '#666' }}>Step {step} of 2</span>
        </div>

        <form onSubmit={step === 2 ? handleSubmit : handleNextStep}>
          
          {step === 1 && (
            <>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '15px', marginBottom: '15px' }}>
                <section style={{ flex: '1 1 250px', padding: 0, background: 'transparent', border: 'none' }}>
                  <label style={labelStyle}>First Name</label>
                  <input type="text" name="firstName" value={formData.firstName} onChange={handleChange} required style={inputStyle()} />
                </section>
                <section style={{ flex: '1 1 250px', padding: 0, background: 'transparent', border: 'none' }}>
                  <label style={labelStyle}>Last Name</label>
                  <input type="text" name="lastName" value={formData.lastName} onChange={handleChange} required style={inputStyle()} />
                </section>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '15px', marginBottom: '15px' }}>
                <section style={{ flex: '1 1 250px', padding: 0, background: 'transparent', border: 'none' }}>
                  <label style={labelStyle}>Email</label>
                  <input type="email" name="email" value={formData.email} onChange={handleChange} required style={inputStyle(errors.email)} />
                  {errors.email && <span style={errorTextStyle}>{errors.email}</span>}
                </section>
                {/* Me thiyenne Phone Number eka, dan meka section ekak nisa CSS balapam naha */}
                <section style={{ flex: '1 1 250px', padding: 0, background: 'transparent', border: 'none' }}>
                  <label style={labelStyle}>Phone Number</label>
                  <input type="tel" name="phone" value={formData.phone} onChange={handleChange} required style={inputStyle(errors.phone)} />
                  {errors.phone && <span style={errorTextStyle}>{errors.phone}</span>}
                </section>
              </div>

              <div style={{ marginBottom: '15px' }}>
                <label style={labelStyle}>Address</label>
                <input type="text" name="address" value={formData.address} onChange={handleChange} required style={inputStyle()} />
              </div>
              
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '15px', marginBottom: '15px' }}>
                <section style={{ flex: '1 1 200px', padding: 0, background: 'transparent', border: 'none' }}>
                  <label style={labelStyle}>District</label>
                  <select name="district" value={formData.district} onChange={handleChange} required style={inputStyle()}>
                    <option value="">Select district</option>
                    {slDistricts.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </section>
                <section style={{ flex: '1 1 200px', padding: 0, background: 'transparent', border: 'none' }}>
                  <label style={labelStyle}>NIC</label>
                  <input type="text" name="nic" value={formData.nic} onChange={handleChange} required style={inputStyle(errors.nic)} />
                  {errors.nic && <span style={errorTextStyle}>{errors.nic}</span>}
                </section>
                <section style={{ flex: '1 1 200px', padding: 0, background: 'transparent', border: 'none' }}>
                  <label style={labelStyle}>Date of Birth</label>
                  <input type="date" name="dob" value={formData.dob} onChange={handleChange} required style={inputStyle(errors.dob)} />
                  {errors.dob && <span style={errorTextStyle}>{errors.dob}</span>}
                </section>
              </div>

              <div style={{ marginTop: '20px', padding: '15px', background: 'var(--bg-secondary)', borderRadius: '8px', border: '1px solid #004080' }}>
                <label style={{ fontWeight: 'bold', color: 'var(--text-primary)' }}>Select the SLIATE Institute you are applying to <span style={{color:'red'}}>*</span></label>
                <select name="targetATI" value={formData.targetATI} onChange={handleChange} required style={{ width: '100%', padding: '10px', marginTop: '10px', borderRadius: '4px', border: '1px solid #ccc' }}>
                  <option value="">-- Select ATI Campus --</option>
                  {atis.map(ati => (
                    <option key={ati._id} value={ati.name}>{ati.name}</option>
                  ))}
                </select>
              </div>

              <div style={{ marginTop: '15px', marginBottom: '15px' }}>
                <label style={labelStyle}>Gender</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '5px', cursor: 'pointer', margin: 0 }}>
                    <input type="radio" name="gender" value="Male" checked={formData.gender === 'Male'} onChange={handleChange} required style={{ margin: 0, width: '18px', height: '18px' }} /> Male
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '5px', cursor: 'pointer', margin: 0 }}>
                    <input type="radio" name="gender" value="Female" checked={formData.gender === 'Female'} onChange={handleChange} required style={{ margin: 0, width: '18px', height: '18px' }} /> Female
                  </label>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '30px' }}>
                <button type="submit" style={btnStyle}>Next step ➔</button>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div style={{ marginBottom: '15px' }}>
                <label style={labelStyle}>Affiliated university/institution</label>
                <input type="text" name="university" list="institutions-list" value={formData.university} onChange={handleChange} required style={inputStyle()} autoComplete="off" />
                <datalist id="institutions-list">
                  {sriLankanInstitutions.map((inst, index) => <option key={index} value={inst} />)}
                </datalist>
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label style={labelStyle}>Highest Qualification</label>
                <input type="text" name="highestQualification" list="qualifications-list" value={formData.highestQualification} onChange={handleChange} required style={inputStyle()} autoComplete="off" />
                <datalist id="qualifications-list">
                  {highestQualifications.map((qual, index) => <option key={index} value={qual} />)}
                </datalist>
              </div>
              
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '15px', marginBottom: '15px' }}>
                <section style={{ flex: '1 1 250px', padding: 0, background: 'transparent', border: 'none', position: 'relative' }}>
                  <label style={labelStyle}>Specialization</label>
                  <input 
                    type="text" 
                    name="specialization" 
                    value={formData.specialization} 
                    onChange={handleSpecializationChange} 
                    onFocus={() => { if(formData.specialization) setShowSuggestions(true); }}
                    onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                    required 
                    style={inputStyle()} 
                    autoComplete="off"
                  />
                  {showSuggestions && filteredSpecializations.length > 0 && (
                    <ul style={{
                      position: 'absolute', top: '100%', left: 0, right: 0,
                      backgroundColor: 'var(--card-bg)', border: '1px solid var(--border-color)',
                      borderRadius: '4px', zIndex: 10, listStyle: 'none', padding: 0, margin: 0,
                      maxHeight: '150px', overflowY: 'auto', boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
                    }}>
                      {filteredSpecializations.map((spec, index) => (
                        <li 
                          key={index} 
                          onMouseDown={(e) => {
                            e.preventDefault();
                            selectSpecialization(spec);
                          }}
                          style={{
                            padding: '10px', cursor: 'pointer', borderBottom: '1px solid var(--border-color)',
                            color: 'var(--text-primary)'
                          }}
                          onMouseEnter={(e) => e.target.style.backgroundColor = 'var(--bg-secondary)'}
                          onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
                        >
                          {spec}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
                
                <section style={{ flex: '1 1 250px', padding: 0, background: 'transparent', border: 'none' }}>
                  <label style={labelStyle}>Teaching Experience <span style={{color:'red'}}>*</span></label>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <div style={{ flex: 1 }}>
                      <input type="number" name="experienceYears" placeholder="Years" value={formData.experienceYears} onChange={handleChange} min="0" required style={inputStyle()} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <input type="number" name="experienceMonths" placeholder="Months" value={formData.experienceMonths} onChange={handleChange} min="0" max="11" required style={inputStyle()} />
                    </div>
                  </div>
                </section>
              </div>

              <div style={{ marginTop: '20px', padding: '15px', background: 'var(--bg-secondary)', borderRadius: '8px', marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '10px', fontWeight: 'bold' }}>Department you are applying for <span style={{color:'red'}}>*</span></label>
                <select name="department" value={formData.department} onChange={handleDepartmentSelect} style={inputStyle()}>
                  <option value="">-- Select Department --</option>
                  {atis.find(a => a.name === formData.targetATI)?.departments?.filter(dept => !selectedDepartments.includes(dept)).map((dept, index) => (
                    <option key={index} value={dept}>{dept}</option>
                  ))}
                </select>
                <small style={{display: 'block', marginTop: '5px', color: '#666'}}>Note: You can apply for multiple departments by selecting them one by one.</small>
              </div>

              {selectedDepartments.map(dept => (
                <div key={dept} style={{ marginBottom: '20px', padding: '15px', border: '1px solid var(--border-color)', borderRadius: '8px', background: 'var(--card-bg)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <h4 style={{ margin: 0, color: 'var(--text-primary)' }}>{dept} - Subjects You Can Teach (Max 5) <span style={{color:'red'}}>*</span></h4>
                    <button type="button" onClick={() => removeDepartment(dept)} style={{ background: '#dc2626', color: '#fff', border: 'none', padding: '5px 10px', borderRadius: '4px', cursor: 'pointer', fontSize: '0.8rem' }}>Remove</button>
                  </div>
                  
                  {departmentSubjects[dept].map((sub, index) => (
                    <div key={index} style={{ display: 'flex', gap: '10px', marginTop: '5px' }}>
                      <select 
                        value={sub} 
                        onChange={(e) => handleSubjectChange(dept, index, e.target.value)} 
                        required 
                        style={{...inputStyle(), flex: 1, marginTop: 0}}
                      >
                        <option value="">-- Select Subject --</option>
                        {availableSubjects[dept]
                          ?.filter(availSub => !departmentSubjects[dept].includes(availSub) || availSub === sub)
                          .map((availSub, i) => (
                            <option key={i} value={availSub}>{availSub}</option>
                          ))}
                      </select>
                      {departmentSubjects[dept].length > 1 && (
                        <button type="button" onClick={() => removeSubject(dept, index)} style={{ padding: '0 15px', background: 'var(--bg-secondary)', color: '#dc2626', border: '1px solid var(--border-color)', borderRadius: '4px', cursor: 'pointer' }}>X</button>
                      )}
                    </div>
                  ))}
                  {departmentSubjects[dept].length < 5 && availableSubjects[dept] && departmentSubjects[dept].length < availableSubjects[dept].length && (
                    <button type="button" onClick={() => addSubject(dept)} style={{ marginTop: '10px', padding: '8px 15px', background: '#0ea5e9', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 'bold' }}>
                      + Add Another Subject
                    </button>
                  )}
                </div>
              ))}

              <div style={{ marginTop: '20px', padding: '15px', background: 'var(--bg-secondary)', border: '1px dashed #004080', borderRadius: '8px' }}>
                <label style={{ fontWeight: 'bold', color: 'var(--text-primary)' }}>Upload your CV (PDF Only) <span style={{color:'red'}}>*</span></label>
                <input type="file" accept=".pdf" onChange={handleFileChange} required style={{ width: '100%', marginTop: '10px' }} />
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

const labelStyle = { display: 'block', marginBottom: '5px', fontWeight: '500', color: 'var(--text-primary)' };
const inputStyle = (hasError) => ({ width: '100%', padding: '10px', marginTop: '5px', borderRadius: '4px', border: hasError ? '2px solid red' : '1px solid #cbd5e1', boxSizing: 'border-box', backgroundColor: 'var(--card-bg)'});
const errorTextStyle = { color: 'red', fontSize: '12px', marginTop: '3px', display: 'block' };
const btnStyle = { backgroundColor: '#004080', color: 'white', padding: '10px 20px', border: 'none', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' };

export default ApplicationForm;
