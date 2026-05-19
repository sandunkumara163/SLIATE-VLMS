import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import '../assets/admin.css';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable'; // <-- Meka thama wenas wune
import Swal from 'sweetalert2';



function AdminDash() {
  const [activeMenu, setActiveMenu] = useState('dashboard');
  const [users, setUsers] = useState([]); 
  const [applications, setApplications] = useState([]); 
  const [atis, setAtis] = useState([]); 
  const [collapsedAtis, setCollapsedAtis] = useState({}); 

  // --- Search & Filter States ---
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [appSearch, setAppSearch] = useState('');
  const [appStatusFilter, setAppStatusFilter] = useState('all');
  const [appAtiFilter, setAppAtiFilter] = useState('all');

  // --- Reports Tab State ---
  const [reportTab, setReportTab] = useState('applications');

  // --- Modals States (Users) ---
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false); 
  const [currentEditId, setCurrentEditId] = useState(null); 
  const [formData, setFormData] = useState({ name: '', email: '', password: '', role: 'lecturer', ati: 'System', department: '' });
  
  // --- Modals States (Applications) ---
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedApp, setSelectedApp] = useState(null);

  // --- Modals States (ATI Branches) ---
  const [isAtiModalOpen, setIsAtiModalOpen] = useState(false);
  const [isAtiEditMode, setIsAtiEditMode] = useState(false);
  const [currentAtiEditId, setCurrentAtiEditId] = useState(null);
  const [atiFormData, setAtiFormData] = useState({ name: '', address: '', contactNumber: '', directorName: '', departments: '' });

  const [formMessage, setFormMessage] = useState({ type: '', text: '' }); 

  // --- Settings States ---
  const [settingData, setSettingData] = useState({ year: '', semester: '', closingDate: '', paymentRates: [] });
  const [selectedPdf, setSelectedPdf] = useState(null);
  const [settingsMsg, setSettingsMsg] = useState('');


const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
const [rejectReason, setRejectReason] = useState('');
const [appToReject, setAppToReject] = useState(null);


  const navigate = useNavigate();
  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

  useEffect(() => {
    fetchUsers();
    fetchApplications(); 
    fetchAtis(); 
    fetchSettings();
  }, []);

  const fetchUsers = async () => {
    try { const res = await fetch('http://localhost:5000/api/auth/users'); if (res.ok) setUsers(await res.json()); } catch (error) {}
  };

  const fetchApplications = async () => {
    try { const res = await fetch('http://localhost:5000/api/auth/applications'); if (res.ok) setApplications(await res.json()); } catch (error) {}
  };

  const fetchAtis = async () => {
    try { const res = await fetch('http://localhost:5000/api/auth/atis'); if (res.ok) setAtis(await res.json()); } catch (error) {}
  };

  const fetchSettings = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/auth/settings/gazette');
      if (res.ok) {
        const data = await res.json();
        if (data) {
          setSettingData({ 
            year: data.year || '', semester: data.semester || '', closingDate: data.closingDate || '',
            paymentRates: data.paymentRates && data.paymentRates.length > 0 ? data.paymentRates : [
              { criteria: "Minimum 5 years teaching experience without a basic degree", rate: "Rs. 350/=" }
            ]
          });
        }
      }
    } catch (err) { console.error(err); }
  };

  const handleLogout = () => { localStorage.removeItem('token'); localStorage.removeItem('user'); navigate('/login'); };
  const toggleAti = (atiName) => { setCollapsedAtis(prevState => ({ ...prevState, [atiName]: !prevState[atiName] })); };

  // --- Applications Actions ---
  const openViewModal = (app) => { setSelectedApp(app); setIsViewModalOpen(true); };
  const closeViewModal = () => { setIsViewModalOpen(false); setSelectedApp(null); };

 // --- ALUTH: Status Update Logic (SweetAlert2 Popups ekka) ---
  const handleAppStatusUpdate = async (id, newStatus, customReason = '') => {
    
    // Shortlist saha Approve walata lassanata popup pennanawa
    if (newStatus === 'Shortlisted' || newStatus === 'Approved') {
      const titleText = newStatus === 'Shortlisted' ? 'Shortlist Candidate?' : 'Approve Application?';
      const msgText = newStatus === 'Shortlisted' ? 'Add this application to the Interview Shortlist?' : 'Are you sure you want to officially approve this?';
      const confirmColor = newStatus === 'Shortlisted' ? '#0284c7' : '#16a34a';
      const confirmBtnText = newStatus === 'Shortlisted' ? 'Yes, Shortlist' : 'Yes, Approve';

      // Swal.fire eken popup eka genwanawa
      const result = await Swal.fire({
        title: titleText,
        text: msgText,
        icon: 'question',
        showCancelButton: true,
        confirmButtonColor: confirmColor,
        cancelButtonColor: '#6b7280',
        confirmButtonText: confirmBtnText,
        cancelButtonText: 'Cancel',
        borderRadius: '10px'
      });

      // User cancel obuwoth meken passe mokuth wenne naha
      if (!result.isConfirmed) return;
    }

    try {
      const response = await fetch(`http://localhost:5000/api/auth/applications/${id}/status`, {
        method: 'PUT', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify({ status: newStatus, reason: customReason }) 
      });
      
      if (response.ok) {
        fetchApplications(); 
        
        // Wede success unamath lassanata podi alert ekak pennanawa
        Swal.fire({
          title: 'Success!',
          text: `Application marked as ${newStatus}`,
          icon: 'success',
          timer: 1500,
          showConfirmButton: false
        });
      } 
    } catch (error) {
      console.error(error);
      Swal.fire('Error!', 'Something went wrong.', 'error');
    }
  };

// --- ALUTH: Generate PDF for Shortlisted Candidates (FIXED) ---
  const generateInterviewPDF = () => {
    // Shortlisted status eka thiyena aya witharak gannawa (case-insensitive)
    const shortlistedApps = applications.filter(app => app.status && app.status.toLowerCase() === 'shortlisted');
    
    if (shortlistedApps.length === 0) {
      alert("No shortlisted candidates found! Please shortlist at least one candidate first.");
      return;
    }

    const doc = new jsPDF();
    
    // Title ekath ekka document eka hadanawa
    doc.setFontSize(18);
    doc.setTextColor(0, 31, 77); // SLIATE Blue
    doc.text("SLIATE - Interview Shortlist Report", 14, 20);
    
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 28);
    doc.text(`Total Shortlisted: ${shortlistedApps.length} Candidates`, 14, 34);

    // ATI anuwa data tika wen karanawa
    const groupedByAti = shortlistedApps.reduce((acc, app) => {
      const ati = app.targetATI || 'Unknown ATI';
      if (!acc[ati]) acc[ati] = [];
      acc[ati].push(app);
      return acc;
    }, {});

    let startY = 45;

    // Eka eka ATI ekata wenama tables hadanawa
    Object.keys(groupedByAti).forEach(ati => {
      
      // Page eke ida madi nam aluth page ekakata yanawa
      if (startY > 250) {
        doc.addPage();
        startY = 20;
      }

      doc.setFontSize(14);
      doc.setTextColor(0, 0, 0);
      doc.text(`Campus: ${ati}`, 14, startY);
      startY += 5;

      const tableColumn = ["Student Name", "NIC", "Phone", "Department", "Highest Qualification"];
      const tableRows = [];

      groupedByAti[ati].forEach(app => {
        const appData = [
          `${app.firstName || ''} ${app.lastName || ''}`,
          app.nic || '-',
          app.phone || '-',
          app.departments?.join(', ') || '-',
          app.highestQualification || '-'
        ];
        tableRows.push(appData);
      });

      // WENAS KALA: Kelinma autoTable function eka call karanawa
      autoTable(doc, {
        head: [tableColumn],
        body: tableRows,
        startY: startY,
        theme: 'grid',
        headStyles: { fillColor: [0, 31, 77], textColor: [255, 255, 255] },
        styles: { fontSize: 9 },
        margin: { top: 10 }
      });

      // Ilaga table ekata ida hadanawa
      startY = doc.lastAutoTable.finalY + 15; 
    });

    // PDF eka download wenawa
    doc.save("SLIATE_Interview_Shortlist.pdf");
  };

  // --- User Actions ---
  const handleInputChange = (e) => { setFormData({ ...formData, [e.target.name]: e.target.value }); };
  const openEditModal = (user) => {
    setIsEditMode(true); setCurrentEditId(user._id);
    setFormData({ name: user.name, email: user.email, password: '', role: user.role, ati: user.ati || 'System', department: user.department || '' });
    setIsModalOpen(true);
  };
  const closeAndResetModal = () => {
    setIsModalOpen(false); setIsEditMode(false); setCurrentEditId(null);
    setFormData({ name: '', email: '', password: '', role: 'lecturer', ati: 'System', department: '' }); setFormMessage({ type: '', text: '' });
  };
  const handleSubmitUser = async (e) => {
    e.preventDefault(); setFormMessage({ type: '', text: '' });
    const url = isEditMode ? `http://localhost:5000/api/auth/users/${currentEditId}` : 'http://localhost:5000/api/auth/register';
    const method = isEditMode ? 'PUT' : 'POST';
    try {
      const response = await fetch(url, { method: method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(formData) });
      const data = await response.json();
      if (response.ok) { setFormMessage({ type: 'success', text: `User ${isEditMode ? 'updated' : 'created'} successfully!` }); fetchUsers(); setTimeout(() => closeAndResetModal(), 1500); } 
      else { setFormMessage({ type: 'error', text: data.message || 'Action failed.' }); }
    } catch (error) { setFormMessage({ type: 'error', text: 'Server error.' }); }
  };
  const handleDelete = async (id) => { if(window.confirm("Delete this user?")) { try { await fetch(`http://localhost:5000/api/auth/users/${id}`, { method: 'DELETE' }); fetchUsers(); } catch (error) {} } };
  const handleToggleStatus = async (id) => { try { await fetch(`http://localhost:5000/api/auth/users/${id}/toggle-status`, { method: 'PUT' }); fetchUsers(); } catch (error) {} };

  // --- ATI Branch Actions ---
  const handleAtiInputChange = (e) => { setAtiFormData({ ...atiFormData, [e.target.name]: e.target.value }); };
  const openAtiEditModal = (ati) => {
    setIsAtiEditMode(true); setCurrentAtiEditId(ati._id);
    setAtiFormData({ name: ati.name, address: ati.address || '', contactNumber: ati.contactNumber || '', directorName: ati.directorName || '', departments: ati.departments?.join(', ') || '' });
    setIsAtiModalOpen(true);
  };
  const closeAtiModal = () => { setIsAtiModalOpen(false); setIsAtiEditMode(false); setCurrentAtiEditId(null); setAtiFormData({ name: '', address: '', contactNumber: '', directorName: '', departments: '' }); setFormMessage({ type: '', text: '' }); };
  const handleSubmitAti = async (e) => {
    e.preventDefault(); setFormMessage({ type: '', text: '' });
    const payload = { ...atiFormData, departments: atiFormData.departments.split(',').map(d => d.trim()).filter(d => d) };
    const url = isAtiEditMode ? `http://localhost:5000/api/auth/atis/${currentAtiEditId}` : 'http://localhost:5000/api/auth/atis';
    const method = isAtiEditMode ? 'PUT' : 'POST';
    try {
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (res.ok) { setFormMessage({ type: 'success', text: `Campus saved!` }); fetchAtis(); setTimeout(() => closeAtiModal(), 1000); } 
      else { setFormMessage({ type: 'error', text: 'Action failed. Name might exist.' }); }
    } catch (error) { setFormMessage({ type: 'error', text: 'Server error.' }); }
  };
  const handleToggleAtiStatus = async (id) => { try { await fetch(`http://localhost:5000/api/auth/atis/${id}/toggle`, { method: 'PUT' }); fetchAtis(); } catch (error) {} };
  const handleDeleteAti = async (id) => { if(window.confirm("Are you sure you want to delete this ATI Branch?")) { try { await fetch(`http://localhost:5000/api/auth/atis/${id}`, { method: 'DELETE' }); fetchAtis(); } catch (error) {} } };

  // --- Settings Actions ---
  const handleRateChange = (index, field, value) => {
    const newRates = [...settingData.paymentRates];
    newRates[index][field] = value;
    setSettingData({ ...settingData, paymentRates: newRates });
  };
  const addRateRow = () => { setSettingData({ ...settingData, paymentRates: [...settingData.paymentRates, { criteria: '', rate: '' }] }); };
  const removeRateRow = (index) => {
    const newRates = settingData.paymentRates.filter((_, i) => i !== index);
    setSettingData({ ...settingData, paymentRates: newRates });
  };
  const handleUpdateSettings = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('year', settingData.year);
    formData.append('semester', settingData.semester);
    formData.append('closingDate', settingData.closingDate);
    formData.append('paymentRates', JSON.stringify(settingData.paymentRates)); 
    if (selectedPdf) formData.append('gazettePdf', selectedPdf);

    try {
      const res = await fetch('http://localhost:5000/api/auth/settings/gazette', { method: 'PUT', body: formData });
      if (res.ok) {
        setSettingsMsg('Settings updated successfully!');
        setTimeout(() => setSettingsMsg(''), 4000);
        fetchSettings(); 
      }
    } catch (error) { console.error("Settings update failed", error); }
  };

  // ==========================================
  // RENDER CONTENT SWITCHER
  // ==========================================
  const renderContent = () => {
    
    if (activeMenu === 'dashboard') {
      const pendingApps = applications.filter(app => app.status === 'Pending' || app.status === 'pending').length;
      const approvedApps = applications.filter(app => app.status === 'Approved' || app.status === 'approved').length;
      const atiCount = {}; users.forEach(u => { if(u.ati !== 'System') { atiCount[u.ati] = (atiCount[u.ati] || 0) + 1; } });
      const dynamicAtiData = Object.keys(atiCount).map(key => ({ name: key, users: atiCount[key] }));
      const roleCount = {}; users.forEach(u => { const roleName = u.role.charAt(0).toUpperCase() + u.role.slice(1); roleCount[roleName] = (roleCount[roleName] || 0) + 1; });
      const dynamicRoleData = Object.keys(roleCount).map(key => ({ name: key, value: roleCount[key] }));

      return (
        <div className="dashboard-content">
          <div className="stat-cards-grid">
            <div className="stat-card"><div className="stat-icon" style={{background: '#e0f2fe', color: '#0284c7'}}><i className="fas fa-users"></i></div><div className="stat-details"><h3>{users.length}</h3><p>Total System Users</p></div></div>
            <div className="stat-card"><div className="stat-icon" style={{background: '#dcfce7', color: '#16a34a'}}><i className="fas fa-check-circle"></i></div><div className="stat-details"><h3>{approvedApps}</h3><p>Approved Applications</p></div></div>
            <div className="stat-card"><div className="stat-icon" style={{background: '#fef08a', color: '#ca8a04'}}><i className="fas fa-clock"></i></div><div className="stat-details"><h3>{pendingApps}</h3><p>Pending Applications</p></div></div>
            <div className="stat-card"><div className="stat-icon" style={{background: '#fee2e2', color: '#dc2626'}}><i className="fas fa-building"></i></div><div className="stat-details"><h3>{atis.filter(a => a.isActive).length}</h3><p>Active Campuses</p></div></div>
          </div>
          <div className="charts-grid">
            <div className="chart-container"><h3>Registered Users by Campus</h3><div style={{ width: '100%', height: 300 }}><ResponsiveContainer><BarChart data={dynamicAtiData} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" /><YAxis /><Tooltip cursor={{fill: 'transparent'}} /><Bar dataKey="users" fill="#001f4d" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div></div>
            <div className="chart-container"><h3>System User Distribution</h3><div style={{ width: '100%', height: 300 }}><ResponsiveContainer><PieChart><Pie data={dynamicRoleData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={5} dataKey="value" label>{dynamicRoleData.map((entry, index) => (<Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />))}</Pie><Tooltip /><Legend /></PieChart></ResponsiveContainer></div></div>
          </div>
        </div>
      );
    } 
    
    else if (activeMenu === 'users') {
      const filteredUsers = users.filter(user => {
        const matchesSearch = user.name.toLowerCase().includes(searchTerm.toLowerCase()) || user.email.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesRole = roleFilter === 'all' || user.role === roleFilter;
        return matchesSearch && matchesRole;
      });
      const groupedUsers = filteredUsers.reduce((acc, user) => { const atiName = user.ati || 'System'; if (!acc[atiName]) acc[atiName] = []; acc[atiName].push(user); return acc; }, {});

      return (
        <div className="dashboard-content">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '15px' }}>
            <h2>User Management</h2>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <div style={{ position: 'relative' }}><i className="fas fa-search" style={{ position: 'absolute', left: '10px', top: '10px', color: '#6b7280' }}></i><input type="text" placeholder="Search users..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} style={{ padding: '8px 10px 8px 35px', borderRadius: '5px', border: '1px solid #d1d5db', outline: 'none', width: '220px' }}/></div>
              <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} style={{ padding: '8px 10px', borderRadius: '5px', border: '1px solid #d1d5db', outline: 'none', background: 'white' }}><option value="all">All Roles</option><option value="admin">Admin</option><option value="hod">HOD</option><option value="registrar">Registrar</option><option value="lecturer">Lecturer</option></select>
              <button onClick={() => { setIsEditMode(false); setIsModalOpen(true); }} style={{ background: '#d4af37', color: '#001f4d', border: 'none', padding: '9px 20px', borderRadius: '5px', fontWeight: 'bold', cursor: 'pointer', marginLeft: '10px' }}>+ Add User</button>
            </div>
          </div>
          {Object.keys(groupedUsers).length > 0 ? (
            Object.keys(groupedUsers).map((atiName) => (
              <div key={atiName} style={{ marginBottom: '15px', background: 'white', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                <div onClick={() => toggleAti(atiName)} style={{ background: '#001f4d', color: 'white', padding: '15px 20px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ margin: 0, fontSize: '1.1rem' }}><i className="fas fa-building" style={{marginRight: '10px', color: '#d4af37'}}></i> {atiName} <span style={{fontSize: '0.8rem', background: 'rgba(255,255,255,0.2)', padding: '3px 10px', borderRadius: '12px', marginLeft: '12px'}}>{groupedUsers[atiName].length} Users</span></h3>
                  <i className={`fas fa-chevron-${!collapsedAtis[atiName] ? 'up' : 'down'}`}></i>
                </div>
                {!collapsedAtis[atiName] && (
                  <div style={{ padding: '0', overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                      <thead><tr style={{ borderBottom: '2px solid #e5e7eb', background: '#f9fafb' }}><th style={{ padding: '12px 20px' }}>Name & Status</th><th style={{ padding: '12px' }}>Email</th><th style={{ padding: '12px' }}>Role</th><th style={{ padding: '12px' }}>Department</th><th style={{ padding: '12px' }}>Actions</th></tr></thead>
                      <tbody>
                        {groupedUsers[atiName].map((user) => (
                          <tr key={user._id} style={{ borderBottom: '1px solid #f3f4f6', opacity: user.isActive === false ? 0.6 : 1 }}>
                            {/* WENAS KALA: data-label pawichi kala */}
                            <td data-label="Name & Status" style={{ padding: '12px 20px' }}><div style={{ fontWeight: '500', color: '#111827' }}>{user.name}</div>{user.isActive === false && <span style={{fontSize: '0.75rem', background: '#fee2e2', color: '#dc2626', padding: '2px 6px', borderRadius: '4px', marginTop: '4px', display: 'inline-block'}}>Suspended</span>}</td>
                            <td data-label="Email" style={{ padding: '12px', color: '#6b7280' }}>{user.email}</td>
                            <td data-label="Role" style={{ padding: '12px' }}><span style={{ background: user.role === 'admin' ? '#fee2e2' : user.role === 'hod' ? '#fef08a' : user.role === 'registrar' ? '#e0f2fe' : '#dcfce7', color: user.role === 'admin' ? '#dc2626' : user.role === 'hod' ? '#ca8a04' : user.role === 'registrar' ? '#0284c7' : '#16a34a', padding: '4px 10px', borderRadius: '6px', fontSize: '0.85rem', fontWeight: 'bold', textTransform: 'capitalize' }}>{user.role}</span></td>
                            <td data-label="Department" style={{ padding: '12px', color: '#6b7280' }}>{user.department || '-'}</td>
                            <td data-label="Actions" style={{ padding: '12px' }}>
                              <button onClick={() => openEditModal(user)} style={{ marginRight: '15px', background: 'transparent', border: 'none', color: '#0284c7', cursor: 'pointer', fontWeight: '500' }}><i className="fas fa-edit"></i> Edit</button>
                              <button onClick={() => handleToggleStatus(user._id)} style={{ marginRight: '15px', background: 'transparent', border: 'none', color: user.isActive !== false ? '#ca8a04' : '#16a34a', cursor: 'pointer', fontWeight: '500' }}><i className={`fas ${user.isActive !== false ? 'fa-ban' : 'fa-check-circle'}`}></i> {user.isActive !== false ? 'Suspend' : 'Activate'}</button>
                              <button onClick={() => handleDelete(user._id)} style={{ background: 'transparent', border: 'none', color: '#dc2626', cursor: 'pointer', fontWeight: '500' }}><i className="fas fa-trash"></i> Delete</button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ))
          ) : ( <div style={{ textAlign: 'center', padding: '40px', background: 'white', borderRadius: '8px', color: '#6b7280' }}>No users found.</div> )}
        </div>
      );
    }

else if (activeMenu === 'applications') {
      const filteredApps = applications.filter(app => {
        const fullName = `${app.firstName || ''} ${app.lastName || ''}`.toLowerCase();
        const matchesSearch = fullName.includes(appSearch.toLowerCase()) || (app.nic && app.nic.toLowerCase().includes(appSearch.toLowerCase()));
        const matchesStatus = appStatusFilter === 'all' || (app.status && app.status.toLowerCase() === appStatusFilter.toLowerCase());
        const matchesAti = appAtiFilter === 'all' || app.targetATI === appAtiFilter;
        return matchesSearch && matchesStatus && matchesAti;
      });

      // ATI ekayi Department ekayi dekama anuwa group karanawa
      const groupedApps = filteredApps.reduce((acc, app) => {
        const ati = app.targetATI || 'Unknown';
        if (!acc[ati]) acc[ati] = [];
        acc[ati].push(app);
        return acc;
      }, {});

      return (
        <div className="dashboard-content">
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '15px' }}>
    
    {/* --- ALUTH: Heading ekayi PDF Button ekayi eka langa --- */}
    <div style={{ display: 'flex', alignItems: 'center', gap: '15px', flexWrap: 'wrap' }}>
      <h2 style={{ margin: 0 }}>Applications & Interview Shortlist</h2>
      <button 
        onClick={generateInterviewPDF} 
        style={{ background: '#dc2626', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}
      >
        <i className="fas fa-file-pdf"></i> Download Shortlist
      </button>
    </div>

    {/* --- Filters Tika --- */}
    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
      <div style={{ position: 'relative' }}>
        <i className="fas fa-search" style={{ position: 'absolute', left: '10px', top: '10px', color: '#6b7280' }}></i>
        <input type="text" placeholder="Search Name or NIC..." value={appSearch} onChange={(e) => setAppSearch(e.target.value)} style={{ padding: '8px 10px 8px 35px', borderRadius: '5px', border: '1px solid #d1d5db', outline: 'none' }} />
      </div>
      <select value={appAtiFilter} onChange={(e) => setAppAtiFilter(e.target.value)} style={{ padding: '8px', borderRadius: '5px', border: '1px solid #d1d5db' }}>
        <option value="all">All ATIs</option>
        {atis.map(ati => <option key={ati._id} value={ati.name}>{ati.name}</option>)}
      </select>
      <select value={appStatusFilter} onChange={(e) => setAppStatusFilter(e.target.value)} style={{ padding: '8px', borderRadius: '5px', border: '1px solid #d1d5db' }}>
        <option value="all">All Status</option><option value="pending">Pending</option><option value="shortlisted">Interview Shortlist</option><option value="approved">Approved</option><option value="rejected">Rejected</option>
      </select>
    </div>
  </div>

          {Object.keys(groupedApps).length > 0 ? (
            Object.keys(groupedApps).map(ati => (
              <div key={ati} style={{ marginBottom: '15px', background: 'white', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                <div onClick={() => toggleAti(ati)} style={{ background: '#001f4d', color: 'white', padding: '15px 20px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ margin: 0, fontSize: '1.1rem' }}><i className="fas fa-building" style={{marginRight: '10px', color: '#d4af37'}}></i> {ati} <span style={{fontSize: '0.8rem', background: 'rgba(255,255,255,0.2)', padding: '3px 10px', borderRadius: '12px', marginLeft: '12px'}}>({groupedApps[ati].length} Apps)</span></h3>
                  <i className={`fas fa-chevron-${!collapsedAtis[ati] ? 'up' : 'down'}`}></i>
                </div>
                {!collapsedAtis[ati] && (
                  <div style={{ padding: '0', overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                      <thead>
                        <tr style={{ background: '#f8fafc', borderBottom: '2px solid #eee' }}>
                          <th style={{ padding: '12px 20px' }}>Student Name</th><th style={{ padding: '12px' }}>NIC</th><th style={{ padding: '12px' }}>Department</th><th style={{ padding: '12px' }}>Status</th><th style={{ padding: '12px' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                     {/* Me thiyenne oyaage application table eke row eka hadena thana */}
{groupedApps[ati].map(app => (
  <tr key={app._id} style={{ borderBottom: '1px solid #eee' }}>
    <td data-label="Student Name" style={{ padding: '12px 20px', fontWeight: '500' }}>{app.firstName} {app.lastName}</td>
    <td data-label="NIC" style={{ padding: '12px', color: '#6b7280' }}>{app.nic || 'N/A'}</td>
    <td data-label="Department" style={{ padding: '12px', color: '#6b7280', fontWeight: 'bold' }}>{app.departments?.join(', ') || 'N/A'}</td>
    <td data-label="Status" style={{ padding: '12px' }}>
      <span style={{ 
        padding: '4px 10px', borderRadius: '6px', fontSize: '0.85rem', fontWeight: 'bold', 
        background: app.status === 'Approved' ? '#dcfce7' : app.status === 'Rejected' ? '#fee2e2' : app.status === 'Shortlisted' ? '#e0f2fe' : '#fef08a', 
        color: app.status === 'Approved' ? '#16a34a' : app.status === 'Rejected' ? '#dc2626' : app.status === 'Shortlisted' ? '#0284c7' : '#ca8a04' 
      }}>
        {app.status || 'Pending'}
      </span>
      {/* Reject unoth hethuwa yatin pennanawa */}
      {app.status === 'Rejected' && app.rejectionReason && (
        <div style={{fontSize: '0.75rem', color: '#dc2626', marginTop: '5px'}}>Reason: {app.rejectionReason}</div>
      )}
    </td>

    {/* ========================================================= */}
    {/* ME THIYENNE OYAA REPLACE KARANNA ONI ALUTH ACTIONS COLUMN EKA */}
    {/* ========================================================= */}
    <td data-label="Actions" style={{ padding: '12px', display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
      
      {/* Reject una kenek nam Shortlist button eka disable karanawa */}
      <button 
        onClick={() => handleAppStatusUpdate(app._id, 'Shortlisted')} 
        disabled={app.status === 'Rejected'}
        style={{ 
          background: app.status === 'Rejected' ? '#f1f5f9' : '#e0f2fe', 
          color: app.status === 'Rejected' ? '#94a3b8' : '#0284c7', 
          cursor: app.status === 'Rejected' ? 'not-allowed' : 'pointer',
          border: app.status === 'Rejected' ? '1px solid #cbd5e1' : '1px solid #0284c7', 
          padding: '5px 10px', 
          borderRadius: '4px' 
        }} 
        title="Shortlist for Interview"
      >
        <i className="fas fa-user-tie"></i>
      </button>

      <button onClick={() => handleAppStatusUpdate(app._id, 'Approved')} style={{ background: 'transparent', color: '#16a34a', border: '1px solid #16a34a', padding: '5px 10px', borderRadius: '4px', cursor: 'pointer' }} title="Final Approve"><i className="fas fa-check"></i></button>
      
      {/* Reject button logic eka aluth modal ekata link kala */}
      <button 
        onClick={() => { setAppToReject(app._id); setIsRejectModalOpen(true); }}
        style={{ background: 'transparent', color: '#dc2626', border: '1px solid #dc2626', padding: '5px 10px', borderRadius: '4px', cursor: 'pointer' }} 
        title="Reject"
      >
        <i className="fas fa-times"></i>
      </button>
      
      <button onClick={() => openViewModal(app)} style={{ background: '#f8fafc', color: '#4b5563', border: '1px solid #cbd5e1', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>View Details</button>
    </td>
    {/* ========================================================= */}
    
  </tr>
))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ))
          ) : <div style={{textAlign: 'center', padding: '30px', background: 'white', borderRadius: '8px', color: '#6b7280'}}>No applications found matching filters.</div>}
        </div>
      );
    }

    else if (activeMenu === 'atis') {
      return (
        <div className="dashboard-content">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2>ATI Branches Management</h2>
            <button onClick={() => { setIsAtiEditMode(false); setIsAtiModalOpen(true); }} style={{ background: '#d4af37', color: '#001f4d', border: 'none', padding: '10px 20px', borderRadius: '5px', fontWeight: 'bold', cursor: 'pointer' }}>
              + Add New Campus
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '20px' }}>
            {atis.map(ati => {
              const branchUsers = users.filter(u => u.ati === ati.name).length;
              const branchPendingApps = applications.filter(a => a.targetATI === ati.name && a.status?.toLowerCase() === 'pending').length;

              return (
                <div key={ati._id} style={{ background: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', position: 'relative', borderTop: `4px solid ${ati.isActive ? '#16a34a' : '#dc2626'}` }}>
                  <span style={{ position: 'absolute', top: '15px', right: '15px', background: ati.isActive ? '#dcfce7' : '#fee2e2', color: ati.isActive ? '#16a34a' : '#dc2626', padding: '4px 8px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 'bold' }}>{ati.isActive ? 'Active' : 'Inactive'}</span>
                  <h3 style={{ margin: '0 0 10px 0', color: '#001f4d', fontSize: '1.3rem' }}>{ati.name}</h3>
                  <p style={{ margin: '5px 0', fontSize: '0.9rem', color: '#4b5563' }}>Director: <strong>{ati.directorName || 'Not Set'}</strong></p>
                  <p style={{ margin: '5px 0', fontSize: '0.9rem', color: '#4b5563' }}>Tel: {ati.contactNumber || 'N/A'}</p>
                  
                  <div style={{ margin: '15px 0', padding: '10px', background: '#f8fafc', borderRadius: '8px', fontSize: '0.85rem' }}>
                    <p style={{ margin: '0 0 5px 0', fontWeight: 'bold', color: '#333' }}>Departments:</p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                      {ati.departments && ati.departments.length > 0 ? ati.departments.map((dept, i) => (
                        <span key={i} style={{ background: '#e0f2fe', color: '#0284c7', padding: '2px 8px', borderRadius: '4px' }}>{dept}</span>
                      )) : <span style={{color: '#9ca3af'}}>None assigned</span>}
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #f3f4f6', paddingTop: '15px', marginTop: '15px' }}>
                    <div style={{ display: 'flex', gap: '15px' }}>
                      <div style={{ textAlign: 'center' }}><p style={{ margin: 0, fontSize: '1.2rem', fontWeight: 'bold', color: '#001f4d' }}>{branchUsers}</p><p style={{ margin: 0, fontSize: '0.75rem', color: '#6b7280' }}>Users</p></div>
                      <div style={{ textAlign: 'center' }}><p style={{ margin: 0, fontSize: '1.2rem', fontWeight: 'bold', color: '#ca8a04' }}>{branchPendingApps}</p><p style={{ margin: 0, fontSize: '0.75rem', color: '#6b7280' }}>Pending Apps</p></div>
                    </div>
                    
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button onClick={() => openAtiEditModal(ati)} style={{ background: '#e0f2fe', color: '#0284c7', border: 'none', padding: '6px 12px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.85rem' }}>Edit</button>
                      <button onClick={() => handleToggleAtiStatus(ati._id)} style={{ background: ati.isActive ? '#fef08a' : '#dcfce7', color: ati.isActive ? '#ca8a04' : '#16a34a', border: 'none', padding: '6px 12px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.85rem' }}>{ati.isActive ? 'Disable' : 'Enable'}</button>
                      <button onClick={() => handleDeleteAti(ati._id)} style={{ background: '#fee2e2', color: '#dc2626', border: 'none', padding: '6px 12px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.85rem' }}>Delete</button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    else if (activeMenu === 'reports') {
      const appReportData = atis.map(ati => {
        const appsForAti = applications.filter(a => a.targetATI === ati.name);
        return {
          campus: ati.name, total: appsForAti.length,
          approved: appsForAti.filter(a => a.status === 'Approved').length,
          pending: appsForAti.filter(a => (!a.status || a.status === 'Pending')).length,
          rejected: appsForAti.filter(a => a.status === 'Rejected').length
        };
      });

      const userReportData = atis.map(ati => {
        const usersForAti = users.filter(u => u.ati === ati.name);
        return {
          campus: ati.name, total: usersForAti.length,
          hods: usersForAti.filter(u => u.role === 'hod').length,
          lecturers: usersForAti.filter(u => u.role === 'lecturer').length,
          registrars: usersForAti.filter(u => u.role === 'registrar').length,
          suspended: usersForAti.filter(u => u.isActive === false).length
        };
      });

      return (
        <div className="dashboard-content printable-area">
          <style>{`@media print { body * { visibility: hidden; } .printable-area, .printable-area * { visibility: visible; } .printable-area { position: absolute; left: 0; top: 0; width: 100%; } .no-print { display: none !important; } .admin-sidebar { display: none !important; } }`}</style>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2>System Analytical Reports</h2>
            <button className="no-print" onClick={() => window.print()} style={{ background: '#001f4d', color: '#d4af37', border: 'none', padding: '10px 20px', borderRadius: '5px', fontWeight: 'bold', cursor: 'pointer' }}><i className="fas fa-file-pdf" style={{marginRight: '8px'}}></i> Export to PDF / Print</button>
          </div>

          <div className="no-print" style={{ display: 'flex', gap: '10px', marginBottom: '20px', borderBottom: '2px solid #e5e7eb', paddingBottom: '10px' }}>
            <button onClick={() => setReportTab('applications')} style={{ background: reportTab === 'applications' ? '#0284c7' : 'transparent', color: reportTab === 'applications' ? 'white' : '#4b5563', border: 'none', padding: '8px 15px', borderRadius: '5px', fontWeight: 'bold', cursor: 'pointer' }}>Applications Report</button>
            <button onClick={() => setReportTab('users')} style={{ background: reportTab === 'users' ? '#0284c7' : 'transparent', color: reportTab === 'users' ? 'white' : '#4b5563', border: 'none', padding: '8px 15px', borderRadius: '5px', fontWeight: 'bold', cursor: 'pointer' }}>Staff & Users Report</button>
            <button onClick={() => setReportTab('financials')} style={{ background: reportTab === 'financials' ? '#0284c7' : 'transparent', color: reportTab === 'financials' ? 'white' : '#4b5563', border: 'none', padding: '8px 15px', borderRadius: '5px', fontWeight: 'bold', cursor: 'pointer' }}>Financial & Salary <span style={{fontSize: '0.7rem', background:'#fef08a', color:'#ca8a04', padding:'2px 5px', borderRadius:'10px', marginLeft:'5px'}}>Coming Soon</span></button>
          </div>

          {reportTab === 'applications' && (
            <div style={{ background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
              <h3 style={{ marginTop: 0, color: '#001f4d' }}>Visiting Lecturer Applications Summary</h3>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', borderBottom: '2px solid #cbd5e1' }}>
                    <th style={{ padding: '12px' }}>ATI Campus</th><th style={{ padding: '12px', textAlign: 'center' }}>Total Applications</th><th style={{ padding: '12px', textAlign: 'center', color: '#16a34a' }}>Approved</th><th style={{ padding: '12px', textAlign: 'center', color: '#ca8a04' }}>Pending</th><th style={{ padding: '12px', textAlign: 'center', color: '#dc2626' }}>Rejected</th>
                  </tr>
                </thead>
                <tbody>
                  {appReportData.map((data, index) => (
                    <tr key={index} style={{ borderBottom: '1px solid #eee' }}>
                      {/* WENAS KALA: data-label pawichi kala */}
                      <td data-label="ATI Campus" style={{ padding: '12px', fontWeight: 'bold' }}>{data.campus}</td>
                      <td data-label="Total Apps" style={{ padding: '12px', textAlign: 'center', fontWeight: 'bold' }}>{data.total}</td>
                      <td data-label="Approved" style={{ padding: '12px', textAlign: 'center' }}>{data.approved}</td>
                      <td data-label="Pending" style={{ padding: '12px', textAlign: 'center' }}>{data.pending}</td>
                      <td data-label="Rejected" style={{ padding: '12px', textAlign: 'center' }}>{data.rejected}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {reportTab === 'users' && (
            <div style={{ background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
              <h3 style={{ marginTop: 0, color: '#001f4d' }}>System Staff & Users Distribution</h3>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', borderBottom: '2px solid #cbd5e1' }}>
                    <th style={{ padding: '12px' }}>ATI Campus</th><th style={{ padding: '12px', textAlign: 'center' }}>Total Staff</th><th style={{ padding: '12px', textAlign: 'center' }}>HODs</th><th style={{ padding: '12px', textAlign: 'center' }}>Lecturers</th><th style={{ padding: '12px', textAlign: 'center' }}>Registrars</th><th style={{ padding: '12px', textAlign: 'center', color: '#dc2626' }}>Suspended Accounts</th>
                  </tr>
                </thead>
                <tbody>
                  {userReportData.map((data, index) => (
                    <tr key={index} style={{ borderBottom: '1px solid #eee' }}>
                      {/* WENAS KALA: data-label pawichi kala */}
                      <td data-label="ATI Campus" style={{ padding: '12px', fontWeight: 'bold' }}>{data.campus}</td>
                      <td data-label="Total Staff" style={{ padding: '12px', textAlign: 'center', fontWeight: 'bold', color: '#0284c7' }}>{data.total}</td>
                      <td data-label="HODs" style={{ padding: '12px', textAlign: 'center' }}>{data.hods}</td>
                      <td data-label="Lecturers" style={{ padding: '12px', textAlign: 'center' }}>{data.lecturers}</td>
                      <td data-label="Registrars" style={{ padding: '12px', textAlign: 'center' }}>{data.registrars}</td>
                      <td data-label="Suspended" style={{ padding: '12px', textAlign: 'center', color: '#dc2626' }}>{data.suspended}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {reportTab === 'financials' && (
            <div style={{ background: '#f8fafc', padding: '40px', borderRadius: '12px', textAlign: 'center', border: '2px dashed #cbd5e1' }}>
              <i className="fas fa-file-invoice-dollar" style={{ fontSize: '3rem', color: '#9ca3af', marginBottom: '15px' }}></i>
              <h3 style={{ color: '#001f4d', margin: '0 0 10px 0' }}>Financial & Salary Reporting Module</h3>
              <p style={{ color: '#6b7280', maxWidth: '500px', margin: '0 auto' }}>This module is scheduled for the next major system update.</p>
            </div>
          )}
        </div>
      );
    }

    else if (activeMenu === 'settings') {
      return (
        <div className="dashboard-content">
          <div style={{ background: 'white', padding: '30px', borderRadius: '12px', maxWidth: '800px', boxShadow: '0 4px 10px rgba(0,0,0,0.05)' }}>
            <h2 style={{ color: '#001f4d', marginTop: 0 }}>System Gazette Settings</h2>
            <p style={{ color: '#666', marginBottom: '25px' }}>Update the public vacancy page details, deadlines, and payment rates here.</p>
            
            {settingsMsg && <div style={{ background: '#dcfce7', color: '#16a34a', padding: '15px', borderRadius: '5px', marginBottom: '20px', fontWeight: 'bold' }}><i className="fas fa-check-circle"></i> {settingsMsg}</div>}

            <form onSubmit={handleUpdateSettings}>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '15px', marginBottom: '20px', padding: '15px', background: '#f8fafc', borderRadius: '8px' }}>
                <div className="admin-form-group" style={{marginBottom: 0}}>
                  <label>Academic Year</label>
                  <input type="text" value={settingData.year} onChange={(e) => setSettingData({...settingData, year: e.target.value})} required style={{width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid #ccc'}} />
                </div>
                <div className="admin-form-group" style={{marginBottom: 0}}>
                  <label>Semester</label>
                  <select value={settingData.semester} onChange={(e) => setSettingData({...settingData, semester: e.target.value})} style={{width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid #ccc'}}>
                    <option value="1st Semester">1st Semester</option><option value="2nd Semester">2nd Semester</option>
                  </select>
                </div>
                <div className="admin-form-group" style={{marginBottom: 0}}>
                  <label>Closing Date</label>
                  <input type="text" placeholder="e.g. 28th February 2026" value={settingData.closingDate} onChange={(e) => setSettingData({...settingData, closingDate: e.target.value})} required style={{width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid #ccc'}} />
                </div>
              </div>

              <div style={{ padding: '15px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', marginBottom: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                  <h3 style={{ margin: 0, color: '#0f172a' }}>Payment Rates (Per Hour)</h3>
                  <button type="button" onClick={addRateRow} style={{ background: '#0ea5e9', color: 'white', border: 'none', padding: '5px 10px', borderRadius: '4px', cursor: 'pointer', fontSize: '0.85rem' }}>+ Add Row</button>
                </div>
                
                {settingData.paymentRates.map((rate, index) => (
                  <div key={index} style={{ display: 'flex', gap: '10px', marginBottom: '10px', alignItems: 'center' }}>
                    <input type="text" placeholder="Qualification Criteria" value={rate.criteria} onChange={(e) => handleRateChange(index, 'criteria', e.target.value)} required style={{ flex: 2, padding: '10px', borderRadius: '5px', border: '1px solid #ccc' }} />
                    <input type="text" placeholder="Rate (e.g. Rs. 500/=)" value={rate.rate} onChange={(e) => handleRateChange(index, 'rate', e.target.value)} required style={{ flex: 1, padding: '10px', borderRadius: '5px', border: '1px solid #ccc' }} />
                    {settingData.paymentRates.length > 1 && (
                      <button type="button" onClick={() => removeRateRow(index)} style={{ background: '#fee2e2', color: '#dc2626', border: 'none', padding: '10px', borderRadius: '5px', cursor: 'pointer' }}><i className="fas fa-trash"></i></button>
                    )}
                  </div>
                ))}
              </div>

              <div className="admin-form-group" style={{ padding: '15px', background: '#f8fafc', borderRadius: '8px' }}>
                <label style={{ fontWeight: 'bold' }}>Upload New Gazette PDF (Optional)</label>
                <input type="file" accept=".pdf" onChange={(e) => setSelectedPdf(e.target.files[0])} style={{display:'block', marginTop:'10px'}} />
              </div>

              <button type="submit" style={{ marginTop: '20px', width: '100%', padding: '15px', backgroundColor: '#004080', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '1.1rem' }}>
                <i className="fas fa-save"></i> Save & Publish Settings
              </button>
            </form>
          </div>
        </div>
      );
    }

    else { return ( <div className="dashboard-content"><h2>Section under construction</h2></div> ); }
  };

  // ==========================================
  // MAIN RETURN (Layout)
  // ==========================================
  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <div className="sidebar-header"><img src="/images/logo.png" alt="SLIATE" className="sidebar-logo" /><h2>Admin Panel</h2></div>
        <ul className="sidebar-menu">
          <li className={activeMenu === 'dashboard' ? 'active' : ''} onClick={() => setActiveMenu('dashboard')}><i className="fas fa-chart-line"></i> Dashboard</li>
          <li className={activeMenu === 'users' ? 'active' : ''} onClick={() => setActiveMenu('users')}><i className="fas fa-users"></i> User Management</li>
          <li className={activeMenu === 'applications' ? 'active' : ''} onClick={() => setActiveMenu('applications')}><i className="fas fa-file-signature"></i> Applications</li>
          <li className={activeMenu === 'atis' ? 'active' : ''} onClick={() => setActiveMenu('atis')}><i className="fas fa-building"></i> ATI Branches</li>
          <li className={activeMenu === 'reports' ? 'active' : ''} onClick={() => setActiveMenu('reports')}><i className="fas fa-file-alt"></i> System Reports</li>
          <li className={activeMenu === 'settings' ? 'active' : ''} onClick={() => setActiveMenu('settings')}><i className="fas fa-cog"></i> Settings</li>
        </ul>
        <div className="sidebar-footer" onClick={handleLogout}><i className="fas fa-sign-out-alt"></i> Logout</div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div className="topbar-title"><h1>{activeMenu === 'dashboard' ? 'System Overview' : activeMenu.toUpperCase()}</h1><p>Welcome back, Super Admin</p></div>
          <div className="topbar-profile"><div className="notification-bell"><i className="fas fa-bell"></i><span className="badge">3</span></div><div className="profile-circle"><i className="fas fa-user-shield"></i></div></div>
        </header>
        
        {renderContent()}
      </main>

      {/* ================= USER ADD/EDIT MODAL ================= */}
      {isModalOpen && (
        <div className="admin-modal-overlay">
          <div className="admin-modal">
            <h2>{isEditMode ? 'Edit User Details' : 'Add New User'}</h2>
            {formMessage.text && <div className={`form-alert ${formMessage.type}`}>{formMessage.text}</div>}
            <form onSubmit={handleSubmitUser}>
              <div className="admin-form-group"><label>Full Name</label><input type="text" name="name" value={formData.name} onChange={handleInputChange} required /></div>
              <div className="admin-form-group"><label>Email Address</label><input type="email" name="email" value={formData.email} onChange={handleInputChange} required /></div>
              {!isEditMode && ( <div className="admin-form-group"><label>Temporary Password</label><input type="password" name="password" value={formData.password} onChange={handleInputChange} required /></div> )}
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                <div className="admin-form-group"><label>System Role</label>
                  <select name="role" value={formData.role} onChange={handleInputChange}>
                    <option value="lecturer">Lecturer</option><option value="hod">HOD</option><option value="registrar">Registrar</option><option value="admin">System Admin</option>
                  </select>
                </div>
                <div className="admin-form-group"><label>ATI Branch</label>
                  <select name="ati" value={formData.ati} onChange={handleInputChange}>
                    <option value="System">System (All)</option>
                    {atis.filter(ati => ati.isActive).map(ati => <option key={ati._id} value={ati.name}>{ati.name}</option>)}
                  </select>
                </div>
              </div>
              
              <div className="admin-form-group"><label>Department</label>
                {formData.ati !== 'System' ? (
                  <select name="department" value={formData.department} onChange={handleInputChange}>
                    <option value="">-- Select Department --</option>
                    {atis.find(a => a.name === formData.ati)?.departments?.map((dept, index) => <option key={index} value={dept}>{dept}</option>)}
                  </select>
                ) : ( <input type="text" name="department" value={formData.department} onChange={handleInputChange} placeholder="Not Applicable for System level" disabled /> )}
              </div>
              <div className="admin-modal-actions"><button type="button" className="btn-cancel" onClick={closeAndResetModal}>Cancel</button><button type="submit" className="btn-save">{isEditMode ? 'Update User' : 'Create User'}</button></div>
            </form>
          </div>
        </div>
      )}

      {/* ++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++ */}
      {/* ME ALUTH REJECT MODAL EKA ME THANATA PASTE KARANNA */}
      {/* ++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++ */}
      {isRejectModalOpen && (
        <div className="admin-modal-overlay">
          <div className="admin-modal" style={{ maxWidth: '400px' }}>
            <h2 style={{ color: '#dc2626', marginTop: 0, borderBottom: '2px solid #fee2e2', paddingBottom: '10px' }}>Reject Application</h2>
            <p style={{ color: '#4b5563', fontSize: '0.95rem' }}>Please provide a reason for rejecting this applicant:</p>
            <div className="admin-form-group">
              <textarea 
                style={{ width: '100%', height: '100px', padding: '12px', borderRadius: '8px', border: '1px solid #d1d5db', outline: 'none', resize: 'vertical' }}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="e.g. Qualification mismatch, Lack of experience..."
              ></textarea>
            </div>
            <div className="admin-modal-actions">
              <button className="btn-cancel" onClick={() => { setIsRejectModalOpen(false); setRejectReason(''); }}>Cancel</button>
              <button 
                className="btn-save" 
                style={{ background: '#dc2626' }}
                onClick={() => {
                  handleAppStatusUpdate(appToReject, 'Rejected', rejectReason);
                  setIsRejectModalOpen(false);
                  setRejectReason('');
                }}
              >
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}
      {/* ++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++ */}

      {/* ================= VIEW APPLICATION DETAILS MODAL ================= */}
      {isViewModalOpen && selectedApp && (
        <div className="admin-modal-overlay">
          <div className="admin-modal" style={{ maxWidth: '600px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #f3f4f6', paddingBottom: '15px', marginBottom: '20px' }}>
              <h2 style={{ margin: 0, color: '#001f4d' }}>Application Details</h2><button onClick={closeViewModal} style={{ background: 'transparent', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: '#6b7280' }}>&times;</button>
            </div>
            
            {/* ALUTH: Reject wela nam hethuwa mudunema pennanawa */}
            {selectedApp.status === 'Rejected' && selectedApp.rejectionReason && (
              <div style={{ background: '#fee2e2', borderLeft: '4px solid #dc2626', padding: '10px 15px', marginBottom: '15px', borderRadius: '4px' }}>
                <h4 style={{ margin: '0 0 5px 0', color: '#dc2626' }}>Rejection Reason:</h4>
                <p style={{ margin: 0, color: '#7f1d1d', fontSize: '0.9rem' }}>{selectedApp.rejectionReason}</p>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '25px', fontSize: '0.95rem', color: '#374151' }}>
              <div><p style={{ margin: '8px 0' }}><strong>Name:</strong> {selectedApp.firstName} {selectedApp.lastName}</p><p style={{ margin: '8px 0' }}><strong>Email:</strong> {selectedApp.email}</p><p style={{ margin: '8px 0' }}><strong>Phone:</strong> {selectedApp.phone}</p><p style={{ margin: '8px 0' }}><strong>NIC:</strong> {selectedApp.nic}</p><p style={{ margin: '8px 0' }}><strong>Address:</strong> {selectedApp.address}</p></div>
              <div><p style={{ margin: '8px 0' }}><strong>Qualification:</strong> {selectedApp.highestQualification}</p><p style={{ margin: '8px 0' }}><strong>University:</strong> {selectedApp.university}</p><p style={{ margin: '8px 0' }}><strong>Experience:</strong> {selectedApp.experienceYears} Years</p><p style={{ margin: '8px 0' }}><strong>Subjects:</strong> {selectedApp.subjects}</p><p style={{ margin: '8px 0' }}><strong>Departments:</strong> {selectedApp.departments?.join(', ')}</p></div>
            </div>
            <div style={{ background: '#f8fafc', padding: '15px', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderLeft: '4px solid #0284c7' }}>
              <span style={{ fontWeight: 'bold', color: '#333' }}>Applicant's CV Document:</span>
              <a href={`http://localhost:5000/${selectedApp.cvFile}`} target="_blank" rel="noopener noreferrer" style={{ background: '#0ea5e9', color: 'white', padding: '8px 15px', borderRadius: '5px', textDecoration: 'none', fontWeight: 'bold' }}><i className="fas fa-file-pdf"></i> View / Download CV</a>
            </div>
          </div>
        </div>
      )}

      {/* ================= ATI BRANCHES MODAL ================= */}
      {isAtiModalOpen && (
        <div className="admin-modal-overlay">
          <div className="admin-modal">
            <h2>{isAtiEditMode ? 'Edit ATI Branch' : 'Add New ATI Branch'}</h2>
            {formMessage.text && <div className={`form-alert ${formMessage.type}`}>{formMessage.text}</div>}
            <form onSubmit={handleSubmitAti}>
              <div className="admin-form-group"><label>Branch Name (e.g., ATI Kandy)</label><input type="text" name="name" value={atiFormData.name} onChange={handleAtiInputChange} required /></div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                <div className="admin-form-group"><label>Director/Principal Name</label><input type="text" name="directorName" value={atiFormData.directorName} onChange={handleAtiInputChange} /></div>
                <div className="admin-form-group"><label>Contact Number</label><input type="text" name="contactNumber" value={atiFormData.contactNumber} onChange={handleAtiInputChange} /></div>
              </div>
              <div className="admin-form-group"><label>Address</label><input type="text" name="address" value={atiFormData.address} onChange={handleAtiInputChange} /></div>
              <div className="admin-form-group"><label>Departments (Comma separated - e.g., HNDIT, HNDA)</label><input type="text" name="departments" value={atiFormData.departments} onChange={handleAtiInputChange} placeholder="HNDIT, HNDA..." /></div>
              <div className="admin-modal-actions"><button type="button" className="btn-cancel" onClick={closeAtiModal}>Cancel</button><button type="submit" className="btn-save">{isAtiEditMode ? 'Update Campus' : 'Add Campus'}</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminDash;