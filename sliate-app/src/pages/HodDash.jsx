import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area } from 'recharts';
import ThemeToggle from '../components/ThemeToggle';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import axios from 'axios';
import SubjectManagement from '../components/SubjectManagement';
import LecturerRates from '../components/LecturerRates';
import SubjectProgressBar from '../components/SubjectProgressBar';
import ExamApprovals from '../components/ExamApprovals';
import DailyAttendanceLog from '../components/DailyAttendanceLog';

// Define COLORS for Pie Chart
const PIE_COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444'];

function HodDash() {
  const navigate = useNavigate();
  const [activeMenu, setActiveMenu] = useState('dashboard');
  const [applications, setApplications] = useState([]);
  const [attendances, setAttendances] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [users, setUsers] = useState([]);
  const [classMarks, setClassMarks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dashboardData, setDashboardData] = useState(null);
  
  // User Details
  const user = JSON.parse(localStorage.getItem('user')) || {};
  const department = user.department || 'Your Department';
  const ati = user.ati || 'Your ATI';

  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Modals States - Applications
  const [selectedApp, setSelectedApp] = useState(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [appToReject, setAppToReject] = useState(null);

  const [isAttendanceRejectModalOpen, setIsAttendanceRejectModalOpen] = useState(false);
  const [attendanceRejectReason, setAttendanceRejectReason] = useState('');
  const [attToReject, setAttToReject] = useState(null);

  // States for Leave Requests
  const [leaveRequests, setLeaveRequests] = useState([]);

  // States for HOD Announcements
  const [hodAnnouncements, setHodAnnouncements] = useState([]);
  const [isAnnouncementModalOpen, setIsAnnouncementModalOpen] = useState(false);
  const [announcementForm, setAnnouncementForm] = useState({ title: '', message: '', expiresAt: '' });

  // Modals States - Attendance
  const [isModifyModalOpen, setIsModifyModalOpen] = useState(false);
  const [modifyReason, setModifyReason] = useState('');
  const [modifyHours, setModifyHours] = useState('');
  const [attToModify, setAttToModify] = useState(null);

  // Modals States - Class Marks
  const [selectedClassMark, setSelectedClassMark] = useState(null);
  const [isMarksModalOpen, setIsMarksModalOpen] = useState(false);
  const [marksSearch, setMarksSearch] = useState('');
  const [marksYearFilter, setMarksYearFilter] = useState('all');
  const [marksLecturerFilter, setMarksLecturerFilter] = useState('all');
  const [marksSubjectFilter, setMarksSubjectFilter] = useState('all');

  // Users State
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false); 
  const [currentEditId, setCurrentEditId] = useState(null); 
  const [formData, setFormData] = useState({ name: '', email: '', password: '', role: 'lecturer', ati: ati, department: department });
  const [formMessage, setFormMessage] = useState({ type: '', text: '' });

  // Search/Filters - Applications & Interviews
  const [appSearch, setAppSearch] = useState('');
  const [appStatusFilter, setAppStatusFilter] = useState('all');
  const [interviewSearch, setInterviewSearch] = useState('');
  const [interviewMarksInput, setInterviewMarksInput] = useState({});
  const [interviewScheduleInput, setInterviewScheduleInput] = useState({});

  // Timetables State
  const [timetables, setTimetables] = useState([]);
  const [timetableLecturerFilter, setTimetableLecturerFilter] = useState('all');
  const [timetableYearFilter, setTimetableYearFilter] = useState('all');
  const [isTimetableModalOpen, setIsTimetableModalOpen] = useState(false);
  const [timetableForm, setTimetableForm] = useState({ lecturerId: '', year: '1st Year' });
  const [timetableGrid, setTimetableGrid] = useState({});
  const [globalLecturerTimetables, setGlobalLecturerTimetables] = useState([]);
  const [globalYearTimetables, setGlobalYearTimetables] = useState([]);
  const [filteredSubjects, setFilteredSubjects] = useState([]);
  const [allSubjectsMap, setAllSubjectsMap] = useState({});
  const [allSubjectsData, setAllSubjectsData] = useState({});
  const [currentActiveSemester, setCurrentActiveSemester] = useState('Semester 1');
  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const TIME_SLOTS = ["08:30 - 09:30", "09:30 - 10:30", "10:30 - 11:30", "11:30 - 12:30", "13:00 - 14:00", "14:00 - 15:00", "15:00 - 16:00", "16:00 - 17:00"];
  const [expandedLecturers, setExpandedLecturers] = useState({});
  const [collapsedAttendanceLecturers, setCollapsedAttendanceLecturers] = useState({});
  const [collapsedAttendanceSubjects, setCollapsedAttendanceSubjects] = useState({});
  const [attendanceLecturerFilter, setAttendanceLecturerFilter] = useState('All');
  const [attendanceSubjectFilter, setAttendanceSubjectFilter] = useState('All');
  const [payments, setPayments] = useState([]);

  const getWeekString = (date) => {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1); 
    const monday = new Date(d.setDate(diff));
    const sunday = new Date(d.setDate(diff + 6));
    const options = { month: 'short', day: 'numeric' };
    return `${monday.toLocaleDateString('en-US', options)} - ${sunday.toLocaleDateString('en-US', options)}, ${sunday.getFullYear()}`;
  };

  const isPaymentPaid = (att) => {
    const weekStr = getWeekString(att.date);
    return payments.some(p => 
      p.lecturerName === att.lecturerName && 
      p.week === weekStr && 
      p.ati === ati && 
      p.department === department &&
      p.status === 'Paid'
    );
  };

  useEffect(() => {
    fetchApplications();
    fetchAttendances();
    fetchAnnouncements();
    fetchUsers();
    fetchTimetables();
    fetchGlobalSettings();
    fetchAllSubjects();
    fetchClassMarks();
    fetchLeaveRequests();
    fetchHodAnnouncements();
    fetchPayments();
  }, []);

  useEffect(() => {
    if (activeMenu === 'users') {
      fetchHodAnnouncements();
    }
  }, [department, ati]);

  const fetchDashboardData = async () => {
    try {
      const res = await axios.get(`http://localhost:5000/api/hod/dashboard-summary?department=${department}`);
      setDashboardData(res.data);
    } catch (err) {
      console.error("Error fetching dashboard data", err);
    }
  };

  useEffect(() => {
    if (activeMenu === 'dashboard' && department) {
      fetchDashboardData();
    }
  }, [activeMenu, department]);

  const fetchPayments = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/payments');
      if (response.ok) {
        const data = await response.json();
        setPayments(data.filter(p => p.ati === ati && p.department === department));
      }
    } catch (err) { console.error("Error fetching payments", err); }
  };

  const fetchHodAnnouncements = async () => {
    try {
      const res = await axios.get(`http://localhost:5000/api/announcements/department/${department}`);
      setHodAnnouncements(res.data);
    } catch (err) {
      console.error('Error fetching HOD announcements:', err);
    }
  };

  const handlePostAnnouncement = async (e) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:5000/api/announcements', {
        title: announcementForm.title,
        message: announcementForm.message,
        targetRoles: ['lecturer'], // Automatically target lecturers in their department
        expiresAt: announcementForm.expiresAt || null,
        postedBy: user.id,
        authorRole: 'HOD',
        targetDepartment: department
      });
      Swal.fire('Success', 'Announcement posted to your department!', 'success');
      setIsAnnouncementModalOpen(false);
      setAnnouncementForm({ title: '', message: '', expiresAt: '' });
      fetchHodAnnouncements();
    } catch (error) {
      Swal.fire('Error', 'Failed to post announcement', 'error');
    }
  };

  const fetchLeaveRequests = async () => {
    try {
      const res = await axios.get(`http://localhost:5000/api/leaves/hod?ati=${ati}&department=${department}`);
      setLeaveRequests(res.data);
    } catch (err) {
      console.error('Error fetching leaves:', err);
    }
  };

  const handleLeaveAction = async (id, status) => {
    try {
      await axios.put(`http://localhost:5000/api/leaves/update/${id}`, { status });
      fetchLeaveRequests();
      Swal.fire('Success', `Leave request ${status.toLowerCase()}!`, 'success');
    } catch (error) {
      Swal.fire('Error', 'Failed to update leave request.', 'error');
    }
  };

  const fetchAllSubjects = async () => {
    try {
      const res = await axios.get(`http://localhost:5000/api/subjects?department=${department}&ati=${ati}`);
      const map = {};
      const dataMap = {};
      res.data.forEach(sub => {
        map[sub.subjectCode] = sub.subjectName;
        dataMap[sub.subjectCode] = sub;
        if (sub.subjectCode) {
            map[sub.subjectCode.replace(/\s+/g, '').toLowerCase()] = sub.subjectName;
            dataMap[sub.subjectCode.replace(/\s+/g, '').toLowerCase()] = sub;
        }
      });
      setAllSubjectsMap(map);
      setAllSubjectsData(dataMap);
    } catch (err) { console.error("Error fetching all subjects", err); }
  };

  const fetchGlobalSettings = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/auth/settings/gazette');
      if (res.data) {
        setCurrentActiveSemester(res.data.currentActiveSemester || 'Semester 1');
      }
    } catch (err) { console.error("Error fetching global settings", err); }
  };

  // Effect to fetch subjects when year or semester changes
  useEffect(() => {
    if (isTimetableModalOpen && timetableForm.year) {
      Promise.all([
        axios.get(`http://localhost:5000/api/subjects?year=${timetableForm.year}&semester=${currentActiveSemester}&department=${department}&ati=${ati}`),
        axios.get(`http://localhost:5000/api/timetable?department=${department}&ati=${ati}&year=${timetableForm.year}`)
      ])
        .then(([subjectsRes, timetablesRes]) => {
          // Find subjects that are already assigned to OTHER lecturers
          const assignedToOthers = new Set();
          
          timetablesRes.data.forEach(t => {
             // t.lecturerId is populated, so it's an object with _id, or a string id if not populated
             const currentLecId = t.lecturerId?._id || t.lecturerId;
             if (currentLecId !== timetableForm.lecturerId) {
                assignedToOthers.add(t.subject);
             }
          });

          const availableSubjects = subjectsRes.data.filter(sub => 
            !sub.coveredByPermanent && 
            sub.assignedLecturers < sub.requiredLecturers &&
            !assignedToOthers.has(sub.subjectCode)
          );
          setFilteredSubjects(availableSubjects);
          setGlobalYearTimetables(timetablesRes.data);
        })
        .catch(err => console.error(err));
    } else {
      setGlobalYearTimetables([]);
    }
  }, [timetableForm.year, currentActiveSemester, isTimetableModalOpen, department, ati, timetableForm.lecturerId]);

  const fetchUsers = async () => { 
    try { 
      const res = await fetch('http://localhost:5000/api/auth/users'); 
      if (res.ok) {
        const allUsers = await res.json();
        // Filter users to only show lecturers from this HOD's ATI and Department
        const filteredUsers = allUsers.filter(u => 
          u.role === 'lecturer' && 
          u.ati === ati && 
          (u.department === department || (u.departments && u.departments.includes(department)))
        );
        setUsers(filteredUsers);
      } 
    } catch (error) { console.error("Error fetching users", error); } 
  };

  const fetchAnnouncements = async () => {
    try {
      const res = await fetch(`http://localhost:5000/api/announcements/active?role=hod`);
      if (res.ok) setAnnouncements(await res.json());
    } catch (err) { console.error("Failed to fetch announcements", err); }
  };

  const fetchApplications = async () => {
    try {
      // Use the global applications fetch to get full departmentSubjects structure like AdminDash
      const response = await fetch('http://localhost:5000/api/auth/applications');

      if (!response.ok) throw new Error('Failed to fetch applications');
      
      const data = await response.json();
      setApplications(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchAttendances = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/attendance');
      if (response.ok) {
        const data = await response.json();
        setAttendances(data.filter(a => a.department === department && a.ati === ati));
      }
    } catch (err) { console.error(err); }
  };

  const fetchTimetables = async () => {
    try {
      const response = await fetch(`http://localhost:5000/api/timetable?department=${department}&ati=${ati}`);
      if (response.ok) {
        setTimetables(await response.json());
      }
    } catch (err) { console.error(err); }
  };

  const fetchClassMarks = async () => {
    try {
      const response = await fetch(`http://localhost:5000/api/class-marks?department=${department}&ati=${ati}`);
      if (response.ok) {
        setClassMarks(await response.json());
      }
    } catch (err) { console.error("Failed to fetch class marks", err); }
  };

  const downloadAssignmentMarksPDF = (markData) => {
    const doc = new jsPDF();
    const subjectName = allSubjectsMap[markData.subject] || '';
    doc.text(`Assignment Marks - ${markData.subject} ${subjectName ? '- ' + subjectName : ''} (${markData.year})`, 14, 20);
    doc.text(`Lecturer: ${markData.lecturerName}`, 14, 28);
    const tableColumn = ["Student Index", "Assignment Mark"];
    const tableRows = [];
    if (markData.students) {
      markData.students.forEach(st => {
        tableRows.push([st.studentIndex, st.assignmentMark]);
      });
    }
    autoTable(doc, { head: [tableColumn], body: tableRows, startY: 35 });
    doc.save(`Assignment_Marks_${markData.subject}_${markData.year}.pdf`);
  };

  const downloadSubjectMarksPDF = (markData) => {
    const doc = new jsPDF();
    const subjectName = allSubjectsMap[markData.subject] || '';
    doc.text(`Subject Marks - ${markData.subject} ${subjectName ? '- ' + subjectName : ''} (${markData.year})`, 14, 20);
    doc.text(`Lecturer: ${markData.lecturerName}`, 14, 28);
    const tableColumn = ["Student Index", "Subject Mark"];
    const tableRows = [];
    if (markData.students) {
      markData.students.forEach(st => {
        tableRows.push([st.studentIndex, st.subjectMark]);
      });
    }
    autoTable(doc, { head: [tableColumn], body: tableRows, startY: 35 });
    doc.save(`Subject_Marks_${markData.subject}_${markData.year}.pdf`);
  };

  const downloadBlankSheetPDF = async (markData) => {
    let studentsMap = {};
    try {
      const response = await fetch(`http://localhost:5000/api/students?ati=${user.ati}`);
      if (response.ok) {
        const data = await response.json();
        data.forEach(s => {
          studentsMap[s.studentIndex] = s.name;
        });
      }
    } catch (e) { console.error(e); }

    const doc = new jsPDF('p', 'pt', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();
    doc.setFontSize(16);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(0, 0, 0);
    doc.text("SLIATE", pageWidth / 2, 40, { align: "center" });

    doc.setFontSize(11);
    doc.text(`ATI - ${user.ati?.toUpperCase() || ''}`, 40, 70);
    doc.text(`DEPARTMENT - ${department?.toUpperCase() || ''}`, pageWidth - 40, 70, { align: 'right' });
    doc.text(`YEAR - ${markData.year?.toUpperCase() || ''}`, 40, 90);
    doc.text(`SUBJECT - ${markData.subject?.toUpperCase() || ''}`, pageWidth - 40, 90, { align: 'right' });

    const tableHead = [['No', 'Index Number', 'Name', '', '', '', '', '', '']];
    const tableRows = [];
    if (markData.students) {
      markData.students.forEach((st, i) => {
        tableRows.push([
          i + 1,
          String(st.studentIndex).replace(/[^a-zA-Z0-9/]/g, '').toUpperCase(),
          studentsMap[st.studentIndex] || st.name || '',
          '', '', '', '', '', ''
        ]);
      });
    }

    autoTable(doc, {
      startY: 110,
      head: tableHead,
      body: tableRows,
      theme: 'grid',
      headStyles: {
        fillColor: [255, 255, 255],
        textColor: [0, 0, 0],
        lineColor: [0, 0, 0],
        lineWidth: 1,
        halign: 'center',
        fontStyle: 'bold'
      },
      bodyStyles: {
        textColor: [0, 0, 0],
        lineColor: [0, 0, 0],
        lineWidth: 1
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 30 },
        1: { cellWidth: 100 },
        2: { cellWidth: 150 }
      },
      styles: {
        fontSize: 10,
        cellPadding: 4,
        minCellHeight: 20
      }
    });
    doc.save(`Blank_Sheet_${markData.subject}_${markData.year}.pdf`);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.dispatchEvent(new Event('authChange'));
    navigate('/login');
  };

  // --- Users Actions ---
  const handleInputChange = (e) => { setFormData({ ...formData, [e.target.name]: e.target.value }); };
  const openEditModal = (editUser) => { setIsEditMode(true); setCurrentEditId(editUser._id); setFormData({ name: editUser.name, email: editUser.email, password: '', role: 'lecturer', ati: ati, department: department }); setIsModalOpen(true); };
  const closeAndResetModal = () => { setIsModalOpen(false); setIsEditMode(false); setCurrentEditId(null); setFormData({ name: '', email: '', password: '', role: 'lecturer', ati: ati, department: department }); setFormMessage({ type: '', text: '' }); };
  const handleSubmitUser = async (e) => {
    e.preventDefault(); setFormMessage({ type: '', text: '' });
    const url = isEditMode ? `http://localhost:5000/api/auth/users/${currentEditId}` : 'http://localhost:5000/api/auth/register';
    const method = isEditMode ? 'PUT' : 'POST';
    try {
      const response = await fetch(url, { method: method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({...formData, role: 'lecturer', ati: ati, department: department}) });
      const data = await response.json();
      if (response.ok) { setFormMessage({ type: 'success', text: `Lecturer ${isEditMode ? 'updated' : 'added'} successfully!` }); fetchUsers(); setTimeout(() => closeAndResetModal(), 1500); } 
      else { setFormMessage({ type: 'error', text: data.message || 'Action failed.' }); }
    } catch (error) { setFormMessage({ type: 'error', text: 'Server error.' }); }
  };
  const handleDeleteUser = async (id) => {
    const { value: reason } = await Swal.fire({
      title: "Delete Lecturer",
      input: 'textarea',
      inputLabel: "Reason for deletion",
      inputPlaceholder: "Enter the reason here...",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      confirmButtonText: "Yes, delete",
      inputValidator: (value) => { if (!value) return 'You need to write a reason!' }
    });
    
    if(reason) {
      try {
        await fetch(`http://localhost:5000/api/auth/users/${id}`, { 
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reason, hodName: user.name, ati, department })
        });
        fetchUsers();
        Swal.fire('Deleted!', 'Lecturer has been deleted.', 'success');
      } catch (error) {
        Swal.fire('Error!', 'Failed to delete lecturer.', 'error');
      }
    }
  };

  const handleToggleStatusUser = async (u) => {
    const isActivating = u.isActive === false;
    let reason = "N/A";
    
    if (!isActivating) {
      const { value: suspendReason } = await Swal.fire({
        title: "Suspend Lecturer",
        input: 'textarea',
        inputLabel: "Reason for suspension",
        inputPlaceholder: "Enter the reason here...",
        showCancelButton: true,
        confirmButtonColor: "#ca8a04",
        confirmButtonText: "Yes, suspend",
        inputValidator: (value) => { if (!value) return 'You need to write a reason!' }
      });
      if (!suspendReason) return;
      reason = suspendReason;
    } else {
      const res = await Swal.fire({
        title: "Activate Lecturer?",
        text: "Are you sure you want to reactivate this lecturer?",
        icon: "question",
        showCancelButton: true,
        confirmButtonColor: "#16a34a",
        confirmButtonText: "Yes, activate"
      });
      if (!res.isConfirmed) return;
    }

    try {
      await fetch(`http://localhost:5000/api/auth/users/${u._id}/toggle-status`, { 
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason, hodName: user.name, ati, department })
      });
      fetchUsers();
      Swal.fire('Success!', `Lecturer ${isActivating ? 'activated' : 'suspended'}.`, 'success');
    } catch (error) {
      Swal.fire('Error!', 'Failed to update status.', 'error');
    }
  };

  // --- Applications Actions ---
  const openViewModal = (app) => { setSelectedApp(app); setIsViewModalOpen(true); };
  
  const handleAppStatusUpdate = async (id, newStatus, currentDept, customReason = '') => {
    if (newStatus === 'Shortlisted' || newStatus === 'Approved') {
      const titleText = newStatus === 'Shortlisted' ? 'Shortlist Candidate?' : 'Approve Application?';
      const msgText = newStatus === 'Shortlisted' ? `Add this application to the Interview Shortlist for ${currentDept}?` : `Are you sure you want to officially approve this for ${currentDept}?`;
      const confirmColor = newStatus === 'Shortlisted' ? '#0284c7' : '#16a34a';
      const confirmBtnText = newStatus === 'Shortlisted' ? 'Yes, Shortlist' : 'Yes, Approve';

      const result = await Swal.fire({ title: titleText, text: msgText, icon: 'question', showCancelButton: true, confirmButtonColor: confirmColor, cancelButtoncolor: 'var(--text-secondary)', confirmButtonText: confirmBtnText, cancelButtonText: 'Cancel', borderRadius: '10px' });
      if (!result.isConfirmed) return;
    }

    const originalApps = [...applications];

    setApplications(prevApps => prevApps.map(app => {
      if (app._id === id) {
        return {
          ...app,
          departmentSubjects: app.departmentSubjects?.map(ds => {
            if (ds.department === currentDept) {
              return { ...ds, status: newStatus };
            }
            return ds;
          })
        };
      }
      return app;
    }));

    fetch(`http://localhost:5000/api/auth/applications/${id}/status`, { 
      method: 'PUT', 
      headers: { 'Content-Type': 'application/json' }, 
      body: JSON.stringify({ status: newStatus, reason: customReason, department: currentDept }) 
    })
    .then(response => {
      if (!response.ok) throw new Error("Server error");
      Swal.fire({ title: 'Success!', text: `Application marked as ${newStatus} for ${currentDept}`, icon: 'success', timer: 1500, showConfirmButton: false, toast: true, position: 'top-end' });
    })
    .catch(error => {
      setApplications(originalApps);
      Swal.fire({ title: 'Error!', text: 'Action failed. Changes reverted.', icon: 'error', toast: true, position: 'top-end', timer: 3000, showConfirmButton: false });
    });
  };

  const generateInterviewPDF = () => {
    const shortlistedRows = [];
    applications.forEach(app => {
      if (app.targetATI !== ati) return; // Only HOD's ATI

      app.departmentSubjects?.forEach(ds => {
        if (ds.department !== department) return; // Only HOD's Dept
        if (ds.status && ds.status.toLowerCase() === 'shortlisted') {
          shortlistedRows.push({ ...app, department: ds.department });
        }
      });
    });

    if (shortlistedRows.length === 0) { Swal.fire("No Candidates", "No shortlisted candidates found! Please shortlist at least one candidate first.", "warning"); return; }
    const doc = new jsPDF();
    doc.setFontSize(18); doc.setTextColor(0, 31, 77); doc.text(`SLIATE - Interview Shortlist (${ati} - ${department})`, 14, 20);
    doc.setFontSize(10); doc.setTextColor(100); doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 28); doc.text(`Total Shortlisted: ${shortlistedRows.length} Candidates`, 14, 34);
    
    const tableColumn = ["Applicant Name", "NIC", "Phone", "Highest Qualification"];
    const tableRows = shortlistedRows.map(row => [ `${row.firstName || ''} ${row.lastName || ''}`, row.nic || '-', row.phone || '-', row.highestQualification || '-' ]);
    
    autoTable(doc, { head: [tableColumn], body: tableRows, startY: 45, theme: 'grid', headStyles: { fillColor: [0, 31, 77], textColor: [255, 255, 255] }, styles: { fontSize: 9 } });
    doc.save(`Shortlist_${ati}_${department}.pdf`);
  };

  // --- Interview Actions ---
  const handleInterviewStatusUpdate = async (id, status, currentDept, failReason = '') => {
    const marks = interviewMarksInput[`${id}-${currentDept}`] || 0;
    
    const originalApps = [...applications];
    
    setApplications(prevApps => prevApps.map(app => {
      if (app._id === id) {
        return {
          ...app,
          departmentSubjects: app.departmentSubjects?.map(ds => {
            if (ds.department === currentDept) {
              return { ...ds, status: status, interviewStatus: status };
            }
            return ds;
          })
        };
      }
      return app;
    }));

    fetch(`http://localhost:5000/api/auth/applications/${id}/interview`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ marks, status, failReason, department: currentDept })
    })
    .then(async response => {
      if (!response.ok) throw new Error("Server Error");
      Swal.fire({ title: 'Success!', text: `Candidate marked as ${status} for ${currentDept}`, icon: 'success', timer: 1500, showConfirmButton: false, toast: true, position: 'top-end' });
      
      if (status === 'Passed' || status === 'Interview Passed') {
        fetchUsers();
      }
    })
    .catch(error => {
      setApplications(originalApps);
      Swal.fire({ title: 'Error!', text: 'Action failed. Changes reverted.', icon: 'error', toast: true, position: 'top-end', timer: 3000, showConfirmButton: false });
    });
  };

  const handleInterviewScheduleUpdate = async (id, currentDept) => {
    const interviewDate = interviewScheduleInput[`${id}-${currentDept}`];
    if (!interviewDate) return Swal.fire('Wait!', 'Please select a date and time first.', 'warning');
    try {
      const res = await fetch(`http://localhost:5000/api/auth/applications/${id}/interview-schedule`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ interviewDate, department: currentDept })
      });
      if (res.ok) {
        fetchApplications();
        Swal.fire({ title: 'Scheduled!', text: 'Interview date saved.', icon: 'success', timer: 1500, showConfirmButton: false });
      } else {
        Swal.fire('Error!', 'Failed to update schedule.', 'error');
      }
    } catch(err) { Swal.fire('Error!', 'Server connection failed.', 'error'); }
  };

  const handleInterviewFailClick = async (appId, currentDept) => {
    const { value: reason } = await Swal.fire({
      title: 'Fail Candidate',
      input: 'textarea',
      inputLabel: `Reason for failing (${currentDept})`,
      inputPlaceholder: 'Enter the reason here...',
      showCancelButton: true,
      confirmButtonText: 'Confirm Fail',
      confirmButtonColor: '#dc2626',
      inputValidator: (value) => { if (!value) return 'You need to write something!' }
    });
    if (reason) handleInterviewStatusUpdate(appId, 'Failed', currentDept, reason);
  };

  const generateInterviewPassFailPDF = () => {
    const tableRows = [];
    applications.forEach(app => {
      if (app.targetATI !== ati) return;
      app.departmentSubjects?.forEach(ds => {
        if (ds.department !== department) return;
        if (['Interview Passed', 'Interview Failed', 'Passed', 'Failed'].includes(ds.status) || ['Passed', 'Failed'].includes(ds.interviewStatus)) {
          tableRows.push([ `${app.firstName || ''} ${app.lastName || ''}`, app.nic || '-', ds.interviewMarks || '0', ds.interviewStatus || ds.status ]);
        }
      });
    });

    if (tableRows.length === 0) { Swal.fire("No Records", "No interview records found!", "warning"); return; }
    const doc = new jsPDF();
    doc.setFontSize(18); doc.setTextColor(0, 31, 77); doc.text(`Interview Results - ${ati} (${department})`, 14, 20);
    doc.setFontSize(10); doc.setTextColor(100); doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 28);
    
    const tableColumn = ["Name", "NIC", "Marks", "Status"];
    autoTable(doc, { head: [tableColumn], body: tableRows, startY: 40, theme: 'grid', headStyles: { fillColor: [0, 31, 77], textColor: [255, 255, 255] } });
    doc.save(`Interview_Results_${ati}_${department}.pdf`);
  };

  // --- Attendance Actions ---
  const handleAttendanceStatusUpdate = async (id, status, hoursWorked = undefined, reason = undefined) => {
    try {
      const response = await fetch(`http://localhost:5000/api/attendance/${id}/hod-approve`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, hoursWorked, modifiedReason: reason, rejectionReason: status === 'Rejected' ? reason : undefined })
      });
      if (response.ok) {
        fetchAttendances();
        Swal.fire('Success!', `Attendance marked as ${status}`, 'success');
      } else {
        Swal.fire('Error', 'Action failed', 'error');
      }
    } catch (err) { Swal.fire('Error', 'Server error', 'error'); }
  };

  // --- Timetable Actions ---
  const handleTimetableSubmit = async (e) => {
    e.preventDefault();
    if (!timetableForm.lecturerId) {
      return Swal.fire('Error', 'Please select a lecturer', 'error');
    }

    const payloadPromises = [];
    Object.entries(timetableGrid).forEach(([key, cellData]) => {
      if (cellData && cellData.subject && cellData.subject.trim()) {
        const [day, timeRange] = key.split('|');
        const [startTime, endTime] = timeRange.split(' - ');
        
        payloadPromises.push(
          fetch('http://localhost:5000/api/timetable', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              lecturerId: timetableForm.lecturerId,
              year: cellData.year || '1st Year',
              subject: cellData.subject.trim(),
              day,
              startTime,
              endTime,
              department,
              ati
            })
          })
        );
      }
    });

    if (payloadPromises.length === 0) {
       return Swal.fire('Error', 'Please assign at least one subject in the grid', 'error');
    }

    try {
      const results = await Promise.all(payloadPromises);
      const failed = results.find(res => !res.ok);

      if (!failed) {
        Swal.fire('Success', 'Timetable entries added!', 'success');
        fetchTimetables();
        setIsTimetableModalOpen(false);
        setTimetableGrid({});
        setTimetableForm({ lecturerId: '' });
      } else {
        const errorData = await failed.json();
        Swal.fire('Error', errorData.message || 'Failed to add some entries', 'error');
      }
    } catch (err) { Swal.fire('Error', 'Server error', 'error'); }
  };

  const handleTimetableDelete = async (id) => {
    const confirm = await Swal.fire({ title: 'Are you sure?', icon: 'warning', showCancelButton: true, confirmButtonColor: '#dc2626' });
    if (confirm.isConfirmed) {
      try {
        await fetch(`http://localhost:5000/api/timetable/${id}`, { method: 'DELETE' });
        fetchTimetables();
      } catch (err) {}
    }
  };

  const generateTimetablePDF = (lecturerId, lecturerName) => {
    const specificTimetables = timetables.filter(t => t.lecturerId?._id === lecturerId);
    if (specificTimetables.length === 0) {
      return Swal.fire('No Data', 'No timetable available for this lecturer.', 'info');
    }
    
    const doc = new jsPDF('landscape');
    doc.setFontSize(16);
    doc.setTextColor(0, 31, 77);
    doc.text(`Timetable - ${lecturerName} | ${currentActiveSemester}`, 14, 20);
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`${ati} (${department}) | Generated on: ${new Date().toLocaleDateString()}`, 14, 28);
    
    const tableColumn = ["Time", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    const tableRows = [];
    
    TIME_SLOTS.forEach((time, idx) => {
      if (idx === 4) {
         tableRows.push([{ content: "12:30 - 13:00", styles: { fontStyle: 'bold', fillColor: [241, 245, 249] } }, { content: "INTERVAL", colSpan: 7, styles: { halign: 'center', fontStyle: 'bold', letterSpacing: 2, fillColor: [241, 245, 249] } }]);
      }
      
      const row = [time];
      DAYS.forEach(day => {
        const entries = specificTimetables.filter(t => t.day === day && `${t.startTime} - ${t.endTime}` === time);
        if (entries.length > 0) {
          const texts = entries.map(e => `${allSubjectsMap[e.subject] || e.subject} (${e.year})`).join('\n');
          row.push(texts);
        } else {
          row.push('-');
        }
      });
      tableRows.push(row);
    });
    
    autoTable(doc, { 
       head: [tableColumn], 
       body: tableRows, 
       startY: 35, 
       theme: 'grid', 
       headStyles: { fillColor: [0, 31, 77], textColor: [255, 255, 255], halign: 'center' },
       bodyStyles: { halign: 'center', valign: 'middle' },
       styles: { fontSize: 8, cellPadding: 3, minCellWidth: 15 }
    });
    doc.save(`Timetable_${lecturerName}_${department}.pdf`);
  };

  const toggleLecturerAccordion = (lecturerId) => {
    setExpandedLecturers(prev => ({...prev, [lecturerId]: !prev[lecturerId]}));
  };

  // --- RENDER CONTENT ---
  const renderContent = () => {
    if (activeMenu === 'dashboard') {
      if (!dashboardData) {
        return (
          <div style={{ ...contentStyle, display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
            <div className="tw-animate-spin tw-rounded-full tw-h-12 tw-w-12 tw-border-t-2 tw-border-b-2 tw-border-teal-500"></div>
          </div>
        );
      }

      const { topCards, syllabusProgress, weeklyWorkHours, todaysTimetable, lowAttendanceAlerts } = dashboardData;

      return (
        <div style={contentStyle}>
          {announcements.length > 0 && (
            <div style={{ marginBottom: '25px' }}>
              {announcements.map(ann => (
                <div key={ann._id} style={{ background: '#fef2f2', borderLeft: '4px solid #ef4444', padding: '15px 20px', borderRadius: '6px', marginBottom: '10px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '5px' }}>
                    <i className="fas fa-bullhorn" style={{ color: '#ef4444', fontSize: '1.2rem' }}></i>
                    <h3 style={{ margin: 0, color: '#991b1b', fontSize: '1.1rem' }}>{ann.title}</h3>
                  </div>
                  <p style={{ margin: 0, color: '#7f1d1d', paddingLeft: '32px', whiteSpace: 'pre-wrap' }}>{ann.message}</p>
                </div>
              ))}
            </div>
          )}
          
          <h2 style={{ color: 'var(--text-primary)', marginBottom: '25px', fontWeight: 'bold' }}>Department Overview</h2>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px', marginBottom: '30px' }}>
            <div className="modern-stat-card" style={{...modernCardStyle, background: 'linear-gradient(135deg, #0ea5e9 0%, #0284c7 100%)'}}>
              <div style={modernCardInner}>
                <div>
                  <h3 style={modernCardNumber}>{topCards.activeLecturers}</h3>
                  <p style={modernCardText}>Active Lecturers</p>
                </div>
                <i className="fas fa-users" style={modernCardIcon}></i>
              </div>
            </div>
            <div className="modern-stat-card" style={{...modernCardStyle, background: 'linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)'}}>
              <div style={modernCardInner}>
                <div>
                  <h3 style={modernCardNumber}>{topCards.todaysLecturesCount}</h3>
                  <p style={modernCardText}>Today's Lectures</p>
                </div>
                <i className="fas fa-chalkboard-teacher" style={modernCardIcon}></i>
              </div>
            </div>
            <div className="modern-stat-card" style={{...modernCardStyle, background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)'}}>
              <div style={modernCardInner}>
                <div>
                  <h3 style={modernCardNumber}>{topCards.pendingLeaves}</h3>
                  <p style={modernCardText}>Pending Leaves</p>
                </div>
                <i className="fas fa-calendar-times" style={modernCardIcon}></i>
              </div>
            </div>
            <div className="modern-stat-card" style={{...modernCardStyle, background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)'}}>
              <div style={modernCardInner}>
                <div>
                  <h3 style={modernCardNumber}>{topCards.pendingLogs}</h3>
                  <p style={modernCardText}>Pending Daily Logs</p>
                </div>
                <i className="fas fa-clipboard-check" style={modernCardIcon}></i>
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '20px', marginBottom: '30px' }}>
            <div style={chartContainerStyle}>
              <h3 style={chartTitleStyle}>Syllabus Coverage Progress</h3>
              <div style={{ width: '100%', height: 300 }}>
                <ResponsiveContainer>
                  <BarChart data={syllabusProgress} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" />
                    <XAxis dataKey="subject" axisLine={false} tickLine={false} />
                    <YAxis axisLine={false} tickLine={false} domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                    <Tooltip cursor={{fill: 'transparent'}} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }} formatter={(value) => [`${value}%`, 'Coverage']} />
                    <Bar dataKey="percentage" fill="#10b981" radius={[6, 6, 0, 0]} barSize={40} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div style={chartContainerStyle}>
              <h3 style={chartTitleStyle}>Weekly Work Hours Overview</h3>
              <div style={{ width: '100%', height: 300 }}>
                <ResponsiveContainer>
                  <AreaChart data={weeklyWorkHours} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorHours" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" />
                    <XAxis dataKey="date" axisLine={false} tickLine={false} />
                    <YAxis axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }} />
                    <Area type="monotone" dataKey="hours" stroke="#0ea5e9" strokeWidth={3} fillOpacity={1} fill="url(#colorHours)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '20px' }}>
            {/* Today's Timetable Table */}
            <div style={{ background: 'var(--card-bg)', borderRadius: '12px', padding: '20px', boxShadow: 'var(--shadow-sm)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                <h3 style={{ margin: 0, color: 'var(--text-primary)' }}>Today's Timetable</h3>
                <span style={{ background: '#e0f2fe', color: '#0284c7', padding: '4px 10px', borderRadius: '12px', fontSize: '0.8rem', fontWeight: 'bold' }}>{todaysTimetable.length} Classes</span>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ background: 'var(--bg-secondary)', borderBottom: '2px solid var(--border-color)' }}>
                      <th style={{ padding: '12px', color: 'var(--text-secondary)' }}>Time</th>
                      <th style={{ padding: '12px', color: 'var(--text-secondary)' }}>Subject</th>
                      <th style={{ padding: '12px', color: 'var(--text-secondary)' }}>Lecturer</th>
                    </tr>
                  </thead>
                  <tbody>
                    {todaysTimetable.length > 0 ? todaysTimetable.map(t => (
                      <tr key={t.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td style={{ padding: '12px', fontWeight: 'bold', color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>{t.time}</td>
                        <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>{t.subject} <span style={{fontSize: '0.8rem', color: '#94a3b8'}}>({t.year})</span></td>
                        <td style={{ padding: '12px', color: 'var(--text-primary)' }}>{t.lecturer}</td>
                      </tr>
                    )) : (
                      <tr><td colSpan="3" style={{ padding: '20px', textAlign: 'center', color: 'var(--text-secondary)' }}>No classes scheduled for today.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Low Attendance Alerts */}
            <div style={{ background: 'var(--card-bg)', borderRadius: '12px', padding: '20px', boxShadow: 'var(--shadow-sm)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                <h3 style={{ margin: 0, color: 'var(--text-primary)' }}>Low Attendance Alerts</h3>
                <span style={{ background: '#fef2f2', color: '#ef4444', padding: '4px 10px', borderRadius: '12px', fontSize: '0.8rem', fontWeight: 'bold' }}>Below 80%</span>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ background: 'var(--bg-secondary)', borderBottom: '2px solid var(--border-color)' }}>
                      <th style={{ padding: '12px', color: 'var(--text-secondary)' }}>Subject</th>
                      <th style={{ padding: '12px', color: 'var(--text-secondary)' }}>Sessions</th>
                      <th style={{ padding: '12px', color: 'var(--text-secondary)', textAlign: 'right' }}>Avg. Attendance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lowAttendanceAlerts.length > 0 ? lowAttendanceAlerts.map((alert, idx) => (
                      <tr key={idx} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td style={{ padding: '12px', fontWeight: 'bold', color: 'var(--text-primary)' }}>{alert.subject}<br/><span style={{fontSize: '0.8rem', color: '#94a3b8', fontWeight: 'normal'}}>{alert.name}</span></td>
                        <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>{alert.sessions}</td>
                        <td style={{ padding: '12px', textAlign: 'right' }}>
                          <span style={{ background: alert.percentage < 60 ? '#fef2f2' : '#fffbeb', color: alert.percentage < 60 ? '#ef4444' : '#d97706', padding: '4px 8px', borderRadius: '4px', fontWeight: 'bold', border: `1px solid ${alert.percentage < 60 ? '#fca5a5' : '#fcd34d'}` }}>
                            {alert.percentage}%
                          </span>
                        </td>
                      </tr>
                    )) : (
                      <tr><td colSpan="3" style={{ padding: '20px', textAlign: 'center', color: '#10b981' }}><i className="fas fa-check-circle tw-mr-2"></i>All subjects have healthy attendance!</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      );
    } 

    else if (activeMenu === 'users') {
      const searchFilteredUsers = users.filter(user => user.name.toLowerCase().includes(searchTerm.toLowerCase()) || user.email.toLowerCase().includes(searchTerm.toLowerCase()));

      return (
        <div style={contentStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '15px' }}>
            <h2 style={{ color: '#0f766e', margin: 0 }}>Lecturer Management</h2>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ position: 'relative' }}><i className="fas fa-search" style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--text-secondary)' }}></i><input type="text" placeholder="Search lecturers..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} style={{ padding: '8px 10px 8px 35px', borderRadius: '5px', border: '1px solid var(--border-color)', outline: 'none', width: '200px' }}/></div>
              <button onClick={() => { setIsEditMode(false); setIsModalOpen(true); }} style={{ background: '#0f766e', color: 'white', border: 'none', padding: '9px 20px', borderRadius: '5px', fontWeight: 'bold', cursor: 'pointer' }}>+ Add Lecturer</button>
            </div>
          </div>
          
          <div style={{ background: 'var(--card-bg)', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead><tr style={{ borderBottom: '2px solid #e5e7eb', background: 'var(--bg-secondary)' }}><th style={{ padding: '12px 20px', color: 'var(--text-secondary)' }}>Name & Status</th><th style={{ padding: '12px', color: 'var(--text-secondary)' }}>Email</th><th style={{ padding: '12px', color: 'var(--text-secondary)' }}>Actions</th></tr></thead>
              <tbody>
                {searchFilteredUsers.map((u) => (
                  <tr key={u._id} style={{ borderBottom: '1px solid #f3f4f6', opacity: u.isActive === false ? 0.6 : 1 }}>
                    <td style={{ padding: '12px 20px' }}><div style={{ fontWeight: 'bold', color: 'var(--text-primary)' }}>{u.name}</div>{u.isActive === false && <span style={{fontSize: '0.75rem', background: '#fee2e2', color: '#dc2626', padding: '2px 6px', borderRadius: '4px', marginTop: '4px', display: 'inline-block'}}>Suspended</span>}</td>
                    <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>{u.email}</td>
                    <td style={{ padding: '12px' }}>
                      <button onClick={() => openEditModal(u)} style={{ marginRight: '15px', background: 'transparent', border: 'none', color: '#0284c7', cursor: 'pointer', fontWeight: 'bold' }}><i className="fas fa-edit"></i> Edit</button>
                      <button onClick={() => handleToggleStatusUser(u)} style={{ marginRight: '15px', background: 'transparent', border: 'none', color: u.isActive !== false ? '#ca8a04' : '#16a34a', cursor: 'pointer', fontWeight: 'bold' }}><i className={`fas ${u.isActive !== false ? 'fa-ban' : 'fa-check-circle'}`}></i> {u.isActive !== false ? 'Suspend' : 'Activate'}</button>
                      <button onClick={() => handleDeleteUser(u._id)} style={{ background: 'transparent', border: 'none', color: '#dc2626', cursor: 'pointer', fontWeight: 'bold' }}><i className="fas fa-trash"></i> Delete</button>
                    </td>
                  </tr>
                ))}
                {searchFilteredUsers.length === 0 && <tr><td colSpan="3" style={{ textAlign: 'center', padding: '20px', color: 'var(--text-secondary)' }}>No lecturers found.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      );
    }
    
    else if (activeMenu === 'applications') {
      const expandedApps = [];
      applications.forEach(app => {
        if (app.targetATI !== ati) return; // Only this ATI
        const fullName = `${app.firstName || ''} ${app.lastName || ''}`.toLowerCase();
        const matchesSearch = fullName.includes(appSearch.toLowerCase()) || (app.nic && app.nic.toLowerCase().includes(appSearch.toLowerCase()));
        
        if (matchesSearch) {
           app.departmentSubjects?.forEach(ds => {
              if (ds.department !== department) return; // Only this Dept
              const matchesStatus = appStatusFilter === 'all' || (ds.status && ds.status.toLowerCase() === appStatusFilter.toLowerCase());
              if (matchesStatus) {
                 expandedApps.push({ ...app, department: ds.department, deptStatus: ds.status || 'Pending', deptRejectionReason: ds.rejectionReason, interviewDate: ds.interviewDate, _dsId: `${app._id}-${ds.department}` });
              }
           });
        }
      });

      return (
        <div style={contentStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '15px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '15px', flexWrap: 'wrap' }}>
              <h2 style={{ margin: 0, color: '#0f766e' }}>Applications & Interview Shortlist</h2>
              <button onClick={generateInterviewPDF} style={{ background: '#dc2626', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                <i className="fas fa-file-pdf"></i> Download Shortlist
              </button>
            </div>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <div style={{ position: 'relative' }}><i className="fas fa-search" style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--text-secondary)' }}></i><input type="text" placeholder="Search Name/NIC..." value={appSearch} onChange={(e) => setAppSearch(e.target.value)} style={{ padding: '8px 10px 8px 35px', borderRadius: '5px', border: '1px solid var(--border-color)', outline: 'none' }} /></div>
              <select value={appStatusFilter} onChange={(e) => setAppStatusFilter(e.target.value)} style={{ padding: '8px', borderRadius: '5px', border: '1px solid var(--border-color)' }}><option value="all">All Status</option><option value="pending">Pending</option><option value="shortlisted">Interview Shortlist</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select>
            </div>
          </div>

          <div style={{ background: 'var(--card-bg)', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead><tr style={{ background: 'var(--bg-secondary)', borderBottom: '2px solid var(--border-color)' }}><th style={{ padding: '15px', color: 'var(--text-secondary)' }}>Applicant Name</th><th style={{ padding: '15px', color: 'var(--text-secondary)' }}>NIC</th><th style={{ padding: '15px', color: 'var(--text-secondary)' }}>Ref No.</th><th style={{ padding: '15px', color: 'var(--text-secondary)' }}>Status</th><th style={{ padding: '15px', color: 'var(--text-secondary)' }}>Schedule Interview</th><th style={{ padding: '15px', color: 'var(--text-secondary)' }}>Actions</th></tr></thead>
              <tbody>
                {expandedApps.map(row => (
                  <tr key={row._dsId} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '15px', fontWeight: 'bold', color: 'var(--text-primary)' }}>{row.firstName} {row.lastName}</td>
                    <td style={{ padding: '15px', color: 'var(--text-secondary)' }}>{row.nic || 'N/A'}</td>
                    <td style={{ padding: '15px', color: 'var(--text-primary)', fontWeight: '500' }}>{row.referenceNumber || row.applicationNumber || 'N/A'}</td>
                    <td style={{ padding: '15px' }}>
                      <span style={{ display: 'inline-block', whiteSpace: 'nowrap', padding: '5px 12px', borderRadius: '20px', fontSize: '0.85rem', fontWeight: 'bold', background: row.deptStatus === 'Approved' ? '#dcfce7' : row.deptStatus === 'Rejected' ? '#fee2e2' : row.deptStatus === 'Shortlisted' ? '#e0f2fe' : '#fef08a', color: row.deptStatus === 'Approved' ? '#16a34a' : row.deptStatus === 'Rejected' ? '#dc2626' : row.deptStatus === 'Shortlisted' ? '#0284c7' : '#ca8a04' }}>{row.deptStatus}</span>
                      {row.deptStatus === 'Rejected' && row.deptRejectionReason && (<div style={{fontSize: '0.8rem', color: '#dc2626', marginTop: '5px'}}>Reason: {row.deptRejectionReason}</div>)}
                    </td>
                    <td style={{ padding: '15px' }}>
                      <div style={{display: 'flex', gap: '5px', alignItems: 'center', flexWrap: 'wrap'}}>
                        <input type="datetime-local" 
                          value={interviewScheduleInput[row._dsId] !== undefined ? interviewScheduleInput[row._dsId] : (row.interviewDate ? new Date(new Date(row.interviewDate).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '')} 
                          onChange={(e) => setInterviewScheduleInput({...interviewScheduleInput, [row._dsId]: e.target.value})} 
                          style={{ padding: '8px', borderRadius: '4px', border: '1px solid var(--border-color)', width: '180px', fontSize: '0.9rem' }}
                        />
                        <button onClick={() => handleInterviewScheduleUpdate(row._id, row.department)} disabled={row.deptStatus !== 'Shortlisted'} style={{ background: row.deptStatus === 'Shortlisted' ? '#0f766e' : 'var(--bg-secondary)', color: row.deptStatus === 'Shortlisted' ? 'white' : '#94a3b8', border: 'none', padding: '9px 12px', borderRadius: '4px', cursor: row.deptStatus === 'Shortlisted' ? 'pointer' : 'not-allowed', fontSize: '0.9rem', fontWeight: 'bold' }} title="Save Schedule"><i className="fas fa-save"></i></button>
                      </div>
                    </td>
                    <td style={{ padding: '15px', display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                      { (() => {
                        const actionDisabled = row.deptStatus === 'Interview Passed' || row.deptStatus === 'Passed';
                        return (
                          <>
                            <button onClick={() => handleAppStatusUpdate(row._id, 'Shortlisted', row.department)} disabled={row.deptStatus === 'Rejected' || actionDisabled} style={{ background: (row.deptStatus === 'Rejected' || actionDisabled) ? 'var(--bg-secondary)' : '#e0f2fe', color: (row.deptStatus === 'Rejected' || actionDisabled) ? '#94a3b8' : '#0284c7', cursor: (row.deptStatus === 'Rejected' || actionDisabled) ? 'not-allowed' : 'pointer', border: (row.deptStatus === 'Rejected' || actionDisabled) ? '1px solid #cbd5e1' : '1px solid #0284c7', padding: '6px 12px', borderRadius: '4px', fontWeight: 'bold' }} title="Shortlist">Shortlist</button>
                            <button onClick={() => handleAppStatusUpdate(row._id, 'Approved', row.department)} disabled={actionDisabled} style={{ background: 'transparent', color: actionDisabled ? '#94a3b8' : '#16a34a', border: actionDisabled ? '1px solid #cbd5e1' : '1px solid #16a34a', padding: '6px 12px', borderRadius: '4px', cursor: actionDisabled ? 'not-allowed' : 'pointer', fontWeight: 'bold' }} title="Approve">Approve</button>
                            <button onClick={() => { setAppToReject({ id: row._id, department: row.department }); setIsRejectModalOpen(true); }} disabled={actionDisabled} style={{ background: 'transparent', color: actionDisabled ? '#94a3b8' : '#dc2626', border: actionDisabled ? '1px solid #cbd5e1' : '1px solid #dc2626', padding: '6px 12px', borderRadius: '4px', cursor: actionDisabled ? 'not-allowed' : 'pointer', fontWeight: 'bold' }} title="Reject">Reject</button>
                          </>
                        );
                      })() }
                      <button onClick={() => openViewModal(row)} style={{ background: 'var(--bg-secondary)', color: 'var(--text-secondary)', border: '1px solid var(--border-color)', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>View Details</button>
                    </td>
                  </tr>
                ))}
                {expandedApps.length === 0 && <tr><td colSpan="5" style={{ textAlign: 'center', padding: '30px', color: 'var(--text-secondary)' }}>No applications found.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      );
    }
    
    else if (activeMenu === 'interviews') {
      const expandedApps = [];
      applications.forEach(app => {
        if (app.targetATI !== ati) return;
        const fullName = `${app.firstName || ''} ${app.lastName || ''}`.toLowerCase();
        const matchesSearch = fullName.includes(interviewSearch.toLowerCase()) || (app.nic && app.nic.toLowerCase().includes(interviewSearch.toLowerCase()));
        
        if (matchesSearch) {
           app.departmentSubjects?.forEach(ds => {
              if (ds.department !== department) return;
              const isEligible = ds.status !== 'Rejected' && (ds.status === 'Shortlisted' || ds.status === 'Interview Passed' || ds.status === 'Interview Failed' || ds.interviewStatus === 'Passed' || ds.interviewStatus === 'Failed');
              if (isEligible) {
                 expandedApps.push({ ...app, department: ds.department, deptStatus: ds.status || 'Pending', interviewMarks: ds.interviewMarks || 0, interviewStatus: ds.interviewStatus || 'Pending', interviewFailReason: ds.interviewFailReason, interviewDate: ds.interviewDate, _dsId: `${app._id}-${ds.department}` });
              }
           });
        }
      });

      return (
        <div style={contentStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '15px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '15px', flexWrap: 'wrap' }}>
              <h2 style={{ margin: 0, color: '#0f766e' }}>Interview Management</h2>
              <button onClick={generateInterviewPassFailPDF} style={{ background: '#0284c7', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                <i className="fas fa-file-pdf"></i> Download Results
              </button>
            </div>
            <div style={{ position: 'relative' }}><i className="fas fa-search" style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--text-secondary)' }}></i><input type="text" placeholder="Search Name/NIC..." value={interviewSearch} onChange={(e) => setInterviewSearch(e.target.value)} style={{ padding: '8px 10px 8px 35px', borderRadius: '5px', border: '1px solid var(--border-color)', outline: 'none' }} /></div>
          </div>

          <div style={{ background: 'var(--card-bg)', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead><tr style={{ background: 'var(--bg-secondary)', borderBottom: '2px solid var(--border-color)' }}><th style={{ padding: '15px', color: 'var(--text-secondary)' }}>Candidate Name</th><th style={{ padding: '15px', color: 'var(--text-secondary)' }}>NIC</th><th style={{ padding: '15px', color: 'var(--text-secondary)' }}>Ref No.</th><th style={{ padding: '15px', width: '100px', color: 'var(--text-secondary)' }}>Marks</th><th style={{ padding: '15px', color: 'var(--text-secondary)' }}>Schedule</th><th style={{ padding: '15px', color: 'var(--text-secondary)' }}>Status</th><th style={{ padding: '15px', textAlign: 'right', color: 'var(--text-secondary)' }}>Actions</th></tr></thead>
              <tbody>
                {expandedApps.map(row => (
                  <tr key={row._dsId} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '15px', fontWeight: 'bold', color: 'var(--text-primary)' }}>{row.firstName} {row.lastName}</td>
                    <td style={{ padding: '15px', color: 'var(--text-secondary)' }}>{row.nic}</td>
                    <td style={{ padding: '15px', color: 'var(--text-primary)', fontWeight: '500' }}>{row.referenceNumber || row.applicationNumber || 'N/A'}</td>
                    <td style={{ padding: '15px' }}>
                      <input type="number" min="0" max="100" style={{ width: '80px', padding: '8px', borderRadius: '4px', border: '1px solid var(--border-color)', fontSize: '0.9rem' }} 
                        value={interviewMarksInput[row._dsId] !== undefined ? interviewMarksInput[row._dsId] : row.interviewMarks}
                        onChange={(e) => setInterviewMarksInput({...interviewMarksInput, [row._dsId]: e.target.value})}
                      />
                    </td>
                    <td style={{ padding: '15px', fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 'bold' }}>
                      {row.interviewDate ? new Date(row.interviewDate).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Not Scheduled'}
                    </td>
                    <td style={{ padding: '15px' }}>
                      <span style={{ display: 'inline-block', whiteSpace: 'nowrap', padding: '5px 10px', borderRadius: '6px', fontSize: '0.85rem', fontWeight: 'bold', background: (row.interviewStatus === 'Passed') ? '#dcfce7' : (row.interviewStatus === 'Failed') ? '#fee2e2' : '#fef08a', color: (row.interviewStatus === 'Passed') ? '#16a34a' : (row.interviewStatus === 'Failed') ? '#dc2626' : '#ca8a04' }}>
                        {row.interviewStatus || 'Pending'}
                      </span>
                    </td>
                    <td style={{ padding: '15px', textAlign: 'right', display: 'flex', gap: '8px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                      {(row.interviewStatus !== 'Passed' && row.interviewStatus !== 'Failed') && (
                        <button onClick={() => {
                            Swal.fire({ title: 'Pass Candidate?', text: 'They will receive an email of selection.', icon: 'question', showCancelButton: true, confirmButtonText: 'Yes, Pass', confirmButtonColor: '#16a34a' }).then((res) => {
                              if(res.isConfirmed) handleInterviewStatusUpdate(row._id, 'Passed', row.department);
                            })
                        }} style={{ background: '#dcfce7', color: '#16a34a', border: '1px solid #16a34a', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>Pass</button>
                      )}
                      <button onClick={() => handleInterviewFailClick(row._id, row.department)} style={{ background: '#fee2e2', color: '#dc2626', border: '1px solid #dc2626', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>Fail</button>
                      <button onClick={() => openViewModal(row)} style={{ background: 'var(--bg-secondary)', color: 'var(--text-secondary)', border: '1px solid var(--border-color)', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>View</button>
                    </td>
                  </tr>
                ))}
                {expandedApps.length === 0 && <tr><td colSpan="6" style={{ textAlign: 'center', padding: '30px', color: 'var(--text-secondary)' }}>No interview candidates found.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    else if (activeMenu === 'examApprovals') {
      return (
        <div style={contentStyle}>
          <ExamApprovals 
            department={department} 
            semester={currentActiveSemester} 
            uniqueSubjects={[...new Set(Object.values(allSubjectsData).filter(s => s.semester === currentActiveSemester).map(s => s.subjectCode))].map(code => ({ subject: code }))} 
            allSubjectsMap={allSubjectsMap} 
          />
        </div>
      );
    }

    else if (activeMenu === 'dailyAttendanceLog') {
      return (
        <div style={contentStyle}>
          <DailyAttendanceLog 
            department={department} 
            semester={currentActiveSemester} 
            uniqueSubjects={[...new Set(Object.values(allSubjectsData).filter(s => s.semester === currentActiveSemester).map(s => s.subjectCode))].map(code => ({ subject: code }))} 
            allSubjectsMap={allSubjectsMap} 
          />
        </div>
      );
    }

    else if (activeMenu === 'attendance') {
      const filteredAttendances = attendances.filter(att => 
        (attendanceLecturerFilter === 'All' || att.lecturerName === attendanceLecturerFilter) &&
        (attendanceSubjectFilter === 'All' || att.subject === attendanceSubjectFilter)
      );
      
      const groupedAttendances = filteredAttendances.reduce((acc, att) => {
        if (!acc[att.lecturerName]) acc[att.lecturerName] = {};
        if (!acc[att.lecturerName][att.subject]) acc[att.lecturerName][att.subject] = [];
        acc[att.lecturerName][att.subject].push(att);
        return acc;
      }, {});

      const toggleAttendanceLecturer = (lec) => {
        setCollapsedAttendanceLecturers(prev => ({ ...prev, [lec]: !prev[lec] }));
      };

      const toggleAttendanceSubject = (lecName, subjCode) => {
        const key = `${lecName}-${subjCode}`;
        setCollapsedAttendanceSubjects(prev => ({ ...prev, [key]: !prev[key] }));
      };

      const uniqueLecturers = [...new Set(attendances.map(a => a.lecturerName))];
      const uniqueSubjects = [...new Set(attendances.map(a => a.subject))];

      const calculateProgress = (lecName, subjCode) => {
        const records = groupedAttendances[lecName][subjCode] || [];
        let completed = 0;
        records.forEach(att => {
          if (att.hodStatus === 'Approved') {
            completed += att.hoursWorked;
          }
        });
        return completed;
      };

      return (
        <div style={contentStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '15px' }}>
            <h2 style={{ margin: 0, color: '#0f766e' }}>Review Attendance</h2>
            
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <strong style={{ color: 'var(--text-secondary)' }}>Filter Lecturer:</strong>
              <select 
                value={attendanceLecturerFilter} 
                onChange={(e) => setAttendanceLecturerFilter(e.target.value)}
                style={{ padding: '8px', borderRadius: '5px', border: '1px solid var(--border-color)', outline: 'none' }}
              >
                <option value="All">All Lecturers</option>
                {uniqueLecturers.map(lec => <option key={lec} value={lec}>{lec}</option>)}
              </select>
            </div>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <strong style={{ color: 'var(--text-secondary)' }}>Filter Subject:</strong>
              <select 
                value={attendanceSubjectFilter} 
                onChange={(e) => setAttendanceSubjectFilter(e.target.value)}
                style={{ padding: '8px', borderRadius: '5px', border: '1px solid var(--border-color)', outline: 'none' }}
              >
                <option value="All">All Subjects</option>
                {uniqueSubjects.map(sub => <option key={sub} value={sub}>{sub}</option>)}
              </select>
            </div>
          </div>
          
          {Object.keys(groupedAttendances).length === 0 ? (
            <div style={{ background: 'var(--card-bg)', padding: '30px', textAlign: 'center', borderRadius: '8px' }}>
              <p style={{ color: 'var(--text-secondary)', fontSize: '18px' }}>No attendance records found.</p>
            </div>
          ) : (
            <div>
              {Object.keys(groupedAttendances).map(lecName => (
                <div key={lecName} style={{ marginBottom: '15px', background: 'var(--card-bg)', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                  <div onClick={() => toggleAttendanceLecturer(lecName)} style={{ background: '#001f4d', color: 'white', padding: '15px 20px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ margin: 0, fontSize: '1.1rem' }}><i className="fas fa-user-tie" style={{marginRight: '10px', color: '#d4af37'}}></i> {lecName}</h3>
                    <i className={`fas fa-chevron-${!collapsedAttendanceLecturers[lecName] ? 'up' : 'down'}`}></i>
                  </div>
                  
                  {!collapsedAttendanceLecturers[lecName] && (
                    <div style={{ padding: '15px', overflowX: 'auto', background: 'var(--bg-secondary)' }}>
                      {Object.keys(groupedAttendances[lecName]).map(subjCode => {
                        const subjectKey = `${lecName}-${subjCode}`;
                        return (
                          <div key={subjCode} style={{ marginBottom: '15px', background: 'var(--card-bg)', borderRadius: '6px', border: '1px solid var(--border-color)', overflow: 'hidden' }}>
                            <div 
                              onClick={() => toggleAttendanceSubject(lecName, subjCode)} 
                              style={{ padding: '10px 15px', background: '#f8fafc', borderBottom: '1px solid var(--border-color)', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                            >
                              <h4 style={{ margin: 0, color: '#0369a1' }}>
                                {subjCode} - {allSubjectsMap[subjCode] || allSubjectsMap[subjCode.replace(/\s+/g, '').toLowerCase()] || ''}
                              </h4>
                              <i className={`fas fa-chevron-${!collapsedAttendanceSubjects[subjectKey] ? 'up' : 'down'}`} style={{ color: '#0369a1' }}></i>
                            </div>
                            
                            {!collapsedAttendanceSubjects[subjectKey] && (
                              <>
                                <div style={{ padding: '15px' }}>
                                  <SubjectProgressBar 
                                    subjectName={`${subjCode} - ${allSubjectsMap[subjCode] || allSubjectsMap[subjCode.replace(/\s+/g, '').toLowerCase()] || ''}`}
                                    completedHours={calculateProgress(lecName, subjCode)}
                                    totalHours={allSubjectsData[subjCode]?.totalSemesterHours || allSubjectsData[subjCode.replace(/\s+/g, '').toLowerCase()]?.totalSemesterHours || 0}
                                  />
                                </div>
                                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                <thead>
                                  <tr style={{ backgroundColor: 'white', borderBottom: '2px solid var(--border-color)' }}>
                                    <th style={thStyle}>Date & Time</th>
                                    <th style={thStyle}>Work Done</th>
                                    <th style={thStyle}>Hours</th>
                                    <th style={thStyle}>Status</th>
                                    <th style={thStyle}>Actions</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {groupedAttendances[lecName][subjCode].map((att) => (
                                    <tr key={att._id} style={{ borderBottom: '1px solid var(--border-color)', borderLeft: att.isAdditionalClass ? '4px solid #f97316' : 'none', backgroundColor: att.isAdditionalClass ? '#fffbeb' : 'transparent' }}>
                                      <td style={tdStyle}>
                                        {new Date(att.date).toLocaleDateString()}<br/>{att.timeRange}
                                        {att.isAdditionalClass && (
                                          <div style={{ marginTop: '5px' }}>
                                            <span style={{ background: '#f97316', color: 'white', padding: '2px 6px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 'bold' }}>
                                              Additional Class: Covers {att.coverUpWeek}
                                            </span>
                                          </div>
                                        )}
                                      </td>
                                      <td style={tdStyle}>{att.workDone}</td>
                                      <td style={tdStyle}><strong>{att.hoursWorked} hrs</strong></td>
                                      <td style={tdStyle}>
                                        <span style={statusBadgeStyle(att.hodStatus)}>{att.hodStatus}</span>
                                      </td>
                                      <td style={{ ...tdStyle, display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                        {isPaymentPaid(att) ? (
                                          <span style={{ padding: '6px 12px', background: '#dcfce7', color: '#16a34a', borderRadius: '4px', fontWeight: 'bold', fontSize: '0.8rem' }}>
                                            <i className="fas fa-check-circle" style={{marginRight: '5px'}}></i>Payment Completed
                                          </span>
                                        ) : (att.hodStatus === 'Pending' || att.hodStatus === 'Pending Special Approval') ? (
                                          <>
                                            <button onClick={() => handleAttendanceStatusUpdate(att._id, 'Approved')} style={{...shortlistBtnStyle, background: '#dcfce7', color: '#16a34a', borderColor: '#bbf7d0'}}>
                                              {att.isAdditionalClass ? 'Approve Special Request' : 'Approve'}
                                            </button>
                                            <button onClick={() => { 
                                              setAttToModify(att); 
                                              setModifyHours(att.hoursWorked); 
                                              setIsModifyModalOpen(true); 
                                            }} style={{...shortlistBtnStyle, background: '#e0f2fe', color: '#0284c7', borderColor: '#bae6fd'}}>Modify</button>
                                            <button onClick={() => { setAttToReject(att); setIsAttendanceRejectModalOpen(true); }} style={rejectBtnStyle}>Reject</button>
                                          </>
                                        ) : null}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                              </>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }
    
    else if (activeMenu === 'timetables') {
      const filteredTimetables = timetables.filter(t => {
        const matchLecturer = timetableLecturerFilter === 'all' || (t.lecturerId && t.lecturerId._id === timetableLecturerFilter);
        const matchYear = timetableYearFilter === 'all' || t.year === timetableYearFilter;
        return matchLecturer && matchYear;
      });

      // Sort by day of week
      const daysOrder = { 'Monday': 1, 'Tuesday': 2, 'Wednesday': 3, 'Thursday': 4, 'Friday': 5, 'Saturday': 6, 'Sunday': 7 };
      filteredTimetables.sort((a, b) => daysOrder[a.day] - daysOrder[b.day]);

      const groupedTimetables = {};
      filteredTimetables.forEach(t => {
        if (!t.lecturerId) return;
        if (!groupedTimetables[t.lecturerId._id]) {
          groupedTimetables[t.lecturerId._id] = { lecturer: t.lecturerId, entries: [] };
        }
        groupedTimetables[t.lecturerId._id].entries.push(t);
      });

      return (
        <div style={contentStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '15px' }}>
            <h2 style={{ margin: 0, color: '#0f766e' }}>Timetable Management</h2>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <select value={timetableLecturerFilter} onChange={(e) => setTimetableLecturerFilter(e.target.value)} style={{ padding: '8px', borderRadius: '5px', border: '1px solid var(--border-color)', outline: 'none' }}>
                <option value="all">All Lecturers</option>
                {users.map(u => <option key={u._id} value={u._id}>{u.name}</option>)}
              </select>
              <select value={timetableYearFilter} onChange={(e) => setTimetableYearFilter(e.target.value)} style={{ padding: '8px', borderRadius: '5px', border: '1px solid var(--border-color)', outline: 'none' }}>
                <option value="all">All Years</option>
                <option value="1st Year">1st Year</option>
                <option value="2nd Year">2nd Year</option>
                <option value="3rd Year">3rd Year</option>
                <option value="4th Year">4th Year</option>
              </select>
              <button onClick={() => setIsTimetableModalOpen(true)} style={{ background: '#0f766e', color: 'white', border: 'none', padding: '9px 20px', borderRadius: '5px', fontWeight: 'bold', cursor: 'pointer' }}>+ Assign Subject</button>
            </div>
          </div>

          {Object.keys(groupedTimetables).length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', background: 'var(--card-bg)', borderRadius: '8px', color: 'var(--text-secondary)' }}>No timetables found for the selected filters.</div>
          ) : (
            Object.values(groupedTimetables).map(group => {
              const isExpanded = expandedLecturers[group.lecturer._id];
              return (
                <div key={group.lecturer._id} style={{ marginBottom: '15px', background: 'var(--card-bg)', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)', overflow: 'hidden' }}>
                  <div style={{ padding: '15px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', background: isExpanded ? 'var(--bg-primary)' : 'var(--card-bg)', borderBottom: isExpanded ? '1px solid var(--border-color)' : 'none' }} onClick={() => toggleLecturerAccordion(group.lecturer._id)}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <i className={`fas fa-chevron-${isExpanded ? 'down' : 'right'}`} style={{ color: '#94a3b8', width: '15px', textAlign: 'center' }}></i>
                      <h3 style={{ margin: 0, color: 'var(--text-primary)' }}>{group.lecturer.name}</h3>
                    </div>
                    <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
                      <span style={{ background: '#e0f2fe', color: '#0369a1', padding: '4px 10px', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 'bold' }}>{group.entries.length} Classes</span>
                      <button onClick={(e) => { e.stopPropagation(); generateTimetablePDF(group.lecturer._id, group.lecturer.name); }} style={{ background: '#dc2626', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <i className="fas fa-file-pdf"></i> PDF
                      </button>
                    </div>
                  </div>
                  
                  {isExpanded && (
                    <div className="timetable-wrapper" style={{ padding: '20px', overflowX: 'auto' }}>
                      <table className="timetable-table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'center', minWidth: '850px', fontSize: '0.9rem' }}>
                        <thead>
                          <tr>
                            <th style={{ border: '1px solid var(--border-color)', padding: '10px 5px', background: 'var(--bg-secondary)', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Time</th>
                            {DAYS.map(day => <th key={day} style={{ border: '1px solid var(--border-color)', padding: '10px 5px', background: 'var(--bg-secondary)', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{day}</th>)}
                          </tr>
                        </thead>
                        <tbody>
                          {TIME_SLOTS.map((time, idx) => (
                            <React.Fragment key={time}>
                              {idx === 4 && (
                                <tr>
                                  <td style={{ border: '1px solid var(--border-color)', padding: '10px', background: 'var(--bg-primary)', fontWeight: 'bold', color: 'var(--text-secondary)' }}>12:30 - 13:00</td>
                                  <td colSpan={DAYS.length} style={{ border: '1px solid var(--border-color)', padding: '10px', background: 'var(--bg-primary)', fontWeight: 'bold', color: 'var(--text-secondary)', letterSpacing: '4px' }}>INTERVAL</td>
                                </tr>
                              )}
                              <tr>
                                <td style={{ border: '1px solid var(--border-color)', padding: '10px 5px', fontWeight: 'bold', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>{time}</td>
                                {DAYS.map(day => {
                                  const entries = group.entries.filter(t => t.day === day && `${t.startTime} - ${t.endTime}` === time);
                                  
                                  const isClash = (entry, allSlots) => {
                                    return allSlots.some(slot => 
                                      slot._id !== entry._id && 
                                      slot.day === entry.day && 
                                      (entry.startTime < slot.endTime) && 
                                      (entry.endTime > slot.startTime)
                                    );
                                  };

                                  return (
                                    <td key={`${day}|${time}`} style={{ border: '1px solid var(--border-color)', padding: '5px', verticalAlign: 'top' }}>
                                      {entries.length > 0 ? entries.map(entry => {
                                        const clash = isClash(entry, group.entries);
                                        return (
                                        <div key={entry._id} className={clash ? "tw-border-2 tw-border-red-500 tw-bg-red-50" : ""} style={{ background: clash ? '#fef2f2' : '#e0f2fe', padding: '8px', borderRadius: '6px', border: clash ? '2px solid #ef4444' : '1px solid #bae6fd', position: 'relative', marginBottom: '5px' }}>
                                          <div style={{ fontWeight: 'bold', color: clash ? '#991b1b' : '#0369a1', marginBottom: '4px' }}>{allSubjectsMap[entry.subject] || allSubjectsMap[entry.subject.replace(/\s+/g, '').toLowerCase()] || entry.subject}</div>
                                          <div style={{ fontSize: '0.8rem', color: clash ? '#dc2626' : '#0ea5e9' }}>{entry.year}</div>
                                          {clash && <div className="tw-absolute tw-top-1 tw-right-1 tw-bg-red-500 tw-text-white tw-text-[10px] tw-font-bold tw-px-1 tw-py-0.5 tw-rounded tw-z-10">CLASH!</div>}
                                          <button onClick={() => handleTimetableDelete(entry._id)} style={{ position: 'absolute', top: '-5px', right: '-5px', background: '#ef4444', color: 'white', border: 'none', borderRadius: '50%', width: '20px', height: '20px', fontSize: '10px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 1px 2px rgba(0,0,0,0.2)', zIndex: 20 }} title="Delete"><i className="fas fa-times"></i></button>
                                        </div>
                                        );
                                      }) : (
                                        <div style={{ color: '#cbd5e1', fontSize: '0.85rem' }}>-</div>
                                      )}
                                    </td>
                                  );
                                })}
                              </tr>
                            </React.Fragment>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      );
    } else if (activeMenu === 'viewMarks') {
      const uniqueMarksYears = [...new Set(classMarks.map(m => m.year))].filter(Boolean);
      const uniqueMarksLecturers = [...new Set(classMarks.map(m => m.lecturerName))].filter(Boolean);
      const uniqueMarksSubjects = [...new Set(classMarks.map(m => m.subject))].filter(Boolean);

      const filteredClassMarks = classMarks.filter(mark => {
        const matchesSearch = mark.lecturerName?.toLowerCase().includes(marksSearch.toLowerCase()) || 
                              mark.subject?.toLowerCase().includes(marksSearch.toLowerCase());
        const matchesYear = marksYearFilter === 'all' || mark.year === marksYearFilter;
        const matchesLecturer = marksLecturerFilter === 'all' || mark.lecturerName === marksLecturerFilter;
        const matchesSubject = marksSubjectFilter === 'all' || mark.subject === marksSubjectFilter;
        return matchesSearch && matchesYear && matchesLecturer && matchesSubject;
      });

      return (
        <div style={contentStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2 style={{ color: '#0f766e', margin: 0 }}>Student Marks</h2>
          </div>

          <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' }}>
            <input 
              type="text" 
              placeholder="Search by Lecturer or Subject..." 
              value={marksSearch}
              onChange={(e) => setMarksSearch(e.target.value)}
              style={{ flex: '1 1 200px', padding: '10px', borderRadius: '5px', border: '1px solid var(--border-color)', outline: 'none' }}
            />
            <select value={marksYearFilter} onChange={(e) => setMarksYearFilter(e.target.value)} style={{ padding: '10px', borderRadius: '5px', border: '1px solid var(--border-color)', outline: 'none' }}>
              <option value="all">All Years</option>
              {uniqueMarksYears.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
            <select value={marksLecturerFilter} onChange={(e) => setMarksLecturerFilter(e.target.value)} style={{ padding: '10px', borderRadius: '5px', border: '1px solid var(--border-color)', outline: 'none' }}>
              <option value="all">All Lecturers</option>
              {uniqueMarksLecturers.map(l => <option key={l} value={l}>{l}</option>)}
            </select>
            <select value={marksSubjectFilter} onChange={(e) => setMarksSubjectFilter(e.target.value)} style={{ padding: '10px', borderRadius: '5px', border: '1px solid var(--border-color)', outline: 'none' }}>
              <option value="all">All Subjects</option>
              {uniqueMarksSubjects.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          <div style={{ background: 'var(--card-bg)', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ background: 'var(--bg-secondary)', borderBottom: '2px solid var(--border-color)' }}>
                  <th style={{ padding: '15px', color: 'var(--text-secondary)' }}>Lecturer Name</th>
                  <th style={{ padding: '15px', color: 'var(--text-secondary)' }}>Subject</th>
                  <th style={{ padding: '15px', color: 'var(--text-secondary)' }}>Year</th>
                  <th style={{ padding: '15px', color: 'var(--text-secondary)' }}>Total Students</th>
                  <th style={{ padding: '15px', color: 'var(--text-secondary)', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredClassMarks.map((mark) => (
                  <tr key={mark._id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '15px', fontWeight: 'bold', color: 'var(--text-primary)' }}>{mark.lecturerName}</td>
                    <td style={{ padding: '15px', color: 'var(--text-secondary)' }}>
                      {mark.subject}
                      {(allSubjectsMap[mark.subject] || allSubjectsMap[mark.subject.replace(/\s+/g, '').toLowerCase()]) && <span style={{display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)'}}>{allSubjectsMap[mark.subject] || allSubjectsMap[mark.subject.replace(/\s+/g, '').toLowerCase()]}</span>}
                    </td>
                    <td style={{ padding: '15px', color: 'var(--text-secondary)' }}>{mark.year}</td>
                    <td style={{ padding: '15px', color: 'var(--text-secondary)' }}>
                      <span style={{ background: '#e0f2fe', color: '#0284c7', padding: '4px 10px', borderRadius: '12px', fontSize: '0.85rem', fontWeight: 'bold' }}>
                        {mark.students ? mark.students.length : 0}
                      </span>
                    </td>
                    <td style={{ padding: '15px', textAlign: 'right' }}>
                      <button onClick={() => { setSelectedClassMark(mark); setIsMarksModalOpen(true); }} style={{ background: 'var(--bg-primary)', color: 'var(--text-secondary)', border: '1px solid var(--border-color)', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>View Details</button>
                    </td>
                  </tr>
                ))}
                {filteredClassMarks.length === 0 && (
                  <tr><td colSpan="5" style={{ textAlign: 'center', padding: '30px', color: 'var(--text-secondary)' }}>No student marks found for the selected criteria.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      );
    } else if (activeMenu === 'subjects') {
      return <SubjectManagement department={department} ati={ati} />;
    } else if (activeMenu === 'salaryRates') {
      return <LecturerRates department={department} ati={ati} />;
    } else if (activeMenu === 'leaveApprovals') {
      return (
        <div style={contentStyle}>
          <h2 style={{ color: '#0f766e', marginBottom: '20px' }}>Leave & Reschedule Approvals</h2>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '20px' }}>
            {leaveRequests.length === 0 ? (
              <div style={{ background: 'var(--card-bg)', padding: '40px', textAlign: 'center', borderRadius: '12px', boxShadow: 'var(--shadow-sm)', color: 'var(--text-secondary)' }}>
                <i className="fas fa-check-circle" style={{ fontSize: '3rem', color: '#10b981', marginBottom: '15px' }}></i>
                <p>All caught up! No pending leave requests.</p>
              </div>
            ) : (
              leaveRequests.map(req => (
                <div key={req._id} style={{ background: 'var(--card-bg)', padding: '20px', borderRadius: '12px', boxShadow: 'var(--shadow-sm)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h3 style={{ margin: '0 0 5px 0', color: 'var(--text-primary)' }}>{req.lecturerName}</h3>
                    <p style={{ margin: '0 0 5px 0', color: 'var(--text-secondary)', fontSize: '0.9rem' }}><strong>Date:</strong> {req.date} | <strong>Subject:</strong> {req.subject}</p>
                    <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}><strong>Reason:</strong> {req.reason}</p>
                  </div>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button onClick={() => handleLeaveAction(req._id, 'Approved')} style={{ background: '#10b981', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>
                      <i className="fas fa-check"></i> Approve
                    </button>
                    <button onClick={() => handleLeaveAction(req._id, 'Rejected')} style={{ background: '#ef4444', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>
                      <i className="fas fa-times"></i> Reject
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      );
    } else if (activeMenu === 'deptAnnouncements') {
      return (
        <div style={contentStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '25px' }}>
            <h2 style={{ color: '#0f766e', margin: 0 }}>Department Announcements</h2>
            <button onClick={() => setIsAnnouncementModalOpen(true)} style={{ background: '#0f766e', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>
              <i className="fas fa-bullhorn"></i> Post New Announcement
            </button>
          </div>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '20px' }}>
            {hodAnnouncements.length === 0 ? (
              <div style={{ background: 'var(--card-bg)', padding: '40px', textAlign: 'center', borderRadius: '12px', boxShadow: 'var(--shadow-sm)', color: 'var(--text-secondary)' }}>
                <i className="fas fa-comment-slash" style={{ fontSize: '3rem', color: '#cbd5e1', marginBottom: '15px' }}></i>
                <p>You haven't posted any announcements for your department yet.</p>
              </div>
            ) : (
              hodAnnouncements.map(ann => (
                <div key={ann._id} style={{ background: 'var(--card-bg)', padding: '20px', borderRadius: '12px', boxShadow: 'var(--shadow-sm)', borderLeft: '4px solid #0f766e' }}>
                  <h3 style={{ margin: '0 0 10px 0', color: 'var(--text-primary)' }}>{ann.title}</h3>
                  <p style={{ margin: '0 0 10px 0', color: 'var(--text-secondary)', fontSize: '0.95rem' }}>{ann.message}</p>
                  <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                    <strong>Posted:</strong> {new Date(ann.createdAt).toLocaleDateString()}
                    {ann.expiresAt && <span style={{ marginLeft: '15px' }}><strong>Expires:</strong> {new Date(ann.expiresAt).toLocaleDateString()}</span>}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Post Announcement Modal */}
          {isAnnouncementModalOpen && (
            <div style={modalOverlayStyle}>
              <div style={{...modalContentStyle, maxWidth: '500px', width: '90%'}}>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid var(--bg-secondary)', paddingBottom: '15px', marginBottom: '20px' }}>
                  <h2 style={{ margin: 0, color: '#0f766e' }}>Post Announcement</h2>
                  <button onClick={() => setIsAnnouncementModalOpen(false)} style={closeBtnStyle}>&times;</button>
                </div>
                
                <form onSubmit={handlePostAnnouncement}>
                  <div style={{ marginBottom: '15px' }}>
                    <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', color: 'var(--text-secondary)' }}>Title</label>
                    <input type="text" value={announcementForm.title} onChange={(e) => setAnnouncementForm({...announcementForm, title: e.target.value})} style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid var(--border-color)', outline: 'none' }} required />
                  </div>
                  <div style={{ marginBottom: '15px' }}>
                    <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', color: 'var(--text-secondary)' }}>Message</label>
                    <textarea value={announcementForm.message} onChange={(e) => setAnnouncementForm({...announcementForm, message: e.target.value})} style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid var(--border-color)', outline: 'none', height: '100px', resize: 'vertical' }} required></textarea>
                  </div>
                  <div style={{ marginBottom: '20px' }}>
                    <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', color: 'var(--text-secondary)' }}>Expires At (Optional)</label>
                    <input type="date" value={announcementForm.expiresAt} onChange={(e) => setAnnouncementForm({...announcementForm, expiresAt: e.target.value})} style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid var(--border-color)', outline: 'none' }} />
                  </div>
                  
                  <div style={{ background: '#f0fdf4', color: '#166534', padding: '10px', borderRadius: '5px', fontSize: '0.85rem', marginBottom: '20px' }}>
                    <i className="fas fa-info-circle"></i> This announcement will be visible ONLY to lecturers in the <strong>{department}</strong> department.
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                    <button type="button" onClick={() => setIsAnnouncementModalOpen(false)} style={cancelBtnStyle}>Cancel</button>
                    <button type="submit" style={{ background: '#0f766e', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '5px', fontWeight: 'bold', cursor: 'pointer' }}>Post Announcement</button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      );
    }
  };

  return (
    <div className="admin-layout">
      {/* ---------------- SIDEBAR (Teal Theme) ---------------- */}
      <aside className="admin-sidebar" style={{ backgroundColor: '#0f766e' }}>
        <div className="sidebar-header" style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
          <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 'bold' }}>SLIATE HOD</h2>
        </div>
        
        <ul className="sidebar-menu">
          <li className={activeMenu === 'dashboard' ? 'active' : ''} onClick={() => setActiveMenu('dashboard')}>
            <i className="fas fa-chart-pie"></i> Dashboard
          </li>
          <li className={activeMenu === 'users' ? 'active' : ''} onClick={() => setActiveMenu('users')}>
            <i className="fas fa-users"></i> User Management
          </li>
          <li className={activeMenu === 'applications' ? 'active' : ''} onClick={() => setActiveMenu('applications')}>
            <i className="fas fa-file-alt"></i> Applications
          </li>
          <li className={activeMenu === 'interviews' ? 'active' : ''} onClick={() => setActiveMenu('interviews')}>
            <i className="fas fa-comments"></i> Interviews
          </li>
          <li className={activeMenu === 'attendance' ? 'active' : ''} onClick={() => setActiveMenu('attendance')}>
            <i className="fas fa-calendar-check"></i> Attendance
          </li>
          <li className={activeMenu === 'examApprovals' ? 'active' : ''} onClick={() => setActiveMenu('examApprovals')}>
            <i className="fas fa-clipboard-check"></i> Exam Eligibility
          </li>
          <li className={activeMenu === 'dailyAttendanceLog' ? 'active' : ''} onClick={() => setActiveMenu('dailyAttendanceLog')}>
            <i className="fas fa-list-alt"></i> Daily Logs
          </li>
          <li className={activeMenu === 'timetables' ? 'active' : ''} onClick={() => setActiveMenu('timetables')}>
            <i className="fas fa-calendar-alt"></i> Timetables
          </li>
          <li className={activeMenu === 'viewMarks' ? 'active' : ''} onClick={() => setActiveMenu('viewMarks')}>
            <i className="fas fa-star"></i> Student Marks
          </li>
          <li className={activeMenu === 'subjects' ? 'active' : ''} onClick={() => setActiveMenu('subjects')}>
            <i className="fas fa-book"></i> Subjects & Vacancies
          </li>
          <li className={activeMenu === 'salaryRates' ? 'active' : ''} onClick={() => setActiveMenu('salaryRates')}>
            <i className="fas fa-money-bill-wave"></i> Salary Rates
          </li>
          <li className={activeMenu === 'deptAnnouncements' ? 'active' : ''} onClick={() => setActiveMenu('deptAnnouncements')}>
            <i className="fas fa-bullhorn"></i> My Announcements
          </li>
          <li className={activeMenu === 'leaveApprovals' ? 'active' : ''} onClick={() => setActiveMenu('leaveApprovals')}>
            <i className="fas fa-calendar-times"></i> Leave Approvals
          </li>
        </ul>

        <div className="sidebar-footer" onClick={handleLogout}>
          <i className="fas fa-sign-out-alt"></i> Logout
        </div>
      </aside>

      {/* ---------------- MAIN CONTENT AREA ---------------- */}
      <main className="admin-main">
        <header className="admin-topbar">
          <div className="topbar-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flex: 1, paddingRight: '20px' }}>
            <div>
              <h1 style={{ margin: 0, fontSize: '1.4rem', color: 'var(--text-primary)' }}>
                {activeMenu === 'dashboard' ? 'Department Dashboard' : activeMenu === 'users' ? 'User Management' : activeMenu === 'interviews' ? 'Interview Management' : activeMenu === 'viewMarks' ? 'View Student Marks' : activeMenu === 'leaveApprovals' ? 'Leave Approvals' : activeMenu === 'deptAnnouncements' ? 'Department Announcements' : activeMenu === 'salaryRates' ? 'Salary Rates' : activeMenu === 'examApprovals' ? 'Exam Eligibility & Medicals' : activeMenu === 'dailyAttendanceLog' ? 'Daily Attendance Logs' : activeMenu === 'attendance' ? 'Lecturer Attendance' : 'Application Review'}
              </h1>
              <p style={{ margin: 0, color: 'var(--text-secondary)' }}>HOD Portal</p>
            </div>
            
            {/* Live Date and Time Bar */}
            <div className="no-print" style={{ background: 'var(--bg-primary)', padding: '8px 15px', borderRadius: '8px', border: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '10px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
              <i className="far fa-clock" style={{ color: '#0ea5e9', fontSize: '1.2rem' }}></i>
              <span style={{ fontWeight: 'bold', color: 'var(--text-primary)', fontSize: '0.95rem' }}>
                {currentTime.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} | {currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
            </div>
          </div>
          
          <div className="topbar-profile" style={{ color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '15px' }}>
            <ThemeToggle />
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontWeight: 'bold' }}>{user.name}</div>
              <div style={{ fontSize: '0.8rem', fontWeight: 'normal' }}><strong>{department}</strong> Dept - {ati}</div>
            </div>
            <div 
              className="profile-circle" 
              style={{ 
                backgroundColor: '#0f766e', 
                color: 'white',
                backgroundImage: user.profilePicture ? `url(http://localhost:5000${user.profilePicture})` : 'none',
                backgroundSize: 'cover',
                backgroundPosition: 'center'
              }}
            >
              {!user.profilePicture && <i className="fas fa-user-circle"></i>}
            </div>
          </div>
        </header>
        
        {renderContent()}
      </main>

      {/* ---------------- VIEW APPLICATION MODAL ---------------- */}
      {isViewModalOpen && selectedApp && (
        <div style={modalOverlayStyle}>
          <div style={modalContentStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid var(--bg-secondary)', paddingBottom: '15px', marginBottom: '20px' }}>
              <h2 style={{ margin: 0, color: '#0f766e' }}>Application Details</h2>
              <button onClick={() => { setIsViewModalOpen(false); setSelectedApp(null); }} style={closeBtnStyle}>&times;</button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', color: 'var(--text-primary)', fontSize: '0.95rem' }}>
              <div>
                <p style={{margin: '8px 0'}}><strong>Name:</strong> {selectedApp.firstName} {selectedApp.lastName}</p>
                <p style={{margin: '8px 0'}}><strong>Email:</strong> {selectedApp.email}</p>
                <p style={{margin: '8px 0'}}><strong>Phone:</strong> {selectedApp.phone}</p>
                <p style={{margin: '8px 0'}}><strong>NIC:</strong> {selectedApp.nic}</p>
              </div>
              <div>
                <p style={{margin: '8px 0'}}><strong>Qualification:</strong> {selectedApp.highestQualification}</p>
                <p style={{margin: '8px 0'}}><strong>University:</strong> {selectedApp.university}</p>
                <p style={{margin: '8px 0'}}><strong>Experience:</strong> {selectedApp.experienceYears} Years, {selectedApp.experienceMonths || 0} Months</p>
                <p style={{margin: '8px 0'}}><strong>Subjects:</strong> {selectedApp.departmentSubjects ? selectedApp.departmentSubjects.find(ds => ds.department === department)?.subjects.join(', ') || 'N/A' : selectedApp.subjects}</p>
              </div>
            </div>

            <div style={{ marginTop: '25px', padding: '15px', backgroundColor: '#f0fdfa', borderRadius: '8px', borderLeft: '4px solid #0d9488', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 'bold', color: '#115e59' }}>Applicant's CV Document:</span>
              <a 
                href={`http://localhost:5000/${selectedApp.cvFile}`} 
                target="_blank" 
                rel="noopener noreferrer"
                style={{ backgroundColor: '#0f766e', color: 'white', padding: '8px 15px', textDecoration: 'none', borderRadius: '5px', fontWeight: 'bold', fontSize: '0.9rem' }}
              >
                <i className="fas fa-file-pdf"></i> View CV
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ---------------- ATTENDANCE REJECT REASON MODAL ---------------- */}
      {isAttendanceRejectModalOpen && attToReject && (
        <div style={modalOverlayStyle}>
          <div style={{...modalContentStyle, maxWidth: '400px'}}>
            <h2 style={{ color: '#dc2626', marginTop: 0, borderBottom: '2px solid #fee2e2', paddingBottom: '10px' }}>Reject Attendance</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>Please provide a reason for rejecting attendance for {attToReject.lecturerName} ({attToReject.subject}):</p>
            
            <textarea 
              style={{ width: '100%', height: '100px', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-color)', outline: 'none', resize: 'vertical', marginBottom: '15px', boxSizing: 'border-box' }}
              value={attendanceRejectReason}
              onChange={(e) => setAttendanceRejectReason(e.target.value)}
              placeholder="e.g. Does not match actual hours..."
            ></textarea>
            
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button onClick={() => { setIsAttendanceRejectModalOpen(false); setAttendanceRejectReason(''); setAttToReject(null); }} style={cancelBtnStyle}>Cancel</button>
              <button 
                disabled={!attendanceRejectReason || !attendanceRejectReason.trim()}
                onClick={() => {
                  handleAttendanceStatusUpdate(attToReject._id, 'Rejected', undefined, attendanceRejectReason);
                  setIsAttendanceRejectModalOpen(false);
                  setAttendanceRejectReason('');
                  setAttToReject(null);
                }} 
                style={{ ...rejectConfirmBtnStyle, opacity: (!attendanceRejectReason || !attendanceRejectReason.trim()) ? 0.5 : 1, cursor: (!attendanceRejectReason || !attendanceRejectReason.trim()) ? 'not-allowed' : 'pointer' }}
              >
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---------------- REJECT REASON MODAL ---------------- */}
      {isRejectModalOpen && appToReject && (
        <div style={modalOverlayStyle}>
          <div style={{...modalContentStyle, maxWidth: '400px'}}>
            <h2 style={{ color: '#dc2626', marginTop: 0, borderBottom: '2px solid #fee2e2', paddingBottom: '10px' }}>Reject Application</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>Please provide a reason for rejection ({appToReject.department}):</p>
            
            <textarea 
              style={{ width: '100%', height: '100px', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-color)', outline: 'none', resize: 'vertical', marginBottom: '15px', boxSizing: 'border-box' }}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Does not meet minimum experience criteria..."
            ></textarea>
            
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button onClick={() => { setIsRejectModalOpen(false); setRejectReason(''); setAppToReject(null); }} style={cancelBtnStyle}>Cancel</button>
              <button 
                disabled={!rejectReason || !rejectReason.trim()}
                onClick={() => {
                  handleAppStatusUpdate(appToReject.id, 'Rejected', appToReject.department, rejectReason);
                  setIsRejectModalOpen(false);
                  setRejectReason('');
                  setAppToReject(null);
                }} 
                style={{ ...rejectConfirmBtnStyle, opacity: (!rejectReason || !rejectReason.trim()) ? 0.5 : 1, cursor: (!rejectReason || !rejectReason.trim()) ? 'not-allowed' : 'pointer' }}
              >
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---------------- MODIFY ATTENDANCE MODAL ---------------- */}
      {isModifyModalOpen && attToModify && (
        <div style={modalOverlayStyle}>
          <div style={{...modalContentStyle, maxWidth: '400px'}}>
            <h2 style={{ color: '#0284c7', marginTop: 0, borderBottom: '2px solid #e0f2fe', paddingBottom: '10px' }}>Modify Hours</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>Modify hours for {attToModify.lecturerName}. Original: {attToModify.hoursWorked} hrs.</p>
            
            <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>New Hours:</label>
            <input 
              type="number" step="0.5" min="0.5"
              value={modifyHours} 
              onChange={(e) => setModifyHours(e.target.value)} 
              style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid #ccc', marginBottom: '15px' }}
            />

            <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Reason for Modification:</label>
            <textarea 
              style={{ width: '100%', height: '80px', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-color)', outline: 'none', resize: 'vertical', marginBottom: '15px', boxSizing: 'border-box' }}
              value={modifyReason}
              onChange={(e) => setModifyReason(e.target.value)}
              placeholder="e.g. Lecturer left early..."
            ></textarea>
            
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button onClick={() => { setIsModifyModalOpen(false); setModifyReason(''); }} style={cancelBtnStyle}>Cancel</button>
              <button 
                onClick={() => {
                  if(!modifyReason) return Swal.fire('Error', 'Reason is required!', 'error');
                  handleAttendanceStatusUpdate(attToModify._id, 'Modified', Number(modifyHours), modifyReason);
                  setIsModifyModalOpen(false);
                  setModifyReason('');
                }} 
                style={{...rejectConfirmBtnStyle, backgroundColor: '#0284c7'}}
              >
                Confirm Modification
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---------------- ADD/EDIT USER MODAL ---------------- */}
      {isModalOpen && (
        <div style={modalOverlayStyle}>
          <div style={modalContentStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ margin: 0, color: 'var(--text-primary)' }}>{isEditMode ? 'Edit Lecturer' : 'Add New Lecturer'}</h2>
              <button onClick={closeAndResetModal} style={closeBtnStyle}>&times;</button>
            </div>
            
            {formMessage.text && (
              <div style={{ padding: '10px', marginBottom: '15px', borderRadius: '5px', background: formMessage.type === 'error' ? '#fee2e2' : '#dcfce7', color: formMessage.type === 'error' ? '#dc2626' : '#16a34a', border: `1px solid ${formMessage.type === 'error' ? '#fca5a5' : '#bbf7d0'}` }}>
                {formMessage.text}
              </div>
            )}

            <form onSubmit={handleSubmitUser}>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', color: 'var(--text-secondary)' }}>Name</label>
                <input type="text" name="name" value={formData.name} onChange={handleInputChange} required style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid var(--border-color)', outline: 'none', background: 'var(--bg-primary)', color: 'var(--text-primary)' }} />
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', color: 'var(--text-secondary)' }}>Email</label>
                <input type="email" name="email" value={formData.email} onChange={handleInputChange} required style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid var(--border-color)', outline: 'none', background: 'var(--bg-primary)', color: 'var(--text-primary)' }} />
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', color: 'var(--text-secondary)' }}>{isEditMode ? 'New Password (leave blank to keep current)' : 'Password'}</label>
                <input type="password" name="password" value={formData.password} onChange={handleInputChange} required={!isEditMode} minLength="6" style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid var(--border-color)', outline: 'none', background: 'var(--bg-primary)', color: 'var(--text-primary)' }} />
              </div>
              
              <div style={{ display: 'flex', gap: '15px', marginBottom: '25px' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', color: 'var(--text-secondary)' }}>ATI Branch</label>
                  <input type="text" value={ati} disabled style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid var(--border-color)', background: '#f3f4f6', color: '#9ca3af', cursor: 'not-allowed' }} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', color: 'var(--text-secondary)' }}>Department</label>
                  <input type="text" value={department} disabled style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid var(--border-color)', background: '#f3f4f6', color: '#9ca3af', cursor: 'not-allowed' }} />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button type="button" onClick={closeAndResetModal} style={cancelBtnStyle}>Cancel</button>
                <button type="submit" style={{ background: '#0f766e', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '5px', fontWeight: 'bold', cursor: 'pointer' }}>{isEditMode ? 'Update Lecturer' : 'Create Lecturer'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ---------------- VIEW MARKS MODAL ---------------- */}
      {isMarksModalOpen && selectedClassMark && (
        <div style={modalOverlayStyle}>
          <div style={{...modalContentStyle, maxWidth: '600px', width: '90%', maxHeight: '80vh', overflowY: 'auto'}}>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid var(--bg-secondary)', paddingBottom: '15px', marginBottom: '20px' }}>
              <div>
                <h2 style={{ margin: 0, color: '#0f766e' }}>Student Marks</h2>
                <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '5px' }}>
                  {selectedClassMark.subject} {(allSubjectsMap[selectedClassMark.subject] || allSubjectsMap[selectedClassMark.subject.replace(/\s+/g, '').toLowerCase()]) ? `- ${allSubjectsMap[selectedClassMark.subject] || allSubjectsMap[selectedClassMark.subject.replace(/\s+/g, '').toLowerCase()]}` : ''} ({selectedClassMark.year}) - by {selectedClassMark.lecturerName}
                </div>
              </div>
              <button onClick={() => { setIsMarksModalOpen(false); setSelectedClassMark(null); }} style={closeBtnStyle}>&times;</button>
            </div>
            
            <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
              <button onClick={() => downloadAssignmentMarksPDF(selectedClassMark)} style={{ background: '#f59e0b', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}>
                <i className="fas fa-file-pdf"></i> Assignment Marks (PDF)
              </button>
              <button onClick={() => downloadSubjectMarksPDF(selectedClassMark)} style={{ background: '#f59e0b', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}>
                <i className="fas fa-file-pdf"></i> Subject Marks (PDF)
              </button>
              <button onClick={() => downloadBlankSheetPDF(selectedClassMark)} style={{ background: '#0ea5e9', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}>
                <i className="fas fa-file-pdf"></i> Blank Sheet (PDF)
              </button>
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ background: 'var(--bg-primary)', borderBottom: '2px solid var(--border-color)' }}>
                  <th style={{ padding: '10px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Index Number</th>
                  <th style={{ padding: '10px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Assignment</th>
                  <th style={{ padding: '10px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Subject</th>
                </tr>
              </thead>
              <tbody>
                {selectedClassMark.students && selectedClassMark.students.length > 0 ? selectedClassMark.students.map((st, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '10px', color: 'var(--text-primary)', fontSize: '0.9rem' }}>{st.studentIndex}</td>
                    <td style={{ padding: '10px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{st.assignmentMark}</td>
                    <td style={{ padding: '10px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{st.subjectMark}</td>
                  </tr>
                )) : (
                  <tr><td colSpan="3" style={{ textAlign: 'center', padding: '20px', color: 'var(--text-secondary)' }}>No students data found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ---------------- CREATE TIMETABLE MODAL ---------------- */}
      {isTimetableModalOpen && (
        <div style={modalOverlayStyle}>
          <div style={{ ...modalContentStyle, maxWidth: '900px', width: '90%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid var(--bg-secondary)', paddingBottom: '15px', marginBottom: '20px' }}>
              <h2 style={{ margin: 0, color: '#0f766e' }}>Assign Subject to Timetable</h2>
              <button onClick={() => setIsTimetableModalOpen(false)} style={closeBtnStyle}>&times;</button>
            </div>
            
            <form onSubmit={handleTimetableSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '15px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', color: 'var(--text-secondary)' }}>Lecturer</label>
                  <select 
                    required
                    value={timetableForm.lecturerId} 
                    onChange={(e) => {
                      const selectedLecId = e.target.value;
                      setTimetableForm({...timetableForm, lecturerId: selectedLecId});
                      setTimetableGrid({});
                      
                      // Preload ALL existing global timetable data for this lecturer
                      if (selectedLecId) {
                        fetch(`http://localhost:5000/api/timetable?lecturerId=${selectedLecId}`)
                          .then(res => res.json())
                          .then(data => setGlobalLecturerTimetables(data))
                          .catch(err => console.error(err));
                      } else {
                        setGlobalLecturerTimetables([]);
                      }
                    }} 
                    style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid var(--border-color)', outline: 'none' }}
                  >
                    <option value="">Select Lecturer</option>
                    {users.map(u => <option key={u._id} value={u._id}>{u.name}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', color: 'var(--text-secondary)' }}>Target Year</label>
                  <select 
                    value={timetableForm.year} 
                    onChange={(e) => setTimetableForm({...timetableForm, year: e.target.value})} 
                    style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid var(--border-color)', outline: 'none' }}
                  >
                    <option value="1st Year">1st Year</option>
                    <option value="2nd Year">2nd Year</option>
                    <option value="3rd Year">3rd Year</option>
                    <option value="4th Year">4th Year</option>
                  </select>
                </div>
              </div>
              <div style={{ marginBottom: '15px', background: '#f0fdfa', padding: '10px', borderRadius: '5px', borderLeft: '4px solid #0d9488', fontSize: '0.9rem', color: '#0f766e', fontWeight: 'bold', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>Filtering subjects for: Year {timetableForm.year} - {currentActiveSemester}</span>
                {timetableForm.lecturerId && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span>Global Hours:</span>
                    <div style={{ width: '150px', height: '8px', background: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
                      {(() => {
                        let totalHours = 0;
                        globalLecturerTimetables.forEach(t => {
                          const [h1, m1] = t.startTime.split(':').map(Number);
                          const [h2, m2] = t.endTime.split(':').map(Number);
                          totalHours += (h2 + m2/60) - (h1 + m1/60);
                        });
                        const percentage = Math.min((totalHours / 12) * 100, 100);
                        const barColor = totalHours >= 12 ? '#ef4444' : (totalHours >= 9 ? '#f59e0b' : '#10b981');
                        return <div style={{ width: `${percentage}%`, height: '100%', background: barColor }} />;
                      })()}
                    </div>
                    <span>{globalLecturerTimetables.reduce((acc, t) => {
                      const [h1, m1] = t.startTime.split(':').map(Number);
                      const [h2, m2] = t.endTime.split(':').map(Number);
                      return acc + ((h2 + m2/60) - (h1 + m1/60));
                    }, 0).toFixed(1)} / 12 Hrs</span>
                  </div>
                )}
              </div>

              <div className="timetable-wrapper" style={{ marginBottom: '15px', overflowX: 'auto' }}>
                <label style={{ display: 'block', marginBottom: '10px', fontWeight: 'bold', color: 'var(--text-secondary)' }}>Assign Subjects (Type Subject Code)</label>
                <table className="timetable-table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'center', minWidth: '850px' }}>
                  <thead>
                    <tr>
                      <th style={{ border: '1px solid var(--border-color)', padding: '5px', background: 'var(--bg-primary)', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Time</th>
                      {DAYS.map(day => <th key={day} style={{ border: '1px solid var(--border-color)', padding: '5px', background: 'var(--bg-primary)', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{day}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {TIME_SLOTS.map((time, idx) => (
                      <React.Fragment key={time}>
                        {idx === 4 && (
                          <tr>
                            <td style={{ border: '1px solid var(--border-color)', padding: '8px', background: 'var(--bg-secondary)', fontWeight: 'bold', color: 'var(--text-secondary)' }}>12:30 - 13:00</td>
                            <td colSpan={DAYS.length} style={{ border: '1px solid var(--border-color)', padding: '8px', background: 'var(--bg-secondary)', fontWeight: 'bold', color: 'var(--text-secondary)', letterSpacing: '2px' }}>INTERVAL</td>
                          </tr>
                        )}
                        <tr>
                          <td style={{ border: '1px solid var(--border-color)', padding: '8px', fontWeight: 'bold', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>{time}</td>
                          {DAYS.map(day => {
                            const [startTime, endTime] = time.split(' - ');
                            const existingGlobalSlot = globalLecturerTimetables.find(t => t.day === day && t.startTime === startTime && t.endTime === endTime);
                            const isOtherDept = existingGlobalSlot && existingGlobalSlot.department !== department;
                            
                            // ALUTH: Batch Clash Detection
                            const existingYearSlot = !existingGlobalSlot && globalYearTimetables.find(t => 
                              t.day === day && 
                              t.startTime === startTime && 
                              t.endTime === endTime && 
                              (t.lecturerId?._id !== timetableForm.lecturerId && t.lecturerId !== timetableForm.lecturerId)
                            );

                            return (
                              <td key={`${day}|${time}`} style={{ border: '1px solid var(--border-color)', padding: '5px' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                                  {existingGlobalSlot ? (
                                    <div style={{ padding: '6px', fontSize: '0.8rem', background: isOtherDept ? '#f1f5f9' : '#e0f2fe', color: isOtherDept ? '#64748b' : '#0284c7', border: `1px solid ${isOtherDept ? '#cbd5e1' : '#bae6fd'}`, borderRadius: '4px', fontWeight: 'bold' }}>
                                      {existingGlobalSlot.subject} <br/>
                                      {isOtherDept ? `(${existingGlobalSlot.department})` : `(${existingGlobalSlot.year})`}
                                    </div>
                                  ) : existingYearSlot ? (
                                    <div style={{ padding: '6px', fontSize: '0.8rem', background: '#fee2e2', color: '#991b1b', border: '1px solid #fca5a5', borderRadius: '4px', fontWeight: 'bold' }} title={`Assigned to ${existingYearSlot.lecturerId?.name || 'another lecturer'}`}>
                                      {existingYearSlot.subject} <br/>
                                      <span style={{ fontSize: '0.7rem' }}>(Assigned)</span>
                                    </div>
                                  ) : (
                                    <select 
                                      value={timetableGrid[`${day}|${time}`]?.subject || ''}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        if (val) {
                                          const subjectObj = filteredSubjects.find(s => s.subjectCode === val);
                                          if (subjectObj && subjectObj.totalSemesterHours) {
                                            const requiredWeekly = subjectObj.totalSemesterHours / 15;
                                            const currentAssigned = Object.entries(timetableGrid).filter(([k, cell]) => k !== `${day}|${time}` && cell.subject === val).length;
                                            if (currentAssigned + 1 > requiredWeekly) {
                                              Swal.fire('Validation Alert', `The scheduled weekly hours for ${val} exceed the Required Hours Per Week (${requiredWeekly} hrs).`, 'warning');
                                            }
                                          }
                                        }
                                        setTimetableGrid({ ...timetableGrid, [`${day}|${time}`]: { ...timetableGrid[`${day}|${time}`], subject: val, year: timetableForm.year } });
                                      }}
                                      style={{ width: '100%', border: '1px solid var(--border-color)', borderRadius: '4px', padding: '6px', outline: 'none', textAlign: 'center', boxSizing: 'border-box', fontSize: '0.85rem' }}
                                    >
                                      <option value="">- Select -</option>
                                      {filteredSubjects.map(sub => (
                                        <option key={sub._id} value={sub.subjectCode}>
                                          {sub.subjectCode} {sub.totalSemesterHours ? `(${sub.totalSemesterHours / 15} hrs/wk)` : ''}
                                        </option>
                                      ))}
                                    </select>
                                  )}
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button type="button" onClick={() => setIsTimetableModalOpen(false)} style={{ background: 'var(--bg-secondary)', color: 'var(--text-secondary)', border: 'none', padding: '10px 20px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}>Cancel</button>
                <button type="submit" style={{ background: '#0f766e', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}>Save Entry</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

// ---- STYLES ----
const contentStyle = { padding: '30px', overflowY: 'auto' };

const modernCardStyle = {
  padding: '25px',
  borderRadius: '16px',
  color: 'white',
  boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -2px rgba(0,0,0,0.05)',
  cursor: 'default',
  position: 'relative',
  overflow: 'hidden'
};

const modernCardInner = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  position: 'relative',
  zIndex: 1
};

const modernCardNumber = {
  fontSize: '2.5rem',
  fontWeight: '800',
  margin: '0 0 5px 0',
  lineHeight: '1',
};

const modernCardText = {
  margin: 0,
  fontSize: '1rem',
  opacity: '0.9',
  fontWeight: '500',
};

const modernCardIcon = {
  fontSize: '3.5rem',
  opacity: '0.2',
};

const chartContainerStyle = {
  backgroundColor: 'var(--card-bg)',
  padding: '25px',
  borderRadius: '16px',
  boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05), 0 2px 4px -1px rgba(0,0,0,0.03)',
};

const chartTitleStyle = {
  margin: '0 0 20px 0',
  color: 'var(--text-primary)',
  fontSize: '1.1rem',
  fontWeight: 'bold',
};

const thStyle = { padding: '15px', color: 'var(--text-secondary)', fontWeight: 'bold' };
const tdStyle = { padding: '15px', color: 'var(--text-primary)' };

const statusBadgeStyle = (status) => {
  let bg = 'var(--bg-secondary)', color = '#64748b';
  if (status === 'Pending') { bg = '#fef08a'; color = '#a16207'; }
  if (status === 'Pending Special Approval') { bg = '#ffedd5'; color = '#ea580c'; }
  if (status === 'Shortlisted') { bg = '#dcfce7'; color = '#15803d'; }
  if (status === 'Approved') { bg = '#dcfce7'; color = '#15803d'; }
  if (status === 'Modified') { bg = '#e0f2fe'; color = '#0284c7'; }
  if (status === 'Rejected') { bg = '#fee2e2'; color = '#b91c1c'; }
  return { padding: '5px 12px', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 'bold', backgroundColor: bg, color: color };
};

const shortlistBtnStyle = { backgroundColor: '#e0f2fe', color: '#0369a1', border: '1px solid #bae6fd', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.8rem' };
const rejectBtnStyle = { backgroundColor: 'transparent', color: '#ef4444', border: '1px solid #fca5a5', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.8rem' };

const closeBtnStyle = { background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', color: 'var(--text-secondary)' };
const cancelBtnStyle = { backgroundColor: 'var(--bg-secondary)', color: 'var(--text-secondary)', border: 'none', padding: '8px 15px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' };
const rejectConfirmBtnStyle = { backgroundColor: '#dc2626', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' };

const modalOverlayStyle = { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(15, 23, 42, 0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 };
const modalContentStyle = { backgroundColor: 'var(--card-bg)', padding: '30px', borderRadius: '12px', width: '650px', maxWidth: '95%', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)' };

export default HodDash;