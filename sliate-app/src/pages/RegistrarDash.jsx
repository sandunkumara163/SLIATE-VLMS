import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import '../assets/admin.css'; // Admin පැනල් එකේ තියෙන CSS එකම පාවිච්චි කරමු
import Swal from 'sweetalert2';
import ThemeToggle from '../components/ThemeToggle';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import BiometricUpload from '../components/BiometricUpload';

const getWeekString = (date) => {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); 
  const monday = new Date(d.setDate(diff));
  const sunday = new Date(d.setDate(diff + 6));
  const options = { month: 'short', day: 'numeric' };
  return `${monday.toLocaleDateString('en-US', options)} - ${sunday.toLocaleDateString('en-US', options)}, ${sunday.getFullYear()}`;
};

function RegistrarDash() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user')) || {};
  const [activeMenu, setActiveMenu] = useState('dashboard');
  const [attendances, setAttendances] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [payments, setPayments] = useState([]);
  const [allSubjectsMap, setAllSubjectsMap] = useState({});
  
  // Dashboard Dynamic Data States
  const [kpiStats, setKpiStats] = useState({ pendingRegistrations: 0, transcriptRequests: 0, academicUpdates: 0 });
  const [chartData, setChartData] = useState([]);
  const [todoItems, setTodoItems] = useState([]);
  
  const [filterDept, setFilterDept] = useState('All');
  const [paymentFilterDept, setPaymentFilterDept] = useState('All');
  const [penalty15Min, setPenalty15Min] = useState(250);
  const [penalty30Min, setPenalty30Min] = useState(300);
  const [biometricLogs, setBiometricLogs] = useState([]);

  // Student Records states
  const [students, setStudents] = useState([]);
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);
  const [studentForm, setStudentForm] = useState({
    studentIndex: '', name: '', department: '', year: '', semester: ''
  });
  
  // Student filters
  const [studentFilterDept, setStudentFilterDept] = useState('All');
  const [studentFilterYear, setStudentFilterYear] = useState('All');
  const [studentFilterSem, setStudentFilterSem] = useState('All');
  
  // Accordion state for nested grouping
  const [collapsedDepts, setCollapsedDepts] = useState({});
  const [collapsedYears, setCollapsedYears] = useState({});
  const [collapsedSems, setCollapsedSems] = useState({});

  const toggleDept = (deptName) => {
    setCollapsedDepts(prev => ({ ...prev, [deptName]: !prev[deptName] }));
  };
  const toggleYear = (deptName, yearName) => {
    const key = `${deptName}-${yearName}`;
    setCollapsedYears(prev => ({ ...prev, [key]: !prev[key] }));
  };
  const toggleSem = (deptName, yearName, semName) => {
    const key = `${deptName}-${yearName}-${semName}`;
    setCollapsedSems(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const [isModifyModalOpen, setIsModifyModalOpen] = useState(false);
  const [modifyReason, setModifyReason] = useState('');

  const [editingStudentId, setEditingStudentId] = useState(null);

  const openEditStudentModal = (student) => {
    setEditingStudentId(student._id);
    setStudentForm({
      studentIndex: student.studentIndex,
      name: student.name,
      department: student.department,
      year: student.year,
      semester: student.semester
    });
    setIsStudentModalOpen(true);
  };

  const [isBulkStudentModalOpen, setIsBulkStudentModalOpen] = useState(false);
  const [bulkDept, setBulkDept] = useState('');
  const [bulkYear, setBulkYear] = useState('');
  const [bulkSem, setBulkSem] = useState('');
  const [bulkFile, setBulkFile] = useState(null);
  const [modifyHours, setModifyHours] = useState('');
  const [attToModify, setAttToModify] = useState(null);

  const [isRevertModalOpen, setIsRevertModalOpen] = useState(false);
  const [revertReason, setRevertReason] = useState('');
  const [attToRevert, setAttToRevert] = useState(null);

  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    fetchAttendances();
    fetchAnnouncements();
    fetchPayments();
    fetchStudents();
    fetchRegistrarData();
    fetchAllSubjects();
    fetchGlobalSettings();
    fetchBiometricLogs();

    const dataInterval = setInterval(() => {
      fetchRegistrarData();
    }, 10000); // Poll every 10 seconds

    return () => clearInterval(dataInterval);
  }, []);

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

  const fetchGlobalSettings = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/auth/settings/gazette');
      if (res.ok) {
        const data = await res.json();
        setPenalty15Min(data.penalty15Min || 250);
        setPenalty30Min(data.penalty30Min || 300);
      }
    } catch(err) { console.error(err); }
  };

  const fetchBiometricLogs = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/biometric');
      if (res.ok) setBiometricLogs(await res.json());
    } catch(err) { console.error(err); }
  };

  const fetchRegistrarData = async () => {
    if (!user.ati) return;
    try {
      const statsRes = await fetch(`http://localhost:5000/api/registrar/stats?ati=${user.ati}`);
      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setKpiStats(statsData.kpi);
        setChartData(statsData.chartData);
      }
      const todosRes = await fetch(`http://localhost:5000/api/registrar/todos?ati=${user.ati}`);
      if (todosRes.ok) {
        setTodoItems(await todosRes.json());
      }
    } catch (err) { console.error("Error fetching registrar data", err); }
  };

  const handleTodoComplete = async (id) => {
    try {
      const res = await fetch(`http://localhost:5000/api/registrar/todos/${id}`, { method: 'PUT' });
      if (res.ok) {
        fetchRegistrarData();
      }
    } catch (err) { console.error("Failed to complete task", err); }
  };

  const fetchStudents = async () => {
    try {
      const response = await fetch(`http://localhost:5000/api/students?ati=${user.ati}`);
      if (response.ok) {
        setStudents(await response.json());
      }
    } catch (err) { console.error("Error fetching students", err); }
  };

  const fetchPayments = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/payments');
      if (response.ok) {
        const data = await response.json();
        // Filter payments by this Registrar's ATI
        setPayments(data.filter(p => p.ati === user.ati));
      }
    } catch (err) { console.error("Error fetching payments", err); }
  };

  const handlePaymentStatusUpdate = async (id, status) => {
    try {
      const res = await fetch(`http://localhost:5000/api/payments/${id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        fetchPayments();
        Swal.fire("Success", `Payment marked as ${status}`, "success");
      } else {
        Swal.fire("Error", "Failed to update status", "error");
      }
    } catch (err) { console.error(err); Swal.fire("Error", "Server Error", "error"); }
  };

  const handleDownloadPaysheet = (sheet, e) => {
    if(e) e.stopPropagation();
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

    // Details
    doc.setFontSize(12);
    doc.setTextColor(0, 0, 0);
    doc.text(`Lecturer Name: ${sheet.lecturerName}`, 14, 50);
    doc.text(`ATI / Campus: ${sheet.ati}`, 14, 60);
    doc.text(`Department: ${sheet.department}`, 14, 70);
    doc.text(`Period / Week: ${sheet.week}`, 14, 80);
    
    let currentY = 90;
    if (sheet.paymentDate) {
      doc.text(`Date Paid: ${new Date(sheet.paymentDate).toLocaleString()}`, 14, currentY);
      currentY += 10;
    }
    
    doc.text(`Status: ${sheet.status}`, 14, currentY);

    const normalHours = sheet.additionalHours ? sheet.hours - sheet.additionalHours : sheet.hours;
    const bodyRows = [];
    bodyRows.push(['Normal Hours Worked', `${normalHours} hours`]);
    if (sheet.additionalHours && sheet.additionalHours > 0) {
      bodyRows.push(['Additional Class Hours', `${sheet.additionalHours} hours`]);
    }
    const calculatedGross = sheet.hours * sheet.rate;
    const derivedPenalty = calculatedGross - sheet.total;
    const actualPenalty = sheet.penaltyAmount || (derivedPenalty > 0 ? derivedPenalty : 0);
    const actualGross = sheet.total + actualPenalty;

    bodyRows.push(['Hourly Rate', `Rs. ${sheet.rate}/=`]);
    bodyRows.push(['Total Gross Payment', `Rs. ${actualGross.toLocaleString()}/=`]);
    if (actualPenalty > 0) {
      bodyRows.push(['Late Arrival Penalty', `- Rs. ${actualPenalty.toLocaleString()}/=`]);
    }
    bodyRows.push(['Final Net Payment', `Rs. ${sheet.total.toLocaleString()}/=`]);

    autoTable(doc, {
      startY: currentY + 10,
      head: [['Description', 'Value']],
      body: bodyRows,
      headStyles: { fillColor: [0, 31, 77], textColor: 255 },
      bodyStyles: { fontSize: 12, textColor: 50 },
      alternateRowStyles: { fillColor: [245, 247, 250] }
    });

    const finalY = doc.lastAutoTable.finalY || 150;
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text("Generated by SLIATE VLMS System", 14, finalY + 20);
    doc.text(`Date Printed: ${new Date().toLocaleString()}`, 14, finalY + 28);
    
    doc.setDrawColor(0);
    doc.line(20, finalY + 60, 70, finalY + 60);
    doc.text("Registrar Signature", 25, finalY + 65);
    
    doc.line(140, finalY + 60, 190, finalY + 60);
    doc.text("Director Signature", 145, finalY + 65);

    doc.save(`Paysheet_${sheet.lecturerName}_${sheet.week}.pdf`);
  };

  const fetchAnnouncements = async () => {
    try {
      const res = await fetch(`http://localhost:5000/api/announcements/active?role=registrar`);
      if (res.ok) setAnnouncements(await res.json());
    } catch (err) { console.error("Failed to fetch announcements", err); }
  };

  const fetchAttendances = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/attendance');
      if (response.ok) {
        const data = await response.json();
        // Show only attendance for the registrar's ATI, approved by HOD
        setAttendances(data.filter(a => a.hodStatus === 'Approved' && a.ati === user.ati));
      }
    } catch (err) { console.error(err); }
  };

  const isPaymentPaid = (att) => {
    const weekStr = getWeekString(att.date);
    return payments.some(p => 
      p.lecturerName === att.lecturerName && 
      p.week === weekStr && 
      p.ati === att.ati && 
      p.department === att.department &&
      p.status === 'Paid'
    );
  };

  const handleRevertStatus = async () => {
    if (!revertReason) return Swal.fire("Error", "Please provide a reason for changing the status", "error");
    
    try {
      const response = await fetch(`http://localhost:5000/api/attendance/${attToRevert._id}/registrar-revert`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ reason: revertReason })
      });
      if (response.ok) {
        Swal.fire("Success", "Attendance status reverted to Pending and Admin notified", "success");
        setIsRevertModalOpen(false);
        setRevertReason('');
        fetchAttendances();
        fetchPayments();
      } else {
        const err = await response.json();
        Swal.fire("Error", err.message || "Failed to revert", "error");
      }
    } catch (error) {
      console.error(error);
      Swal.fire("Error", "Server error", "error");
    }
  };

  const handleAttendanceStatusUpdate = async (id, status, hoursWorked = undefined, reason = undefined, penaltyAmount = 0) => {
    // For Registrar we can just use sweetalert
    try {
      const response = await fetch(`http://localhost:5000/api/attendance/${id}/registrar-approve`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, hoursWorked, modifiedReason: reason, penaltyAmount })
      });
      if (response.ok) {
        fetchAttendances();
        fetchPayments();
        Swal.fire("Success", `Attendance marked as ${status}`, "success");
      } else {
        Swal.fire("Error", "Action failed", "error");
      }
    } catch (err) { Swal.fire("Error", "Server error", "error"); }
  };

  const handleAddStudent = async (e) => {
    e.preventDefault();
    try {
      const url = editingStudentId 
        ? `http://localhost:5000/api/students/${editingStudentId}` 
        : 'http://localhost:5000/api/students';
      const method = editingStudentId ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...studentForm, ati: user.ati })
      });
      
      if (response.ok) {
        Swal.fire("Success", `Student ${editingStudentId ? 'updated' : 'added'} successfully`, "success");
        setIsStudentModalOpen(false);
        setEditingStudentId(null);
        setStudentForm({ studentIndex: '', name: '', department: '', year: '', semester: '' });
        fetchStudents();
      } else {
        const errData = await response.json();
        Swal.fire("Error", errData.message || `Failed to ${editingStudentId ? 'update' : 'add'} student`, "error");
      }
    } catch (error) {
      Swal.fire("Error", "Server error", "error");
    }
  };

  const handleBulkImport = async (e) => {
    e.preventDefault();
    if (!bulkFile) return Swal.fire('Error', 'Please select a CSV or Excel file.', 'error');
    if (!bulkDept || !bulkYear || !bulkSem) return Swal.fire('Error', 'Please select Department, Year and Semester.', 'error');

    const fileName = bulkFile.name.toLowerCase();

    const processData = async (data) => {
      const mappedStudents = data.map(row => {
        const keys = Object.keys(row);
        const indexKey = keys.find(k => k.toLowerCase().includes('index') || k.toLowerCase().includes('reg'));
        const nameKey = keys.find(k => k.toLowerCase().includes('name'));
        
        return {
          studentIndex: row[indexKey || keys[0]],
          name: row[nameKey || keys[1]],
          department: bulkDept,
          year: bulkYear,
          semester: bulkSem,
          ati: user.ati
        };
      }).filter(s => s.studentIndex && s.name);

      if(mappedStudents.length === 0) {
        return Swal.fire('Error', 'Could not parse any valid student data. Make sure columns like "Student Index" and "Name" exist.', 'error');
      }

      try {
        const res = await fetch('http://localhost:5000/api/students/bulk', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ students: mappedStudents })
        });
        const resultData = await res.json();
        if (res.ok) {
          Swal.fire('Success', `Imported ${resultData.addedCount} students. Skipped ${resultData.skippedCount} existing.`, 'success');
          setIsBulkStudentModalOpen(false);
          setBulkFile(null);
          fetchStudents();
        } else {
          Swal.fire('Error', resultData.message || 'Failed to import', 'error');
        }
      } catch(err) {
        Swal.fire('Error', 'Server error during import', 'error');
      }
    };

    if (fileName.endsWith('.csv')) {
      import('papaparse').then((Papa) => {
        Papa.default.parse(bulkFile, {
          header: true,
          skipEmptyLines: true,
          complete: (results) => processData(results.data),
          error: (err) => Swal.fire('Parse Error', err.message, 'error')
        });
      });
    } else if (fileName.endsWith('.xlsx') || fileName.endsWith('.xls')) {
      import('xlsx').then((XLSX) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          const data = new Uint8Array(e.target.result);
          const workbook = XLSX.read(data, { type: 'array' });
          const firstSheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[firstSheetName];
          const json = XLSX.utils.sheet_to_json(worksheet, { defval: "" });
          processData(json);
        };
        reader.readAsArrayBuffer(bulkFile);
      });
    } else {
      Swal.fire('Error', 'Unsupported file format. Please upload a CSV or Excel (.xlsx, .xls) file.', 'error');
    }
  };

  const handleDeleteStudent = async (id) => {
    if (!window.confirm("Are you sure you want to delete this student record?")) return;
    try {
      const response = await fetch(`http://localhost:5000/api/students/${id}`, { method: 'DELETE' });
      if (response.ok) {
        fetchStudents();
      } else {
        Swal.fire("Error", "Failed to delete student", "error");
      }
    } catch (error) {
      Swal.fire("Error", "Server error", "error");
    }
  };

  const handleExportStudentsPDF = (deptName, yearName, semName, studentsList, e) => {
    e.stopPropagation(); 
    const doc = new jsPDF('p', 'pt', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();

    doc.setFontSize(16);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(0, 0, 0);
    doc.text("SLIATE", pageWidth / 2, 40, { align: "center" });

    doc.setFontSize(11);
    doc.text(`ATI - ${user.ati?.toUpperCase() || ''}`, 40, 70);
    doc.text(`DEPARTMENT - ${deptName.toUpperCase()}`, pageWidth - 40, 70, { align: 'right' });
    doc.text(`YEAR - ${yearName.toUpperCase()}`, 40, 90);

    const tableHead = [['No', 'Index Number', 'Name', '', '', '', '', '', '']];
    const tableRows = studentsList.map((s, i) => [
      i + 1,
      s.studentIndex,
      s.name,
      '', '', '', '', '', ''
    ]);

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

    doc.save(`StudentList_${deptName}_${yearName}_${semName}.pdf`);
  };

  const handleExportStudentsCSV = (deptName, yearName, semName, studentsList, e) => {
    e.stopPropagation();
    const headers = ['Student Index,Full Name,Department,Year,Semester'];
    const rows = studentsList.map(s => `"${s.studentIndex}","${s.name}","${s.department}","${s.year}","${s.semester}"`);
    
    const csvContent = "data:text/csv;charset=utf-8," + headers.concat(rows).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `StudentList_${deptName}_${yearName}_${semName}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.dispatchEvent(new Event('authChange'));
    navigate('/login');
  };



  const renderContent = () => {
    if (activeMenu === 'dashboard') {
      return (
        <div className="dashboard-content">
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
          <h2 style={{ color: '#065f46' }}>Registrar Dashboard Overview</h2>
          <div className="stat-cards-grid">
            <div className="stat-card" style={{ borderTop: '4px solid #10b981' }}>
              <div className="stat-icon" style={{background: '#dcfce7', color: '#065f46'}}><i className="fas fa-user-graduate"></i></div>
              <div className="stat-details"><h3>{kpiStats.pendingRegistrations < 10 ? `0${kpiStats.pendingRegistrations}` : kpiStats.pendingRegistrations}</h3><p>Pending Registrations</p></div>
            </div>
            <div className="stat-card" style={{ borderTop: '4px solid #f59e0b' }}>
              <div className="stat-icon" style={{background: '#fef3c7', color: '#92400e'}}><i className="fas fa-file-alt"></i></div>
              <div className="stat-details"><h3>{kpiStats.transcriptRequests < 10 ? `0${kpiStats.transcriptRequests}` : kpiStats.transcriptRequests}</h3><p>Transcript Requests</p></div>
            </div>
            <div className="stat-card" style={{ borderTop: '4px solid #3b82f6' }}>
              <div className="stat-icon" style={{background: '#dbeafe', color: '#1e40af'}}><i className="fas fa-calendar-alt"></i></div>
              <div className="stat-details"><h3>{kpiStats.academicUpdates < 10 ? `0${kpiStats.academicUpdates}` : kpiStats.academicUpdates}</h3><p>Academic Updates</p></div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginTop: '20px' }}>
            <div style={{ background: 'var(--card-bg)', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
              <h3 style={{ color: '#065f46', marginTop: 0 }}>Enrollments by Department</h3>
              {chartData.length > 0 ? (
                <div style={{ width: '100%', height: '300px' }}>
                  <ResponsiveContainer>
                    <BarChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis allowDecimals={false} />
                      <Tooltip cursor={{fill: 'rgba(6, 95, 70, 0.1)'}} />
                      <Legend />
                      <Bar dataKey="students" fill="#10b981" name="Registered Students" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p style={{ color: 'var(--text-secondary)' }}>No enrollment data available.</p>
              )}
            </div>

            <div style={{ background: 'var(--card-bg)', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
              <h3 style={{ color: '#065f46', marginTop: 0 }}>Quick Action To-Do List</h3>
              {todoItems.length === 0 ? (
                <p style={{ color: 'var(--text-secondary)' }}>All caught up! No pending action items.</p>
              ) : (
                <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                  {todoItems.map(item => (
                    <li key={item._id} style={{ padding: '12px 10px', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '15px' }}>
                      <input 
                        type="checkbox" 
                        onChange={() => handleTodoComplete(item._id)} 
                        style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: '#10b981' }}
                        title="Mark as completed"
                      />
                      <span style={{ color: 'var(--text-primary)', fontSize: '0.95rem' }}>{item.task}</span>
                      <span style={{ marginLeft: 'auto', fontSize: '0.75rem', padding: '3px 8px', borderRadius: '12px', background: item.category === 'Registration' ? '#dcfce7' : item.category === 'Transcript' ? '#fef3c7' : '#dbeafe', color: item.category === 'Registration' ? '#15803d' : item.category === 'Transcript' ? '#b45309' : '#1d4ed8', fontWeight: 'bold' }}>
                        {item.category}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      );
    }
    
    else if (activeMenu === 'students') {
      const studentDepts = [...new Set(students.map(s => s.department))];
      const studentYears = [...new Set(students.map(s => s.year))];
      const studentSems = [...new Set(students.map(s => s.semester))];

      const filteredStudents = students.filter(s => {
        const matchDept = studentFilterDept === 'All' || s.department === studentFilterDept;
        const matchYear = studentFilterYear === 'All' || s.year === studentFilterYear;
        const matchSem = studentFilterSem === 'All' || s.semester === studentFilterSem;
        return matchDept && matchYear && matchSem;
      }).sort((a, b) => a.studentIndex.localeCompare(b.studentIndex));

      // Group by Department -> Year -> Semester
      const groupedStudents = filteredStudents.reduce((acc, student) => {
        const dept = student.department || 'Unknown';
        const year = student.year || 'Unknown';
        const sem = student.semester || 'Unknown';
        
        if (!acc[dept]) acc[dept] = {};
        if (!acc[dept][year]) acc[dept][year] = {};
        if (!acc[dept][year][sem]) acc[dept][year][sem] = [];
        
        acc[dept][year][sem].push(student);
        return acc;
      }, {});

      return (
        <div className="dashboard-content">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2 style={{ color: '#065f46', margin: 0 }}>Student Records Management</h2>
            <div>
              <button onClick={() => setIsBulkStudentModalOpen(true)} style={{ background: '#0284c7', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', marginRight: '10px' }}>
                <i className="fas fa-file-import"></i> Bulk Import
              </button>
              <button onClick={() => { setEditingStudentId(null); setStudentForm({ studentIndex: '', name: '', department: '', year: '', semester: '' }); setIsStudentModalOpen(true); }} style={{ background: '#065f46', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>
                <i className="fas fa-user-plus"></i> Add New Student
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '15px', marginBottom: '20px', background: 'var(--bg-primary)', padding: '15px', borderRadius: '8px', alignItems: 'center' }}>
            <strong style={{ color: 'var(--text-secondary)' }}>Filters:</strong>
            <select value={studentFilterDept} onChange={(e) => setStudentFilterDept(e.target.value)} style={{ padding: '8px', borderRadius: '6px', border: '1px solid var(--border-color)', outline: 'none' }}>
              <option value="All">All Departments</option>
              {studentDepts.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
            <select value={studentFilterYear} onChange={(e) => setStudentFilterYear(e.target.value)} style={{ padding: '8px', borderRadius: '6px', border: '1px solid var(--border-color)', outline: 'none' }}>
              <option value="All">All Years</option>
              {studentYears.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
            <select value={studentFilterSem} onChange={(e) => setStudentFilterSem(e.target.value)} style={{ padding: '8px', borderRadius: '6px', border: '1px solid var(--border-color)', outline: 'none' }}>
              <option value="All">All Semesters</option>
              {studentSems.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <button onClick={() => { setStudentFilterDept('All'); setStudentFilterYear('All'); setStudentFilterSem('All'); }} style={{ background: 'var(--border-color)', color: 'var(--text-secondary)', border: 'none', padding: '8px 15px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>Clear</button>
          </div>

          {Object.keys(groupedStudents).length === 0 ? (
            <div style={{ background: 'var(--card-bg)', padding: '30px', textAlign: 'center', borderRadius: '8px' }}>
              <p style={{ color: '#666', fontSize: '18px' }}>No student records match the selected filters.</p>
            </div>
          ) : (
            Object.keys(groupedStudents).map((deptName) => {
              // Calculate total students in this department
              let deptTotal = 0;
              Object.keys(groupedStudents[deptName]).forEach(y => {
                Object.keys(groupedStudents[deptName][y]).forEach(s => {
                  deptTotal += groupedStudents[deptName][y][s].length;
                });
              });

              return (
                <div key={deptName} style={{ marginBottom: '15px', background: 'var(--card-bg)', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                  <div onClick={() => toggleDept(deptName)} style={{ background: '#065f46', color: 'white', padding: '15px 20px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ margin: 0, fontSize: '1.1rem' }}>
                      <i className="fas fa-graduation-cap" style={{marginRight: '10px', color: '#a7f3d0'}}></i> 
                      {deptName} 
                      <span style={{fontSize: '0.8rem', background: 'rgba(255,255,255,0.2)', padding: '3px 10px', borderRadius: '12px', marginLeft: '12px'}}>{deptTotal} Students</span>
                    </h3>
                    <i className={`fas fa-chevron-${!collapsedDepts[deptName] ? 'up' : 'down'}`}></i>
                  </div>
                  
                  {!collapsedDepts[deptName] && (
                    <div style={{ padding: '15px' }}>
                      {Object.keys(groupedStudents[deptName]).map((yearName) => {
                        // Calculate total students in this year
                        let yearTotal = 0;
                        Object.keys(groupedStudents[deptName][yearName]).forEach(s => {
                          yearTotal += groupedStudents[deptName][yearName][s].length;
                        });

                        return (
                          <div key={yearName} style={{ marginBottom: '10px', border: '1px solid #cbd5e1', borderRadius: '6px', overflow: 'hidden' }}>
                            <div onClick={() => toggleYear(deptName, yearName)} style={{ background: 'var(--bg-secondary)', color: '#1e293b', padding: '10px 15px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: collapsedYears[`${deptName}-${yearName}`] ? 'none' : '1px solid #cbd5e1' }}>
                              <h4 style={{ margin: 0, fontSize: '1rem' }}>
                                <i className="fas fa-calendar-alt" style={{marginRight: '8px', color: 'var(--text-secondary)'}}></i> 
                                {yearName}
                                <span style={{fontSize: '0.75rem', background: 'var(--border-color)', color: 'var(--text-secondary)', padding: '2px 8px', borderRadius: '12px', marginLeft: '10px'}}>{yearTotal} Students</span>
                              </h4>
                              <i className={`fas fa-chevron-${!collapsedYears[`${deptName}-${yearName}`] ? 'up' : 'down'} text-xs text-gray-500`}></i>
                            </div>

                            {!collapsedYears[`${deptName}-${yearName}`] && (
                              <div style={{ padding: '10px' }}>
                                {Object.keys(groupedStudents[deptName][yearName]).map((semName) => {
                                  const semStudents = groupedStudents[deptName][yearName][semName];
                                  
                                  return (
                                    <div key={semName} style={{ marginBottom: '10px', border: '1px solid var(--border-color)', borderRadius: '4px', overflow: 'hidden' }}>
                                      <div onClick={() => toggleSem(deptName, yearName, semName)} style={{ background: 'var(--bg-primary)', color: 'var(--text-primary)', padding: '8px 12px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: collapsedSems[`${deptName}-${yearName}-${semName}`] ? 'none' : '1px solid var(--border-color)' }}>
                                        <div style={{ display: 'flex', alignItems: 'center' }}>
                                          <h5 style={{ margin: 0, fontSize: '0.95rem' }}>
                                            <i className="fas fa-book-open" style={{marginRight: '8px', color: '#94a3b8'}}></i> 
                                            {semName}
                                            <span style={{fontSize: '0.7rem', background: 'var(--bg-secondary)', color: 'var(--text-secondary)', padding: '2px 6px', borderRadius: '10px', marginLeft: '8px'}}>{semStudents.length} Students</span>
                                          </h5>
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                          <button onClick={(e) => handleExportStudentsPDF(deptName, yearName, semName, semStudents, e)} style={{ background: '#dc2626', color: 'white', border: 'none', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 'bold' }} title="Download PDF"><i className="fas fa-file-pdf"></i></button>
                                          <button onClick={(e) => handleExportStudentsCSV(deptName, yearName, semName, semStudents, e)} style={{ background: '#16a34a', color: 'white', border: 'none', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 'bold' }} title="Download Excel (CSV)"><i className="fas fa-file-excel"></i></button>
                                          <i className={`fas fa-chevron-${!collapsedSems[`${deptName}-${yearName}-${semName}`] ? 'up' : 'down'} text-xs text-gray-400`} style={{ marginLeft: '5px' }}></i>
                                        </div>
                                      </div>

                                      {!collapsedSems[`${deptName}-${yearName}-${semName}`] && (
                                        <div style={{ overflowX: 'auto' }}>
                                          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
                                            <thead>
                                              <tr style={{ backgroundColor: 'var(--card-bg)' }}>
                                                <th style={{ padding: '10px 15px', color: 'var(--text-secondary)', fontWeight: 'bold', borderBottom: '2px solid var(--border-color)' }}>Student Index</th>
                                                <th style={{ padding: '10px 15px', color: 'var(--text-secondary)', fontWeight: 'bold', borderBottom: '2px solid var(--border-color)' }}>Name</th>
                                                <th style={{ padding: '10px 15px', color: 'var(--text-secondary)', fontWeight: 'bold', borderBottom: '2px solid var(--border-color)', textAlign: 'right' }}>Actions</th>
                                              </tr>
                                            </thead>
                                            <tbody>
                                              {semStudents.map((student) => (
                                                <tr key={student._id} style={{ borderBottom: '1px solid var(--border-color)', background: 'var(--card-bg)' }}>
                                                  <td style={{ padding: '10px 15px', color: 'var(--text-primary)' }}><strong>{student.studentIndex}</strong></td>
                                                  <td style={{ padding: '10px 15px', color: 'var(--text-primary)' }}>{student.name}</td>
                                                  <td style={{ padding: '10px 15px', color: 'var(--text-primary)', textAlign: 'right' }}>
                                                    <button onClick={() => openEditStudentModal(student)} style={{ backgroundColor: '#e0f2fe', color: '#0284c7', border: 'none', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.8rem', marginRight: '5px' }}>
                                                      <i className="fas fa-edit"></i> Edit
                                                    </button>
                                                    <button onClick={() => handleDeleteStudent(student._id)} style={{ backgroundColor: '#fee2e2', color: '#ef4444', border: 'none', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.8rem' }}>
                                                      <i className="fas fa-trash-alt"></i> Delete
                                                    </button>
                                                  </td>
                                                </tr>
                                              ))}
                                            </tbody>
                                          </table>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}

          {/* Revert Modal removed and placed at bottom */}

          {/* Add Student Modal */}
          {isStudentModalOpen && (
            <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
              <div style={{ background: 'var(--bg-primary)', padding: '30px', borderRadius: '12px', maxWidth: '500px', width: '90%', boxShadow: '0 10px 25px rgba(0,0,0,0.2)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px', borderBottom: '2px solid var(--border-color)', paddingBottom: '10px' }}>
                  <h2 style={{ margin: 0, color: '#065f46' }}>{editingStudentId ? 'Edit Student' : 'Register Student'}</h2>
                  <button onClick={() => setIsStudentModalOpen(false)} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-secondary)' }}>&times;</button>
                </div>
                <form onSubmit={handleAddStudent}>
                  <div style={{ marginBottom: '15px' }}>
                    <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', color: 'var(--text-secondary)' }}>Student Index</label>
                    <input type="text" value={studentForm.studentIndex} onChange={(e) => setStudentForm({...studentForm, studentIndex: e.target.value})} required style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid var(--border-color)', outline: 'none' }} placeholder="e.g. RAT/IT/2026/F/0001" />
                  </div>
                  <div style={{ marginBottom: '15px' }}>
                    <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', color: 'var(--text-secondary)' }}>Full Name</label>
                    <input type="text" value={studentForm.name} onChange={(e) => setStudentForm({...studentForm, name: e.target.value})} required style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid var(--border-color)', outline: 'none' }} placeholder="Applicant Name" />
                  </div>
                  <div style={{ marginBottom: '15px' }}>
                    <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', color: 'var(--text-secondary)' }}>Department</label>
                    <select value={studentForm.department} onChange={(e) => setStudentForm({...studentForm, department: e.target.value})} required style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid var(--border-color)', outline: 'none' }}>
                      <option value="">Select Department</option>
                      <option value="HNDIT">HNDIT</option>
                      <option value="HNDA">HNDA</option>
                      <option value="HNDE">HNDE</option>
                      <option value="HNDM">HNDM</option>
                      <option value="HNDBA">HNDBA</option>
                      <option value="HNDTHM">HNDTHM</option>
                      <option value="HND in English">HND in English</option>
                    </select>
                  </div>
                  <div style={{ display: 'flex', gap: '15px', marginBottom: '20px' }}>
                    <div style={{ flex: 1 }}>
                      <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', color: 'var(--text-secondary)' }}>Year</label>
                      <select value={studentForm.year} onChange={(e) => setStudentForm({...studentForm, year: e.target.value})} required style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid var(--border-color)', outline: 'none' }}>
                        <option value="">Select Year</option>
                        <option value="1st Year">1st Year</option>
                        <option value="2nd Year">2nd Year</option>
                        <option value="3rd Year">3rd Year</option>
                        <option value="4th Year">4th Year</option>
                      </select>
                    </div>
                    <div style={{ flex: 1 }}>
                      <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', color: 'var(--text-secondary)' }}>Semester</label>
                      <select value={studentForm.semester} onChange={(e) => setStudentForm({...studentForm, semester: e.target.value})} required style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid var(--border-color)', outline: 'none' }}>
                        <option value="">Select Semester</option>
                        <option value="1st Semester">1st Semester</option>
                        <option value="2nd Semester">2nd Semester</option>
                      </select>
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                    <button type="button" onClick={() => setIsStudentModalOpen(false)} style={{ padding: '10px 20px', borderRadius: '5px', border: '1px solid #cbd5e1', background: 'transparent', cursor: 'pointer', fontWeight: 'bold' }}>Cancel</button>
                    <button type="submit" style={{ background: '#065f46', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '5px', fontWeight: 'bold', cursor: 'pointer' }}>{editingStudentId ? 'Update Student' : 'Register Student'}</button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Bulk Import Modal */}
          {isBulkStudentModalOpen && (
            <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
              <div style={{ background: 'var(--bg-primary)', padding: '30px', borderRadius: '12px', maxWidth: '500px', width: '90%', boxShadow: '0 10px 25px rgba(0,0,0,0.2)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px', borderBottom: '2px solid var(--border-color)', paddingBottom: '10px' }}>
                  <h2 style={{ margin: 0, color: '#0284c7' }}>Bulk Import Students</h2>
                  <button onClick={() => setIsBulkStudentModalOpen(false)} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-secondary)' }}>&times;</button>
                </div>
                <form onSubmit={handleBulkImport}>
                  <div style={{ marginBottom: '15px' }}>
                    <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', color: 'var(--text-secondary)' }}>Department</label>
                    <select value={bulkDept} onChange={(e) => setBulkDept(e.target.value)} required style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid var(--border-color)', outline: 'none' }}>
                      <option value="">Select Department</option>
                      <option value="HNDIT">HNDIT</option>
                      <option value="HNDA">HNDA</option>
                      <option value="HNDE">HNDE</option>
                      <option value="HNDM">HNDM</option>
                      <option value="HNDBA">HNDBA</option>
                      <option value="HNDTHM">HNDTHM</option>
                      <option value="HND in English">HND in English</option>
                    </select>
                  </div>
                  <div style={{ display: 'flex', gap: '15px', marginBottom: '15px' }}>
                    <div style={{ flex: 1 }}>
                      <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', color: 'var(--text-secondary)' }}>Year</label>
                      <select value={bulkYear} onChange={(e) => setBulkYear(e.target.value)} required style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid var(--border-color)', outline: 'none' }}>
                        <option value="">Select Year</option>
                        <option value="1st Year">1st Year</option>
                        <option value="2nd Year">2nd Year</option>
                        <option value="3rd Year">3rd Year</option>
                        <option value="4th Year">4th Year</option>
                      </select>
                    </div>
                    <div style={{ flex: 1 }}>
                      <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', color: 'var(--text-secondary)' }}>Semester</label>
                      <select value={bulkSem} onChange={(e) => setBulkSem(e.target.value)} required style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid var(--border-color)', outline: 'none' }}>
                        <option value="">Select Semester</option>
                        <option value="1st Semester">1st Semester</option>
                        <option value="2nd Semester">2nd Semester</option>
                      </select>
                    </div>
                  </div>
                  <div style={{ marginBottom: '20px' }}>
                    <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', color: 'var(--text-secondary)' }}>Upload CSV or Excel File</label>
                    <input type="file" accept=".csv, .xlsx, .xls" onChange={(e) => setBulkFile(e.target.files[0])} required style={{ width: '100%', padding: '10px', borderRadius: '5px', border: '1px solid var(--border-color)', outline: 'none', background: 'var(--bg-secondary)' }} />
                    <small style={{ color: 'var(--text-secondary)', display: 'block', marginTop: '5px' }}>File must contain 'Student Index' and 'Name' columns.</small>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                    <button type="button" onClick={() => setIsBulkStudentModalOpen(false)} style={{ padding: '10px 20px', borderRadius: '5px', border: '1px solid #cbd5e1', background: 'transparent', cursor: 'pointer', fontWeight: 'bold' }}>Cancel</button>
                    <button type="submit" style={{ background: '#0284c7', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '5px', fontWeight: 'bold', cursor: 'pointer' }}>Import Students</button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      );
    }
    
    else if (activeMenu === 'attendance') {
      const departments = [...new Set(attendances.map(a => a.department))];
      const filteredAttendances = filterDept === 'All' ? attendances : attendances.filter(a => a.department === filterDept);

      return (
        <div className="dashboard-content">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2 style={{ color: '#065f46', margin: 0 }}>Review Attendance (HOD Approved)</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <label style={{ fontWeight: 'bold', color: 'var(--text-secondary)' }}>Filter Department:</label>
              <select value={filterDept} onChange={(e) => setFilterDept(e.target.value)} style={{ padding: '8px 12px', borderRadius: '6px', border: '1px solid var(--border-color)', outline: 'none' }}>
                <option value="All">All Departments</option>
                {departments.map(dept => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>
            </div>
          </div>
          
          <BiometricUpload onUploadSuccess={fetchBiometricLogs} />
          
          {filteredAttendances.length === 0 ? (
            <div style={{ background: 'var(--card-bg)', padding: '30px', textAlign: 'center', borderRadius: '8px' }}>
              <p style={{ color: '#666', fontSize: '18px' }}>No HOD approved attendance records found for selected criteria.</p>
            </div>
          ) : (
            (() => {
              const groupedAttendances = filteredAttendances.reduce((acc, row) => {
                const dept = row.department || 'Other';
                if (!acc[dept]) acc[dept] = [];
                acc[dept].push(row);
                return acc;
              }, {});

              return Object.keys(groupedAttendances).map(dept => {
                const groupedByLecturer = groupedAttendances[dept].reduce((acc, row) => {
                  const lec = row.lecturerName || 'Unknown';
                  if (!acc[lec]) acc[lec] = {};
                  const subj = row.subject || 'Unknown';
                  if (!acc[lec][subj]) acc[lec][subj] = [];
                  acc[lec][subj].push(row);
                  return acc;
                }, {});

                return (
                  <div key={dept} style={{ marginBottom: '15px', background: 'var(--card-bg)', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                    <div onClick={() => toggleDept(`att-${dept}`)} style={{ background: '#001f4d', color: 'white', padding: '15px 20px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <h3 style={{ margin: 0, fontSize: '1.1rem' }}><i className="fas fa-building" style={{marginRight: '10px', color: '#d4af37'}}></i> {dept}</h3>
                      <i className={`fas fa-chevron-${!collapsedDepts[`att-${dept}`] ? 'up' : 'down'}`}></i>
                    </div>
                    {!collapsedDepts[`att-${dept}`] && (
                      <div style={{ padding: '15px', overflowX: 'auto' }}>
                        {Object.keys(groupedByLecturer).map(lec => (
                          <div key={lec} style={{ marginBottom: '10px', background: 'var(--bg-primary)', borderRadius: '6px', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
                            <div onClick={() => toggleDept(`att-${dept}-${lec}`)} style={{ background: 'var(--bg-secondary)', padding: '10px 15px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)' }}>
                              <h4 style={{ margin: 0, fontSize: '1rem', color: 'var(--text-primary)' }}><i className="fas fa-user" style={{marginRight: '8px', color: '#0369a1'}}></i> {lec}</h4>
                              <i className={`fas fa-chevron-${!collapsedDepts[`att-${dept}-${lec}`] ? 'up' : 'down'}`}></i>
                            </div>
                            {!collapsedDepts[`att-${dept}-${lec}`] && (
                              <div style={{ padding: '15px', overflowX: 'auto', background: 'var(--bg-secondary)' }}>
                                {Object.keys(groupedByLecturer[lec]).map(subj => (
                                  <div key={subj} style={{ marginBottom: '15px', background: 'var(--card-bg)', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
                                    <h5 style={{ margin: 0, padding: '10px 15px', background: '#f8fafc', color: '#0369a1', borderBottom: '1px solid var(--border-color)' }}>
                                      {subj} - {allSubjectsMap[subj] || ''}
                                    </h5>
                                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                      <thead>
                                        <tr style={{ backgroundColor: 'white', borderBottom: '2px solid var(--border-color)' }}>
                                          <th style={{ padding: '15px', color: 'var(--text-secondary)', fontWeight: 'bold' }}>Lecturer</th>
                                          <th style={{ padding: '15px', color: 'var(--text-secondary)', fontWeight: 'bold' }}>ATI / Dept</th>
                                          <th style={{ padding: '15px', color: 'var(--text-secondary)', fontWeight: 'bold' }}>Date</th>
                                          <th style={{ padding: '15px', color: 'var(--text-secondary)', fontWeight: 'bold' }}>Hours</th>
                                          <th style={{ padding: '15px', color: 'var(--text-secondary)', fontWeight: 'bold' }}>Assigned Rate</th>
                                          <th style={{ padding: '15px', color: 'var(--text-secondary)', fontWeight: 'bold' }}>Reg. Status</th>
                                          <th style={{ padding: '15px', color: 'var(--text-secondary)', fontWeight: 'bold' }}>Actions</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {groupedByLecturer[lec][subj].map((att) => {
                                          const attDateObj = new Date(att.date);
                                          const logDateStr = `${attDateObj.getFullYear()}-${attDateObj.getMonth()}-${attDateObj.getDate()}`;
                                          const log = biometricLogs.find(l => {
                                              const lDateObj = new Date(l.date);
                                              const bDate = `${lDateObj.getFullYear()}-${lDateObj.getMonth()}-${lDateObj.getDate()}`;
                                              const lId = l.lecturerId;
                                              return bDate === logDateStr && lId === att.lecturerId?.empId;
                                          });
                                          
                                          const parseTime = (timeStr) => {
                                            if (!timeStr) return 0;
                                            const match = timeStr.trim().match(/(\d+):(\d+)\s*(AM|PM)/i);
                                            if (!match) return 0;
                                            let [_, h, m, ampm] = match;
                                            h = parseInt(h); m = parseInt(m);
                                            if (ampm.toUpperCase() === 'PM' && h < 12) h += 12;
                                            if (ampm.toUpperCase() === 'AM' && h === 12) h = 0;
                                            return h * 60 + m;
                                          };
                                          
                                          let penaltyAmount = 0;
                                          let badge = null;
                                          if (!log) {
                                            badge = <span style={{ padding: '4px 8px', borderRadius: '12px', background: '#fef08a', color: '#a16207', fontSize: '0.75rem', fontWeight: 'bold', display: 'block', marginTop: '5px', width: 'fit-content' }}>⚠️ No Biometric Data</span>;
                                          } else {
                                            const scheduledStartStr = att.timeRange.split('-')[0].trim();
                                            const scheduledStart = parseTime(scheduledStartStr);
                                            const actualStart = parseTime(log.punchInTime);
                                            const delayMins = actualStart - scheduledStart;
                                            
                                            if (delayMins >= 30) {
                                              penaltyAmount = penalty30Min;
                                              badge = <span style={{ padding: '4px 8px', borderRadius: '12px', background: '#fee2e2', color: '#dc2626', fontSize: '0.75rem', fontWeight: 'bold', display: 'block', marginTop: '5px', width: 'fit-content' }}>🔴 Late 30m+ (Penalty: Rs. {penaltyAmount})</span>;
                                            } else if (delayMins >= 15) {
                                              penaltyAmount = penalty15Min;
                                              badge = <span style={{ padding: '4px 8px', borderRadius: '12px', background: '#ffedd5', color: '#c2410c', fontSize: '0.75rem', fontWeight: 'bold', display: 'block', marginTop: '5px', width: 'fit-content' }}>🟠 Late 15m+ (Penalty: Rs. {penaltyAmount})</span>;
                                            } else {
                                              badge = <span style={{ padding: '4px 8px', borderRadius: '12px', background: '#dcfce7', color: '#15803d', fontSize: '0.75rem', fontWeight: 'bold', display: 'block', marginTop: '5px', width: 'fit-content' }}>🟢 Verified</span>;
                                            }
                                          }

                                          return (
                                          <tr key={att._id} style={{ borderBottom: '1px solid var(--border-color)', borderLeft: att.isAdditionalClass ? '4px solid #f97316' : 'none', backgroundColor: att.isAdditionalClass ? '#fffbeb' : 'transparent' }}>
                                            <td style={{ padding: '15px', color: 'var(--text-primary)' }}><strong>{att.lecturerName}</strong>{badge}</td>
                                            <td style={{ padding: '15px', color: 'var(--text-primary)' }}>{att.ati}<br/>{att.department}</td>
                                            <td style={{ padding: '15px', color: 'var(--text-primary)' }}>
                                              {new Date(att.date).toLocaleDateString()}
                                              {att.isAdditionalClass && (
                                                <div style={{ marginTop: '5px' }}>
                                                  <span style={{ background: '#f97316', color: 'white', padding: '2px 6px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 'bold' }}>
                                                    Additional Class: Covers {att.coverUpWeek}
                                                  </span>
                                                </div>
                                              )}
                                            </td>
                                            <td style={{ padding: '15px', color: 'var(--text-primary)' }}><strong>{att.hoursWorked} hrs</strong></td>
                                            <td style={{ padding: '15px', color: '#16a34a', fontWeight: 'bold' }}>
                                              {att.lecturerId?.hourlyRate ? `Rs. ${att.lecturerId.hourlyRate}/=` : 'Not Set'}
                                            </td>
                                            <td style={{ padding: '15px', color: 'var(--text-primary)' }}>
                                              <span style={{ padding: '5px 12px', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 'bold', backgroundColor: att.registrarStatus === 'Pending' ? '#fef08a' : att.registrarStatus === 'Approved' ? '#dcfce7' : att.registrarStatus === 'Modified' ? '#e0f2fe' : '#fee2e2', color: att.registrarStatus === 'Pending' ? '#a16207' : att.registrarStatus === 'Approved' ? '#15803d' : att.registrarStatus === 'Modified' ? '#0284c7' : '#b91c1c' }}>{att.registrarStatus}</span>
                                            </td>
                                            <td style={{ padding: '15px', color: 'var(--text-primary)', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                              {isPaymentPaid(att) ? (
                                                <span style={{ padding: '6px 12px', background: '#dcfce7', color: '#16a34a', borderRadius: '4px', fontWeight: 'bold', fontSize: '0.8rem' }}>
                                                  <i className="fas fa-check-circle" style={{marginRight: '5px'}}></i>Payment Completed
                                                </span>
                                              ) : att.registrarStatus === 'Pending' ? (
                                                <>
                                                  <button onClick={() => handleAttendanceStatusUpdate(att._id, 'Approved', undefined, undefined, penaltyAmount)} style={{ backgroundColor: '#0f766e', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.8rem' }}><i className="fas fa-file-invoice-dollar" style={{marginRight: '5px'}}></i>Submit Payment</button>
                                                  <button onClick={() => { 
                                                    setAttToModify(att); 
                                                    setModifyHours(att.hoursWorked); 
                                                    setIsModifyModalOpen(true); 
                                                  }} style={{ backgroundColor: '#e0f2fe', color: '#0284c7', border: '1px solid #bae6fd', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.8rem' }}>Modify</button>
                                                  <button onClick={() => handleAttendanceStatusUpdate(att._id, 'Rejected')} style={{ backgroundColor: 'transparent', color: '#ef4444', border: '1px solid #fca5a5', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.8rem' }}>Reject</button>
                                                </>
                                              ) : (
                                                <button onClick={() => {
                                                  setAttToRevert(att);
                                                  setRevertReason('');
                                                  setIsRevertModalOpen(true);
                                                }} style={{ backgroundColor: '#fef3c7', color: '#d97706', border: '1px solid #fde68a', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.8rem' }}>
                                                  <i className="fas fa-undo"></i> Change Status
                                                </button>
                                              )}
                                            </td>
                                          </tr>
                                          );
                                        })}
                                      </tbody>
                                    </table>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              });
            })()
          )}
        </div>
      );
    }
    
    else if (activeMenu === 'payments') {
      const payDepartments = [...new Set(payments.map(p => p.department))];
      const filteredPayments = paymentFilterDept === 'All' ? payments : payments.filter(p => p.department === paymentFilterDept);

      return (
        <div className="dashboard-content">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2 style={{ color: '#065f46', margin: 0 }}>System Payment Details</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <label style={{ fontWeight: 'bold', color: 'var(--text-secondary)' }}>Filter Department:</label>
              <select value={paymentFilterDept} onChange={(e) => setPaymentFilterDept(e.target.value)} style={{ padding: '8px 12px', borderRadius: '6px', border: '1px solid var(--border-color)', outline: 'none' }}>
                <option value="All">All Departments</option>
                {payDepartments.map(dept => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>
            </div>
          </div>
          
          {filteredPayments.length === 0 ? (
            <div style={{ background: 'var(--card-bg)', padding: '30px', textAlign: 'center', borderRadius: '8px' }}>
              <p style={{ color: '#666', fontSize: '18px' }}>No payment records found for selected criteria.</p>
            </div>
          ) : (
            (() => {
              const groupedPayments = filteredPayments.reduce((acc, row) => {
                const dept = row.department || 'Other';
                if (!acc[dept]) acc[dept] = [];
                acc[dept].push(row);
                return acc;
              }, {});

              return Object.keys(groupedPayments).map(dept => {
                const groupedByLecturer = groupedPayments[dept].reduce((acc, row) => {
                  const lec = row.lecturerName || 'Unknown';
                  if (!acc[lec]) acc[lec] = [];
                  acc[lec].push(row);
                  return acc;
                }, {});

                return (
                  <div key={dept} style={{ marginBottom: '15px', background: 'var(--card-bg)', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                    <div onClick={() => toggleDept(`pay-${dept}`)} style={{ background: '#001f4d', color: 'white', padding: '15px 20px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <h3 style={{ margin: 0, fontSize: '1.1rem' }}><i className="fas fa-building" style={{marginRight: '10px', color: '#d4af37'}}></i> {dept}</h3>
                      <i className={`fas fa-chevron-${!collapsedDepts[`pay-${dept}`] ? 'up' : 'down'}`}></i>
                    </div>
                    {!collapsedDepts[`pay-${dept}`] && (
                      <div style={{ padding: '15px', overflowX: 'auto' }}>
                        {Object.keys(groupedByLecturer).map(lec => (
                          <div key={lec} style={{ marginBottom: '10px', background: 'var(--bg-primary)', borderRadius: '6px', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
                            <div onClick={() => toggleDept(`pay-${dept}-${lec}`)} style={{ background: 'var(--bg-secondary)', padding: '10px 15px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)' }}>
                              <h4 style={{ margin: 0, fontSize: '1rem', color: 'var(--text-primary)' }}><i className="fas fa-user" style={{marginRight: '8px', color: '#0369a1'}}></i> {lec}</h4>
                              <i className={`fas fa-chevron-${!collapsedDepts[`pay-${dept}-${lec}`] ? 'up' : 'down'}`}></i>
                            </div>
                            {!collapsedDepts[`pay-${dept}-${lec}`] && (
                              <div style={{ overflowX: 'auto' }}>
                                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                  <thead>
                                    <tr style={{ backgroundColor: 'var(--bg-secondary)', borderBottom: '2px solid var(--border-color)' }}>
                                      <th style={{ padding: '15px', color: 'var(--text-secondary)', fontWeight: 'bold' }}>Lecturer</th>
                                      <th style={{ padding: '15px', color: 'var(--text-secondary)', fontWeight: 'bold' }}>Department</th>
                                      <th style={{ padding: '15px', color: 'var(--text-secondary)', fontWeight: 'bold' }}>Week / Period</th>
                                      <th style={{ padding: '15px', color: 'var(--text-secondary)', fontWeight: 'bold' }}>Total Hours</th>
                                      <th style={{ padding: '15px', color: 'var(--text-secondary)', fontWeight: 'bold' }}>Total Paid</th>
                                      <th style={{ padding: '15px', color: 'var(--text-secondary)', fontWeight: 'bold' }}>Status</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {groupedByLecturer[lec].map(payment => (
                                      <tr key={payment._id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                        <td style={{ padding: '15px', color: 'var(--text-primary)' }}><strong>{payment.lecturerName}</strong></td>
                                        <td style={{ padding: '15px', color: 'var(--text-primary)' }}>{payment.department}</td>
                                        <td style={{ padding: '15px', color: 'var(--text-primary)' }}>{payment.week}</td>
                                        <td style={{ padding: '15px', color: 'var(--text-primary)' }}>{payment.hours} hrs</td>
                                        <td style={{ padding: '15px', color: 'var(--text-primary)', fontWeight: 'bold' }}>Rs. {payment.total?.toLocaleString()}/=</td>
                                        <td style={{ padding: '15px', color: 'var(--text-primary)' }}>
                                          <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                                            <span style={{ 
                                              padding: '5px 12px', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 'bold', width: 'fit-content',
                                              backgroundColor: payment.status === 'Paid' ? '#dcfce7' : '#fef08a', 
                                              color: payment.status === 'Paid' ? '#15803d' : '#a16207' 
                                            }}>
                                              {payment.status}
                                            </span>
                                            {payment.status === 'Paid' && payment.paymentDate && (
                                              <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                                                {new Date(payment.paymentDate).toLocaleString()}
                                              </span>
                                            )}
                                          </div>
                                        </td>
                                        <td style={{ padding: '15px', color: 'var(--text-primary)' }}>
                                          <div style={{ display: 'flex', gap: '10px' }}>
                                            {payment.status === 'Ready for Payment' && (
                                              <button 
                                                onClick={() => handlePaymentStatusUpdate(payment._id, 'Paid')}
                                                style={{ backgroundColor: '#15803d', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.8rem' }}
                                              >
                                                Mark as Paid
                                              </button>
                                            )}
                                            {payment.status === 'Paid' && (
                                              <button 
                                                onClick={(e) => handleDownloadPaysheet(payment, e)}
                                                style={{ backgroundColor: '#0ea5e9', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.8rem' }}
                                              >
                                                <i className="fas fa-download" style={{marginRight: '5px'}}></i> Paysheet
                                              </button>
                                            )}
                                          </div>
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
              });
            })()
          )}
        </div>
      );
    }

    else if (activeMenu === 'documents') {
      const approvedPaysheets = payments.filter(p => p.status === 'HOD_Approved' || p.status === 'Paid');

      return (
        <div className="dashboard-content">
          <h2 style={{ color: '#065f46', marginBottom: '20px' }}>Official Documents & Paysheets</h2>
          
          <div style={{ background: 'var(--bg-primary)', padding: '20px', borderRadius: '8px', borderLeft: '4px solid #3b82f6', marginBottom: '25px' }}>
            <h3 style={{ margin: '0 0 10px 0', color: '#1e40af' }}><i className="fas fa-info-circle"></i> Approved Paysheets</h3>
            <p style={{ margin: 0, color: 'var(--text-primary)' }}>You can download the official PDF paysheets for all lecturers whose payments have been approved by the HOD.</p>
          </div>

          {approvedPaysheets.length === 0 ? (
            <div style={{ background: 'var(--card-bg)', padding: '40px', textAlign: 'center', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
              <i className="fas fa-file-invoice-dollar" style={{ fontSize: '3rem', color: '#cbd5e1', marginBottom: '15px' }}></i>
              <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', margin: 0 }}>No approved paysheets available yet.</p>
            </div>
          ) : (
            (() => {
              const groupedDocs = approvedPaysheets.reduce((acc, row) => {
                const dept = row.department || 'Other';
                if (!acc[dept]) acc[dept] = [];
                acc[dept].push(row);
                return acc;
              }, {});

              return Object.keys(groupedDocs).map(dept => {
                const groupedByLecturer = groupedDocs[dept].reduce((acc, row) => {
                  const lec = row.lecturerName || 'Unknown';
                  if (!acc[lec]) acc[lec] = [];
                  acc[lec].push(row);
                  return acc;
                }, {});

                return (
                  <div key={dept} style={{ marginBottom: '15px', background: 'var(--card-bg)', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                    <div onClick={() => toggleDept(`doc-${dept}`)} style={{ background: '#001f4d', color: 'white', padding: '15px 20px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <h3 style={{ margin: 0, fontSize: '1.1rem' }}><i className="fas fa-building" style={{marginRight: '10px', color: '#d4af37'}}></i> {dept}</h3>
                      <i className={`fas fa-chevron-${!collapsedDepts[`doc-${dept}`] ? 'up' : 'down'}`}></i>
                    </div>
                    {!collapsedDepts[`doc-${dept}`] && (
                      <div style={{ padding: '15px' }}>
                        {Object.keys(groupedByLecturer).map(lec => (
                          <div key={lec} style={{ marginBottom: '10px', background: 'var(--bg-primary)', borderRadius: '6px', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
                            <div onClick={() => toggleDept(`doc-${dept}-${lec}`)} style={{ background: 'var(--bg-secondary)', padding: '10px 15px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)' }}>
                              <h4 style={{ margin: 0, fontSize: '1rem', color: 'var(--text-primary)' }}><i className="fas fa-user" style={{marginRight: '8px', color: '#0369a1'}}></i> {lec}</h4>
                              <i className={`fas fa-chevron-${!collapsedDepts[`doc-${dept}-${lec}`] ? 'up' : 'down'}`}></i>
                            </div>
                            {!collapsedDepts[`doc-${dept}-${lec}`] && (
                              <div style={{ padding: '15px' }}>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
                                  {groupedByLecturer[lec].map(sheet => (
                                    <div key={sheet._id} style={{ background: 'var(--card-bg)', padding: '20px', borderRadius: '12px', boxShadow: 'var(--shadow-sm)', borderTop: '4px solid #10b981', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                                      <div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '15px' }}>
                                          <div style={{ background: '#dcfce7', color: '#15803d', padding: '8px', borderRadius: '50%' }}>
                                            <i className="fas fa-file-pdf" style={{ fontSize: '1.2rem' }}></i>
                                          </div>
                                          <span style={{ fontSize: '0.8rem', fontWeight: 'bold', color: 'var(--text-secondary)', background: 'var(--bg-secondary)', padding: '4px 8px', borderRadius: '4px' }}>
                                            {sheet.department}
                                          </span>
                                        </div>
                                        
                                        <h3 style={{ margin: '0 0 5px 0', color: 'var(--text-primary)', fontSize: '1.1rem' }}>{sheet.lecturerName}</h3>
                                        <p style={{ margin: '0 0 10px 0', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{sheet.week}</p>
                                        
                                        <div style={{ background: 'var(--bg-primary)', padding: '10px', borderRadius: '6px', marginBottom: '15px' }}>
                                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px', fontSize: '0.9rem' }}>
                                            <span style={{ color: 'var(--text-secondary)' }}>Status:</span>
                                            <span style={{ fontWeight: 'bold', color: sheet.status === 'Paid' ? '#15803d' : '#a16207' }}>
                                              {sheet.status}
                                            </span>
                                          </div>
                                          {sheet.status === 'Paid' && sheet.paymentDate && (
                                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px', fontSize: '0.9rem' }}>
                                              <span style={{ color: 'var(--text-secondary)' }}>Paid On:</span>
                                              <span style={{ fontWeight: 'bold', color: '#64748b' }}>
                                                {new Date(sheet.paymentDate).toLocaleDateString()}
                                              </span>
                                            </div>
                                          )}
                                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px', fontSize: '0.9rem' }}>
                                            <span style={{ color: 'var(--text-secondary)' }}>Total Hours:</span>
                                            <span style={{ fontWeight: 'bold', color: 'var(--text-primary)' }}>{sheet.hours} hrs</span>
                                          </div>
                                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                                            <span style={{ color: 'var(--text-secondary)' }}>Net Payment:</span>
                                            <span style={{ fontWeight: 'bold', color: '#059669' }}>Rs. {sheet.total?.toLocaleString()}/=</span>
                                          </div>
                                        </div>
                                      </div>
                                      
                                      <button 
                                        onClick={(e) => handleDownloadPaysheet(sheet, e)}
                                        style={{ background: '#3b82f6', color: 'white', border: 'none', padding: '10px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}
                                      >
                                        <i className="fas fa-download"></i> Download PDF
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              });
            })()
          )}
        </div>
      );
    }
    
    return <div className="dashboard-content"><h2>{activeMenu.toUpperCase()} - Coming Soon</h2></div>;
  };

  return (
    <div className="admin-layout">
      {/* Sidebar - Green Theme */}
      <aside className="admin-sidebar" style={{ backgroundColor: '#065f46' }}>
        <div className="sidebar-header" style={{ borderBottom: '1px solid #047857' }}>
          <img src="/images/logo.png" alt="SLIATE" className="sidebar-logo" />
          <h2>Registrar</h2>
        </div>
        <ul className="sidebar-menu">
          <li className={activeMenu === 'dashboard' ? 'active' : ''} onClick={() => setActiveMenu('dashboard')}><i className="fas fa-tachometer-alt"></i> Dashboard</li>
          <li className={activeMenu === 'students' ? 'active' : ''} onClick={() => setActiveMenu('students')}><i className="fas fa-user-graduate"></i> Student Records</li>
          <li className={activeMenu === 'attendance' ? 'active' : ''} onClick={() => setActiveMenu('attendance')}><i className="fas fa-calendar-check"></i> Attendance Review</li>
          <li className={activeMenu === 'payments' ? 'active' : ''} onClick={() => setActiveMenu('payments')}><i className="fas fa-money-bill-wave"></i> Payment Details</li>
          <li className={activeMenu === 'documents' ? 'active' : ''} onClick={() => setActiveMenu('documents')}><i className="fas fa-file-contract"></i> Documents</li>
        </ul>
        <div className="sidebar-footer" onClick={handleLogout}><i className="fas fa-sign-out-alt"></i> Logout</div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div className="topbar-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flex: 1, paddingRight: '20px' }}>
            <div>
              <h1 style={{ margin: 0, fontSize: '1.4rem', color: 'var(--text-primary)' }}>
                {activeMenu === 'dashboard' ? 'Registrar Dashboard Overview' : activeMenu.toUpperCase()}
              </h1>
              <p style={{ margin: 0, color: 'var(--text-secondary)' }}>Registrar Portal</p>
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
              <div style={{ fontSize: '0.8rem', fontWeight: 'normal' }}>Registrar</div>
            </div>
            <div 
              className="profile-circle" 
              style={{ 
                backgroundColor: '#065f46', 
                color: 'white',
                backgroundImage: user.profilePicture ? `url(http://localhost:5000${user.profilePicture})` : 'none',
                backgroundSize: 'cover',
                backgroundPosition: 'center'
              }}
            >
              {!user.profilePicture && <i className="fas fa-user"></i>}
            </div>
          </div>
        </header>
        {renderContent()}
      </main>

      {/* ---------------- MODIFY ATTENDANCE MODAL ---------------- */}
      {isModifyModalOpen && attToModify && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(15, 23, 42, 0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
          <div style={{ backgroundColor: 'var(--card-bg)', padding: '30px', borderRadius: '12px', width: '400px', maxWidth: '90%', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)' }}>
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
              placeholder="e.g. Invalid claim..."
            ></textarea>
            
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button onClick={() => { setIsModifyModalOpen(false); setModifyReason(''); }} style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-secondary)', border: 'none', padding: '8px 15px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}>Cancel</button>
              <button 
                onClick={() => {
                  if(!modifyReason) return Swal.fire("Error", "Reason is required!", "error");
                  handleAttendanceStatusUpdate(attToModify._id, 'Modified', Number(modifyHours), modifyReason);
                  setIsModifyModalOpen(false);
                  setModifyReason('');
                }} 
                style={{ backgroundColor: '#0284c7', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}
              >
                Confirm Modification
              </button>
            </div>
          </div>
        </div>
      )}
      {/* ---------------- REVERT STATUS MODAL ---------------- */}
      {isRevertModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: 'var(--bg-primary)', padding: '30px', borderRadius: '12px', maxWidth: '400px', width: '90%', boxShadow: '0 10px 25px rgba(0,0,0,0.2)' }}>
            <h3 style={{ marginTop: 0, color: 'var(--text-primary)' }}>Change / Revert Status</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '15px' }}>
              You are changing the status for <strong>{attToRevert?.lecturerName}</strong>. This will revert the record back to <strong>Pending</strong>, reverse any associated payments, and notify the Admin.
            </p>
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', color: 'var(--text-secondary)' }}>Reason for Changing Status <span style={{color: 'red'}}>*</span></label>
              <textarea value={revertReason} onChange={(e) => setRevertReason(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid var(--border-color)', outline: 'none', height: '80px', boxSizing: 'border-box' }} placeholder="Provide a detailed reason..."></textarea>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button onClick={() => setIsRevertModalOpen(false)} style={{ background: 'transparent', color: 'var(--text-secondary)', border: '1px solid var(--border-color)', padding: '10px 20px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>Cancel</button>
              <button onClick={handleRevertStatus} style={{ background: '#d97706', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>Confirm Change</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default RegistrarDash;