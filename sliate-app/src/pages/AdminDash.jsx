import React, { useState, useEffect } from 'react';
import ThemeToggle from '../components/ThemeToggle';
import SystemHealthWidget from '../components/SystemHealthWidget';
import QuickActionsWidget from '../components/QuickActionsWidget';
import { Link, useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import '../assets/admin.css';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import Swal from 'sweetalert2';

function AdminDash() {
  const [activeMenu, setActiveMenu] = useState('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [users, setUsers] = useState([]); 
  const [applications, setApplications] = useState([]); 
  const [atis, setAtis] = useState([]); 
  const [collapsedAtis, setCollapsedAtis] = useState({}); 
  const [collapsedDepts, setCollapsedDepts] = useState({});

  const [loginLogs, setLoginLogs] = useState([]); // අලුත් State එක
  const [loginLogsSearch, setLoginLogsSearch] = useState('');
  const [loginLogsExpandedCategories, setLoginLogsExpandedCategories] = useState({ admin: true, hod: true, lecturer: true, registrar: true, unknown: true });

  // --- Search & Filter States ---
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [appSearch, setAppSearch] = useState('');
  const [appStatusFilter, setAppStatusFilter] = useState('all');
  const [appAtiFilter, setAppAtiFilter] = useState('all');
  const [appDeptFilter, setAppDeptFilter] = useState('all');

  // --- Interview States ---
  const [interviewSearch, setInterviewSearch] = useState('');
  const [interviewAtiFilter, setInterviewAtiFilter] = useState('all');
  const [interviewDeptFilter, setInterviewDeptFilter] = useState('all');
  const [interviewMarksInput, setInterviewMarksInput] = useState({});
  const [interviewScheduleInput, setInterviewScheduleInput] = useState({});

  // --- Reports Tab State ---
  const [reportTab, setReportTab] = useState('applications');

  // --- Modals States (Users & Applications) ---
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false); 
  const [currentEditId, setCurrentEditId] = useState(null); 
  const [formData, setFormData] = useState({ empId: '', name: '', email: '', password: '', role: 'lecturer', ati: 'System', department: '' });
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedApp, setSelectedApp] = useState(null);
  const [userAtiFilter, setUserAtiFilter] = useState('all');
  const [userDeptFilter, setUserDeptFilter] = useState('all');

  // --- Modals States (ATI Branches) ---
  const [isAtiModalOpen, setIsAtiModalOpen] = useState(false);
  const [isAtiEditMode, setIsAtiEditMode] = useState(false);
  const [currentAtiEditId, setCurrentAtiEditId] = useState(null);
  const [atiFormData, setAtiFormData] = useState({ name: '', address: '', contactNumber: '', directorName: '', departments: '' });

  const [formMessage, setFormMessage] = useState({ type: '', text: '' }); 

  // --- Settings States ---
  const [settingData, setSettingData] = useState({ year: '', semester: '', closingDate: '', paymentRates: [], penalty15Min: 250, penalty30Min: 300, enableAutomatedEmails: true, approvalEmailTemplate: '', rejectionEmailTemplate: '', isMaintenanceMode: false });
  const [clearDataOptions, setClearDataOptions] = useState({ applications: false, loginLogs: false, notifications: false, timetables: false, payments: false, attendance: false, classMarks: false });
  const [selectedPdf, setSelectedPdf] = useState(null);
  const [settingsMsg, setSettingsMsg] = useState('');

  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [appToReject, setAppToReject] = useState(null);

  // --- Payments Module States ---
  const [paymentSearch, setPaymentSearch] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('all');
  const [paymentAtiFilter, setPaymentAtiFilter] = useState('all');
  const [paymentDeptFilter, setPaymentDeptFilter] = useState('all');
  const [payments, setPayments] = useState([]);
  const [isEditPaymentModalOpen, setIsEditPaymentModalOpen] = useState(false);
  const [currentPayment, setCurrentPayment] = useState(null);
  const [paymentEditData, setPaymentEditData] = useState({ hours: 0, reason: '' });
  const [financialStartDate, setFinancialStartDate] = useState('');
  const [financialEndDate, setFinancialEndDate] = useState('');
  const [reportAtiFilter, setReportAtiFilter] = useState('all');
  const [reportDeptFilter, setReportDeptFilter] = useState('all');
  const [reportRoleFilter, setReportRoleFilter] = useState('all');

  // --- Attendance States ---
  const [attendances, setAttendances] = useState([]);
  const [attendanceSearch, setAttendanceSearch] = useState('');
  const [attendanceAtiFilter, setAttendanceAtiFilter] = useState('all');
  const [attendanceDeptFilter, setAttendanceDeptFilter] = useState('all');
  const [allSubjectsMap, setAllSubjectsMap] = useState({});

  // --- Notification States ---
  const [notifications, setNotifications] = useState([]);
  const [unreadNotifs, setUnreadNotifs] = useState(0);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [announcements, setAnnouncements] = useState([]);
  const [announcementForm, setAnnouncementForm] = useState({ title: '', message: '', targetRoles: [], expiresAt: '' });

  const navigate = useNavigate();
  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];




  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);



  useEffect(() => {
  fetchUsers(); fetchApplications(); fetchAtis(); fetchSettings(); fetchPayments();
  fetchLoginLogs(); fetchAttendances(); fetchNotifications(); fetchAnnouncements(); fetchAllSubjects();
}, []);

// ඊට පස්සේ අනිත් fetch functions තියෙන තැනට මේක දාන්න
const fetchLoginLogs = async () => { 
  try { 
      const res = await fetch('http://localhost:5000/api/auth/login-logs'); 
      if (res.ok) setLoginLogs(await res.json()); 
  } catch (error) { console.error("Failed to load logs", error); } 
};

const handleClearLogs = async () => {
  const result = await Swal.fire({
    title: 'Are you sure?',
    text: "This will permanently delete all login logs!",
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#d33',
    cancelButtonColor: '#3085d6',
    confirmButtonText: 'Yes, clear all logs!'
  });

  if (result.isConfirmed) {
    try {
      const response = await fetch('http://localhost:5000/api/auth/login-logs', {
        method: 'DELETE'
      });
      if (response.ok) {
        Swal.fire('Deleted!', 'All login logs have been cleared.', 'success');
        fetchLoginLogs();
      } else {
        Swal.fire('Error!', 'Failed to clear logs.', 'error');
      }
    } catch (error) {
      Swal.fire('Error!', 'Server connection failed.', 'error');
    }
  }
};

const handleSemesterEndClear = async () => {
  const selectedTypes = Object.keys(clearDataOptions).filter(key => clearDataOptions[key]);
  if (selectedTypes.length === 0) {
    return Swal.fire('No Data Selected', 'Please select at least one data type to clear.', 'info');
  }

  const result = await Swal.fire({
    title: 'Are you absolutely sure?',
    html: `You are about to permanently delete the selected data.<br/><br/><b>This action CANNOT be undone!</b>`,
    icon: 'error',
    showCancelButton: true,
    confirmButtonColor: '#dc2626',
    cancelButtonColor: '#64748b',
    confirmButtonText: 'Yes, permanently delete!'
  });

  if (result.isConfirmed) {
    try {
      const res = await fetch('http://localhost:5000/api/system/clear-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataTypes: selectedTypes })
      });
      const data = await res.json();
      if (res.ok) {
        Swal.fire('Data Cleared!', data.message, 'success');
        if (selectedTypes.includes('applications')) fetchApplications();
        if (selectedTypes.includes('loginLogs')) fetchLoginLogs();
        if (selectedTypes.includes('notifications')) fetchNotifications();
        if (selectedTypes.includes('payments')) fetchPayments();
        if (selectedTypes.includes('attendance')) fetchAttendances();
        setClearDataOptions({ applications: false, loginLogs: false, notifications: false, timetables: false, payments: false, attendance: false, classMarks: false });
      } else {
        Swal.fire('Error', data.message || 'Failed to clear data.', 'error');
      }
    } catch (error) {
      Swal.fire('Error', 'Server connection failed.', 'error');
    }
  }
};

  const fetchUsers = async () => { try { const res = await fetch('http://localhost:5000/api/auth/users'); if (res.ok) setUsers(await res.json()); } catch (error) {} };
  const fetchApplications = async () => { try { const res = await fetch('http://localhost:5000/api/auth/applications'); if (res.ok) setApplications(await res.json()); } catch (error) {} };
  const fetchAtis = async () => { try { const res = await fetch('http://localhost:5000/api/auth/atis'); if (res.ok) setAtis(await res.json()); } catch (error) {} };
  
  const fetchPayments = async () => { 
    try { 
        const res = await fetch('http://localhost:5000/api/payments'); 
        if (res.ok) setPayments(await res.json()); 
    } catch (error) { console.error("Failed to load payments", error); } 
  };

  const fetchAttendances = async () => { 
    try { 
        const res = await fetch('http://localhost:5000/api/attendance'); 
        if (res.ok) setAttendances(await res.json()); 
    } catch (error) { console.error("Failed to load attendances", error); } 
  };

  const fetchAllSubjects = async () => {
    try {
      const res = await fetch(`http://localhost:5000/api/subjects`);
      if (res.ok) {
        const data = await res.json();
        const map = {};
        data.forEach(sub => {
          map[sub.subjectCode] = sub.subjectName;
        });
        setAllSubjectsMap(map);
      }
    } catch (err) { console.error("Error fetching all subjects", err); }
  };

  const fetchNotifications = async () => { 
    try { 
        const res = await fetch('http://localhost:5000/api/notifications/admin'); 
        if (res.ok) setNotifications(await res.json()); 
        const resCount = await fetch('http://localhost:5000/api/notifications/admin/unread-count');
        if (resCount.ok) {
            const data = await resCount.json();
            setUnreadNotifs(data.count);
        }
    } catch (error) { console.error("Failed to load notifications", error); } 
  };

  const handleDeleteNotification = async (id) => {
    try {
      const res = await fetch(`http://localhost:5000/api/notifications/${id}`, { method: 'DELETE' });
      if (res.ok) fetchNotifications();
    } catch(err) { console.error(err); }
  };

  const handleClearAllNotifications = async () => {
    try {
      const res = await fetch(`http://localhost:5000/api/notifications/clear/admin`, { method: 'DELETE' });
      if (res.ok) fetchNotifications();
    } catch(err) { console.error(err); }
  };

  const fetchAnnouncements = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/announcements');
      if (res.ok) setAnnouncements(await res.json());
    } catch (error) { console.error("Failed to load announcements", error); }
  };

  const handleExportApplications = () => {
    const today = new Date().toISOString().split('T')[0];
    const todaysApps = applications.filter(app => app.createdAt && app.createdAt.startsWith(today));
    
    if (todaysApps.length === 0) {
      Swal.fire({ icon: 'warning', title: 'No Data', text: "No applications found for today.", background: 'var(--card-bg)', color: 'var(--text-primary)' });
      return;
    }

    const headers = ['Name,Email,Mobile,ATI Branch,Department,Status,Created At'];
    const rows = todaysApps.map(app => `"${app.name}","${app.email}","${app.mobile}","${app.ati}","${app.department}","${app.status}","${new Date(app.createdAt).toLocaleString()}"`);
    
    const csvContent = "data:text/csv;charset=utf-8," + headers.concat(rows).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `applications_${today}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleExportPayments = () => {
    if (payments.length === 0) {
      Swal.fire({ icon: 'warning', title: 'No Data', text: "No payments found.", background: 'var(--card-bg)', color: 'var(--text-primary)' });
      return;
    }

    const headers = ['Lecturer Name,ATI Branch,Department,Hours,Rate,Total,Status,Created At'];
    const rows = payments.map(pay => `"${pay.lecturerName}","${pay.ati}","${pay.department}","${pay.hours}","${pay.rate}","${pay.total}","${pay.status}","${new Date(pay.createdAt).toLocaleString()}"`);
    
    const csvContent = "data:text/csv;charset=utf-8," + headers.concat(rows).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `recent_payments.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleAnnouncementSubmit = async (e) => {
    e.preventDefault();
    if (announcementForm.targetRoles.length === 0) {
      return Swal.fire('Error', 'Please select at least one role', 'error');
    }
    try {
      const res = await fetch('http://localhost:5000/api/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(announcementForm)
      });
      if (res.ok) {
        Swal.fire('Success', 'Announcement created successfully', 'success');
        setAnnouncementForm({ title: '', message: '', targetRoles: [], expiresAt: '' });
        fetchAnnouncements();
      } else {
        Swal.fire('Error', 'Failed to create announcement', 'error');
      }
    } catch (error) {
      console.error(error);
      Swal.fire('Error', 'Server error', 'error');
    }
  };

  const handleDeleteAnnouncement = async (id) => {
    const res = await Swal.fire({ title: 'Are you sure?', text: "You want to delete this announcement?", icon: 'warning', showCancelButton: true, confirmButtonText: 'Yes, delete it!' });
    if (res.isConfirmed) {
      try {
        const response = await fetch(`http://localhost:5000/api/announcements/${id}`, { method: 'DELETE' });
        if (response.ok) {
          Swal.fire('Deleted!', 'Announcement has been deleted.', 'success');
          fetchAnnouncements();
        }
      } catch (error) {
        console.error(error);
      }
    }
  };

  const markNotificationsAsRead = async () => {
    try {
        await fetch('http://localhost:5000/api/notifications/admin/mark-read', { method: 'PUT' });
        setUnreadNotifs(0);
        fetchNotifications();
    } catch (error) { console.error("Failed to mark notifications as read", error); }
  };

  const fetchSettings = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/auth/settings/gazette');
      if (res.ok) {
        const data = await res.json();
        if (data) {
          setSettingData({ 
            year: data.year || '', semester: data.semester || '', closingDate: data.closingDate || '',
            paymentRates: data.paymentRates && data.paymentRates.length > 0 ? data.paymentRates : [ { criteria: "Minimum 5 years teaching experience without a basic degree", rate: "350" } ],
            penalty15Min: data.penalty15Min || 250,
            penalty30Min: data.penalty30Min || 300,
            enableAutomatedEmails: data.enableAutomatedEmails !== false,
            approvalEmailTemplate: data.approvalEmailTemplate || '',
            rejectionEmailTemplate: data.rejectionEmailTemplate || '',
            isMaintenanceMode: data.isMaintenanceMode || false
          });
        }
      }
    } catch (err) { console.error(err); }
  };

  const handleLogout = () => { localStorage.removeItem('token'); localStorage.removeItem('user'); window.dispatchEvent(new Event('authChange')); navigate('/login'); };
  const toggleAti = (atiName) => { setCollapsedAtis(prevState => ({ ...prevState, [atiName]: !prevState[atiName] })); };
  const toggleDept = (deptKey) => { setCollapsedDepts(prevState => ({ ...prevState, [deptKey]: !prevState[deptKey] })); };

  // --- Applications Actions ---
  const openViewModal = (app) => { setSelectedApp(app); setIsViewModalOpen(true); };
  const closeViewModal = () => { setIsViewModalOpen(false); setSelectedApp(null); };

  const handleAppStatusUpdate = async (id, newStatus, department, customReason = '') => {
    if (newStatus === 'Shortlisted' || newStatus === 'Approved') {
      const titleText = newStatus === 'Shortlisted' ? 'Shortlist Candidate?' : 'Approve Application?';
      const msgText = newStatus === 'Shortlisted' ? `Add this application to the Interview Shortlist for ${department}?` : `Are you sure you want to officially approve this for ${department}?`;
      const confirmColor = newStatus === 'Shortlisted' ? '#0284c7' : '#16a34a';
      const confirmBtnText = newStatus === 'Shortlisted' ? 'Yes, Shortlist' : 'Yes, Approve';

      const result = await Swal.fire({ title: titleText, text: msgText, icon: 'question', showCancelButton: true, confirmButtonColor: confirmColor, cancelButtoncolor: 'var(--text-secondary)', confirmButtonText: confirmBtnText, cancelButtonText: 'Cancel', borderRadius: '10px' });
      if (!result.isConfirmed) return;
    }

    try {
      const response = await fetch(`http://localhost:5000/api/auth/applications/${id}/status`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: newStatus, reason: customReason, department }) });
      if (response.ok) {
        fetchApplications(); 
        Swal.fire({ title: 'Success!', text: `Application marked as ${newStatus} for ${department}`, icon: 'success', timer: 1500, showConfirmButton: false });
      } 
    } catch (error) { Swal.fire('Error!', 'Something went wrong.', 'error'); }
  };

  // --- Attendance Actions ---
  const handleOverrideAttendance = async (att) => {
    const { value: targetRole } = await Swal.fire({
      title: 'Override Attendance Status',
      input: 'radio',
      inputOptions: { 'hod': 'HOD Status', 'registrar': 'Registrar Status' },
      inputValidator: (value) => { if (!value) return 'You need to choose a status to override!'; },
      showCancelButton: true,
      confirmButtonText: 'Next &rarr;'
    });

    if (!targetRole) return;

    const { value: newStatus } = await Swal.fire({
      title: `Change ${targetRole === 'hod' ? 'HOD' : 'Registrar'} Status`,
      input: 'select',
      inputOptions: { 'Approved': 'Approved', 'Rejected': 'Rejected', 'Pending': 'Pending' },
      inputPlaceholder: 'Select status',
      inputValidator: (value) => { if (!value) return 'You need to select a status!'; },
      showCancelButton: true,
      confirmButtonText: 'Next &rarr;'
    });

    if (!newStatus) return;

    const { value: reason } = await Swal.fire({
      title: 'Reason for Override',
      input: 'textarea',
      inputPlaceholder: 'Enter the reason for this change...',
      inputValidator: (value) => { if (!value) return 'A reason is required!'; },
      showCancelButton: true,
      confirmButtonText: 'Submit Override'
    });

    if (!reason) return;

    const endpoint = targetRole === 'hod' ? 'hod-approve' : 'registrar-approve';
    try {
      const response = await fetch(`http://localhost:5000/api/auth/attendance/${att._id}/${endpoint}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
        body: JSON.stringify({ status: newStatus, modifiedReason: `[Admin Override]: ${reason}`, hoursWorked: att.hoursWorked })
      });
      if (response.ok) {
        Swal.fire('Success!', `Status updated to ${newStatus}`, 'success');
        fetchAttendances(); 
      } else {
        Swal.fire('Error', 'Failed to update status', 'error');
      }
    } catch (error) {
      Swal.fire('Error', 'Server error', 'error');
    }
  };

  // --- Interview Actions ---
  const handleInterviewStatusUpdate = async (id, status, department, failReason = '') => {
    const marks = interviewMarksInput[`${id}-${department}`] || 0;
    try {
      const response = await fetch(`http://localhost:5000/api/auth/applications/${id}/interview`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ marks, status, failReason, department })
      });
      if (response.ok) {
        fetchApplications();
        Swal.fire({ title: 'Success!', text: `Candidate marked as ${status} for ${department}`, icon: 'success', timer: 1500, showConfirmButton: false });
      } else {
        const data = await response.json();
        Swal.fire('Error!', data.message || 'Something went wrong.', 'error');
      }
    } catch (error) { Swal.fire('Error!', 'Server connection failed.', 'error'); }
  };

  const handleInterviewScheduleUpdate = async (id, department) => {
    const interviewDate = interviewScheduleInput[`${id}-${department}`];
    if (!interviewDate) return Swal.fire('Wait!', 'Please select a date and time first.', 'warning');
    try {
      const res = await fetch(`http://localhost:5000/api/auth/applications/${id}/interview-schedule`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ interviewDate, department })
      });
      if (res.ok) {
        fetchApplications();
        Swal.fire({ title: 'Scheduled!', text: 'Interview date saved.', icon: 'success', timer: 1500, showConfirmButton: false });
      } else {
        Swal.fire('Error!', 'Failed to update schedule.', 'error');
      }
    } catch(err) { Swal.fire('Error!', 'Server connection failed.', 'error'); }
  };

  const handleInterviewFailClick = async (appId, department) => {
    const { value: reason } = await Swal.fire({
      title: 'Fail Candidate',
      input: 'textarea',
      inputLabel: `Reason for failing (${department})`,
      inputPlaceholder: 'Enter the reason here...',
      inputAttributes: {
        'aria-label': 'Type your reason here'
      },
      showCancelButton: true,
      confirmButtonText: 'Confirm Fail',
      confirmButtonColor: '#dc2626',
      inputValidator: (value) => {
        if (!value) {
          return 'You need to write something!'
        }
      }
    });

    if (reason) {
      handleInterviewStatusUpdate(appId, 'Failed', department, reason);
    }
  };

  const generateInterviewPassFailPDF = () => {
    const tableRows = [];
    applications.forEach(app => {
      const matchesAti = interviewAtiFilter === 'all' || app.targetATI === interviewAtiFilter;
      if (!matchesAti) return;

      app.departmentSubjects?.forEach(ds => {
        const matchesDept = interviewDeptFilter === 'all' || ds.department === interviewDeptFilter;
        if (matchesDept && (['Interview Passed', 'Interview Failed', 'Passed', 'Failed'].includes(ds.status) || ['Passed', 'Failed'].includes(ds.interviewStatus))) {
          tableRows.push([ `${app.firstName || ''} ${app.lastName || ''}`, app.nic || '-', app.targetATI || '-', ds.department || '-', ds.interviewMarks || '0', ds.interviewStatus || ds.status ]);
        }
      });
    });

    if (tableRows.length === 0) { Swal.fire("No Records", "No interview records found!", "warning"); return; }

    const doc = new jsPDF();
    doc.setFontSize(18); doc.setTextColor(0, 31, 77); doc.text("SLIATE - Interview Results Report", 14, 20);
    doc.setFontSize(10); doc.setTextColor(100); doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 28);
    const tableColumn = ["Name", "NIC", "Campus", "Department", "Marks", "Status"];
    
    autoTable(doc, { head: [tableColumn], body: tableRows, startY: 40, theme: 'grid', headStyles: { fillColor: [0, 31, 77], textColor: [255, 255, 255] }, styles: { fontSize: 9 } });
    doc.save("SLIATE_Interview_Results.pdf");
  };

  const downloadInterviewExcel = () => {
    let csvContent = "data:text/csv;charset=utf-8,Name,NIC,Campus,Department,Marks,Status,Fail Reason\n";
    let count = 0;
    
    applications.forEach(app => {
      const matchesAti = interviewAtiFilter === 'all' || app.targetATI === interviewAtiFilter;
      if (!matchesAti) return;

      app.departmentSubjects?.forEach(ds => {
        const matchesDept = interviewDeptFilter === 'all' || ds.department === interviewDeptFilter;
        if (matchesDept && (['Interview Passed', 'Interview Failed', 'Passed', 'Failed'].includes(ds.status) || ['Passed', 'Failed'].includes(ds.interviewStatus))) {
          const name = `${app.firstName || ''} ${app.lastName || ''}`;
          const nic = app.nic || '-';
          const campus = app.targetATI || '-';
          const dept = ds.department || '-';
          const marks = ds.interviewMarks || '0';
          const status = ds.interviewStatus || ds.status;
          const failReason = ds.interviewFailReason || '';
          const row = `"${name}","${nic}","${campus}","${dept}","${marks}","${status}","${failReason}"`;
          csvContent += row + "\n";
          count++;
        }
      });
    });

    if (count === 0) { Swal.fire("No Records", "No interview records found!", "warning"); return; }

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "SLIATE_Interview_Results.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const generateInterviewPDF = () => {
    const shortlistedRows = [];
    applications.forEach(app => {
      const matchesAti = appAtiFilter === 'all' || app.targetATI === appAtiFilter;
      if (!matchesAti) return;

      app.departmentSubjects?.forEach(ds => {
        const matchesDept = appDeptFilter === 'all' || ds.department === appDeptFilter;
        if (ds.status && ds.status.toLowerCase() === 'shortlisted' && matchesDept) {
          shortlistedRows.push({ ...app, department: ds.department });
        }
      });
    });

    if (shortlistedRows.length === 0) { Swal.fire("No Candidates", "No shortlisted candidates found! Please shortlist at least one candidate first.", "warning"); return; }
    const doc = new jsPDF();
    doc.setFontSize(18); doc.setTextColor(0, 31, 77); doc.text("SLIATE - Interview Shortlist Report", 14, 20);
    doc.setFontSize(10); doc.setTextColor(100); doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 28); doc.text(`Total Shortlisted (per dept): ${shortlistedRows.length} Candidates`, 14, 34);
    const groupedByAti = shortlistedRows.reduce((acc, row) => { const ati = row.targetATI || 'Unknown ATI'; if (!acc[ati]) acc[ati] = []; acc[ati].push(row); return acc; }, {});
    let startY = 45;
    Object.keys(groupedByAti).forEach(ati => {
      if (startY > 250) { doc.addPage(); startY = 20; }
      doc.setFontSize(14); doc.setTextColor(0, 0, 0); doc.text(`Campus: ${ati}`, 14, startY); startY += 5;
      const tableColumn = ["Applicant Name", "NIC", "Phone", "Department", "Highest Qualification"];
      const tableRows = [];
      groupedByAti[ati].forEach(row => {
        tableRows.push([ `${row.firstName || ''} ${row.lastName || ''}`, row.nic || '-', row.phone || '-', row.department || '-', row.highestQualification || '-' ]);
      });
      autoTable(doc, { head: [tableColumn], body: tableRows, startY: startY, theme: 'grid', headStyles: { fillColor: [0, 31, 77], textColor: [255, 255, 255] }, styles: { fontSize: 9 }, margin: { top: 10 } });
      startY = doc.lastAutoTable.finalY + 15; 
    });
    doc.save("SLIATE_Interview_Shortlist.pdf");
  };

  const generateUsersReportPDF = () => {
    const tableRows = [];
    users.forEach(user => {
      const matchesAti = reportAtiFilter === 'all' || user.ati === reportAtiFilter;
      const matchesDept = reportDeptFilter === 'all' || user.department === reportDeptFilter;
      const matchesRole = reportRoleFilter === 'all' || user.role === reportRoleFilter;
      if (matchesAti && matchesDept && matchesRole) {
        tableRows.push([
          user.name || '-',
          user.email || '-',
          user.role || '-',
          user.department || '-',
          user.ati || '-',
          user.isActive === false ? 'Suspended' : 'Active'
        ]);
      }
    });

    if (tableRows.length === 0) { Swal.fire("No Users", "No users found for the selected filters!", "warning"); return; }

    const doc = new jsPDF();
    doc.setFontSize(18); doc.setTextColor(0, 31, 77); doc.text("Visiting Lecturer Staff Report", 14, 20);
    
    doc.setFontSize(10); doc.setTextColor(100); 
    doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 28);
    
    let filterText = `ATI Branch: ${reportAtiFilter === 'all' ? 'All' : reportAtiFilter} | Department: ${reportDeptFilter === 'all' ? 'All' : reportDeptFilter} | Role: ${reportRoleFilter === 'all' ? 'All' : reportRoleFilter.toUpperCase()}`;
    doc.text(filterText, 14, 34);

    const tableColumn = ["Name", "Email", "Role", "Department", "ATI Branch", "Status"];
    
    autoTable(doc, { head: [tableColumn], body: tableRows, startY: 40, theme: 'grid', headStyles: { fillColor: [0, 31, 77], textColor: [255, 255, 255] }, styles: { fontSize: 9 } });
    doc.save("Visiting_Lecturer_Staff_Report.pdf");
  };

  // payment pdf
  const generatePaysheetPDF = (payment) => {
    const doc = new jsPDF();
    
    // SLIATE Header
    doc.setFontSize(13);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(0, 31, 77);
    doc.text("SRI LANKA INSTITUTE OF ADVANCED TECHNOLOGICAL EDUCATION", 105, 20, { align: "center" });
    
    doc.setFontSize(11);
    doc.setFont(undefined, 'normal');
    doc.setTextColor(6, 95, 70);
    doc.text("Visiting Lecturer Paysheet", 105, 28, { align: "center" });
    
    doc.setDrawColor(212, 175, 55);
    doc.setLineWidth(1);
    doc.line(14, 35, 196, 35);

    // Lecturer Details
    doc.setFontSize(12);
    doc.setTextColor(0);
    doc.text(`Lecturer Name: ${payment.lecturerName}`, 14, 50);
    doc.text(`ATI / Campus: ${payment.ati}`, 14, 60);
    doc.text(`Department: ${payment.department}`, 14, 70);
    doc.text(`Working Week: ${payment.week}`, 14, 80);

    // Payment Table
    const calculatedGross = payment.hours * payment.rate;
    const derivedPenalty = calculatedGross - payment.total;
    const actualPenalty = payment.penaltyAmount || (derivedPenalty > 0 ? derivedPenalty : 0);
    const actualGross = payment.total + actualPenalty;
    const normalHours = payment.additionalHours ? payment.hours - payment.additionalHours : payment.hours;

    const tableColumn = ["Description", "Details"];
    const tableRows = [];
    tableRows.push(["Normal Hours Worked", `${normalHours} hours`]);
    if (payment.additionalHours && payment.additionalHours > 0) {
      tableRows.push(["Additional Class Hours", `${payment.additionalHours} hours`]);
    }
    tableRows.push(["Hourly Rate", `Rs. ${payment.rate}/=`]);
    tableRows.push(["Total Gross Payment", `Rs. ${actualGross.toLocaleString()}/=`]);
    
    if (actualPenalty > 0) {
      tableRows.push(["Late Arrival Penalty", `- Rs. ${actualPenalty.toLocaleString()}/=`]);
    }
    tableRows.push(["Final Net Payment", `Rs. ${payment.total.toLocaleString()}/=`]);
    tableRows.push(["Status", payment.status.replace('_', ' ')]);

    if (payment.paymentDate && payment.status === 'Paid') {
      tableRows.push(["Date Paid", new Date(payment.paymentDate).toLocaleString()]);
    }

    if (payment.notes) {
      tableRows.push(["Admin Adjustment Note", payment.notes]);
    }

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 90,
      theme: 'grid',
      headStyles: { fillColor: [0, 31, 77] }
    });

    // Signatures
    const finalY = doc.lastAutoTable.finalY;
    doc.text("............................", 14, finalY + 20);
    doc.text("HOD / Registrar Signature", 14, finalY + 25);

    doc.save(`Paysheet_${payment.lecturerName}.pdf`);
  };

  // --- Payment Approval Action ---
  const handleApprovePayment = async (id) => {
    try {
      const res = await fetch(`http://localhost:5000/api/payments/${id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'Ready for Payment' }) 
      });
      
      if (res.ok) {
        Swal.fire('Approved!', 'Payment has been marked as approved.', 'success');
        fetchPayments(); 
      } else {
        Swal.fire('Error', 'Failed to approve payment.', 'error');
      }
    } catch (error) {
      Swal.fire('Error', 'Server connection failed.', 'error');
    }
  };

  // --- User Actions ---
  const handleInputChange = (e) => { setFormData({ ...formData, [e.target.name]: e.target.value }); };
  const openEditModal = (user) => { setIsEditMode(true); setCurrentEditId(user._id); setFormData({ empId: user.empId || '', name: user.name, email: user.email, password: '', role: user.role, ati: user.ati || 'System', department: user.department || '' }); setIsModalOpen(true); };
  const closeAndResetModal = () => { setIsModalOpen(false); setIsEditMode(false); setCurrentEditId(null); setFormData({ empId: '', name: '', email: '', password: '', role: 'lecturer', ati: 'System', department: '' }); setFormMessage({ type: '', text: '' }); };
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
  const handleDelete = async (id) => { const res = await Swal.fire({title: "Are you sure?", text: "Delete this user?", icon: "warning", showCancelButton: true, confirmButtonColor: "#dc2626", confirmButtonText: "Yes, delete"}); if(res.isConfirmed) { try { await fetch(`http://localhost:5000/api/auth/users/${id}`, { method: 'DELETE', headers: { 'Content-Type': 'application/json' } }); fetchUsers(); } catch (error) {} } };
  const handleToggleStatus = async (user) => {
    let reason = '';
    if (user.isActive !== false) {
      const { value } = await Swal.fire({
        title: 'Suspend User',
        input: 'textarea',
        inputLabel: 'Reason for suspension',
        inputPlaceholder: 'Type your reason here...',
        showCancelButton: true,
        confirmButtonText: 'Suspend',
        confirmButtonColor: '#dc2626',
        inputValidator: (value) => {
          if (!value) return 'You need to write a reason!'
        }
      });
      if (!value) return;
      reason = value;
    }
    try { 
      await fetch(`http://localhost:5000/api/auth/users/${user._id}/toggle-status`, { 
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason })
      }); 
      fetchUsers(); 
    } catch (error) {} 
  };

  // --- ATI Branch Actions ---
  const handleAtiInputChange = (e) => { setAtiFormData({ ...atiFormData, [e.target.name]: e.target.value }); };
  const openAtiEditModal = (ati) => { setIsAtiEditMode(true); setCurrentAtiEditId(ati._id); setAtiFormData({ name: ati.name, address: ati.address || '', contactNumber: ati.contactNumber || '', directorName: ati.directorName || '', departments: ati.departments?.join(', ') || '' }); setIsAtiModalOpen(true); };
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
  const handleDeleteAti = async (id) => { const res = await Swal.fire({title: "Are you sure?", text: "Are you sure you want to delete this ATI Branch?", icon: "warning", showCancelButton: true, confirmButtonColor: "#dc2626", confirmButtonText: "Yes, delete"}); if(res.isConfirmed) { try { await fetch(`http://localhost:5000/api/auth/atis/${id}`, { method: 'DELETE' }); fetchAtis(); } catch (error) {} } };

  // --- Settings Actions ---
  const handleRateChange = (index, field, value) => { const newRates = [...settingData.paymentRates]; newRates[index][field] = value; setSettingData({ ...settingData, paymentRates: newRates }); };
  const addRateRow = () => { setSettingData({ ...settingData, paymentRates: [...settingData.paymentRates, { criteria: '', rate: '' }] }); };
  const removeRateRow = (index) => { const newRates = settingData.paymentRates.filter((_, i) => i !== index); setSettingData({ ...settingData, paymentRates: newRates }); };
  const handleUpdateSettings = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('year', settingData.year);
    formData.append('semester', settingData.semester);
    formData.append('closingDate', settingData.closingDate);
    formData.append('paymentRates', JSON.stringify(settingData.paymentRates));
    formData.append('penalty15Min', settingData.penalty15Min);
    formData.append('penalty30Min', settingData.penalty30Min);
    formData.append('enableAutomatedEmails', settingData.enableAutomatedEmails);
    formData.append('approvalEmailTemplate', settingData.approvalEmailTemplate);
    formData.append('rejectionEmailTemplate', settingData.rejectionEmailTemplate);
    formData.append('isMaintenanceMode', settingData.isMaintenanceMode);
    if (selectedPdf) formData.append('pdfFile', selectedPdf);
    try {
      const res = await fetch('http://localhost:5000/api/auth/settings/gazette', { method: 'PUT', body: formData });
      if (res.ok) { setSettingsMsg('Settings updated successfully!'); setTimeout(() => setSettingsMsg(''), 4000); fetchSettings(); }
    } catch (error) { console.error("Settings update failed", error); }
  };

  // ==========================================
  // RENDER CONTENT SWITCHER
  // ==========================================
  const getAvailableDepartments = (selectedAti) => {
    if (selectedAti === 'all') {
      return Array.from(new Set(atis.flatMap(a => a.departments || []))).filter(Boolean).sort();
    }
    const ati = atis.find(a => a.name === selectedAti);
    return ati ? (ati.departments || []).sort() : [];
  };

  const renderContent = () => {
    
    if (activeMenu === 'dashboard') {
      const pendingApps = applications.filter(app => app.status === 'Pending' || app.status === 'pending').length;
      const approvedApps = applications.filter(app => app.status === 'Approved' || app.status === 'approved').length;
      const atiCount = {}; users.forEach(u => { if(u.ati !== 'System') { atiCount[u.ati] = (atiCount[u.ati] || 0) + 1; } });
      const dynamicAtiData = Object.keys(atiCount).map(key => ({ name: key, users: atiCount[key] }));
      const roleCount = {}; users.forEach(u => { const roleName = u.role.charAt(0).toUpperCase() + u.role.slice(1); roleCount[roleName] = (roleCount[roleName] || 0) + 1; });
      const dynamicRoleData = Object.keys(roleCount).map(key => ({ name: key, value: roleCount[key] }));

      const realActivities = notifications.slice(0, 5).map((notif, index) => {
        let icon = 'fa-bell';
        let color = '#3b82f6';
        if (notif.type === 'success') { icon = 'fa-check-circle'; color = '#10b981'; }
        else if (notif.type === 'warning') { icon = 'fa-exclamation-triangle'; color = '#f59e0b'; }
        else if (notif.type === 'error') { icon = 'fa-times-circle'; color = '#ef4444'; }
        
        const diff = Math.floor((new Date() - new Date(notif.createdAt)) / 60000); // in minutes
        let timeAgo = `${diff} mins ago`;
        if (diff < 1) timeAgo = 'Just now';
        else if (diff > 60 && diff < 1440) timeAgo = `${Math.floor(diff/60)} hours ago`;
        else if (diff >= 1440) timeAgo = `${Math.floor(diff/1440)} days ago`;

        return { id: notif._id || index, type: notif.type, message: notif.message, time: timeAgo, icon, color };
      });

      return (
        <div className="dashboard-content">
          <div className="stat-cards-grid">
            <div onClick={() => setActiveMenu('users')} className="modern-stat-card" style={{ padding: '25px', borderRadius: '16px', color: 'white', background: 'linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)', position: 'relative', overflow: 'hidden', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', cursor: 'pointer' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative', zIndex: 1 }}>
                <div>
                  <h3 style={{ fontSize: '2.5rem', fontWeight: '800', margin: '0 0 5px 0', lineHeight: '1' }}>{users.length}</h3>
                  <p style={{ margin: 0, fontSize: '1rem', opacity: '0.9', fontWeight: '500' }}>Total System Users</p>
                </div>
                <i className="fas fa-users" style={{ fontSize: '3.5rem', opacity: '0.2' }}></i>
              </div>
            </div>
            
            <div onClick={() => { setActiveMenu('applications'); setAppStatusFilter('approved'); }} className="modern-stat-card" style={{ padding: '25px', borderRadius: '16px', color: 'white', background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', position: 'relative', overflow: 'hidden', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', cursor: 'pointer' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative', zIndex: 1 }}>
                <div>
                  <h3 style={{ fontSize: '2.5rem', fontWeight: '800', margin: '0 0 5px 0', lineHeight: '1' }}>{approvedApps}</h3>
                  <p style={{ margin: 0, fontSize: '1rem', opacity: '0.9', fontWeight: '500' }}>Approved Applications</p>
                </div>
                <i className="fas fa-check-circle" style={{ fontSize: '3.5rem', opacity: '0.2' }}></i>
              </div>
            </div>
            
            <div onClick={() => { setActiveMenu('applications'); setAppStatusFilter('pending'); }} className="modern-stat-card" style={{ padding: '25px', borderRadius: '16px', color: 'white', background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)', position: 'relative', overflow: 'hidden', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', cursor: 'pointer' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative', zIndex: 1 }}>
                <div>
                  <h3 style={{ fontSize: '2.5rem', fontWeight: '800', margin: '0 0 5px 0', lineHeight: '1' }}>{pendingApps}</h3>
                  <p style={{ margin: 0, fontSize: '1rem', opacity: '0.9', fontWeight: '500' }}>Pending Applications</p>
                </div>
                <i className="fas fa-clock" style={{ fontSize: '3.5rem', opacity: '0.2' }}></i>
              </div>
            </div>
            
            <div onClick={() => setActiveMenu('atis')} className="modern-stat-card" style={{ padding: '25px', borderRadius: '16px', color: 'white', background: 'linear-gradient(135deg, #f43f5e 0%, #e11d48 100%)', position: 'relative', overflow: 'hidden', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', cursor: 'pointer' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative', zIndex: 1 }}>
                <div>
                  <h3 style={{ fontSize: '2.5rem', fontWeight: '800', margin: '0 0 5px 0', lineHeight: '1' }}>{atis.filter(a => a.isActive).length}</h3>
                  <p style={{ margin: 0, fontSize: '1rem', opacity: '0.9', fontWeight: '500' }}>Active Campuses</p>
                </div>
                <i className="fas fa-building" style={{ fontSize: '3.5rem', opacity: '0.2' }}></i>
              </div>
            </div>
          </div>
          <div className="charts-grid">
            <div className="chart-container"><h3>Registered Users by Campus</h3><div style={{ width: '100%', height: 300 }}><ResponsiveContainer><BarChart data={dynamicAtiData} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" /><XAxis dataKey="name" axisLine={false} tickLine={false} /><YAxis axisLine={false} tickLine={false} /><Tooltip cursor={{fill: 'transparent'}} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }} /><Bar dataKey="users" fill="#6366f1" radius={[6, 6, 0, 0]} barSize={40} /></BarChart></ResponsiveContainer></div></div>
            <div className="chart-container"><h3>System User Distribution</h3><div style={{ width: '100%', height: 300 }}><ResponsiveContainer><PieChart><Pie data={dynamicRoleData} cx="50%" cy="50%" innerRadius={70} outerRadius={110} paddingAngle={5} dataKey="value" label>{dynamicRoleData.map((entry, index) => (<Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />))}</Pie><Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }} /><Legend verticalAlign="bottom" height={36} iconType="circle" /></PieChart></ResponsiveContainer></div></div>
          </div>

          {/* Recent Activity Feed */}
          <div style={{ background: 'var(--card-bg)', padding: '25px', borderRadius: '16px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', marginTop: '25px' }}>
            <h3 style={{ margin: '0 0 20px 0', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <i className="fas fa-history" style={{ color: '#0ea5e9' }}></i> Recent System Activities
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              {realActivities.length > 0 ? realActivities.map(activity => (
                <div key={activity.id} style={{ display: 'flex', alignItems: 'center', gap: '15px', padding: '15px', background: 'var(--bg-primary)', borderRadius: '8px', borderLeft: `4px solid ${activity.color}` }}>
                  <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: `${activity.color}20`, color: activity.color, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                    <i className={`fas ${activity.icon}`}></i>
                  </div>
                  <div style={{ flex: 1 }}>
                    <p style={{ margin: '0 0 5px 0', color: 'var(--text-primary)', fontWeight: '500' }}>{activity.message}</p>
                    <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)' }}><i className="far fa-clock" style={{ marginRight: '5px' }}></i>{activity.time}</p>
                  </div>
                </div>
              )) : <div style={{ color: 'var(--text-secondary)', padding: '15px', textAlign: 'center', background: 'var(--bg-primary)', borderRadius: '8px' }}>No recent system activities found.</div>}
            </div>
          </div>
          
          {/* Bottom Grid: System Health & Quick Actions */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '25px', marginTop: '25px' }}>
            <SystemHealthWidget />
            <QuickActionsWidget 
                onExportApps={handleExportApplications}
                onExportPayments={handleExportPayments}
                onNewAnnouncement={() => setActiveMenu('announcements')}
            />
          </div>
          
        </div>
      );
    } 
    
    else if (activeMenu === 'users') {
        const filteredUsers = users.filter(user => {
          const matchesSearch = user.name.toLowerCase().includes(searchTerm.toLowerCase()) || user.email.toLowerCase().includes(searchTerm.toLowerCase());
          const matchesRole = roleFilter === 'all' || user.role === roleFilter;
          const matchesAti = userAtiFilter === 'all' || user.ati === userAtiFilter;
          const matchesDept = userDeptFilter === 'all' || user.department === userDeptFilter;
          return matchesSearch && matchesRole && matchesAti && matchesDept;
        });
        const groupedUsers = filteredUsers.reduce((acc, user) => { const atiName = user.ati || 'System'; if (!acc[atiName]) acc[atiName] = []; acc[atiName].push(user); return acc; }, {});
  
        return (
          <div className="dashboard-content">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '15px' }}>
              <h2>User Management</h2>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative' }}><i className="fas fa-search" style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--text-secondary)' }}></i><input type="text" placeholder="Search users..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} style={{ padding: '8px 10px 8px 35px', borderRadius: '5px', border: '1px solid var(--border-color)', outline: 'none', width: '200px' }}/></div>
                <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} style={{ padding: '8px 10px', borderRadius: '5px', border: '1px solid var(--border-color)', outline: 'none', background: 'var(--card-bg)' }}><option value="all">All Roles</option><option value="admin">Admin</option><option value="hod">HOD</option><option value="registrar">Registrar</option><option value="lecturer">Lecturer</option></select>
                <select value={userAtiFilter} onChange={(e) => setUserAtiFilter(e.target.value)} style={{ padding: '8px', borderRadius: '5px', border: '1px solid var(--border-color)' }}><option value="all">All ATIs</option>{atis.map(ati => <option key={ati._id} value={ati.name}>{ati.name}</option>)}</select>
                <select value={userDeptFilter} onChange={(e) => setUserDeptFilter(e.target.value)} style={{ padding: '8px', borderRadius: '5px', border: '1px solid var(--border-color)' }}>
                  <option value="all">All Departments</option>
                  {getAvailableDepartments(userAtiFilter).map(dept => <option key={dept} value={dept}>{dept}</option>)}
                </select>
                <button onClick={() => { setIsEditMode(false); setIsModalOpen(true); }} style={{ background: '#d4af37', color: '#001f4d', border: 'none', padding: '9px 20px', borderRadius: '5px', fontWeight: 'bold', cursor: 'pointer' }}>+ Add User</button>
              </div>
            </div>
            {Object.keys(groupedUsers).length > 0 ? (
              Object.keys(groupedUsers).map((atiName) => (
                <div key={atiName} style={{ marginBottom: '15px', background: 'var(--card-bg)', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                  <div onClick={() => toggleAti(atiName)} style={{ background: '#001f4d', color: 'white', padding: '15px 20px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ margin: 0, fontSize: '1.1rem' }}><i className="fas fa-building" style={{marginRight: '10px', color: '#d4af37'}}></i> {atiName} <span style={{fontSize: '0.8rem', background: 'rgba(255,255,255,0.2)', padding: '3px 10px', borderRadius: '12px', marginLeft: '12px'}}>{groupedUsers[atiName].length} Users</span></h3>
                    <i className={`fas fa-chevron-${!collapsedAtis[atiName] ? 'up' : 'down'}`}></i>
                  </div>
                  {!collapsedAtis[atiName] && (
                    <div style={{ padding: '0', overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                        <thead><tr style={{ borderBottom: '2px solid #e5e7eb', background: '#f9fafb' }}><th style={{ padding: '12px 20px' }}>Emp ID</th><th style={{ padding: '12px 20px' }}>Name & Status</th><th style={{ padding: '12px' }}>Email</th><th style={{ padding: '12px' }}>Role</th><th style={{ padding: '12px' }}>Department</th><th style={{ padding: '12px' }}>Hourly Rate</th><th style={{ padding: '12px' }}>Actions</th></tr></thead>
                        <tbody>
                          {groupedUsers[atiName].map((user) => (
                            <tr key={user._id} style={{ borderBottom: '1px solid #f3f4f6', opacity: user.isActive === false ? 0.6 : 1 }}>
                              <td data-label="Emp ID" style={{ padding: '12px 20px', fontWeight: 'bold', color: '#0f766e' }}>{user.empId || '-'}</td>
                              <td data-label="Name & Status" style={{ padding: '12px 20px' }}>
                                <div style={{ fontWeight: '500', color: 'var(--text-primary)' }}>{user.name}</div>
                                {user.isActive === false && (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', marginTop: '4px' }}>
                                    <span style={{fontSize: '0.75rem', background: '#fee2e2', color: '#dc2626', padding: '2px 6px', borderRadius: '4px', display: 'inline-block', width: 'max-content'}}>Suspended</span>
                                    {user.suspendReason && <span style={{fontSize: '0.7rem', color: '#dc2626'}}>Reason: {user.suspendReason}</span>}
                                  </div>
                                )}
                              </td>
                              <td data-label="Email" style={{ padding: '12px', color: 'var(--text-secondary)' }}>{user.email}</td>
                              <td data-label="Role" style={{ padding: '12px' }}><span style={{ background: user.role === 'admin' ? '#fee2e2' : user.role === 'hod' ? '#fef08a' : user.role === 'registrar' ? '#e0f2fe' : '#dcfce7', color: user.role === 'admin' ? '#dc2626' : user.role === 'hod' ? '#ca8a04' : user.role === 'registrar' ? '#0284c7' : '#16a34a', padding: '4px 10px', borderRadius: '6px', fontSize: '0.85rem', fontWeight: 'bold', textTransform: 'capitalize' }}>{user.role}</span></td>
                              <td data-label="Department" style={{ padding: '12px', color: 'var(--text-secondary)' }}>{user.department || '-'}</td>
                              <td data-label="Hourly Rate" style={{ padding: '12px', color: 'var(--text-secondary)', fontWeight: 'bold' }}>{user.role === 'lecturer' ? (user.hourlyRate ? `Rs. ${user.hourlyRate}` : 'Not Assigned') : '-'}</td>
                              <td data-label="Actions" style={{ padding: '12px' }}>
                                <button onClick={() => openEditModal(user)} style={{ marginRight: '15px', background: 'transparent', border: 'none', color: '#0284c7', cursor: 'pointer', fontWeight: '500' }}><i className="fas fa-edit"></i> Edit</button>
                                <button onClick={() => handleToggleStatus(user)} style={{ marginRight: '15px', background: 'transparent', border: 'none', color: user.isActive !== false ? '#ca8a04' : '#16a34a', cursor: 'pointer', fontWeight: '500' }}><i className={`fas ${user.isActive !== false ? 'fa-ban' : 'fa-check-circle'}`}></i> {user.isActive !== false ? 'Suspend' : 'Activate'}</button>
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
            ) : ( <div style={{ textAlign: 'center', padding: '40px', background: 'var(--card-bg)', borderRadius: '8px', color: 'var(--text-secondary)' }}>No users found.</div> )}
          </div>
        );
      }
  
      else if (activeMenu === 'applications') {
        const expandedApps = [];
        applications.forEach(app => {
          const fullName = `${app.firstName || ''} ${app.lastName || ''}`.toLowerCase();
          const matchesSearch = fullName.includes(appSearch.toLowerCase()) || (app.nic && app.nic.toLowerCase().includes(appSearch.toLowerCase()));
          const matchesAti = appAtiFilter === 'all' || app.targetATI === appAtiFilter;
          
          if (matchesSearch && matchesAti) {
             app.departmentSubjects?.forEach(ds => {
                const matchesStatus = appStatusFilter === 'all' || (ds.status && ds.status.toLowerCase() === appStatusFilter.toLowerCase());
                const matchesDept = appDeptFilter === 'all' || ds.department === appDeptFilter;
                if (matchesStatus && matchesDept) {
                   expandedApps.push({ ...app, department: ds.department, deptStatus: ds.status || 'Pending', deptRejectionReason: ds.rejectionReason, interviewDate: ds.interviewDate, _dsId: `${app._id}-${ds.department}` });
                }
             });
          }
        });
  
        const groupedApps = expandedApps.reduce((acc, row) => { 
          const ati = row.targetATI || 'Unknown'; 
          if (!acc[ati]) acc[ati] = {}; 
          const dept = row.department || 'Other';
          if (!acc[ati][dept]) acc[ati][dept] = [];
          acc[ati][dept].push(row);
          return acc; 
        }, {});
  
        return (
          <div className="dashboard-content">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '15px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '15px', flexWrap: 'wrap' }}>
                <h2 style={{ margin: 0 }}>Applications & Interview Shortlist</h2>
                <button onClick={generateInterviewPDF} style={{ background: '#dc2626', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                  <i className="fas fa-file-pdf"></i> Download Shortlist
                </button>
              </div>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative' }}><i className="fas fa-search" style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--text-secondary)' }}></i><input type="text" placeholder="Search Name..." value={appSearch} onChange={(e) => setAppSearch(e.target.value)} style={{ padding: '8px 10px 8px 35px', borderRadius: '5px', border: '1px solid var(--border-color)', outline: 'none' }} /></div>
                <select value={appAtiFilter} onChange={(e) => setAppAtiFilter(e.target.value)} style={{ padding: '8px', borderRadius: '5px', border: '1px solid var(--border-color)' }}><option value="all">All ATIs</option>{atis.map(ati => <option key={ati._id} value={ati.name}>{ati.name}</option>)}</select>
                <select value={appDeptFilter} onChange={(e) => setAppDeptFilter(e.target.value)} style={{ padding: '8px', borderRadius: '5px', border: '1px solid var(--border-color)' }}>
                  <option value="all">All Departments</option>
                  {getAvailableDepartments(appAtiFilter).map(dept => <option key={dept} value={dept}>{dept}</option>)}
                </select>
                <select value={appStatusFilter} onChange={(e) => setAppStatusFilter(e.target.value)} style={{ padding: '8px', borderRadius: '5px', border: '1px solid var(--border-color)' }}><option value="all">All Status</option><option value="pending">Pending</option><option value="shortlisted">Interview Shortlist</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select>
              </div>
            </div>
            {Object.keys(groupedApps).length > 0 ? (
              Object.keys(groupedApps).map(ati => (
                <div key={ati} style={{ marginBottom: '15px', background: 'var(--card-bg)', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                  <div onClick={() => toggleAti(ati)} style={{ background: '#001f4d', color: 'white', padding: '15px 20px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ margin: 0, fontSize: '1.1rem' }}><i className="fas fa-building" style={{marginRight: '10px', color: '#d4af37'}}></i> {ati}</h3>
                    <i className={`fas fa-chevron-${!collapsedAtis[ati] ? 'up' : 'down'}`}></i>
                  </div>
                  {!collapsedAtis[ati] && Object.keys(groupedApps[ati]).map(dept => (
                    <div key={dept} style={{ margin: '15px' }}>
                      <div onClick={() => toggleDept(`${ati}-${dept}`)} style={{ background: 'var(--bg-secondary)', padding: '10px 15px', borderRadius: '6px', margin: '0 0 10px 0', color: 'var(--text-primary)', borderLeft: '4px solid #0284c7', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}>
                        <h4 style={{ margin: 0 }}>Department: {dept}</h4>
                        <i className={`fas fa-chevron-${!collapsedDepts[`${ati}-${dept}`] ? 'up' : 'down'}`}></i>
                      </div>
                      {!collapsedDepts[`${ati}-${dept}`] && (
                        <div style={{ padding: '0', overflowX: 'auto' }}>
                          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', border: '1px solid var(--border-color)' }}>
                            <thead><tr style={{ background: 'var(--bg-primary)', borderBottom: '2px solid var(--border-color)' }}><th style={{ padding: '12px 20px' }}>Applicant Name</th><th style={{ padding: '12px' }}>NIC</th><th style={{ padding: '12px' }}>Ref No.</th><th style={{ padding: '12px' }}>Department</th><th style={{ padding: '12px' }}>Status</th><th style={{ padding: '12px' }}>Schedule Interview</th><th style={{ padding: '12px' }}>Actions</th></tr></thead>
                            <tbody>
                              {groupedApps[ati][dept].map(row => (
                                <tr key={row._dsId} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                  <td data-label="Applicant Name" style={{ padding: '12px 20px', fontWeight: '500' }}>{row.firstName} {row.lastName}</td>
                                  <td data-label="NIC" style={{ padding: '12px', color: 'var(--text-secondary)' }}>{row.nic || 'N/A'}</td>
                                  <td data-label="Ref No." style={{ padding: '12px', color: 'var(--text-primary)', fontWeight: '500' }}>{row.referenceNumber || row.applicationNumber || 'N/A'}</td>
                                  <td data-label="Department" style={{ padding: '12px', color: 'var(--text-secondary)', fontWeight: 'bold' }}>{row.department || 'N/A'}</td>
                                  <td data-label="Status" style={{ padding: '12px' }}>
                                    <span style={{ display: 'inline-block', whiteSpace: 'nowrap', padding: '4px 10px', borderRadius: '6px', fontSize: '0.85rem', fontWeight: 'bold', background: row.deptStatus === 'Approved' ? '#dcfce7' : row.deptStatus === 'Rejected' ? '#fee2e2' : row.deptStatus === 'Shortlisted' ? '#e0f2fe' : '#fef08a', color: row.deptStatus === 'Approved' ? '#16a34a' : row.deptStatus === 'Rejected' ? '#dc2626' : row.deptStatus === 'Shortlisted' ? '#0284c7' : '#ca8a04' }}>{row.deptStatus}</span>
                                    {row.deptStatus === 'Rejected' && row.deptRejectionReason && (<div style={{fontSize: '0.75rem', color: '#dc2626', marginTop: '5px'}}>Reason: {row.deptRejectionReason}</div>)}
                                  </td>
                                  <td style={{ padding: '12px' }}>
                                    <div style={{display: 'flex', gap: '5px', alignItems: 'center', flexWrap: 'wrap'}}>
                                      <input type="datetime-local" 
                                        value={interviewScheduleInput[row._dsId] !== undefined ? interviewScheduleInput[row._dsId] : (row.interviewDate ? new Date(new Date(row.interviewDate).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '')} 
                                        onChange={(e) => setInterviewScheduleInput({...interviewScheduleInput, [row._dsId]: e.target.value})} 
                                        style={{ padding: '6px', borderRadius: '4px', border: '1px solid var(--border-color)', width: '135px', fontSize: '0.8rem' }}
                                      />
                                      <button onClick={() => handleInterviewScheduleUpdate(row._id, row.department)} disabled={row.deptStatus !== 'Shortlisted'} style={{ background: row.deptStatus === 'Shortlisted' ? '#e0f2fe' : 'var(--bg-secondary)', color: row.deptStatus === 'Shortlisted' ? '#0284c7' : '#94a3b8', border: row.deptStatus === 'Shortlisted' ? '1px solid #0284c7' : '1px solid #cbd5e1', padding: '5px 8px', borderRadius: '4px', cursor: row.deptStatus === 'Shortlisted' ? 'pointer' : 'not-allowed', fontSize: '0.8rem', fontWeight: 'bold' }} title="Save Schedule"><i className="fas fa-save"></i></button>
                                    </div>
                                  </td>
                                  <td data-label="Actions" style={{ padding: '12px', display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                                    <button onClick={() => handleAppStatusUpdate(row._id, 'Shortlisted', row.department)} disabled={row.deptStatus === 'Rejected'} style={{ background: row.deptStatus === 'Rejected' ? 'var(--bg-secondary)' : '#e0f2fe', color: row.deptStatus === 'Rejected' ? '#94a3b8' : '#0284c7', cursor: row.deptStatus === 'Rejected' ? 'not-allowed' : 'pointer', border: row.deptStatus === 'Rejected' ? '1px solid #cbd5e1' : '1px solid #0284c7', padding: '5px 10px', borderRadius: '4px' }} title="Shortlist for Interview"><i className="fas fa-user-tie"></i></button>
                                    <button onClick={() => handleAppStatusUpdate(row._id, 'Approved', row.department)} style={{ background: 'transparent', color: '#16a34a', border: '1px solid #16a34a', padding: '5px 10px', borderRadius: '4px', cursor: 'pointer' }} title="Final Approve"><i className="fas fa-check"></i></button>
                                    <button onClick={() => { setAppToReject({ id: row._id, department: row.department }); setIsRejectModalOpen(true); }} style={{ background: 'transparent', color: '#dc2626', border: '1px solid #dc2626', padding: '5px 10px', borderRadius: '4px', cursor: 'pointer' }} title="Reject"><i className="fas fa-times"></i></button>
                                    <button onClick={() => openViewModal(row)} style={{ background: 'var(--bg-primary)', color: 'var(--text-secondary)', border: '1px solid var(--border-color)', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>View Details</button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ))
            ) : <div style={{textAlign: 'center', padding: '30px', background: 'var(--card-bg)', borderRadius: '8px', color: 'var(--text-secondary)'}}>No applications found matching filters.</div>}
          </div>
        );
      } else if (activeMenu === 'interviews') {
        const expandedApps = [];
        applications.forEach(app => {
          const fullName = `${app.firstName || ''} ${app.lastName || ''}`.toLowerCase();
          const matchesSearch = fullName.includes(interviewSearch.toLowerCase()) || (app.nic && app.nic.toLowerCase().includes(interviewSearch.toLowerCase()));
          const matchesAti = interviewAtiFilter === 'all' || app.targetATI === interviewAtiFilter;
          
          if (matchesSearch && matchesAti) {
             app.departmentSubjects?.forEach(ds => {
                const matchesDept = interviewDeptFilter === 'all' || ds.department === interviewDeptFilter;
                const isEligible = ds.status !== 'Rejected' && (ds.status === 'Shortlisted' || ds.status === 'Interview Passed' || ds.status === 'Interview Failed' || ds.interviewStatus === 'Passed' || ds.interviewStatus === 'Failed');
                if (isEligible && matchesDept) {
                   expandedApps.push({ ...app, department: ds.department, deptStatus: ds.status || 'Pending', interviewMarks: ds.interviewMarks || 0, interviewStatus: ds.interviewStatus || 'Pending', interviewFailReason: ds.interviewFailReason, interviewDate: ds.interviewDate, _dsId: `${app._id}-${ds.department}` });
                }
             });
          }
        });

        const groupedApps = expandedApps.reduce((acc, row) => { 
          const ati = row.targetATI || 'Unknown'; 
          if (!acc[ati]) acc[ati] = {}; 
          const dept = row.department || 'Other';
          if (!acc[ati][dept]) acc[ati][dept] = [];
          acc[ati][dept].push(row);
          return acc; 
        }, {});

        return (
          <div className="dashboard-content">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '15px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '15px', flexWrap: 'wrap' }}>
                <h2 style={{ margin: 0 }}>Interview Management</h2>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button onClick={generateInterviewPassFailPDF} style={{ background: '#0284c7', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                    <i className="fas fa-file-pdf"></i> Download PDF
                  </button>
                  <button onClick={downloadInterviewExcel} style={{ background: '#16a34a', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                    <i className="fas fa-file-excel"></i> Download Excel
                  </button>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative' }}><i className="fas fa-search" style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--text-secondary)' }}></i><input type="text" placeholder="Search Name/NIC..." value={interviewSearch} onChange={(e) => setInterviewSearch(e.target.value)} style={{ padding: '8px 10px 8px 35px', borderRadius: '5px', border: '1px solid var(--border-color)', outline: 'none' }} /></div>
                <select value={interviewAtiFilter} onChange={(e) => setInterviewAtiFilter(e.target.value)} style={{ padding: '8px', borderRadius: '5px', border: '1px solid var(--border-color)' }}><option value="all">All ATIs</option>{atis.map(ati => <option key={ati._id} value={ati.name}>{ati.name}</option>)}</select>
                <select value={interviewDeptFilter} onChange={(e) => setInterviewDeptFilter(e.target.value)} style={{ padding: '8px', borderRadius: '5px', border: '1px solid var(--border-color)' }}>
                  <option value="all">All Departments</option>
                  {getAvailableDepartments(interviewAtiFilter).map(dept => <option key={dept} value={dept}>{dept}</option>)}
                </select>
              </div>
            </div>
            
            {Object.keys(groupedApps).length > 0 ? (
              Object.keys(groupedApps).map(ati => (
                <div key={ati} style={{ marginBottom: '20px', background: 'var(--card-bg)', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                  <div onClick={() => toggleAti(ati)} style={{ background: '#001f4d', color: 'white', padding: '15px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}>
                    <h3 style={{ margin: 0, fontSize: '1.2rem' }}><i className="fas fa-building" style={{marginRight: '10px', color: '#d4af37'}}></i> {ati}</h3>
                    <i className={`fas fa-chevron-${!collapsedAtis[ati] ? 'up' : 'down'}`}></i>
                  </div>
                  
                  {!collapsedAtis[ati] && Object.keys(groupedApps[ati]).map(dept => (
                    <div key={dept} style={{ margin: '15px' }}>
                      <div onClick={() => toggleDept(`${ati}-${dept}`)} style={{ background: 'var(--bg-secondary)', padding: '10px 15px', borderRadius: '6px', margin: '0 0 10px 0', color: 'var(--text-primary)', borderLeft: '4px solid #0284c7', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}>
                        <h4 style={{ margin: 0 }}>Department: {dept}</h4>
                        <i className={`fas fa-chevron-${!collapsedDepts[`${ati}-${dept}`] ? 'up' : 'down'}`}></i>
                      </div>
                      {!collapsedDepts[`${ati}-${dept}`] && (
                        <div style={{ overflowX: 'auto' }}>
                          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', border: '1px solid var(--border-color)' }}>
                            <thead><tr style={{ background: 'var(--bg-primary)', borderBottom: '2px solid var(--border-color)' }}>
                              <th style={{ padding: '12px' }}>Candidate Name</th>
                              <th style={{ padding: '12px' }}>NIC</th>
                              <th style={{ padding: '12px' }}>Ref No.</th>
                              <th style={{ padding: '12px', width: '80px' }}>Marks</th>
                              <th style={{ padding: '12px' }}>Schedule</th>
                              <th style={{ padding: '12px' }}>Status</th>
                              <th style={{ padding: '12px', textAlign: 'right' }}>Actions</th>
                            </tr></thead>
                            <tbody>
                              {groupedApps[ati][dept].map(row => (
                              <tr key={row._dsId} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                <td style={{ padding: '12px', fontWeight: '500' }}>{row.firstName} {row.lastName}</td>
                                <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>{row.nic}</td>
                                <td style={{ padding: '12px', color: 'var(--text-primary)', fontWeight: '500' }}>{row.referenceNumber || row.applicationNumber || 'N/A'}</td>
                                <td style={{ padding: '12px' }}>
                                  <input type="number" min="0" max="100" style={{ width: '60px', padding: '6px', borderRadius: '4px', border: '1px solid var(--border-color)' }} 
                                    value={interviewMarksInput[row._dsId] !== undefined ? interviewMarksInput[row._dsId] : row.interviewMarks}
                                    onChange={(e) => setInterviewMarksInput({...interviewMarksInput, [row._dsId]: e.target.value})}
                                  />
                                </td>
                                <td style={{ padding: '12px', fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 'bold' }}>
                                  {row.interviewDate ? new Date(row.interviewDate).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Not Scheduled'}
                                </td>
                                <td style={{ padding: '12px' }}>
                                  <span style={{ display: 'inline-block', whiteSpace: 'nowrap', padding: '4px 8px', borderRadius: '4px', fontSize: '0.85rem', fontWeight: 'bold',
                                    background: (row.interviewStatus === 'Passed') ? '#dcfce7' : (row.interviewStatus === 'Failed') ? '#fee2e2' : '#fef08a',
                                    color: (row.interviewStatus === 'Passed') ? '#16a34a' : (row.interviewStatus === 'Failed') ? '#dc2626' : '#ca8a04'
                                  }}>
                                    {row.interviewStatus || 'Pending'}
                                  </span>
                                </td>
                                <td style={{ padding: '12px', textAlign: 'right', display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                                  {(row.interviewStatus !== 'Passed' && row.interviewStatus !== 'Failed') && (
                                    <button onClick={() => {
                                        Swal.fire({ title: 'Pass Candidate?', text: 'They will receive an email of selection.', icon: 'question', showCancelButton: true, confirmButtonText: 'Yes, Pass', confirmButtonColor: '#16a34a' }).then((res) => {
                                          if(res.isConfirmed) handleInterviewStatusUpdate(row._id, 'Passed', row.department);
                                        })
                                    }} style={{ background: '#dcfce7', color: '#16a34a', border: '1px solid #16a34a', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>Pass</button>
                                  )}
                                  
                                  <button onClick={() => handleInterviewFailClick(row._id, row.department)} style={{ background: '#fee2e2', color: '#dc2626', border: '1px solid #dc2626', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>Fail</button>

                                  <button onClick={() => openViewModal(row)} style={{ background: 'var(--bg-primary)', color: 'var(--text-secondary)', border: '1px solid var(--border-color)', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>View Details</button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      )}
                    </div>
                  ))}
                </div>
              ))
            ) : <div style={{textAlign: 'center', padding: '30px', background: 'var(--card-bg)', borderRadius: '8px', color: 'var(--text-secondary)'}}>No candidates found matching filters.</div>}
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
                <div key={ati._id} style={{ background: 'var(--card-bg)', borderRadius: '12px', padding: '20px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', position: 'relative', borderTop: `4px solid ${ati.isActive ? '#16a34a' : '#dc2626'}` }}>
                  <span style={{ position: 'absolute', top: '15px', right: '15px', background: ati.isActive ? '#dcfce7' : '#fee2e2', color: ati.isActive ? '#16a34a' : '#dc2626', padding: '4px 8px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 'bold' }}>{ati.isActive ? 'Active' : 'Inactive'}</span>
                  <h3 style={{ margin: '0 0 10px 0', color: '#001f4d', fontSize: '1.3rem' }}>{ati.name}</h3>
                  <p style={{ margin: '5px 0', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Director: <strong>{ati.directorName || 'Not Set'}</strong></p>
                  <p style={{ margin: '5px 0', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Tel: {ati.contactNumber || 'N/A'}</p>
                  
                  <div style={{ margin: '15px 0', padding: '10px', background: 'var(--bg-primary)', borderRadius: '8px', fontSize: '0.85rem' }}>
                    <p style={{ margin: '0 0 5px 0', fontWeight: 'bold', color: 'var(--text-primary)' }}>Departments:</p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                      {ati.departments && ati.departments.length > 0 ? ati.departments.map((dept, i) => (
                        <span key={i} style={{ background: '#e0f2fe', color: '#0284c7', padding: '2px 8px', borderRadius: '4px' }}>{dept}</span>
                      )) : <span style={{color: '#9ca3af'}}>None assigned</span>}
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #f3f4f6', paddingTop: '15px', marginTop: '15px' }}>
                    <div style={{ display: 'flex', gap: '15px' }}>
                      <div style={{ textAlign: 'center' }}><p style={{ margin: 0, fontSize: '1.2rem', fontWeight: 'bold', color: '#001f4d' }}>{branchUsers}</p><p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Users</p></div>
                      <div style={{ textAlign: 'center' }}><p style={{ margin: 0, fontSize: '1.2rem', fontWeight: 'bold', color: '#ca8a04' }}>{branchPendingApps}</p><p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Pending Apps</p></div>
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
      const filteredAtis = reportAtiFilter === 'all' ? atis : atis.filter(a => a.name === reportAtiFilter);

      const filteredAppsForReports = applications.filter(a => {
        if (reportDeptFilter !== 'all' && a.department !== reportDeptFilter) return false;
        if (reportAtiFilter !== 'all' && a.targetATI !== reportAtiFilter) return false;
        return true;
      });

      const filteredUsersForReports = users.filter(u => {
        if (reportDeptFilter !== 'all' && u.department !== reportDeptFilter) return false;
        if (reportAtiFilter !== 'all' && u.ati !== reportAtiFilter) return false;
        if (reportRoleFilter !== 'all' && u.role !== reportRoleFilter) return false;
        return true;
      });

      const appReportData = filteredAtis.map(ati => {
        const appsForAti = filteredAppsForReports.filter(a => a.targetATI === ati.name);
        return {
          campus: ati.name, total: appsForAti.length,
          approved: appsForAti.filter(a => a.status === 'Approved').length,
          pending: appsForAti.filter(a => (!a.status || a.status === 'Pending')).length,
          rejected: appsForAti.filter(a => a.status === 'Rejected').length
        };
      });

      // KPI Summaries for Applications
      const totalApps = filteredAppsForReports.length;
      const totalApproved = filteredAppsForReports.filter(a => a.status === 'Approved').length;
      const totalPending = filteredAppsForReports.filter(a => (!a.status || a.status === 'Pending')).length;
      const totalRejected = filteredAppsForReports.filter(a => a.status === 'Rejected').length;

      const userReportData = filteredAtis.map(ati => {
        const usersForAti = filteredUsersForReports.filter(u => u.ati === ati.name);
        return {
          campus: ati.name, total: usersForAti.length,
          hods: usersForAti.filter(u => u.role === 'hod').length,
          lecturers: usersForAti.filter(u => u.role === 'lecturer').length,
          registrars: usersForAti.filter(u => u.role === 'registrar').length,
          suspended: usersForAti.filter(u => u.isActive === false).length
        };
      });

      // KPI Summaries for Users
      const totalStaff = filteredUsersForReports.length;
      const totalHods = filteredUsersForReports.filter(u => u.role === 'hod').length;
      const totalLecturers = filteredUsersForReports.filter(u => u.role === 'lecturer').length;
      const totalRegistrars = filteredUsersForReports.filter(u => u.role === 'registrar').length;

      return (
        <div className="dashboard-content printable-area">
          <style>{`@media print { body * { visibility: hidden; } .printable-area, .printable-area * { visibility: visible; } .printable-area { position: absolute; left: 0; top: 0; width: 100%; } .no-print { display: none !important; } .admin-sidebar { display: none !important; } }`}</style>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2>System Analytical Reports</h2>
            <button className="no-print" onClick={() => window.print()} style={{ background: '#001f4d', color: '#d4af37', border: 'none', padding: '10px 20px', borderRadius: '5px', fontWeight: 'bold', cursor: 'pointer' }}><i className="fas fa-file-pdf" style={{marginRight: '8px'}}></i> Export to PDF / Print</button>
          </div>

          <div className="no-print" style={{ display: 'flex', gap: '10px', marginBottom: '15px', borderBottom: '2px solid #e5e7eb', paddingBottom: '10px' }}>
            <button onClick={() => setReportTab('applications')} style={{ background: reportTab === 'applications' ? '#0284c7' : 'transparent', color: reportTab === 'applications' ? 'white' : '#4b5563', border: 'none', padding: '8px 15px', borderRadius: '5px', fontWeight: 'bold', cursor: 'pointer' }}>Applications Report</button>
            <button onClick={() => setReportTab('users')} style={{ background: reportTab === 'users' ? '#0284c7' : 'transparent', color: reportTab === 'users' ? 'white' : '#4b5563', border: 'none', padding: '8px 15px', borderRadius: '5px', fontWeight: 'bold', cursor: 'pointer' }}>Staff & Users Report</button>
            <button onClick={() => setReportTab('financials')} style={{ background: reportTab === 'financials' ? '#0284c7' : 'transparent', color: reportTab === 'financials' ? 'white' : '#4b5563', border: 'none', padding: '8px 15px', borderRadius: '5px', fontWeight: 'bold', cursor: 'pointer' }}>Financial & Salary Report</button>
          </div>

          {/* Global Report Filters */}
          <div className="no-print" style={{ display: 'flex', gap: '15px', marginBottom: '20px', background: 'var(--bg-primary)', padding: '15px', borderRadius: '8px', border: '1px solid var(--border-color)', alignItems: 'center', flexWrap: 'wrap' }}>
            <strong style={{ color: '#001f4d' }}><i className="fas fa-filter"></i> Filters: </strong>
            <div>
              <select value={reportAtiFilter} onChange={(e) => setReportAtiFilter(e.target.value)} style={{ padding: '8px', border: '1px solid var(--border-color)', borderRadius: '5px', background: 'var(--card-bg)' }}>
                <option value="all">All ATI Campuses</option>
                {atis.map(ati => <option key={ati._id} value={ati.name}>{ati.name}</option>)}
              </select>
            </div>
            <div>
              <select value={reportDeptFilter} onChange={(e) => setReportDeptFilter(e.target.value)} style={{ padding: '8px', border: '1px solid var(--border-color)', borderRadius: '5px', background: 'var(--card-bg)' }}>
                <option value="all">All Departments</option>
                {getAvailableDepartments(reportAtiFilter).map(dept => <option key={dept} value={dept}>{dept}</option>)}
              </select>
            </div>
            {reportTab === 'users' && (
              <div>
                <select value={reportRoleFilter} onChange={(e) => setReportRoleFilter(e.target.value)} style={{ padding: '8px', border: '1px solid var(--border-color)', borderRadius: '5px', background: 'var(--card-bg)' }}>
                  <option value="all">All Roles</option>
                  <option value="admin">Admin</option>
                  <option value="hod">HOD</option>
                  <option value="lecturer">Lecturer</option>
                  <option value="registrar">Registrar</option>
                </select>
              </div>
            )}
          </div>

          {reportTab === 'applications' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              
              {/* KPI Cards Row */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px' }}>
                <div style={{ background: 'var(--card-bg)', padding: '20px', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', borderLeft: '5px solid #3b82f6', display: 'flex', alignItems: 'center', gap: '15px' }}>
                  <div style={{ background: '#eff6ff', padding: '15px', borderRadius: '50%', color: '#3b82f6' }}><i className="fas fa-file-alt fa-2x"></i></div>
                  <div><p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: 'bold', textTransform: 'uppercase' }}>Total Applications</p><h2 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1.8rem' }}>{totalApps}</h2></div>
                </div>
                
                <div style={{ background: 'var(--card-bg)', padding: '20px', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', borderLeft: '5px solid #10b981', display: 'flex', alignItems: 'center', gap: '15px' }}>
                  <div style={{ background: '#ecfdf5', padding: '15px', borderRadius: '50%', color: '#10b981' }}><i className="fas fa-check-circle fa-2x"></i></div>
                  <div><p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: 'bold', textTransform: 'uppercase' }}>Total Approved</p><h2 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1.8rem' }}>{totalApproved}</h2></div>
                </div>

                <div style={{ background: 'var(--card-bg)', padding: '20px', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', borderLeft: '5px solid #f59e0b', display: 'flex', alignItems: 'center', gap: '15px' }}>
                  <div style={{ background: '#fffbeb', padding: '15px', borderRadius: '50%', color: '#f59e0b' }}><i className="fas fa-clock fa-2x"></i></div>
                  <div><p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: 'bold', textTransform: 'uppercase' }}>Total Pending</p><h2 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1.8rem' }}>{totalPending}</h2></div>
                </div>

                <div style={{ background: 'var(--card-bg)', padding: '20px', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', borderLeft: '5px solid #ef4444', display: 'flex', alignItems: 'center', gap: '15px' }}>
                  <div style={{ background: '#fef2f2', padding: '15px', borderRadius: '50%', color: '#ef4444' }}><i className="fas fa-times-circle fa-2x"></i></div>
                  <div><p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: 'bold', textTransform: 'uppercase' }}>Total Rejected</p><h2 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1.8rem' }}>{totalRejected}</h2></div>
                </div>
              </div>

              {/* Main Table */}
              <div style={{ background: 'var(--card-bg)', padding: '20px', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
                <h3 style={{ marginTop: 0, color: '#001f4d' }}>Visiting Lecturer Applications Summary</h3>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ background: 'var(--bg-primary)', borderBottom: '2px solid var(--border-color)' }}>
                    <th style={{ padding: '12px' }}>ATI Campus</th><th style={{ padding: '12px', textAlign: 'center' }}>Total Applications</th><th style={{ padding: '12px', textAlign: 'center', color: '#16a34a' }}>Approved</th><th style={{ padding: '12px', textAlign: 'center', color: '#ca8a04' }}>Pending</th><th style={{ padding: '12px', textAlign: 'center', color: '#dc2626' }}>Rejected</th>
                  </tr>
                </thead>
                <tbody>
                  {appReportData.map((data, index) => (
                    <tr key={index} style={{ borderBottom: '1px solid var(--border-color)' }}>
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
            </div>
          )}

          {reportTab === 'users' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              
              {/* KPI Cards Row for Staff */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px' }}>
                <div style={{ background: 'var(--card-bg)', padding: '20px', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', borderLeft: '5px solid #0284c7', display: 'flex', alignItems: 'center', gap: '15px' }}>
                  <div style={{ background: '#e0f2fe', padding: '15px', borderRadius: '50%', color: '#0284c7' }}><i className="fas fa-users fa-2x"></i></div>
                  <div><p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: 'bold', textTransform: 'uppercase' }}>Total Staff</p><h2 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1.8rem' }}>{totalStaff}</h2></div>
                </div>
                
                <div style={{ background: 'var(--card-bg)', padding: '20px', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', borderLeft: '5px solid #8b5cf6', display: 'flex', alignItems: 'center', gap: '15px' }}>
                  <div style={{ background: '#ede9fe', padding: '15px', borderRadius: '50%', color: '#8b5cf6' }}><i className="fas fa-user-tie fa-2x"></i></div>
                  <div><p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: 'bold', textTransform: 'uppercase' }}>Total HODs</p><h2 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1.8rem' }}>{totalHods}</h2></div>
                </div>

                <div style={{ background: 'var(--card-bg)', padding: '20px', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', borderLeft: '5px solid #f59e0b', display: 'flex', alignItems: 'center', gap: '15px' }}>
                  <div style={{ background: '#fffbeb', padding: '15px', borderRadius: '50%', color: '#f59e0b' }}><i className="fas fa-chalkboard-teacher fa-2x"></i></div>
                  <div><p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: 'bold', textTransform: 'uppercase' }}>Lecturers</p><h2 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1.8rem' }}>{totalLecturers}</h2></div>
                </div>

                <div style={{ background: 'var(--card-bg)', padding: '20px', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', borderLeft: '5px solid #10b981', display: 'flex', alignItems: 'center', gap: '15px' }}>
                  <div style={{ background: '#ecfdf5', padding: '15px', borderRadius: '50%', color: '#10b981' }}><i className="fas fa-user-shield fa-2x"></i></div>
                  <div><p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: 'bold', textTransform: 'uppercase' }}>Registrars</p><h2 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1.8rem' }}>{totalRegistrars}</h2></div>
                </div>
              </div>

              {/* Main Table */}
              <div style={{ background: 'var(--card-bg)', padding: '20px', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '15px' }}>
                  <h3 style={{ margin: 0, color: '#001f4d' }}>Visiting Lecturer Staff Report</h3>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button onClick={generateUsersReportPDF} style={{ background: '#dc2626', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                      <i className="fas fa-file-pdf"></i> Export to PDF
                    </button>
                    <button onClick={() => {}} style={{ background: '#0284c7', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                      <i className="fas fa-search"></i> Generate
                    </button>
                  </div>
                </div>

                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ background: 'var(--bg-primary)', borderBottom: '2px solid var(--border-color)' }}>
                        <th style={{ padding: '12px' }}>Name</th>
                        <th style={{ padding: '12px' }}>Email</th>
                        <th style={{ padding: '12px' }}>Role</th>
                        <th style={{ padding: '12px' }}>Department</th>
                        <th style={{ padding: '12px' }}>ATI Branch</th>
                        <th style={{ padding: '12px', textAlign: 'center' }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUsersForReports.length > 0 ? filteredUsersForReports.map((user, index) => (
                        <tr key={index} style={{ borderBottom: '1px solid var(--border-color)' }}>
                          <td data-label="Name" style={{ padding: '12px', fontWeight: 'bold', color: '#1f2937' }}>{user.name}</td>
                          <td data-label="Email" style={{ padding: '12px', color: 'var(--text-secondary)' }}>{user.email}</td>
                          <td data-label="Role" style={{ padding: '12px', textTransform: 'capitalize' }}>{user.role}</td>
                          <td data-label="Department" style={{ padding: '12px' }}>{user.department || '-'}</td>
                          <td data-label="ATI Branch" style={{ padding: '12px' }}>{user.ati || '-'}</td>
                          <td data-label="Status" style={{ padding: '12px', textAlign: 'center' }}>
                            <span style={{ padding: '4px 10px', borderRadius: '12px', fontSize: '0.8rem', fontWeight: 'bold', background: user.isActive !== false ? '#dcfce7' : '#fee2e2', color: user.isActive !== false ? '#16a34a' : '#dc2626' }}>
                              {user.isActive !== false ? 'Active' : 'Suspended'}
                            </span>
                          </td>
                        </tr>
                      )) : (
                        <tr><td colSpan="6" style={{ textAlign: 'center', padding: '30px', color: 'var(--text-secondary)' }}>No users found matching filters.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {reportTab === 'financials' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Financial Calculations */}
              {(() => {
                const filteredFinancials = payments.filter(pay => {
                    let isValid = true;
                    const payDate = new Date(pay.createdAt || new Date()); // fallback to now if no date
                    if (financialStartDate) isValid = isValid && payDate >= new Date(financialStartDate);
                    if (financialEndDate) isValid = isValid && payDate <= new Date(financialEndDate);
                    if (reportAtiFilter !== 'all') isValid = isValid && pay.ati === reportAtiFilter;
                    if (reportDeptFilter !== 'all') isValid = isValid && pay.department === reportDeptFilter;
                    return isValid;
                });

                const totalPaidAmount = filteredFinancials.filter(p => p.status === 'Paid').reduce((sum, p) => sum + p.total, 0);
                const pendingPaymentsAmount = filteredFinancials.filter(p => p.status !== 'Paid').reduce((sum, p) => sum + p.total, 0);
                const totalHoursTaught = filteredFinancials.reduce((sum, p) => sum + p.hours, 0);
                const uniqueLecturersCount = new Set(filteredFinancials.map(p => p.lecturerName)).size;

                return (
                  <>
                    {/* KPI Cards Row for Financials */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px' }}>
                      <div style={{ background: 'var(--card-bg)', padding: '20px', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', borderLeft: '5px solid #10b981', display: 'flex', alignItems: 'center', gap: '15px' }}>
                        <div style={{ background: '#ecfdf5', padding: '15px', borderRadius: '50%', color: '#10b981' }}><i className="fas fa-money-bill-wave fa-2x"></i></div>
                        <div><p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: 'bold', textTransform: 'uppercase' }}>Total Paid (Rs)</p><h2 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1.5rem' }}>{totalPaidAmount.toLocaleString()}</h2></div>
                      </div>
                      
                      <div style={{ background: 'var(--card-bg)', padding: '20px', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', borderLeft: '5px solid #f59e0b', display: 'flex', alignItems: 'center', gap: '15px' }}>
                        <div style={{ background: '#fffbeb', padding: '15px', borderRadius: '50%', color: '#f59e0b' }}><i className="fas fa-hourglass-half fa-2x"></i></div>
                        <div><p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: 'bold', textTransform: 'uppercase' }}>Pending (Rs)</p><h2 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1.5rem' }}>{pendingPaymentsAmount.toLocaleString()}</h2></div>
                      </div>

                      <div style={{ background: 'var(--card-bg)', padding: '20px', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', borderLeft: '5px solid #3b82f6', display: 'flex', alignItems: 'center', gap: '15px' }}>
                        <div style={{ background: '#eff6ff', padding: '15px', borderRadius: '50%', color: '#3b82f6' }}><i className="fas fa-clock fa-2x"></i></div>
                        <div><p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: 'bold', textTransform: 'uppercase' }}>Total Hours Taught</p><h2 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1.8rem' }}>{totalHoursTaught}</h2></div>
                      </div>

                      <div style={{ background: 'var(--card-bg)', padding: '20px', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', borderLeft: '5px solid #8b5cf6', display: 'flex', alignItems: 'center', gap: '15px' }}>
                        <div style={{ background: '#ede9fe', padding: '15px', borderRadius: '50%', color: '#8b5cf6' }}><i className="fas fa-chalkboard-teacher fa-2x"></i></div>
                        <div><p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: 'bold', textTransform: 'uppercase' }}>Total Lecturers</p><h2 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1.8rem' }}>{uniqueLecturersCount}</h2></div>
                      </div>
                    </div>

                    {/* Main Content Area */}
                    <div style={{ background: 'var(--card-bg)', padding: '20px', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
                      <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '15px' }}>
                        <h3 style={{ margin: 0, color: '#001f4d' }}>Financial & Salary Summary</h3>
                        <div style={{ display: 'flex', gap: '15px', alignItems: 'center', flexWrap: 'wrap' }}>
                          <div>
                            <label style={{ fontSize: '0.85rem', fontWeight: 'bold', marginRight: '5px', color: 'var(--text-secondary)' }}>From:</label>
                            <input type="date" value={financialStartDate} onChange={(e) => setFinancialStartDate(e.target.value)} style={{ padding: '8px', border: '1px solid var(--border-color)', borderRadius: '5px' }} />
                          </div>
                          <div>
                            <label style={{ fontSize: '0.85rem', fontWeight: 'bold', marginRight: '5px', color: 'var(--text-secondary)' }}>To:</label>
                            <input type="date" value={financialEndDate} onChange={(e) => setFinancialEndDate(e.target.value)} style={{ padding: '8px', border: '1px solid var(--border-color)', borderRadius: '5px' }} />
                          </div>
                        </div>
                      </div>

                      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                        <thead>
                          <tr style={{ background: 'var(--bg-primary)', borderBottom: '2px solid var(--border-color)' }}>
                            <th style={{ padding: '12px' }}>Lecturer Name</th>
                            <th style={{ padding: '12px' }}>ATI Branch</th>
                            <th style={{ padding: '12px', textAlign: 'center' }}>Hours Worked</th>
                            <th style={{ padding: '12px', textAlign: 'right' }}>Total Amount (Rs)</th>
                            <th style={{ padding: '12px', textAlign: 'center' }}>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredFinancials.length > 0 ? filteredFinancials.map(pay => (
                            <tr key={pay._id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                              <td data-label="Lecturer Name" style={{ padding: '12px', fontWeight: 'bold', color: '#1f2937' }}>{pay.lecturerName}</td>
                              <td data-label="ATI Branch" style={{ padding: '12px', color: 'var(--text-secondary)' }}>{pay.ati}</td>
                              <td data-label="Hours Worked" style={{ padding: '12px', textAlign: 'center', fontWeight: 'bold', color: '#0284c7' }}>{pay.hours}</td>
                              <td data-label="Total Amount" style={{ padding: '12px', textAlign: 'right', fontWeight: 'bold', color: '#16a34a' }}>{pay.total.toLocaleString()}</td>
                              <td data-label="Status" style={{ padding: '12px', textAlign: 'center' }}>
                                <span style={{ 
                                  padding: '4px 10px', borderRadius: '12px', fontSize: '0.8rem', fontWeight: 'bold',
                                  background: pay.status === 'Paid' ? '#dcfce7' : '#fef08a',
                                  color: pay.status === 'Paid' ? '#16a34a' : '#ca8a04'
                                }}>
                                  {pay.status.replace('_', ' ')}
                                </span>
                              </td>
                            </tr>
                          )) : (
                            <tr><td colSpan="5" style={{ textAlign: 'center', padding: '30px', color: 'var(--text-secondary)' }}>No financial records found for this period.</td></tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </>
                );
              })()}
            </div>
          )}
        </div>
      );
    }

    else if (activeMenu === 'payments') {
        const filteredPayments = payments.filter(pay => {
            const matchesSearch = pay.lecturerName.toLowerCase().includes(paymentSearch.toLowerCase()) || pay.department.toLowerCase().includes(paymentSearch.toLowerCase());
            const matchesStatus = paymentStatusFilter === 'all' || pay.status.toLowerCase() === paymentStatusFilter.toLowerCase();
            const matchesAti = paymentAtiFilter === 'all' || pay.ati === paymentAtiFilter;
            const matchesDept = paymentDeptFilter === 'all' || pay.department === paymentDeptFilter;
            return matchesSearch && matchesStatus && matchesAti && matchesDept;
        });
        const groupedPayments = filteredPayments.reduce((acc, row) => { 
            const ati = row.ati || 'Unknown'; 
            if (!acc[ati]) acc[ati] = {}; 
            const dept = row.department || 'Other';
            if (!acc[ati][dept]) acc[ati][dept] = [];
            acc[ati][dept].push(row);
            return acc; 
        }, {});

        return (
            <div className="dashboard-content">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '15px' }}>
                    <h2 style={{ margin: 0 }}>Payments & Salary Approvals</h2>
                    
                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                        <div style={{ position: 'relative' }}>
                            <i className="fas fa-search" style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--text-secondary)' }}></i>
                            <input type="text" placeholder="Search Lecturer..." value={paymentSearch} onChange={(e) => setPaymentSearch(e.target.value)} style={{ padding: '8px 10px 8px 35px', borderRadius: '5px', border: '1px solid var(--border-color)', outline: 'none' }} />
                        </div>
                        <select value={paymentAtiFilter} onChange={(e) => setPaymentAtiFilter(e.target.value)} style={{ padding: '8px', borderRadius: '5px', border: '1px solid var(--border-color)' }}>
                            <option value="all">All ATI Campuses</option>
                            {atis.map(ati => <option key={ati._id} value={ati.name}>{ati.name}</option>)}
                        </select>
                        <select value={paymentDeptFilter} onChange={(e) => setPaymentDeptFilter(e.target.value)} style={{ padding: '8px', borderRadius: '5px', border: '1px solid var(--border-color)' }}>
                            <option value="all">All Departments</option>
                            {getAvailableDepartments(paymentAtiFilter).map(dept => <option key={dept} value={dept}>{dept}</option>)}
                        </select>
                        <select value={paymentStatusFilter} onChange={(e) => setPaymentStatusFilter(e.target.value)} style={{ padding: '8px', borderRadius: '5px', border: '1px solid var(--border-color)' }}>
                            <option value="all">All Status</option>
                            <option value="pending">Pending</option>
                            <option value="ready_for_payment">Ready for Payment</option>
                        </select>
                    </div>
                </div>

                {Object.keys(groupedPayments).length > 0 ? (
                  Object.keys(groupedPayments).map(ati => (
                    <div key={ati} style={{ marginBottom: '15px', background: 'var(--card-bg)', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                      <div onClick={() => toggleAti(ati)} style={{ background: '#001f4d', color: 'white', padding: '15px 20px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h3 style={{ margin: 0, fontSize: '1.1rem' }}><i className="fas fa-building" style={{marginRight: '10px', color: '#d4af37'}}></i> {ati}</h3>
                        <i className={`fas fa-chevron-${!collapsedAtis[ati] ? 'up' : 'down'}`}></i>
                      </div>
                      {!collapsedAtis[ati] && Object.keys(groupedPayments[ati]).map(dept => {
                        const groupedByLecturer = groupedPayments[ati][dept].reduce((acc, row) => {
                          const lec = row.lecturerName || 'Unknown';
                          if (!acc[lec]) acc[lec] = [];
                          acc[lec].push(row);
                          return acc;
                        }, {});

                        return (
                          <div key={dept} style={{ margin: '15px' }}>
                            <div onClick={() => toggleDept(`pay-${ati}-${dept}`)} style={{ background: 'var(--bg-secondary)', padding: '10px 15px', borderRadius: '6px', margin: '0 0 10px 0', color: 'var(--text-primary)', borderLeft: '4px solid #0284c7', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}>
                              <h4 style={{ margin: 0 }}>Department: {dept}</h4>
                              <i className={`fas fa-chevron-${!collapsedDepts[`pay-${ati}-${dept}`] ? 'up' : 'down'}`}></i>
                            </div>
                            {!collapsedDepts[`pay-${ati}-${dept}`] && (
                              <div style={{ padding: '0 15px 15px 15px' }}>
                                {Object.keys(groupedByLecturer).map(lec => (
                                  <div key={lec} style={{ marginBottom: '10px', background: 'var(--bg-primary)', borderRadius: '6px', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
                                    <div onClick={() => toggleDept(`pay-${ati}-${dept}-${lec}`)} style={{ background: 'var(--bg-secondary)', padding: '10px 15px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)' }}>
                                      <h5 style={{ margin: 0, fontSize: '1rem', color: 'var(--text-primary)' }}><i className="fas fa-user" style={{marginRight: '8px', color: '#0369a1'}}></i> {lec}</h5>
                                      <i className={`fas fa-chevron-${!collapsedDepts[`pay-${ati}-${dept}-${lec}`] ? 'up' : 'down'}`}></i>
                                    </div>
                                    {!collapsedDepts[`pay-${ati}-${dept}-${lec}`] && (
                                      <div style={{ padding: '0', overflowX: 'auto' }}>
                                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', border: '1px solid var(--border-color)' }}>
                                          <thead>
                                              <tr style={{ background: 'var(--bg-primary)', borderBottom: '2px solid var(--border-color)' }}>
                                                  <th style={{ padding: '12px 20px' }}>Lecturer Name</th>
                                                  <th style={{ padding: '12px' }}>Working Week</th>
                                                  <th style={{ padding: '12px', textAlign: 'center' }}>Hours Worked</th>
                                                  <th style={{ padding: '12px' }}>Total Amount</th>
                                                  <th style={{ padding: '12px' }}>Status</th>
                                                  <th style={{ padding: '12px' }}>Actions</th>
                                              </tr>
                                          </thead>
                                          <tbody>
                                              {groupedByLecturer[lec].map(pay => (
                                                  <tr key={pay._id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                                                      <td data-label="Lecturer Name" style={{ padding: '12px 20px' }}>
                                                          <div style={{ fontWeight: 'bold', color: 'var(--text-primary)' }}>{pay.lecturerName}</div>
                                                      </td>
                                                      <td data-label="Working Week" style={{ padding: '12px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{pay.week}</td>
                                                      
                                                      <td data-label="Hours Worked" style={{ padding: '12px', textAlign: 'center' }}>
                                                          <span style={{ fontWeight: 'bold', color: pay.hours >= 12 ? '#dc2626' : '#0284c7' }}>{pay.hours} hrs</span>
                                                      </td>
                                                      
                                                      <td data-label="Total Amount" style={{ padding: '12px' }}>
                                                          <div style={{ fontWeight: 'bold', color: '#16a34a' }}>Rs. {pay.total.toLocaleString()}/=</div>
                                                          <div style={{ fontSize: '0.75rem', color: '#9ca3af' }}>(Rs. {pay.rate} x {pay.hours})</div>
                                                      </td>
                                                      
                                                      <td data-label="Status" style={{ padding: '12px' }}>
                                                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                                            <span style={{ 
                                                                padding: '4px 10px', borderRadius: '6px', fontSize: '0.85rem', fontWeight: 'bold', width: 'fit-content',
                                                                background: pay.status === 'Ready for Payment' ? '#dcfce7' : pay.status === 'Paid' ? '#dcfce7' : '#fef08a', 
                                                                color: pay.status === 'Ready for Payment' ? '#16a34a' : pay.status === 'Paid' ? '#16a34a' : '#ca8a04' 
                                                            }}>
                                                                {pay.status.replace('_', ' ')}
                                                            </span>
                                                            {pay.status === 'Paid' && pay.paymentDate && (
                                                                <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                                                                    {new Date(pay.paymentDate).toLocaleString()}
                                                                </span>
                                                            )}
                                                            {pay.notes && <div style={{fontSize: '0.75rem', color: '#dc2626', marginTop: '2px'}}><i className="fas fa-exclamation-circle"></i> Admin Adjusted</div>}
                                                          </div>
                                                      </td>
          
                                                      <td data-label="Actions" style={{ padding: '12px', display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                                                        <button 
                                                            onClick={() => generatePaysheetPDF(pay)}
                                                            style={{ background: '#001f4d', color: '#d4af37', border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.85rem' }}
                                                            title="Download Paysheet"
                                                        >
                                                            <i className="fas fa-file-download"></i> PDF
                                                        </button>
                                                        
                                                        {pay.status !== 'Ready for Payment' && pay.status !== 'Paid' && (
                                                            <button 
                                                                onClick={() => handleApprovePayment(pay._id)} 
                                                                style={{ background: '#16a34a', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.85rem' }}
                                                            >
                                                                <i className="fas fa-check"></i> Approve
                                                            </button>
                                                        )}
                                                        
                                                        <button 
                                                            onClick={() => {
                                                                setCurrentPayment(pay);
                                                                setPaymentEditData({ hours: pay.hours, reason: '' });
                                                                setIsEditPaymentModalOpen(true);
                                                            }}
                                                            style={{ background: 'var(--bg-primary)', color: '#dc2626', border: '1px solid var(--border-color)', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.85rem' }}
                                                        >
                                                            <i className="fas fa-edit"></i> Edit
                                                        </button>
                                                    </td>
                                                  </tr>
                                              ))}
                                          </tbody>
                                        </table>
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ))
                ) : <div style={{textAlign: 'center', padding: '30px', background: 'var(--card-bg)', borderRadius: '8px', color: 'var(--text-secondary)'}}>No payments found.</div>}
            </div>
        );
    }

    else if (activeMenu === 'settings') {
      return (
        <div className="dashboard-content">
          <div style={{ background: 'var(--card-bg)', padding: '30px', borderRadius: '12px', width: '100%', boxShadow: '0 4px 10px rgba(0,0,0,0.05)' }}>
            <h2 style={{ color: '#001f4d', marginTop: 0 }}>System Gazette Settings</h2>
            <p style={{ color: '#666', marginBottom: '25px' }}>Update the public vacancy page details, deadlines, and payment rates here.</p>
            
            {settingsMsg && <div style={{ background: '#dcfce7', color: '#16a34a', padding: '15px', borderRadius: '5px', marginBottom: '20px', fontWeight: 'bold' }}><i className="fas fa-check-circle"></i> {settingsMsg}</div>}

            <form onSubmit={handleUpdateSettings}>
              
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '15px', marginBottom: '20px', padding: '15px', background: 'var(--bg-primary)', borderRadius: '8px' }}>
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

              <div style={{ padding: '15px', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', borderRadius: '8px', marginBottom: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                  <h3 style={{ margin: 0, color: '#0f172a' }}>Payment Rates (Per Hour)</h3>
                  <button type="button" onClick={addRateRow} style={{ background: '#0ea5e9', color: 'white', border: 'none', padding: '5px 10px', borderRadius: '4px', cursor: 'pointer', fontSize: '0.85rem' }}>+ Add Row</button>
                </div>
                
                {settingData.paymentRates.map((rate, index) => (
                  <div key={index} style={{ display: 'flex', gap: '10px', marginBottom: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <input type="text" placeholder="Qualification Criteria" value={rate.criteria} onChange={(e) => handleRateChange(index, 'criteria', e.target.value)} required style={{ flex: '1 1 300px', padding: '10px', borderRadius: '5px', border: '1px solid #ccc' }} />
                    <input type="text" placeholder="Rate (e.g. Rs. 500/=)" value={rate.rate} onChange={(e) => handleRateChange(index, 'rate', e.target.value)} required style={{ flex: '1 1 150px', padding: '10px', borderRadius: '5px', border: '1px solid #ccc' }} />
                    {settingData.paymentRates.length > 1 && (
                      <button type="button" onClick={() => removeRateRow(index)} style={{ background: '#fee2e2', color: '#dc2626', border: 'none', padding: '10px', borderRadius: '5px', cursor: 'pointer' }}><i className="fas fa-trash"></i></button>
                    )}
                  </div>
                ))}
              </div>

              <div style={{ padding: '15px', background: 'var(--bg-primary)', border: '1px solid var(--border-color)', borderRadius: '8px', marginBottom: '20px' }}>
                <h3 style={{ margin: '0 0 15px 0', color: '#0f172a' }}>Late Attendance Penalties</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '15px' }}>
                  <div className="admin-form-group" style={{marginBottom: 0}}>
                    <label>15-29 Minutes Late Penalty (Rs)</label>
                    <input type="number" value={settingData.penalty15Min} onChange={(e) => setSettingData({...settingData, penalty15Min: Number(e.target.value)})} required style={{width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid #ccc'}} />
                  </div>
                  <div className="admin-form-group" style={{marginBottom: 0}}>
                    <label>30+ Minutes Late Penalty (Rs)</label>
                    <input type="number" value={settingData.penalty30Min} onChange={(e) => setSettingData({...settingData, penalty30Min: Number(e.target.value)})} required style={{width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid #ccc'}} />
                  </div>
                </div>
              </div>

              <div className="admin-form-group" style={{ padding: '15px', background: 'var(--bg-primary)', borderRadius: '8px' }}>
                <label style={{ fontWeight: 'bold' }}>Upload New Gazette PDF (Optional)</label>
                <input type="file" accept=".pdf" onChange={(e) => setSelectedPdf(e.target.files[0])} style={{display:'block', marginTop:'10px'}} />
              </div>

              {/* Email Controls */}
              <div style={{ marginTop: '30px', padding: '20px', background: 'var(--bg-primary)', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
                <h3 style={{ margin: '0 0 15px 0', color: 'var(--text-primary)' }}><i className="fas fa-envelope-open-text" style={{marginRight: '8px', color: '#0284c7'}}></i>Email & Notification Controls</h3>
                
                <div style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontWeight: 'bold', color: 'var(--text-primary)' }}>
                    <input 
                      type="checkbox" 
                      checked={settingData.enableAutomatedEmails} 
                      onChange={(e) => setSettingData({...settingData, enableAutomatedEmails: e.target.checked})}
                      style={{ width: '20px', height: '20px', accentColor: '#0ea5e9' }}
                    />
                    Enable Automated System Emails
                  </label>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>(Turn off to stop sending emails to users temporarily)</span>
                </div>

                <div className="admin-form-group">
                  <label>Approval Email Message Template</label>
                  <textarea 
                    value={settingData.approvalEmailTemplate} 
                    onChange={e => setSettingData({...settingData, approvalEmailTemplate: e.target.value})} 
                    rows="3" 
                    placeholder="E.g., Congratulations! Your application has been officially approved. Welcome to the SLIATE academic staff!"
                    style={{width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid #ccc', marginTop: '5px'}}
                  ></textarea>
                  <small style={{color: 'var(--text-secondary)', display: 'block', marginTop: '5px'}}>This message is appended to the standard approval email sent to visiting lecturers.</small>
                </div>

                <div className="admin-form-group">
                  <label>Rejection Email Message Template</label>
                  <textarea 
                    value={settingData.rejectionEmailTemplate} 
                    onChange={e => setSettingData({...settingData, rejectionEmailTemplate: e.target.value})} 
                    rows="3" 
                    placeholder="E.g., Unfortunately, your application was not successful at this time."
                    style={{width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid #ccc', marginTop: '5px'}}
                  ></textarea>
                  <small style={{color: 'var(--text-secondary)', display: 'block', marginTop: '5px'}}>This message is used in the standard rejection email, followed by the specific reason.</small>
                </div>
              </div>

              {/* System Maintenance Controls */}
              <div style={{ marginTop: '30px', padding: '20px', background: '#fef2f2', borderRadius: '10px', border: '1px solid #fca5a5' }}>
                <h3 style={{ margin: '0 0 15px 0', color: '#991b1b' }}><i className="fas fa-tools" style={{marginRight: '8px'}}></i>System Maintenance</h3>
                
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontWeight: 'bold', color: '#7f1d1d' }}>
                    <input 
                      type="checkbox" 
                      checked={settingData.isMaintenanceMode} 
                      onChange={(e) => setSettingData({...settingData, isMaintenanceMode: e.target.checked})}
                      style={{ width: '20px', height: '20px', accentColor: '#dc2626' }}
                    />
                    Enable Maintenance Mode
                  </label>
                </div>
                <p style={{ margin: '10px 0 0 0', fontSize: '0.85rem', color: '#b91c1c' }}>
                  <strong>Warning:</strong> Turning this ON will log out all current users and block new logins except for the 'Admin' role.
                </p>
              </div>

              <button type="submit" style={{ marginTop: '20px', width: '100%', padding: '15px', backgroundColor: '#004080', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '1.1rem' }}>
                <i className="fas fa-save"></i> Save & Publish Settings
              </button>
            </form>
          </div>

          {/* Semester End Data Clearance */}
          <div style={{ marginTop: '40px', background: 'var(--card-bg)', padding: '30px', borderRadius: '10px', boxShadow: '0 5px 15px rgba(0,0,0,0.05)', border: '1px solid #fecaca' }}>
            <h2 style={{ margin: '0 0 20px 0', color: '#b91c1c', borderBottom: '2px solid #fecaca', paddingBottom: '10px' }}>
              <i className="fas fa-trash-alt" style={{marginRight: '10px'}}></i>Semester End Data Clearance
            </h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '20px' }}>Select the data you wish to permanently delete. This is typically done at the end of a semester to prepare the system for the next intake. <strong style={{color: '#dc2626'}}>Warning: Deleted data cannot be recovered!</strong></p>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '15px', marginBottom: '25px' }}>
              {Object.keys(clearDataOptions).map(key => {
                const labels = {
                  applications: 'Applications & Interviews',
                  loginLogs: 'Login Logs',
                  notifications: 'Notifications',
                  timetables: 'Timetables',
                  payments: 'Payments & Salary Details',
                  attendance: 'Attendance Records',
                  classMarks: 'Class Marks'
                };
                return (
                  <label key={key} style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', padding: '10px', background: clearDataOptions[key] ? '#fee2e2' : 'var(--bg-secondary)', borderRadius: '8px', border: `1px solid ${clearDataOptions[key] ? '#fca5a5' : 'var(--border-color)'}`, transition: 'all 0.2s' }}>
                    <input 
                      type="checkbox" 
                      checked={clearDataOptions[key]} 
                      onChange={(e) => setClearDataOptions({...clearDataOptions, [key]: e.target.checked})}
                      style={{ width: '18px', height: '18px', accentColor: '#dc2626' }}
                    />
                    <span style={{ fontWeight: '500', color: clearDataOptions[key] ? '#991b1b' : 'var(--text-primary)' }}>{labels[key]}</span>
                  </label>
                );
              })}
            </div>

            <button onClick={handleSemesterEndClear} style={{ width: '100%', padding: '15px', backgroundColor: '#dc2626', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '1.1rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px' }}>
              <i className="fas fa-exclamation-triangle"></i> Clear Selected Data
            </button>
          </div>

        </div>
      );
    }
    
    // =====================================================================
    // NAVIN TABS: Login Logs, Notes Update, Special Announcements
    // =====================================================================
   else if (activeMenu === 'loginLogs') {
    // 1. Search by userName, ipAddress
    const filteredLogs = loginLogs.filter(log => 
      log.userName?.toLowerCase().includes(loginLogsSearch.toLowerCase()) || 
      log.ipAddress?.toLowerCase().includes(loginLogsSearch.toLowerCase())
    );

    // 2. Group by role
    const groupedLogs = { admin: [], hod: [], lecturer: [], registrar: [], unknown: [] };
    filteredLogs.forEach(log => {
      const role = log.role ? log.role.toLowerCase() : 'unknown';
      if (groupedLogs[role]) {
        groupedLogs[role].push(log);
      } else {
        groupedLogs['unknown'].push(log);
      }
    });

    const toggleCategory = (cat) => {
      setLoginLogsExpandedCategories(prev => ({ ...prev, [cat]: !prev[cat] }));
    };

    return (
      <div className="dashboard-content">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h2>System Login Logs</h2>
          <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
            <div style={{ position: 'relative', width: '300px' }}>
              <i className="fas fa-search" style={{ position: 'absolute', left: '15px', top: '15px', color: 'var(--text-secondary)' }}></i>
              <input 
                type="text" 
                placeholder="Search by User or IP..." 
                value={loginLogsSearch}
                onChange={(e) => setLoginLogsSearch(e.target.value)}
                style={{ width: '100%', padding: '12px 15px 12px 45px', borderRadius: '8px', border: '1px solid var(--border-color)', outline: 'none' }}
              />
            </div>
            <button onClick={handleClearLogs} style={{ padding: '12px 20px', borderRadius: '8px', border: 'none', background: '#ef4444', color: 'white', fontWeight: 'bold', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <i className="fas fa-trash"></i> Delete All Logs
            </button>
          </div>
        </div>

        {Object.entries(groupedLogs).map(([category, logs]) => {
          if (logs.length === 0) return null;
          const isExpanded = loginLogsExpandedCategories[category];

          return (
            <div key={category} style={{ marginBottom: '20px', background: 'var(--card-bg)', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)', overflow: 'hidden' }}>
              <div 
                onClick={() => toggleCategory(category)}
                style={{ background: 'var(--bg-primary)', padding: '15px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', borderBottom: isExpanded ? '2px solid #eee' : 'none' }}
              >
                <h3 style={{ margin: 0, textTransform: 'capitalize', color: 'var(--text-primary)' }}>
                  {category} Logs <span style={{ background: 'var(--border-color)', padding: '3px 8px', borderRadius: '12px', fontSize: '0.8rem', marginLeft: '10px' }}>{logs.length}</span>
                </h3>
                <i className={`fas fa-chevron-${isExpanded ? 'up' : 'down'}`} style={{ color: 'var(--text-secondary)' }}></i>
              </div>

              {isExpanded && (
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ background: 'var(--bg-primary)', borderBottom: '2px solid var(--border-color)' }}>
                      <th style={{ padding: '12px 20px' }}>User Name</th>
                      <th style={{ padding: '12px' }}>Login Time</th>
                      <th style={{ padding: '12px' }}>IP Address</th>
                      <th style={{ padding: '12px' }}>Device Info</th>
                      <th style={{ padding: '12px' }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {logs.map(log => (
                      <tr key={log._id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                        <td style={{ padding: '12px 20px', fontWeight: 'bold' }}>{log.userName}</td>
                        <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>{new Date(log.loginTime).toLocaleString()}</td>
                        <td style={{ padding: '12px', color: '#0284c7' }}>{log.ipAddress}</td>
                        <td style={{ padding: '12px' }}>
                          <button 
                            onClick={() => Swal.fire({ title: 'Device Information', text: log.deviceInfo, icon: 'info', confirmButtonColor: '#001f4d' })}
                            style={{ background: '#e0f2fe', color: '#0284c7', border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '5px' }}
                          >
                            <i className="fas fa-laptop-code"></i> View Device
                          </button>
                        </td>
                        <td style={{ padding: '12px' }}>
                          <span style={{ 
                            padding: '4px 10px', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 'bold', 
                            background: log.status === 'Success' ? '#dcfce7' : '#fee2e2', 
                            color: log.status === 'Success' ? '#16a34a' : '#dc2626' 
                          }}>
                            {log.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          );
        })}

        {loginLogs.length === 0 && (
          <div style={{ background: 'var(--card-bg)', padding: '30px', textAlign: 'center', borderRadius: '8px', color: 'var(--text-secondary)' }}>
            No login logs available yet.
          </div>
        )}
        {loginLogs.length > 0 && filteredLogs.length === 0 && (
          <div style={{ background: 'var(--card-bg)', padding: '30px', textAlign: 'center', borderRadius: '8px', color: 'var(--text-secondary)' }}>
            No logs match your search.
          </div>
        )}
      </div>
    );
  }
    
    else if (activeMenu === 'attendance') {
        const expandedApps = [];
        attendances.forEach(att => {
          const fullName = att.lecturerName.toLowerCase();
          const matchesSearch = fullName.includes(attendanceSearch.toLowerCase());
          const matchesAti = attendanceAtiFilter === 'all' || att.ati === attendanceAtiFilter;
          const matchesDept = attendanceDeptFilter === 'all' || att.department === attendanceDeptFilter;
          if (matchesSearch && matchesAti && matchesDept) {
             expandedApps.push(att);
          }
        });

        const groupedAtts = expandedApps.reduce((acc, row) => { 
          const ati = row.ati || 'Unknown'; 
          if (!acc[ati]) acc[ati] = {}; 
          const dept = row.department || 'Other';
          if (!acc[ati][dept]) acc[ati][dept] = [];
          acc[ati][dept].push(row);
          return acc; 
        }, {});

        const generateAttendancePDF = () => {
          const doc = new jsPDF();
          doc.text("Lecturer Attendance Report", 14, 15);
          const tableData = [];
          expandedApps.forEach(row => {
            tableData.push([row.lecturerName, new Date(row.date).toLocaleDateString(), row.timeRange, row.subject + (allSubjectsMap[row.subject] ? ` - ${allSubjectsMap[row.subject]}` : ''), row.hoursWorked, row.hodStatus, row.registrarStatus]);
          });
          doc.autoTable({ head: [['Lecturer', 'Date', 'Time', 'Subject', 'Hours', 'HOD Status', 'Registrar Status']], body: tableData, startY: 20 });
          doc.save("Attendance_Report.pdf");
        };

        return (
          <div className="dashboard-content">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '15px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '15px', flexWrap: 'wrap' }}>
                <h2 style={{ margin: 0 }}>Attendance Review</h2>
                <button onClick={generateAttendancePDF} style={{ background: '#0284c7', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <i className="fas fa-file-pdf"></i> Download PDF
                </button>
              </div>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative' }}><i className="fas fa-search" style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--text-secondary)' }}></i><input type="text" placeholder="Search Lecturer..." value={attendanceSearch} onChange={(e) => setAttendanceSearch(e.target.value)} style={{ padding: '8px 10px 8px 35px', borderRadius: '5px', border: '1px solid var(--border-color)', outline: 'none' }} /></div>
                <select value={attendanceAtiFilter} onChange={(e) => setAttendanceAtiFilter(e.target.value)} style={{ padding: '8px', borderRadius: '5px', border: '1px solid var(--border-color)' }}><option value="all">All ATIs</option>{atis.map(ati => <option key={ati._id} value={ati.name}>{ati.name}</option>)}</select>
                <select value={attendanceDeptFilter} onChange={(e) => setAttendanceDeptFilter(e.target.value)} style={{ padding: '8px', borderRadius: '5px', border: '1px solid var(--border-color)' }}>
                  <option value="all">All Departments</option>
                  {getAvailableDepartments(attendanceAtiFilter).map(dept => <option key={dept} value={dept}>{dept}</option>)}
                </select>
              </div>
            </div>
            {Object.keys(groupedAtts).length > 0 ? (
              Object.keys(groupedAtts).map(ati => (
                <div key={ati} style={{ marginBottom: '15px', background: 'var(--card-bg)', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                  <div onClick={() => toggleAti(ati)} style={{ background: '#001f4d', color: 'white', padding: '15px 20px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ margin: 0, fontSize: '1.1rem' }}><i className="fas fa-building" style={{marginRight: '10px', color: '#d4af37'}}></i> {ati}</h3>
                    <i className={`fas fa-chevron-${!collapsedAtis[ati] ? 'up' : 'down'}`}></i>
                  </div>
                  {!collapsedAtis[ati] && Object.keys(groupedAtts[ati]).map(dept => {
                    const groupedByLecturer = groupedAtts[ati][dept].reduce((acc, row) => {
                      const lec = row.lecturerName || 'Unknown';
                      if (!acc[lec]) acc[lec] = [];
                      acc[lec].push(row);
                      return acc;
                    }, {});

                    return (
                      <div key={dept} style={{ margin: '15px' }}>
                        <div onClick={() => toggleDept(`${ati}-${dept}`)} style={{ background: 'var(--bg-secondary)', padding: '10px 15px', borderRadius: '6px', margin: '0 0 10px 0', color: 'var(--text-primary)', borderLeft: '4px solid #0284c7', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}>
                          <h4 style={{ margin: 0 }}>Department: {dept}</h4>
                          <i className={`fas fa-chevron-${!collapsedDepts[`${ati}-${dept}`] ? 'up' : 'down'}`}></i>
                        </div>
                        {!collapsedDepts[`${ati}-${dept}`] && (
                          <div style={{ padding: '0 15px 15px 15px' }}>
                            {Object.keys(groupedByLecturer).map(lec => (
                              <div key={lec} style={{ marginBottom: '10px', background: 'var(--bg-primary)', borderRadius: '6px', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
                                <div onClick={() => toggleDept(`${ati}-${dept}-${lec}`)} style={{ background: 'var(--bg-secondary)', padding: '10px 15px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)' }}>
                                  <h5 style={{ margin: 0, fontSize: '1rem', color: 'var(--text-primary)' }}><i className="fas fa-user" style={{marginRight: '8px', color: '#0369a1'}}></i> {lec}</h5>
                                  <i className={`fas fa-chevron-${!collapsedDepts[`${ati}-${dept}-${lec}`] ? 'up' : 'down'}`}></i>
                                </div>
                                {!collapsedDepts[`${ati}-${dept}-${lec}`] && (
                                  <div style={{ padding: '0', overflowX: 'auto' }}>
                                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', border: '1px solid var(--border-color)' }}>
                                      <thead><tr style={{ background: 'var(--bg-primary)', borderBottom: '2px solid var(--border-color)' }}><th style={{ padding: '12px' }}>Lecturer</th><th style={{ padding: '12px' }}>Date & Time</th><th style={{ padding: '12px' }}>Subject</th><th style={{ padding: '12px' }}>Work Done</th><th style={{ padding: '12px' }}>Hours</th><th style={{ padding: '12px' }}>HOD Status</th><th style={{ padding: '12px' }}>Reg. Status</th><th style={{ padding: '12px', textAlign: 'right' }}>Actions</th></tr></thead>
                                      <tbody>
                                        {groupedByLecturer[lec].map(row => (
                                          <tr key={row._id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                            <td style={{ padding: '12px', fontWeight: '500' }}>{row.lecturerName}</td>
                                            <td style={{ padding: '12px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{new Date(row.date).toLocaleDateString()}<br/>{row.timeRange}</td>
                                            <td style={{ padding: '12px', color: '#0369a1', fontWeight: 'bold' }}>{row.subject}<br/><span style={{fontSize: '0.85rem', color: 'var(--text-secondary)'}}>{allSubjectsMap[row.subject] || ''}</span></td>
                                            <td style={{ padding: '12px', color: 'var(--text-secondary)', maxWidth: '200px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={row.workDone}>{row.workDone}</td>
                                            <td style={{ padding: '12px', fontWeight: 'bold' }}>{row.hoursWorked}</td>
                                            <td style={{ padding: '12px' }}>
                                              <span style={{ padding: '4px 8px', borderRadius: '4px', fontSize: '0.8rem', background: row.hodStatus === 'Approved' ? '#dcfce7' : row.hodStatus === 'Rejected' ? '#fee2e2' : row.hodStatus === 'Modified' ? '#e0f2fe' : '#fef08a', color: row.hodStatus === 'Approved' ? '#16a34a' : row.hodStatus === 'Rejected' ? '#dc2626' : row.hodStatus === 'Modified' ? '#0284c7' : '#ca8a04' }}>{row.hodStatus}</span>
                                            </td>
                                            <td style={{ padding: '12px' }}>
                                              <span style={{ padding: '4px 8px', borderRadius: '4px', fontSize: '0.8rem', background: row.registrarStatus === 'Approved' ? '#dcfce7' : row.registrarStatus === 'Rejected' ? '#fee2e2' : row.registrarStatus === 'Modified' ? '#e0f2fe' : '#fef08a', color: row.registrarStatus === 'Approved' ? '#16a34a' : row.registrarStatus === 'Rejected' ? '#dc2626' : row.registrarStatus === 'Modified' ? '#0284c7' : '#ca8a04' }}>{row.registrarStatus}</span>
                                            </td>
                                            <td style={{ padding: '12px', textAlign: 'right' }}>
                                              {(() => {
                                                const d = new Date(row.date);
                                                const day = d.getDay();
                                                const diff = d.getDate() - day + (day === 0 ? -6 : 1);
                                                const start = new Date(d.setDate(diff));
                                                const end = new Date(start);
                                                end.setDate(start.getDate() + 6);
                                                const weekStr = `${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
                                                
                                                const isPaid = payments.some(p => p.lecturerName === row.lecturerName && p.week === weekStr && p.status === 'Paid');
                                                
                                                if (isPaid) {
                                                  return <span style={{ color: '#16a34a', fontWeight: 'bold', fontSize: '0.85rem', padding: '6px 12px', background: '#dcfce7', borderRadius: '4px', display: 'inline-block' }}><i className="fas fa-check-circle"></i> Payment Completed</span>;
                                                }
                                                return <button onClick={() => handleOverrideAttendance(row)} style={{ background: 'transparent', color: '#0ea5e9', border: '1px solid #0ea5e9', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.85rem' }} title="Override Status"><i className="fas fa-edit"></i> Edit</button>;
                                              })()}
                                            </td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))
            ) : <div style={{textAlign: 'center', padding: '30px', background: 'var(--card-bg)', borderRadius: '8px', color: 'var(--text-secondary)'}}>No attendance records found.</div>}
          </div>
        );
    }

    else if (activeMenu === 'announcements') {
      const handleRoleToggle = (role) => {
        setAnnouncementForm(prev => {
          const roles = prev.targetRoles.includes(role) ? prev.targetRoles.filter(r => r !== role) : [...prev.targetRoles, role];
          return { ...prev, targetRoles: roles };
        });
      };

      return (
        <div className="dashboard-content">
          <h2>Special Announcements</h2>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
            <div style={{ background: 'var(--card-bg)', padding: '20px', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
              <h3 style={{ marginTop: 0, color: '#001f4d' }}>Create New Announcement</h3>
              <form onSubmit={handleAnnouncementSubmit}>
                <div className="admin-form-group">
                  <label>Title</label>
                  <input type="text" value={announcementForm.title} onChange={e => setAnnouncementForm({...announcementForm, title: e.target.value})} required style={{width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid #ccc'}} />
                </div>
                <div className="admin-form-group">
                  <label>Message</label>
                  <textarea value={announcementForm.message} onChange={e => setAnnouncementForm({...announcementForm, message: e.target.value})} required rows="4" style={{width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid #ccc'}}></textarea>
                </div>
                <div className="admin-form-group">
                  <label>Target Roles</label>
                  <div style={{ display: 'flex', gap: '15px', marginTop: '10px' }}>
                    {['lecturer', 'registrar', 'hod'].map(role => (
                      <label key={role} style={{ display: 'flex', alignItems: 'center', gap: '5px', cursor: 'pointer' }}>
                        <input type="checkbox" checked={announcementForm.targetRoles.includes(role)} onChange={() => handleRoleToggle(role)} />
                        <span style={{ textTransform: 'capitalize' }}>{role}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div className="admin-form-group">
                  <label>Expiry Date (Optional)</label>
                  <input type="date" value={announcementForm.expiresAt} onChange={e => setAnnouncementForm({...announcementForm, expiresAt: e.target.value})} style={{width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid #ccc'}} />
                </div>
                <button type="submit" style={{ width: '100%', padding: '12px', backgroundColor: '#0284c7', color: '#fff', border: 'none', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}>
                  <i className="fas fa-paper-plane" style={{marginRight: '8px'}}></i> Publish Announcement
                </button>
              </form>
            </div>

            <div style={{ background: 'var(--card-bg)', padding: '20px', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', maxHeight: '600px', overflowY: 'auto' }}>
              <h3 style={{ marginTop: 0, color: '#001f4d' }}>Active Announcements</h3>
              {announcements.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-secondary)' }}>No announcements found.</div>
              ) : (
                announcements.map(ann => (
                  <div key={ann._id} style={{ padding: '15px', border: '1px solid var(--border-color)', borderRadius: '8px', marginBottom: '15px', position: 'relative' }}>
                    <button onClick={() => handleDeleteAnnouncement(ann._id)} style={{ position: 'absolute', top: '10px', right: '10px', background: 'transparent', border: 'none', color: '#dc2626', cursor: 'pointer', fontSize: '1.2rem' }}><i className="fas fa-trash-alt"></i></button>
                    <h4 style={{ margin: '0 0 10px 0', color: 'var(--text-primary)', paddingRight: '20px' }}>{ann.title}</h4>
                    <p style={{ margin: '0 0 10px 0', color: 'var(--text-secondary)', fontSize: '0.9rem', whiteSpace: 'pre-wrap' }}>{ann.message}</p>
                    <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap', marginBottom: '10px' }}>
                      {ann.targetRoles.map(role => <span key={role} style={{ background: 'var(--bg-secondary)', color: 'var(--text-secondary)', padding: '2px 8px', borderRadius: '12px', fontSize: '0.75rem', textTransform: 'capitalize' }}>{role}</span>)}
                    </div>
                    {ann.expiresAt && <div style={{ fontSize: '0.8rem', color: '#ea580c' }}><i className="far fa-clock"></i> Expires: {new Date(ann.expiresAt).toLocaleDateString()}</div>}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      );
    }
    
    else if (activeMenu === 'notifications') {
      return (
        <div className="dashboard-content">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2 style={{ margin: 0 }}>System Notifications</h2>
            {notifications.length > 0 && (
                <button onClick={handleClearAllNotifications} style={{ background: '#fee2e2', color: '#dc2626', border: '1px solid #dc2626', padding: '8px 15px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}>
                    <i className="fas fa-trash-alt"></i> Clear All
                </button>
            )}
          </div>
          <div style={{ background: 'var(--card-bg)', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', padding: '20px' }}>
            {notifications.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-secondary)' }}>No notifications found.</div>
            ) : (
              notifications.map(n => (
                <div key={n._id} style={{ padding: '15px', borderBottom: '1px solid var(--border-color)', display: 'flex', gap: '15px', alignItems: 'flex-start', background: n.isRead ? 'transparent' : '#f0f9ff' }}>
                  <div style={{ background: n.type === 'error' ? '#fee2e2' : n.type === 'warning' ? '#fef3c7' : n.type === 'success' ? '#dcfce7' : '#e0f2fe', width: '40px', height: '40px', borderRadius: '50%', display: 'flex', justifyContent: 'center', alignItems: 'center', color: n.type === 'error' ? '#dc2626' : n.type === 'warning' ? '#d97706' : n.type === 'success' ? '#16a34a' : '#0284c7', fontSize: '1.2rem', flexShrink: 0 }}>
                    <i className={`fas fa-${n.type === 'error' ? 'times-circle' : n.type === 'warning' ? 'exclamation-triangle' : n.type === 'success' ? 'check-circle' : 'info-circle'}`}></i>
                  </div>
                  <div>
                    <h4 style={{ margin: '0 0 5px 0', color: 'var(--text-primary)' }}>{n.type === 'error' ? 'Security Alert' : n.type === 'warning' ? 'Warning' : n.type === 'success' ? 'Success' : 'Information'}</h4>
                    <p style={{ margin: '0 0 5px 0', color: 'var(--text-secondary)', fontSize: '0.95rem' }}>{n.message}</p>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}><i className="far fa-clock"></i> {new Date(n.createdAt).toLocaleString()}</span>
                  </div>
                  <button onClick={() => handleDeleteNotification(n._id)} style={{ marginLeft: 'auto', background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '1.2rem', padding: '5px' }} title="Delete">
                    <i className="fas fa-trash-alt"></i>
                  </button>
                </div>
              ))
            )}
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
        <div className="sidebar-header">
          <button 
            className={`hamburger-menu-btn ${isMobileMenuOpen ? 'open' : ''}`}
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            style={{ display: 'none' }}
          >
            <i className={`fas ${isMobileMenuOpen ? 'fa-times' : 'fa-bars'}`}></i>
          </button>
          <img src="/images/logo.png" alt="SLIATE" className="sidebar-logo" />
          <h2>Admin Panel</h2>
        </div>
        <ul className={`sidebar-menu ${isMobileMenuOpen ? 'open' : ''}`}>
          <li className={activeMenu === 'dashboard' ? 'active' : ''} onClick={() => { setActiveMenu('dashboard'); setIsMobileMenuOpen(false); }}><i className="fas fa-chart-line"></i> Dashboard</li>
          <li className={activeMenu === 'users' ? 'active' : ''} onClick={() => { setActiveMenu('users'); setIsMobileMenuOpen(false); }}><i className="fas fa-users"></i> User Management</li>
          <li className={activeMenu === 'applications' ? 'active' : ''} onClick={() => { setActiveMenu('applications'); setIsMobileMenuOpen(false); }}><i className="fas fa-file-signature"></i> Applications</li>
          <li className={activeMenu === 'interviews' ? 'active' : ''} onClick={() => { setActiveMenu('interviews'); setIsMobileMenuOpen(false); }}><i className="fas fa-handshake"></i> Interviews</li>
          <li className={activeMenu === 'atis' ? 'active' : ''} onClick={() => { setActiveMenu('atis'); setIsMobileMenuOpen(false); }}><i className="fas fa-building"></i> ATI Branches</li>
          <li className={activeMenu === 'payments' ? 'active' : ''} onClick={() => { setActiveMenu('payments'); setIsMobileMenuOpen(false); }}><i className="fas fa-money-check-alt"></i> Payments & Salary</li>
          <li className={activeMenu === 'reports' ? 'active' : ''} onClick={() => { setActiveMenu('reports'); setIsMobileMenuOpen(false); }}><i className="fas fa-file-alt"></i> System Reports</li>
          
          {/* NAVIN TABS MENU ITHE AHE */}
          <li className={activeMenu === 'notifications' ? 'active' : ''} onClick={() => { setActiveMenu('notifications'); setIsMobileMenuOpen(false); }}><i className="fas fa-bell"></i> Notifications</li>
          <li className={activeMenu === 'loginLogs' ? 'active' : ''} onClick={() => { setActiveMenu('loginLogs'); setIsMobileMenuOpen(false); }}><i className="fas fa-history"></i> Login Logs</li>
          <li className={activeMenu === 'attendance' ? 'active' : ''} onClick={() => { setActiveMenu('attendance'); setIsMobileMenuOpen(false); }}><i className="fas fa-calendar-check"></i> Attendance</li>
          <li className={activeMenu === 'announcements' ? 'active' : ''} onClick={() => { setActiveMenu('announcements'); setIsMobileMenuOpen(false); }}><i className="fas fa-bullhorn"></i> Announcements</li>
          
          <li className={activeMenu === 'settings' ? 'active' : ''} onClick={() => { setActiveMenu('settings'); setIsMobileMenuOpen(false); }}><i className="fas fa-cog"></i> Settings</li>
        </ul>
        <div className="sidebar-footer" onClick={handleLogout}><i className="fas fa-sign-out-alt"></i> Logout</div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div className="topbar-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flex: 1, paddingRight: '20px' }}>
            <div>
              <h1>{activeMenu === 'dashboard' ? 'System Overview' : activeMenu.toUpperCase()}</h1>
              <p>Welcome back, Super Admin</p>
            </div>
            <div className="no-print" style={{ background: 'var(--bg-primary)', padding: '8px 15px', borderRadius: '8px', border: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '10px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
              <i className="far fa-clock" style={{ color: '#0ea5e9', fontSize: '1.2rem' }}></i>
              <span style={{ fontWeight: 'bold', color: 'var(--text-primary)', fontSize: '0.95rem' }}>
                {currentTime.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} | {currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
            </div>
          </div>
          <div className="topbar-profile" style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
            <ThemeToggle />
            <div className="notification-bell" style={{position: 'relative', cursor: 'pointer'}} onClick={() => {setShowNotifMenu(!showNotifMenu); markNotificationsAsRead();}}>
              <i className="fas fa-bell"></i>
              {unreadNotifs > 0 && <span className="badge">{unreadNotifs}</span>}
              {showNotifMenu && (
                <div style={{ position: 'absolute', top: '40px', right: '0', width: '300px', background: 'var(--card-bg)', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.15)', zIndex: 100, padding: '10px', textAlign: 'left' }}>
                  <h4 style={{ margin: '0 0 10px 0', borderBottom: '1px solid var(--border-color)', paddingBottom: '5px', color: 'var(--text-primary)' }}>Notifications</h4>
                  <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
                    {notifications.length > 0 ? notifications.map(n => (
                      <div key={n._id} style={{ padding: '8px', borderBottom: '1px solid var(--border-color)', fontSize: '0.85rem', color: 'var(--text-secondary)', background: n.isRead ? 'transparent' : '#f0f9ff' }}>
                        <i className={`fas fa-${n.type === 'warning' ? 'exclamation-triangle' : 'info-circle'}`} style={{ color: n.type === 'warning' ? '#f59e0b' : '#3b82f6', marginRight: '5px' }}></i>
                        {n.message}
                        <div style={{ fontSize: '0.7rem', color: '#9ca3af', marginTop: '4px' }}>{new Date(n.createdAt).toLocaleString()}</div>
                      </div>
                    )) : <div style={{ fontSize: '0.85rem', color: '#9ca3af', textAlign: 'center', padding: '10px' }}>No notifications</div>}
                  </div>
                </div>
              )}
            </div>
            <div className="profile-circle"><i className="fas fa-user-shield"></i></div>
          </div>
        </header>
        
        {renderContent()}
      </main>

      {/* ================= EDIT PAYMENT MODAL ================= */}
      {isEditPaymentModalOpen && currentPayment && (
        <div className="admin-modal-overlay">
          <div className="admin-modal" style={{ maxWidth: '450px' }}>
            <h2 style={{ color: '#001f4d', marginTop: 0, borderBottom: '2px solid var(--border-color)', paddingBottom: '10px' }}>Edit Payment Record</h2>
            <div style={{ background: 'var(--bg-primary)', padding: '10px', borderRadius: '6px', marginBottom: '15px' }}>
                <strong>Lecturer:</strong> {currentPayment.lecturerName} <br/>
                <strong>Week:</strong> {currentPayment.week}
            </div>

            <div className="admin-form-group">
                <label>Adjust Hours Worked (Max 12)</label>
                <input 
                    type="number" 
                    min="0" 
                    max="12"
                    value={paymentEditData.hours} 
                    onChange={(e) => {
                        let val = parseInt(e.target.value);
                        if(val > 12) val = 12; 
                        setPaymentEditData({...paymentEditData, hours: val})
                    }} 
                    style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid #ccc' }}
                />
            </div>
            
            <div className="admin-form-group">
                <label>Reason for Admin Override <span style={{color:'red'}}>*</span></label>
                <textarea 
                    required
                    value={paymentEditData.reason}
                    onChange={(e) => setPaymentEditData({...paymentEditData, reason: e.target.value})}
                    placeholder="Provide a mandatory reason for changing the submitted hours..."
                    style={{ width: '100%', height: '80px', padding: '10px', borderRadius: '5px', border: '1px solid #ccc', resize: 'vertical' }}
                ></textarea>
                <small style={{color: '#666', display: 'block', marginTop: '5px'}}>This reason will be logged in the system audit trail and printed on the paysheet.</small>
            </div>

            <div className="admin-modal-actions">
              <button className="btn-cancel" onClick={() => setIsEditPaymentModalOpen(false)}>Cancel</button>
              
              <button 
                className="btn-save"
                onClick={async () => {
                    if(!paymentEditData.reason.trim()) {
                        Swal.fire('Error', 'Please provide a reason for the override.', 'error');
                        return;
                    }
                    try {
                        const res = await fetch(`http://localhost:5000/api/payments/${currentPayment._id}/override`, {
                            method: 'PUT',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ hours: paymentEditData.hours, reason: paymentEditData.reason })
                        });
                        if (res.ok) {
                            Swal.fire('Saved!', 'Payment record updated successfully.', 'success');
                            setIsEditPaymentModalOpen(false);
                            fetchPayments(); 
                        } else {
                            const data = await res.json();
                            Swal.fire('Error', data.message || 'Action failed', 'error');
                        }
                    } catch (error) {
                        Swal.fire('Error', 'Server connection failed', 'error');
                    }
                }}
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= USER ADD/EDIT MODAL ================= */}
      {isModalOpen && (
        <div className="admin-modal-overlay">
          <div className="admin-modal">
            <h2>{isEditMode ? 'Edit User Details' : 'Add New User'}</h2>
            {formMessage.text && <div className={`form-alert ${formMessage.type}`}>{formMessage.text}</div>}
            <form onSubmit={handleSubmitUser}>
              <div className="admin-form-group"><label>Employee ID / Index No <span style={{fontSize: '0.8rem', color: '#64748b'}}>(Leave blank to auto-generate)</span></label><input type="text" name="empId" value={formData.empId} onChange={handleInputChange} placeholder="e.g. LEC-KAN-IT-001" /></div>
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

      {/* ================= REJECT MODAL ================= */}
      {isRejectModalOpen && (
        <div className="admin-modal-overlay">
          <div className="admin-modal" style={{ maxWidth: '400px' }}>
            <h2 style={{ color: '#dc2626', marginTop: 0, borderBottom: '2px solid #fee2e2', paddingBottom: '10px' }}>Reject Application</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>Please provide a reason for rejecting this applicant:</p>
            <div className="admin-form-group">
              <textarea 
                style={{ width: '100%', height: '100px', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-color)', outline: 'none', resize: 'vertical' }}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="e.g. Qualification mismatch, Lack of experience..."
              ></textarea>
            </div>
            <div className="admin-modal-actions">
              <button className="btn-cancel" onClick={() => { setIsRejectModalOpen(false); setRejectReason(''); }}>Cancel</button>
              <button 
                className="btn-save" 
                disabled={!rejectReason || !rejectReason.trim()}
                style={{ background: '#dc2626', opacity: (!rejectReason || !rejectReason.trim()) ? 0.5 : 1, cursor: (!rejectReason || !rejectReason.trim()) ? 'not-allowed' : 'pointer' }}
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

      {/* ================= VIEW APPLICATION DETAILS MODAL ================= */}
      {isViewModalOpen && selectedApp && (
        <div className="admin-modal-overlay">
          <div className="admin-modal" style={{ maxWidth: '600px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #f3f4f6', paddingBottom: '15px', marginBottom: '20px' }}>
              <h2 style={{ margin: 0, color: '#001f4d' }}>Application Details</h2><button onClick={closeViewModal} style={{ background: 'transparent', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-secondary)' }}>&times;</button>
            </div>
            
            {selectedApp.status === 'Rejected' && selectedApp.rejectionReason && (
              <div style={{ background: '#fee2e2', borderLeft: '4px solid #dc2626', padding: '10px 15px', marginBottom: '15px', borderRadius: '4px' }}>
                <h4 style={{ margin: '0 0 5px 0', color: '#dc2626' }}>Rejection Reason:</h4>
                <p style={{ margin: 0, color: '#7f1d1d', fontSize: '0.9rem' }}>{selectedApp.rejectionReason}</p>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '25px', fontSize: '0.95rem', color: '#374151' }}>
              <div><p style={{ margin: '8px 0' }}><strong>Name:</strong> {selectedApp.firstName} {selectedApp.lastName}</p><p style={{ margin: '8px 0' }}><strong>Email:</strong> {selectedApp.email}</p><p style={{ margin: '8px 0' }}><strong>Phone:</strong> {selectedApp.phone}</p><p style={{ margin: '8px 0' }}><strong>NIC:</strong> {selectedApp.nic}</p><p style={{ margin: '8px 0' }}><strong>Address:</strong> {selectedApp.address}</p></div>
              <div>
                <p style={{ margin: '8px 0' }}><strong>Qualification:</strong> {selectedApp.highestQualification}</p>
                <p style={{ margin: '8px 0' }}><strong>University:</strong> {selectedApp.university}</p>
                <p style={{ margin: '8px 0' }}><strong>Experience:</strong> {selectedApp.experienceYears} Years, {selectedApp.experienceMonths || 0} Months</p>
                <p style={{ margin: '8px 0' }}><strong>Departments:</strong> {selectedApp.departments?.join(', ')}</p>
                <div style={{ margin: '8px 0' }}>
                  <strong>Subjects:</strong>
                  {selectedApp.departmentSubjects && selectedApp.departmentSubjects.length > 0 ? (
                    <ul style={{ margin: '5px 0', paddingLeft: '20px', fontSize: '0.9rem' }}>
                      {selectedApp.departmentSubjects.map((ds, idx) => (
                        <li key={idx}><strong>{ds.department}:</strong> {ds.subjects.join(', ')}</li>
                      ))}
                    </ul>
                  ) : (
                    <span> {selectedApp.subjects}</span>
                  )}
                </div>
              </div>
            </div>
            <div style={{ background: 'var(--bg-primary)', padding: '15px', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderLeft: '4px solid #0284c7' }}>
              <span style={{ fontWeight: 'bold', color: 'var(--text-primary)' }}>Applicant's CV Document:</span>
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