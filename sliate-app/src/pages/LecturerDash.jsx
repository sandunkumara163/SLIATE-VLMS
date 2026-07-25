import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import '../assets/admin.css';
import ThemeToggle from '../components/ThemeToggle';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import axios from 'axios';
import * as XLSX from 'xlsx';
import UploadNotes from '../components/UploadNotes';
import SubjectProgressBar from '../components/SubjectProgressBar';
import SubmitAttendance from '../components/SubmitAttendance'; 
import ExamApprovals from '../components/ExamApprovals';
import DailyAttendanceLog from '../components/DailyAttendanceLog';

function LecturerDash() {
  const navigate = useNavigate();
  const [activeMenu, setActiveMenu] = useState('dashboard');
  const [myPayments, setMyPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form states for Submitting Hours/Attendance
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [workDone, setWorkDone] = useState('');
  const [hoursWorked, setHoursWorked] = useState('');
  const [subject, setSubject] = useState('');
  const [isAdditionalClass, setIsAdditionalClass] = useState(false);
  const [coverUpWeek, setCoverUpWeek] = useState('');

  useEffect(() => {
    if (startTime && endTime) {
      const start = new Date(`2000-01-01T${startTime}`);
      const end = new Date(`2000-01-01T${endTime}`);
      let diff = (end - start) / (1000 * 60 * 60);
      if (diff < 0) diff += 24;
      setHoursWorked(diff > 0 ? Number(diff.toFixed(2)) : '');
    } else {
      setHoursWorked('');
    }
  }, [startTime, endTime]);
  
  const [myAttendance, setMyAttendance] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [myTimetable, setMyTimetable] = useState([]);

  // States for Manage Marks
  const [marksYear, setMarksYear] = useState('');
  const [marksSubject, setMarksSubject] = useState('');
  const [studentMarksList, setStudentMarksList] = useState([]);
  const [allSubjectsMap, setAllSubjectsMap] = useState({});

  // States for Date/Time and Profile
  const [currentTime, setCurrentTime] = useState(new Date());
  const [profileData, setProfileData] = useState(null);
  const [cvData, setCvData] = useState(null);
  const [isUploadingPic, setIsUploadingPic] = useState(false);
  
  // States for Edit Profile
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [editProfileForm, setEditProfileForm] = useState({});

  // States for Leave Requests
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [isLeaveModalOpen, setIsLeaveModalOpen] = useState(false);
  const [leaveForm, setLeaveForm] = useState({ date: '', subject: '', reason: '' });
  const [collapsedSubjects, setCollapsedSubjects] = useState({});
  const [progressData, setProgressData] = useState({});

  const toggleSubjectCollapse = (subjectCode) => {
    setCollapsedSubjects(prev => ({
      ...prev,
      [subjectCode]: !prev[subjectCode]
    }));
  };

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const user = JSON.parse(localStorage.getItem('user')) || {};
  const ati = user.ati || 'Your ATI';
  const hasMultipleDepts = user.departments && user.departments.length > 1;
  const [activeDepartment, setActiveDepartment] = useState(user.departments?.[0] || user.department || 'Your Department');
  const department = activeDepartment;
  const [deptLoading, setDeptLoading] = useState(false);
  const [currentSemester, setCurrentSemester] = useState('Semester 1');

  useEffect(() => {
    setDeptLoading(true);
    const timer = setTimeout(() => setDeptLoading(false), 800);
    return () => clearTimeout(timer);
  }, [activeDepartment]);

  useEffect(() => {
    // DYNAMIC
    fetchAnnouncements();
    fetchAllSubjects();
  }, [activeDepartment, currentSemester]);

  useEffect(() => {
    // GLOBAL
    fetchMyPayments();
    fetchMyAttendance();
    if(user.id) {
      fetchMyTimetable();
      fetchLeaveRequests();
      fetchProgressData();
    }
    if(user.email) fetchProfileData();
    
    // Fetch Current Semester
    const fetchSemester = async () => {
      try {
        const res = await axios.get('http://localhost:5000/api/auth/settings/gazette');
        if (res.data && res.data.currentActiveSemester) {
          setCurrentSemester(res.data.currentActiveSemester);
        }
      } catch (err) {
        console.error('Error fetching semester:', err);
      }
    };
    fetchSemester();
  }, [user.id, user.email]);

  const fetchProgressData = async () => {
    try {
      const res = await axios.get(`http://localhost:5000/api/attendance/progress/${user.id}`);
      setProgressData(res.data);
    } catch (error) {
      console.error('Error fetching progress:', error);
    }
  };

  const fetchLeaveRequests = async () => {
    try {
      const res = await axios.get(`http://localhost:5000/api/leaves/lecturer/${user.id}`);
      setLeaveRequests(res.data);
    } catch (error) {
      console.error('Error fetching leave requests:', error);
    }
  };

  const handleLeaveSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:5000/api/leaves/request', {
        lecturerId: user.id,
        lecturerName: user.name,
        subject: leaveForm.subject,
        date: leaveForm.date,
        reason: leaveForm.reason,
        department: department,
        ati: ati
      });
      Swal.fire('Success', 'Leave request submitted successfully!', 'success');
      setIsLeaveModalOpen(false);
      setLeaveForm({ date: '', subject: '', reason: '' });
      fetchLeaveRequests();
    } catch (error) {
      Swal.fire('Error', 'Failed to submit leave request.', 'error');
    }
  };

  const fetchProfileData = async () => {
    try {
      const res = await axios.get(`http://localhost:5000/api/lecturer-profile/${user.email}`);
      setProfileData(res.data.lecturer);
      setCvData(res.data.cvData);
      
      // Update local storage if profile picture changed
      if (res.data.lecturer.profilePicture && res.data.lecturer.profilePicture !== user.profilePicture) {
        const updatedUser = { ...user, profilePicture: res.data.lecturer.profilePicture };
        localStorage.setItem('user', JSON.stringify(updatedUser));
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    }
  };

  const handleProfilePictureChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('profilePicture', file);

    try {
      setIsUploadingPic(true);
      const res = await axios.post(`http://localhost:5000/api/lecturer-profile/${user.id}/picture`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      Swal.fire('Success', 'Profile picture updated!', 'success');
      
      // Update local storage
      const updatedUser = { ...user, profilePicture: res.data.profilePicture };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      
      fetchProfileData();
    } catch (error) {
      Swal.fire('Error', 'Failed to upload picture.', 'error');
    } finally {
      setIsUploadingPic(false);
    }
  };

  const handleEditProfileChange = (e) => {
    setEditProfileForm({ ...editProfileForm, [e.target.name]: e.target.value });
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.put(`http://localhost:5000/api/lecturer-profile/update-cv`, editProfileForm);
      setCvData(res.data.cvData);
      setIsEditProfileOpen(false);
      Swal.fire('Success', 'Profile updated successfully!', 'success');
    } catch (error) {
      Swal.fire('Error', 'Failed to update profile.', 'error');
    }
  };

  const fetchAllSubjects = async () => {
    try {
      const res = await axios.get(`http://localhost:5000/api/subjects?department=${department}&ati=${ati}&semester=${currentSemester}`);
      const map = {};
      res.data.forEach(sub => {
        map[sub.subjectCode] = sub.subjectName;
        if (sub.subjectCode) {
            map[sub.subjectCode.replace(/\s+/g, '').toLowerCase()] = sub.subjectName;
        }
      });
      setAllSubjectsMap(map);
    } catch (err) { console.error("Error fetching all subjects", err); }
  };

  const fetchAnnouncements = async () => {
    try {
      const res = await fetch(`http://localhost:5000/api/announcements/active?role=lecturer&department=${department}`);
      if (res.ok) setAnnouncements(await res.json());
    } catch (err) { console.error("Failed to fetch announcements", err); }
  };

  const fetchMyTimetable = async () => {
    try {
      const res = await fetch(`http://localhost:5000/api/timetable?lecturerId=${user.id}`);
      if (res.ok) {
        const data = await res.json();
        setMyTimetable(data);
      }
    } catch (err) { console.error("Failed to fetch timetable", err); }
  };

  const fetchMyPayments = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/payments');
      if (response.ok) {
        const allPayments = await response.json();
        // Lecturer ge matra data filter maduva
        const filtered = allPayments.filter(pay => pay.lecturerName === user.name);
        setMyPayments(filtered);
      }
    } catch (error) {
      console.error("Error fetching payments", error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.dispatchEvent(new Event('authChange'));
    navigate('/login');
  };

  const fetchMyAttendance = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/attendance');
      if (response.ok) {
        const allAtt = await response.json();
        setMyAttendance(allAtt.filter(att => {
          const attId = typeof att.lecturerId === 'object' && att.lecturerId !== null ? att.lecturerId._id : att.lecturerId;
          return attId === user.id;
        }));
      }
    } catch (error) { console.error("Error fetching attendance", error); }
  };

  const handleSubmitAttendance = async (e) => {
    e.preventDefault();
    if (!subject) {
      alert('Please select a subject!');
      return;
    }
    const formatTimeAMPM = (timeStr) => {
      if (!timeStr) return '';
      let [hours, minutes] = timeStr.split(':');
      hours = parseInt(hours);
      const ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12 || 12;
      return `${hours < 10 ? '0'+hours : hours}:${minutes} ${ampm}`;
    };

    const payload = {
      lecturerId: user.id,
      lecturerName: user.name,
      department: user.department || 'Unknown',
      ati: user.ati || 'Unknown',
      subject: subject,
      date,
      timeRange: `${formatTimeAMPM(startTime)} - ${formatTimeAMPM(endTime)}`,
      workDone,
      hoursWorked: Number(hoursWorked),
      isAdditionalClass,
      coverUpWeek
    };

    try {
      const response = await fetch('http://localhost:5000/api/attendance/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        Swal.fire('Success', 'Work hours submitted for HOD approval.', 'success');
        setDate('');
        setStartTime('');
        setEndTime('');
        setWorkDone('');
        setHoursWorked('');
        setIsAdditionalClass(false);
        setCoverUpWeek('');
        fetchMyAttendance();
        setActiveMenu('attendanceHistory');
      } else {
        const data = await response.json();
        Swal.fire('Error', data.message || 'Submission failed.', 'error');
      }
    } catch (error) {
      Swal.fire('Error', 'Server connection failed.', 'error');
    }
  };

  const fetchStudentMarks = async (selectedSubject, selectedYear) => {
    try {
      const res = await fetch(`http://localhost:5000/api/class-marks?lecturerId=${user.id}&subject=${selectedSubject}&year=${selectedYear}&department=${activeDepartment}`);
      if (res.ok) {
        const data = await res.json();
        if (data.length > 0 && data[0].students) {
          setStudentMarksList(data[0].students);
        } else {
          setStudentMarksList([]);
        }
      }
    } catch (err) { console.error("Failed to fetch marks", err); }
  };

  useEffect(() => {
    if (marksSubject && marksYear) {
      fetchStudentMarks(marksSubject, marksYear);
    }
  }, [marksSubject, marksYear, activeDepartment]);

  const handleSaveMarks = async () => {
    if (!marksSubject || !marksYear) return Swal.fire('Error', 'Please select a subject and year', 'error');
    try {
      const payload = {
        lecturerId: user.id,
        lecturerName: user.name,
        subject: marksSubject,
        year: marksYear,
        department: user.department || 'Unknown',
        ati: user.ati || 'Unknown',
        students: studentMarksList
      };
      const response = await fetch('http://localhost:5000/api/class-marks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (response.ok) {
        Swal.fire('Success', 'Marks saved successfully!', 'success');
      } else {
        Swal.fire('Error', 'Failed to save marks.', 'error');
      }
    } catch (err) { Swal.fire('Error', 'Server connection failed.', 'error'); }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const dataBuffer = new Uint8Array(evt.target.result);
      const wb = XLSX.read(dataBuffer, { type: 'array' });
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const data = XLSX.utils.sheet_to_json(ws);
      
      const importedStudents = data.map(row => {
        const keys = Object.keys(row);
        const indexKey = keys.find(k => {
          const normalized = k.toUpperCase().replace(/\s/g, '');
          return normalized === 'INDEXNUMBER' || normalized === 'INDEX' || normalized.includes('INDEX');
        });
        
        let rawIndex = indexKey ? String(row[indexKey]) : '';
        rawIndex = rawIndex.replace(/[\u009A\u0161]/g, 'K')
                           .replace(/[\u0091\u2018]/g, 'A')
                           .replace(/[\u0095\u2022]/g, 'N')
                           .replace(/[\u0099\u2122]/g, 'I')
                           .replace(/[\u00A4]/g, 'T');
        
        let cleanIndex = rawIndex.normalize('NFKC').replace(/\s+/g, '').replace(/[^\x20-\x7E]/g, '').toUpperCase();
        
        if (cleanIndex.startsWith('//')) {
            cleanIndex = 'KAN/IT/' + cleanIndex.substring(2);
        } else if (cleanIndex.startsWith('/')) {
            cleanIndex = 'KAN/' + cleanIndex.substring(1);
        }
        
        return {
          studentIndex: cleanIndex,
          assignmentMark: 0,
          subjectMark: 0
        };
      }).filter(row => row.studentIndex !== '');

      setStudentMarksList([...studentMarksList, ...importedStudents]);
    };
    reader.readAsArrayBuffer(file);
    e.target.value = null; 
  };

  const handleLoadRegisteredStudents = async () => {
    if (!marksYear || !marksSubject) {
      return Swal.fire('Error', 'Please select Year and Subject first', 'warning');
    }
    try {
      const res = await fetch(`http://localhost:5000/api/students?ati=${user.ati}`);
      if (res.ok) {
        const allStudents = await res.json();
        const filtered = allStudents
          .filter(s => s.department === department && s.year === marksYear)
          .sort((a, b) => a.studentIndex.localeCompare(b.studentIndex));
          
        if (filtered.length === 0) {
          return Swal.fire('Info', 'No registered students found for this Year and Department.', 'info');
        }

        const existingIndexes = studentMarksList.map(st => st.studentIndex);
        const newStudents = filtered
          .filter(s => !existingIndexes.includes(s.studentIndex))
          .map(s => ({
            studentIndex: s.studentIndex,
            name: s.name,
            assignmentMark: 0,
            subjectMark: 0
          }));
          
        if (newStudents.length === 0) {
           return Swal.fire('Info', 'All registered students are already in the list.', 'info');
        }

        setStudentMarksList([...studentMarksList, ...newStudents]);
        Swal.fire('Success', `Loaded ${newStudents.length} registered students!`, 'success');
      } else {
        Swal.fire('Error', 'Failed to fetch registered students', 'error');
      }
    } catch (error) {
      console.error(error);
      Swal.fire('Error', 'Server error while fetching students', 'error');
    }
  };

  const handleAddStudentRow = () => {
    setStudentMarksList([...studentMarksList, { studentIndex: '', assignmentMark: 0, subjectMark: 0 }]);
  };

  const handleStudentMarkChange = (index, field, value) => {
    const newList = [...studentMarksList];
    newList[index][field] = value;
    setStudentMarksList(newList);
  };

  const handleRemoveStudentRow = (index) => {
    const newList = [...studentMarksList];
    newList.splice(index, 1);
    setStudentMarksList(newList);
  };

  const downloadAssignmentMarksPDF = () => {
    const doc = new jsPDF();
    doc.setFont("helvetica");
    const subjectName = allSubjectsMap[marksSubject] || '';
    doc.text(`Assignment Marks - ${marksSubject} ${subjectName ? '- ' + subjectName : ''} (${marksYear})`, 14, 20);
    const tableColumn = ["Student Index", "Assignment Mark"];
    const tableRows = [];
    studentMarksList.forEach(st => {
      const cleanIndex = String(st.studentIndex).replace(/[^a-zA-Z0-9/]/g, '').toUpperCase();
      tableRows.push([cleanIndex, st.assignmentMark]);
    });
    autoTable(doc, { head: [tableColumn], body: tableRows, startY: 30 });
    doc.save(`Assignment_Marks_${marksSubject}_${marksYear}.pdf`);
  };

  const downloadSubjectMarksPDF = () => {
    const doc = new jsPDF();
    doc.setFont("helvetica");
    const subjectName = allSubjectsMap[marksSubject] || '';
    doc.text(`Subject Marks - ${marksSubject} ${subjectName ? '- ' + subjectName : ''} (${marksYear})`, 14, 20);
    const tableColumn = ["Student Index", "Subject Mark"];
    const tableRows = [];
    studentMarksList.forEach(st => {
      const cleanIndex = String(st.studentIndex).replace(/[^a-zA-Z0-9/]/g, '').toUpperCase();
      tableRows.push([cleanIndex, st.subjectMark]);
    });
    autoTable(doc, { head: [tableColumn], body: tableRows, startY: 30 });
    doc.save(`Subject_Marks_${marksSubject}_${marksYear}.pdf`);
  };

  const downloadBlankSheetPDF = async () => {
    if (!marksYear || !marksSubject) {
      return Swal.fire('Error', 'Please select Year and Subject first', 'error');
    }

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
    doc.text(`DEPARTMENT - ${user.department?.toUpperCase() || ''}`, pageWidth - 40, 70, { align: 'right' });
    doc.text(`YEAR - ${marksYear.toUpperCase()}`, 40, 90);
    doc.text(`SUBJECT - ${marksSubject.toUpperCase()}`, pageWidth - 40, 90, { align: 'right' });

    const tableHead = [['No', 'Index Number', 'Name', '', '', '', '', '', '']];
    const tableRows = studentMarksList.map((s, i) => [
      i + 1,
      String(s.studentIndex).replace(/[^a-zA-Z0-9/]/g, '').toUpperCase(),
      studentsMap[s.studentIndex] || s.name || '',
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
    doc.save(`Blank_Sheet_${marksSubject}_${marksYear}.pdf`);
  };

  const downloadTimetablePDF = () => {
    const doc = new jsPDF('landscape');
    const title = `My Assigned Timetable - ${user.name}`;
    doc.text(title, 14, 15);

    const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const TIME_SLOTS = ["08:30 - 09:30", "09:30 - 10:30", "10:30 - 11:30", "11:30 - 12:30", "13:00 - 14:00", "14:00 - 15:00", "15:00 - 16:00", "16:00 - 17:00"];

    const tableData = [];
    TIME_SLOTS.forEach((time, idx) => {
      if (idx === 4) {
        tableData.push(['12:30 - 13:00', 'INTERVAL', 'INTERVAL', 'INTERVAL', 'INTERVAL', 'INTERVAL', 'INTERVAL', 'INTERVAL']);
      }
      const row = [time];
      DAYS.forEach(day => {
        const safeTimetable = Array.isArray(myTimetable) ? myTimetable : [];
        const entries = safeTimetable.filter(t => t.day === day && `${t.startTime} - ${t.endTime}` === time);
        if (entries.length > 0) {
          const cellText = entries.map(e => `${e.subject} (Yr ${e.year})`).join('\n');
          row.push(cellText);
        } else {
          row.push('-');
        }
      });
      tableData.push(row);
    });

    autoTable(doc, {
      head: [['Time', ...DAYS]],
      body: tableData,
      startY: 20,
      styles: { fontSize: 9, halign: 'center', valign: 'middle' },
      headStyles: { fillColor: [76, 29, 149] },
      theme: 'grid'
    });

    doc.save(`${user.name}_Timetable.pdf`);
  };

  // --- RENDER CONTENT ---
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
    doc.text(`Lecturer Name: ${sheet.lecturerName || user.name}`, 14, 50);
    doc.text(`ATI / Campus: ${sheet.ati}`, 14, 60);
    doc.text(`Department: ${sheet.department}`, 14, 70);
    doc.text(`Period / Week: ${sheet.week}`, 14, 80);
    
    let currentY = 90;
    if (sheet.paymentDate && sheet.status === 'Paid') {
      doc.text(`Date Paid: ${new Date(sheet.paymentDate).toLocaleString()}`, 14, currentY);
      currentY += 10;
    }
    
    doc.text(`Status: ${sheet.status}`, 14, currentY);

    autoTable(doc, {
      startY: currentY + 10,
      head: [['Description', 'Value']],
      body: (() => {
        const calculatedGross = sheet.hours * sheet.rate;
        const derivedPenalty = calculatedGross - sheet.total;
        const actualPenalty = sheet.penaltyAmount || (derivedPenalty > 0 ? derivedPenalty : 0);
        const actualGross = sheet.total + actualPenalty;

        const bodyRows = [
          ['Total Hours Worked', `${sheet.hours} hours`],
          ['Hourly Rate', `Rs. ${sheet.rate}/=`],
          ['Total Gross Payment', `Rs. ${actualGross.toLocaleString()}/=`],
        ];
        if (actualPenalty > 0) {
          bodyRows.push(['Late Arrival Penalty', `- Rs. ${actualPenalty.toLocaleString()}/=`]);
        }
        bodyRows.push(['Final Net Payment', `Rs. ${sheet.total.toLocaleString()}/=`]);
        
        return bodyRows;
      })(),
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

    doc.save(`Paysheet_${sheet.lecturerName || user.name}_${sheet.week}.pdf`);
  };

  const renderContent = () => {
    const isGlobalPage = activeMenu === 'timetable' || activeMenu === 'attendanceHistory' || activeMenu === 'paymentHistory';
    if (deptLoading && !isGlobalPage) {
      return (
        <div style={{...contentStyle, display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh'}}>
          <div style={{ textAlign: 'center' }}>
            <i className="fas fa-spinner fa-spin" style={{ fontSize: '3rem', color: '#8b5cf6', marginBottom: '15px' }}></i>
            <h3 style={{ color: 'var(--text-secondary)' }}>Loading Context...</h3>
          </div>
        </div>
      );
    }

    if (activeMenu === 'dashboard') {
      const totalEarned = myPayments.filter(p => p.status === 'Paid').reduce((acc, curr) => acc + curr.total, 0);
      const pendingHours = myPayments.filter(p => p.status === 'Pending').reduce((acc, curr) => acc + curr.hours, 0);
      const approvedAmount = myPayments.filter(p => p.status === 'HOD_Approved').reduce((acc, curr) => acc + curr.total, 0);

      const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

      return (
        <div style={contentStyle}>
          {announcements.length > 0 && (
            <div style={{ marginBottom: '25px' }}>
              {announcements.map(ann => {
                const isAdmin = ann.authorRole === 'Admin';
                const bgColor = isAdmin ? '#e0e7ff' : '#ccfbf1';
                const borderColor = isAdmin ? '#4f46e5' : '#0d9488';
                const iconColor = isAdmin ? '#4f46e5' : '#0d9488';
                const titleColor = isAdmin ? '#3730a3' : '#115e59';
                const textColor = isAdmin ? '#312e81' : '#134e4a';
                const badgeText = isAdmin ? 'Global Notice' : 'Department Notice';

                return (
                  <div key={ann._id} style={{ background: bgColor, borderLeft: `4px solid ${borderColor}`, padding: '15px 20px', borderRadius: '6px', marginBottom: '10px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '5px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <i className="fas fa-bullhorn" style={{ color: iconColor, fontSize: '1.2rem' }}></i>
                        <h3 style={{ margin: 0, color: titleColor, fontSize: '1.1rem' }}>{ann.title}</h3>
                      </div>
                      <span style={{ background: borderColor, color: 'white', padding: '3px 10px', borderRadius: '12px', fontSize: '0.7rem', fontWeight: 'bold' }}>{badgeText}</span>
                    </div>
                    <p style={{ margin: 0, color: textColor, paddingLeft: '32px', whiteSpace: 'pre-wrap' }}>{ann.message}</p>
                  </div>
                );
              })}
            </div>
          )}
          <h2 style={{ color: '#4c1d95', marginBottom: '20px' }}>My Overview</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px', marginBottom: '30px' }}>
            <div style={{...statCardStyle, borderTop: '4px solid #8b5cf6'}}>
              <h3 style={{ fontSize: '2rem', margin: '0 0 10px 0', color: 'var(--text-primary)' }}>Rs. {totalEarned.toLocaleString()}/=</h3>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontWeight: 'bold' }}>Total Earned (Paid)</p>
            </div>
            <div style={{...statCardStyle, borderTop: '4px solid #f59e0b'}}>
              <h3 style={{ fontSize: '2rem', margin: '0 0 10px 0', color: 'var(--text-primary)' }}>{pendingHours} Hrs</h3>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontWeight: 'bold' }}>Pending Approval</p>
            </div>
            <div style={{...statCardStyle, borderTop: '4px solid #10b981'}}>
              <h3 style={{ fontSize: '2rem', margin: '0 0 10px 0', color: 'var(--text-primary)' }}>Rs. {approvedAmount.toLocaleString()}/=</h3>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontWeight: 'bold' }}>Ready for Payment</p>
            </div>
            <div style={{...statCardStyle, borderTop: '4px solid #06b6d4'}}>
              <h3 style={{ fontSize: '2rem', margin: '0 0 10px 0', color: 'var(--text-primary)' }}>{profileData?.hourlyRate ? `Rs. ${profileData.hourlyRate} / hr` : 'Pending'}</h3>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontWeight: 'bold' }}>Approved Hourly Rate</p>
            </div>
          </div>

          <div style={{ background: 'var(--card-bg)', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)', marginBottom: '30px' }}>
            <h3 style={{ marginTop: 0, color: 'var(--text-primary)', marginBottom: '20px' }}>Subject Coverage Progress</h3>
            {Object.keys(progressData).length > 0 ? (
              Object.keys(progressData).map(subjCode => (
                <SubjectProgressBar 
                  key={subjCode}
                  subjectName={`${subjCode} - ${allSubjectsMap[subjCode] || allSubjectsMap[subjCode.replace(/\s+/g, '').toLowerCase()] || ''}`}
                  completedHours={progressData[subjCode].completedHours}
                  totalHours={progressData[subjCode].totalSemesterHours}
                />
              ))
            ) : (
              <p style={{ color: 'var(--text-secondary)' }}>No approved attendance records yet.</p>
            )}
          </div>

          <div style={{ background: 'var(--card-bg)', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)', marginBottom: '30px' }}>
            <h3 style={{ marginTop: 0, color: 'var(--text-primary)' }}>Welcome to Lecturer Portal</h3>
            <p style={{ color: 'var(--text-secondary)' }}>Here you can submit your weekly working hours and check the payment status.</p>
            <button onClick={() => setActiveMenu('submitAttendance')} style={primaryBtnStyle}>Submit New Attendance</button>
          </div>

          <h2 style={{ color: '#4c1d95', marginBottom: '20px' }}>My Weekly Schedule</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}>
            {daysOfWeek.map(day => {
              const dayClasses = (Array.isArray(myTimetable) ? myTimetable : []).filter(t => t.day === day).sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
              if (dayClasses.length === 0) return null;
              
              return (
                <div key={day} style={{ background: 'var(--card-bg)', borderRadius: '8px', padding: '15px', borderTop: '4px solid #6366f1', boxShadow: 'var(--shadow-sm)' }}>
                  <h3 style={{ marginTop: 0, marginBottom: '15px', color: 'var(--text-primary)', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>
                    <i className="far fa-calendar-alt" style={{ marginRight: '8px', color: '#6366f1' }}></i>{day}
                  </h3>
                  {dayClasses.map(cls => (
                    <div key={cls._id} style={{ background: 'var(--bg-secondary)', padding: '10px', borderRadius: '6px', marginBottom: '10px', borderLeft: '3px solid #10b981' }}>
                      <div style={{ fontWeight: 'bold', color: 'var(--text-primary)', fontSize: '0.95rem' }}>{cls.subject}</div>
                      <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '4px' }}>
                        <i className="far fa-clock" style={{ marginRight: '5px' }}></i>
                        {cls.startTime} - {cls.endTime}
                      </div>
                      <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginTop: '4px' }}>
                        Year {cls.year}
                      </div>
                    </div>
                  ))}
                </div>
              );
            })}
            {(Array.isArray(myTimetable) ? myTimetable : []).length === 0 && (
              <div style={{ color: 'var(--text-secondary)', padding: '10px' }}>No classes assigned yet.</div>
            )}
          </div>
        </div>
      );
    } 
    
    // ----------------------------------------------------
    // අලුත් Component එක Render වෙන තැන 👇
    // ----------------------------------------------------
    else if (activeMenu === 'studentAttendance') {
      const safeTimetable = Array.isArray(myTimetable) ? myTimetable : [];
      const uniqueSubjects = safeTimetable.reduce((acc, curr) => {
        if (allSubjectsMap[curr.subject] || allSubjectsMap[curr.subject.replace(/\s+/g, '').toLowerCase()]) {
          if (!acc.find(item => item.subject === curr.subject)) {
            acc.push({ subject: curr.subject, year: curr.year });
          }
        }
        return acc;
      }, []);

      return (
        <div style={contentStyle}>
          <SubmitAttendance lecturerId={user.id} department={department} ati={ati} semester={currentSemester} uniqueSubjects={uniqueSubjects} allSubjectsMap={allSubjectsMap} />
        </div>
      );
    }
    else if (activeMenu === 'examApprovals') {
      const safeTimetable = Array.isArray(myTimetable) ? myTimetable : [];
      const uniqueSubjects = safeTimetable.reduce((acc, curr) => {
        if (allSubjectsMap[curr.subject] || allSubjectsMap[curr.subject.replace(/\s+/g, '').toLowerCase()]) {
          if (!acc.find(item => item.subject === curr.subject)) {
            acc.push({ subject: curr.subject, year: curr.year });
          }
        }
        return acc;
      }, []);

      return (
        <div style={contentStyle}>
          <ExamApprovals department={activeDepartment} semester={currentSemester} uniqueSubjects={uniqueSubjects} allSubjectsMap={allSubjectsMap} />
        </div>
      );
    }
    else if (activeMenu === 'dailyAttendanceLog') {
      const safeTimetable = Array.isArray(myTimetable) ? myTimetable : [];
      const uniqueSubjects = safeTimetable.reduce((acc, curr) => {
        if (allSubjectsMap[curr.subject] || allSubjectsMap[curr.subject.replace(/\s+/g, '').toLowerCase()]) {
          if (!acc.find(item => item.subject === curr.subject)) {
            acc.push({ subject: curr.subject, year: curr.year });
          }
        }
        return acc;
      }, []);

      return (
        <div style={contentStyle}>
          <DailyAttendanceLog department={activeDepartment} semester={currentSemester} uniqueSubjects={uniqueSubjects} allSubjectsMap={allSubjectsMap} />
        </div>
      );
    }

    else if (activeMenu === 'submitAttendance') {
      const safeTimetable = Array.isArray(myTimetable) ? myTimetable : [];
      const safeAttendance = Array.isArray(myAttendance) ? myAttendance : [];
      const uniqueSubjects = [...new Set(safeTimetable.map(t => t.subject))]
        .filter(Boolean)
        .filter(sub => allSubjectsMap[sub] || allSubjectsMap[sub.replace(/\s+/g, '').toLowerCase()]);
      
      const attendanceBySubject = safeAttendance.reduce((acc, att) => {
        if (!acc[att.subject]) acc[att.subject] = [];
        acc[att.subject].push(att);
        return acc;
      }, {});
      
      const workedSubjects = Object.keys(attendanceBySubject);

      return (
        <div style={contentStyle}>
          <h2 style={{ color: '#4c1d95', marginBottom: '20px' }}>Submit Lecturer Work Hours</h2>
          
          <div style={{ display: 'flex', gap: '30px', flexWrap: 'wrap' }}>
            {/* Form Section */}
            <div style={{ flex: '1 1 400px', background: 'var(--card-bg)', padding: '30px', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
              <form onSubmit={handleSubmitAttendance}>
                <div style={{ marginBottom: '15px' }}>
                  <label style={labelStyle}>Subject</label>
                  <select required value={subject} onChange={(e) => setSubject(e.target.value)} style={inputStyle}>
                    <option value="" disabled>Select Assigned Subject</option>
                    {uniqueSubjects.map(sub => (
                      <option key={sub} value={sub}>{sub} - {allSubjectsMap[sub] || allSubjectsMap[sub.replace(/\s+/g, '').toLowerCase()] || 'Unknown Subject'}</option>
                    ))}
                  </select>
                </div>
                <div style={{ marginBottom: '15px' }}>
                  <label style={labelStyle}>Date</label>
                  <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} style={inputStyle} />
                </div>
                <div style={{ marginBottom: '15px', display: 'flex', gap: '15px' }}>
                  <div style={{ flex: 1 }}>
                    <label style={labelStyle}>Start Time</label>
                    <input type="time" required value={startTime} onChange={(e) => setStartTime(e.target.value)} style={inputStyle} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={labelStyle}>End Time</label>
                    <input type="time" required value={endTime} onChange={(e) => setEndTime(e.target.value)} style={inputStyle} />
                  </div>
                </div>
                <div style={{ marginBottom: '15px' }}>
                  <label style={labelStyle}>Work Done</label>
                  <textarea required value={workDone} onChange={(e) => setWorkDone(e.target.value)} placeholder="Topics covered or tasks completed" style={{...inputStyle, height: '80px'}}></textarea>
                </div>
                <div style={{ marginBottom: '15px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', color: 'var(--text-primary)', fontWeight: 'bold' }}>
                    <input type="checkbox" checked={isAdditionalClass} onChange={(e) => setIsAdditionalClass(e.target.checked)} style={{ width: '18px', height: '18px', accentColor: '#4c1d95' }} />
                    This is an Additional/Make-up Class
                  </label>
                </div>
                {isAdditionalClass && (
                  <div style={{ marginBottom: '15px' }}>
                    <label style={labelStyle}>Missed Week / Covered Week</label>
                    <input type="text" required value={coverUpWeek} onChange={(e) => setCoverUpWeek(e.target.value)} placeholder="e.g. Week 3 (May 10 - May 16)" style={inputStyle} />
                  </div>
                )}
                <div style={{ marginBottom: '25px' }}>
                  <label style={labelStyle}>Total Hours</label>
                  <input type="number" readOnly value={hoursWorked} placeholder="Auto-calculated" style={{...inputStyle, backgroundColor: 'var(--bg-secondary)', cursor: 'not-allowed'}} />
                </div>
                <button type="submit" style={{...primaryBtnStyle, width: '100%'}}>Submit Work Hours to HOD</button>
              </form>
            </div>

            {/* Report Section */}
            <div style={{ flex: '2 1 500px', background: 'var(--card-bg)', padding: '30px', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', maxHeight: '750px', overflowY: 'auto' }}>
              <h3 style={{ marginTop: 0, color: 'var(--text-primary)', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px', position: 'sticky', top: 0, background: 'var(--card-bg)', zIndex: 10 }}>
                Daily Work Report (All Subjects)
              </h3>
              
              {workedSubjects.length > 0 ? workedSubjects.map(subj => (
                <div key={subj} style={{ marginBottom: '15px', border: '1px solid var(--border-color)', borderRadius: '8px', overflow: 'hidden' }}>
                  <div 
                    onClick={() => toggleSubjectCollapse(subj)}
                    style={{ background: 'var(--bg-secondary)', padding: '12px 15px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 'bold', color: 'var(--text-primary)' }}
                  >
                    <div>{subj} - {allSubjectsMap[subj] || allSubjectsMap[subj.replace(/\s+/g, '').toLowerCase()] || 'Unknown Subject'}</div>
                    <i className={`fas fa-chevron-${collapsedSubjects[subj] ? 'down' : 'up'}`}></i>
                  </div>
                  
                  {!collapsedSubjects[subj] && (
                    <div style={{ padding: '15px', background: 'var(--card-bg)' }}>
                      <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                          <thead>
                            <tr style={{ borderBottom: '2px solid var(--border-color)' }}>
                              <th style={{ padding: '8px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Date & Time</th>
                              <th style={{ padding: '8px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Work Done</th>
                              <th style={{ padding: '8px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {attendanceBySubject[subj].map((att) => (
                              <tr key={att._id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                <td style={{ padding: '8px', color: 'var(--text-secondary)' }}>
                                  <div style={{ fontWeight: 'bold' }}>{new Date(att.date).toLocaleDateString()}</div>
                                  <div style={{ fontSize: '0.85rem' }}>{att.timeRange}</div>
                                </td>
                                <td style={{ padding: '8px', color: 'var(--text-primary)', maxWidth: '200px' }}>{att.workDone}</td>
                                <td style={{ padding: '8px' }}>
                                  <span style={statusBadgeStyle(att.hodStatus)}>{att.hodStatus}</span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )) : (
                <div style={{ color: 'var(--text-secondary)', fontStyle: 'italic', marginTop: '20px', textAlign: 'center' }}>
                  No work recorded for any subject yet.
                </div>
              )}
            </div>
          </div>
        </div>
      );
    }

    else if (activeMenu === 'attendanceHistory') {
      return (
        <div style={contentStyle}>
          <h2 style={{ color: '#4c1d95', marginBottom: '20px' }}>My Attendance History</h2>
          <div style={{ backgroundColor: 'var(--card-bg)', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ backgroundColor: 'var(--bg-primary)', borderBottom: '2px solid var(--border-color)' }}>
                  <th style={thStyle}>Date & Time</th>
                  <th style={thStyle}>Subject</th>
                  <th style={thStyle}>Work Done</th>
                  <th style={thStyle}>Hours</th>
                  <th style={thStyle}>HOD Status</th>
                  <th style={thStyle}>Registrar Status</th>
                </tr>
              </thead>
              <tbody>
                {myAttendance.length > 0 ? myAttendance.map((att) => (
                  <tr key={att._id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={tdStyle}>{new Date(att.date).toLocaleDateString()}<br/>{att.timeRange}</td>
                    <td style={{...tdStyle, fontWeight: 'bold', color: '#0369a1'}}>{att.subject}<br/><span style={{fontSize: '0.85rem', color: 'var(--text-secondary)'}}>{allSubjectsMap[att.subject] || allSubjectsMap[att.subject.replace(/\s+/g, '').toLowerCase()] || ''}</span></td>
                    <td style={{...tdStyle, maxWidth: '250px'}}>{att.workDone}</td>
                    <td style={tdStyle}><strong>{att.hoursWorked} hrs</strong></td>
                    <td style={tdStyle}>
                      <span style={statusBadgeStyle(att.hodStatus)}>{att.hodStatus}</span>
                    </td>
                    <td style={tdStyle}>
                      <span style={statusBadgeStyle(att.registrarStatus)}>{att.registrarStatus}</span>
                    </td>
                  </tr>
                )) : (
                  <tr><td colSpan="6" style={{ textAlign: 'center', padding: '20px', color: 'var(--text-secondary)' }}>No attendance records found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    else if (activeMenu === 'manageMarks') {
      const safeTimetable = Array.isArray(myTimetable) ? myTimetable : [];
      const departmentTimetable = safeTimetable.filter(t => allSubjectsMap[t.subject] || allSubjectsMap[t.subject.replace(/\s+/g, '').toLowerCase()]);
      const uniqueYears = [...new Set(departmentTimetable.map(t => t.year))].filter(Boolean);
      const filteredTimetable = marksYear ? departmentTimetable.filter(t => t.year === marksYear) : departmentTimetable;
      const uniqueSubjects = [...new Set(filteredTimetable.map(t => t.subject))].filter(Boolean);

      return (
        <div style={contentStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2 style={{ color: '#4c1d95', margin: 0 }}>Manage Student Marks</h2>
            <button onClick={handleSaveMarks} style={primaryBtnStyle}><i className="fas fa-save"></i> Save Marks</button>
          </div>

          <div style={{ background: 'var(--card-bg)', padding: '20px', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', marginBottom: '20px', display: 'flex', gap: '20px' }}>
            <div style={{ flex: 1 }}>
              <label style={labelStyle}>Year</label>
              <select value={marksYear} onChange={(e) => { setMarksYear(e.target.value); setMarksSubject(''); setStudentMarksList([]); }} style={inputStyle}>
                <option value="" disabled>Select Year</option>
                {uniqueYears.map(yr => <option key={yr} value={yr}>{yr}</option>)}
              </select>
            </div>
            <div style={{ flex: 1 }}>
              <label style={labelStyle}>Subject</label>
              <select value={marksSubject} onChange={(e) => setMarksSubject(e.target.value)} style={inputStyle}>
                <option value="" disabled>Select Subject</option>
                {uniqueSubjects.map(sub => <option key={sub} value={sub}>{sub}</option>)}
              </select>
            </div>
          </div>

          {marksSubject && marksYear ? (
            <div style={{ backgroundColor: 'var(--card-bg)', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', overflow: 'hidden', padding: '20px' }}>
              <div style={{ display: 'flex', marginBottom: '15px', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                  <button onClick={handleLoadRegisteredStudents} style={{...primaryBtnStyle, backgroundColor: '#8b5cf6', padding: '6px 10px', fontSize: '0.85rem'}}><i className="fas fa-users"></i> Load Students</button>
                  <button onClick={handleAddStudentRow} style={{...primaryBtnStyle, backgroundColor: '#10b981', padding: '6px 10px', fontSize: '0.85rem'}}><i className="fas fa-plus"></i> Add Student</button>
                  <label style={{...primaryBtnStyle, backgroundColor: '#3b82f6', display: 'flex', alignItems: 'center', cursor: 'pointer', padding: '6px 10px', fontSize: '0.85rem', margin: 0}}>
                    <i className="fas fa-upload" style={{marginRight: '5px'}}></i> Import CSV/Excel
                    <input type="file" accept=".csv, .xlsx" onChange={handleFileUpload} style={{ display: 'none' }} />
                  </label>
                  <button onClick={downloadAssignmentMarksPDF} style={{...primaryBtnStyle, backgroundColor: '#f59e0b', padding: '6px 10px', fontSize: '0.85rem'}}><i className="fas fa-file-pdf"></i> Assignment PDF</button>
                  <button onClick={downloadSubjectMarksPDF} style={{...primaryBtnStyle, backgroundColor: '#f59e0b', padding: '6px 10px', fontSize: '0.85rem'}}><i className="fas fa-file-pdf"></i> Subject PDF</button>
                  <button onClick={downloadBlankSheetPDF} style={{...primaryBtnStyle, backgroundColor: '#0ea5e9', padding: '6px 10px', fontSize: '0.85rem'}}><i className="fas fa-file-pdf"></i> Blank Sheet</button>
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ backgroundColor: 'var(--bg-primary)', borderBottom: '2px solid var(--border-color)' }}>
                    <th style={thStyle}>Student Index Number</th>
                    <th style={thStyle}>Assignment Mark</th>
                    <th style={thStyle}>Subject Mark</th>
                    <th style={thStyle}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {studentMarksList.map((st, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td style={tdStyle}>
                        <input type="text" placeholder="e.g. KAN/IT/2021/F/0001" value={st.studentIndex} onChange={(e) => handleStudentMarkChange(idx, 'studentIndex', e.target.value)} style={{...inputStyle, padding: '8px'}} />
                      </td>
                      <td style={tdStyle}>
                        <input type="number" value={st.assignmentMark} onChange={(e) => handleStudentMarkChange(idx, 'assignmentMark', e.target.value)} style={{...inputStyle, padding: '8px', width: '100px'}} />
                      </td>
                      <td style={tdStyle}>
                        <input type="number" value={st.subjectMark} onChange={(e) => handleStudentMarkChange(idx, 'subjectMark', e.target.value)} style={{...inputStyle, padding: '8px', width: '100px'}} />
                      </td>
                      <td style={tdStyle}>
                        <button onClick={() => handleRemoveStudentRow(idx)} style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '1.2rem' }}><i className="fas fa-times-circle"></i></button>
                      </td>
                    </tr>
                  ))}
                  {studentMarksList.length === 0 && (
                    <tr><td colSpan="5" style={{ textAlign: 'center', padding: '20px', color: 'var(--text-secondary)' }}>No students added yet. Click "Add Student" to start.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)', background: 'var(--card-bg)', borderRadius: '8px' }}>
              <i className="fas fa-clipboard-list" style={{ fontSize: '3rem', color: '#cbd5e1', marginBottom: '15px' }}></i>
              <p>Please select a Year and Subject to manage marks.</p>
            </div>
          )}
        </div>
      );
    }

    else if (activeMenu === 'paymentHistory') {
      return (
        <div style={contentStyle}>
          <h2 style={{ color: '#4c1d95', marginBottom: '20px' }}>My Payment History</h2>
          <div style={{ backgroundColor: 'var(--card-bg)', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ backgroundColor: 'var(--bg-primary)', borderBottom: '2px solid var(--border-color)' }}>
                  <th style={thStyle}>Week</th>
                  <th style={thStyle}>Hours</th>
                  <th style={thStyle}>Total Amount</th>
                  <th style={thStyle}>Status</th>
                  <th style={thStyle}>Notes</th>
                  <th style={thStyle}>Action</th>
                </tr>
              </thead>
              <tbody>
                {myPayments.length > 0 ? myPayments.map((pay) => (
                  <tr key={pay._id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={tdStyle}>{pay.week}</td>
                    <td style={tdStyle}>{pay.hours} hrs</td>
                    <td style={tdStyle}><strong>Rs. {pay.total.toLocaleString()}/=</strong></td>
                    <td style={tdStyle}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <span style={{...statusBadgeStyle(pay.status), width: 'fit-content'}}>{pay.status.replace('_', ' ')}</span>
                        {pay.status === 'Paid' && pay.paymentDate && (
                          <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 'bold' }}>
                            {new Date(pay.paymentDate).toLocaleString()}
                          </span>
                        )}
                      </div>
                    </td>
                    <td style={{...tdStyle, color: '#ef4444', fontSize: '0.85rem'}}>{pay.notes || '-'}</td>
                    <td style={tdStyle}>
                      {pay.status === 'Paid' && (
                        <button 
                          onClick={(e) => handleDownloadPaysheet(pay, e)}
                          style={{ backgroundColor: '#0ea5e9', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '5px' }}
                        >
                          <i className="fas fa-download"></i> PDF
                        </button>
                      )}
                    </td>
                  </tr>
                )) : (
                  <tr><td colSpan="6" style={{ textAlign: 'center', padding: '20px', color: 'var(--text-secondary)' }}>No payment records found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    else if (activeMenu === 'uploadNotes') {
      const safeTimetable = Array.isArray(myTimetable) ? myTimetable : [];
      const uniqueSubjects = safeTimetable.reduce((acc, curr) => {
        if (allSubjectsMap[curr.subject] || allSubjectsMap[curr.subject.replace(/\s+/g, '').toLowerCase()]) {
          if (!acc.find(item => item.subject === curr.subject)) {
            acc.push({ subject: curr.subject, year: curr.year });
          }
        }
        return acc;
      }, []);

      return (
        <div style={contentStyle}>
          <UploadNotes 
            uniqueSubjects={uniqueSubjects} 
            allSubjectsMap={allSubjectsMap} 
            lecturerId={user.id} 
            department={activeDepartment}
          />
        </div>
      );
    }

    else if (activeMenu === 'timetable') {
      const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
      const TIME_SLOTS = ["08:30 - 09:30", "09:30 - 10:30", "10:30 - 11:30", "11:30 - 12:30", "13:00 - 14:00", "14:00 - 15:00", "15:00 - 16:00", "16:00 - 17:00"];

      return (
        <div style={contentStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2 style={{ color: '#4c1d95', margin: 0 }}>My Assigned Timetable</h2>
            <button onClick={downloadTimetablePDF} style={{...primaryBtnStyle, backgroundColor: '#f59e0b'}}>
              <i className="fas fa-file-pdf"></i> Download PDF
            </button>
          </div>
          <div className="timetable-wrapper" style={{ padding: '20px', background: 'var(--card-bg)', borderRadius: '8px', boxShadow: 'var(--shadow-sm)', overflowX: 'auto' }}>
            <table className="timetable-table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'center', minWidth: '850px', fontSize: '0.9rem' }}>
              <thead>
                <tr>
                  <th style={{ border: '1px solid var(--border-color)', padding: '10px 5px', background: 'var(--bg-secondary)', color: 'var(--text-primary)', fontSize: '0.85rem' }}>Time</th>
                  {DAYS.map(day => <th key={day} style={{ border: '1px solid var(--border-color)', padding: '10px 5px', background: 'var(--bg-secondary)', color: 'var(--text-primary)', fontSize: '0.85rem' }}>{day}</th>)}
                </tr>
              </thead>
              <tbody>
                {TIME_SLOTS.map((time, idx) => (
                  <React.Fragment key={time}>
                    {idx === 4 && (
                      <tr>
                        <td style={{ border: '1px solid var(--border-color)', padding: '10px', background: 'var(--bg-secondary)', fontWeight: 'bold', color: 'var(--text-secondary)' }}>12:30 - 13:00</td>
                        <td colSpan={DAYS.length} style={{ border: '1px solid var(--border-color)', padding: '10px', background: 'var(--bg-secondary)', fontWeight: 'bold', color: 'var(--text-secondary)', letterSpacing: '4px' }}>INTERVAL</td>
                      </tr>
                    )}
                    <tr>
                      <td style={{ border: '1px solid var(--border-color)', padding: '10px 5px', fontWeight: 'bold', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>{time}</td>
                      {DAYS.map(day => {
                        const safeTimetable = Array.isArray(myTimetable) ? myTimetable : [];
                        const entries = safeTimetable.filter(t => t.day === day && `${t.startTime} - ${t.endTime}` === time);
                        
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
                              const clash = isClash(entry, safeTimetable);
                              return (
                                <div key={entry._id} className={clash ? "tw-border-2 tw-border-red-500 tw-bg-red-50" : ""} style={{ background: clash ? '#fef2f2' : '#e0f2fe', padding: '8px', borderRadius: '6px', border: clash ? '2px solid #ef4444' : '1px solid #bae6fd', position: 'relative', marginBottom: '5px' }}>
                                  <div style={{ fontWeight: 'bold', color: clash ? '#991b1b' : '#0369a1', marginBottom: '4px' }}>{entry.subject}</div>
                                  <div style={{ fontSize: '0.8rem', color: clash ? '#dc2626' : '#0ea5e9' }}>Year {entry.year}</div>
                                  {clash && <div className="tw-absolute tw-top-1 tw-right-1 tw-bg-red-500 tw-text-white tw-text-[10px] tw-font-bold tw-px-1 tw-py-0.5 tw-rounded">CLASH!</div>}
                                </div>
                              );
                            }) : (
                              <div style={{ color: 'var(--border-color)', fontSize: '0.85rem' }}>-</div>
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
        </div>
      );
    }

    else if (activeMenu === 'profile') {
      return (
        <div style={contentStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '25px' }}>
            <h2 style={{ color: '#4c1d95', margin: 0 }}>My Profile</h2>
          </div>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '25px' }}>
            {/* Left Column: Profile Picture & Basic Info */}
            <div style={{ background: 'var(--card-bg)', padding: '25px', borderRadius: '12px', boxShadow: 'var(--shadow-sm)', textAlign: 'center' }}>
              <div style={{ width: '150px', height: '150px', borderRadius: '50%', background: '#f3f4f6', margin: '0 auto 20px auto', overflow: 'hidden', border: '4px solid #4c1d95', position: 'relative' }}>
                {user.profilePicture ? (
                  <img src={`http://localhost:5000${user.profilePicture}`} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <i className="fas fa-user" style={{ fontSize: '5rem', color: '#9ca3af', lineHeight: '150px' }}></i>
                )}
                {isUploadingPic && <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}><i className="fas fa-spinner fa-spin" style={{ color: 'white', fontSize: '2rem' }}></i></div>}
              </div>
              
              <h3 style={{ margin: '0 0 5px 0', color: 'var(--text-primary)' }}>{user.name}</h3>
              <p style={{ margin: '0 0 20px 0', color: 'var(--text-secondary)' }}>{user.department} Dept | {user.ati}</p>
              
              <div>
                <input type="file" id="profilePicUpload" accept="image/*" style={{ display: 'none' }} onChange={handleProfilePictureChange} />
                <label htmlFor="profilePicUpload" style={{...primaryBtnStyle, display: 'inline-block', cursor: 'pointer', fontSize: '0.9rem'}}>
                  <i className="fas fa-camera"></i> Change Picture
                </label>
              </div>
            </div>

            {/* Right Column: CV Linked Data */}
            <div style={{ background: 'var(--card-bg)', padding: '25px', borderRadius: '12px', boxShadow: 'var(--shadow-sm)', position: 'relative' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid var(--border-color)', paddingBottom: '10px', marginBottom: '20px' }}>
                <h3 style={{ margin: 0, color: 'var(--text-primary)' }}>Linked Profile Details</h3>
                {cvData && (
                  <button 
                    onClick={() => {
                      setEditProfileForm(cvData);
                      setIsEditProfileOpen(true);
                    }} 
                    style={{...primaryBtnStyle, padding: '8px 15px', fontSize: '0.85rem', backgroundColor: '#4c1d95'}}
                  >
                    <i className="fas fa-edit"></i> Edit Profile
                  </button>
                )}
              </div>
              
              {cvData ? (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                  <div>
                    <label style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Full Name</label>
                    <div style={{ fontWeight: 'bold', color: 'var(--text-primary)', marginTop: '5px' }}>{cvData.firstName} {cvData.lastName}</div>
                  </div>
                  <div>
                    <label style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Email Address</label>
                    <div style={{ fontWeight: 'bold', color: 'var(--text-primary)', marginTop: '5px' }}>{cvData.email} <span style={{fontSize:'0.7rem', color:'#ef4444', marginLeft:'5px'}}>(Not Editable)</span></div>
                  </div>
                  <div>
                    <label style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Phone Number</label>
                    <div style={{ fontWeight: 'bold', color: 'var(--text-primary)', marginTop: '5px' }}>{cvData.phone}</div>
                  </div>
                  <div>
                    <label style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>NIC Number</label>
                    <div style={{ fontWeight: 'bold', color: 'var(--text-primary)', marginTop: '5px' }}>{cvData.nic}</div>
                  </div>
                  <div style={{ gridColumn: 'span 2' }}>
                    <label style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Address</label>
                    <div style={{ fontWeight: 'bold', color: 'var(--text-primary)', marginTop: '5px' }}>{cvData.address}, {cvData.district}</div>
                  </div>
                  
                  <h3 style={{ gridColumn: 'span 2', borderBottom: '2px solid var(--border-color)', paddingBottom: '10px', margin: '15px 0', color: 'var(--text-primary)' }}>Academic Qualifications</h3>
                  
                  <div>
                    <label style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Highest Qualification</label>
                    <div style={{ fontWeight: 'bold', color: 'var(--text-primary)', marginTop: '5px' }}>{cvData.highestQualification}</div>
                  </div>
                  <div>
                    <label style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Specialization</label>
                    <div style={{ fontWeight: 'bold', color: 'var(--text-primary)', marginTop: '5px' }}>{cvData.specialization}</div>
                  </div>
                  <div>
                    <label style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>University</label>
                    <div style={{ fontWeight: 'bold', color: 'var(--text-primary)', marginTop: '5px' }}>{cvData.university}</div>
                  </div>
                  <div>
                    <label style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Experience</label>
                    <div style={{ fontWeight: 'bold', color: 'var(--text-primary)', marginTop: '5px' }}>{cvData.experienceYears} Years, {cvData.experienceMonths || 0} Months <span style={{fontSize:'0.7rem', color:'#ef4444', marginLeft:'5px'}}>(Not Editable)</span></div>
                  </div>
                  
                  {cvData.cvFile && (
                    <div style={{ gridColumn: 'span 2', marginTop: '10px' }}>
                      <a href={`http://localhost:5000/uploads/${cvData.cvFile}`} target="_blank" rel="noreferrer" style={{...primaryBtnStyle, backgroundColor: '#0ea5e9', textDecoration: 'none', display: 'inline-block'}}>
                        <i className="fas fa-file-pdf"></i> View Original CV Document
                      </a>
                    </div>
                  )}
                </div>
              ) : (
                <div style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '30px' }}>
                  <i className="fas fa-exclamation-circle" style={{ fontSize: '3rem', color: '#cbd5e1', marginBottom: '15px' }}></i>
                  <p>No profile data linked.</p>
                </div>
              )}
            </div>
          </div>

          {/* Edit Profile Modal */}
          {isEditProfileOpen && (
            <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(15, 23, 42, 0.7)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
              <div style={{ backgroundColor: 'var(--card-bg)', padding: '30px', borderRadius: '12px', width: '600px', maxWidth: '90%', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid var(--border-color)', paddingBottom: '15px', marginBottom: '20px' }}>
                  <h2 style={{ color: '#4c1d95', margin: 0 }}>Edit Profile Details</h2>
                  <button onClick={() => setIsEditProfileOpen(false)} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-secondary)' }}>&times;</button>
                </div>
                
                <form onSubmit={handleUpdateProfile}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                    <div>
                      <label style={labelStyle}>First Name</label>
                      <input type="text" name="firstName" value={editProfileForm.firstName || ''} onChange={handleEditProfileChange} style={inputStyle} required />
                    </div>
                    <div>
                      <label style={labelStyle}>Last Name</label>
                      <input type="text" name="lastName" value={editProfileForm.lastName || ''} onChange={handleEditProfileChange} style={inputStyle} required />
                    </div>
                    <div>
                      <label style={labelStyle}>Phone Number</label>
                      <input type="text" name="phone" value={editProfileForm.phone || ''} onChange={handleEditProfileChange} style={inputStyle} required />
                    </div>
                    <div>
                      <label style={labelStyle}>NIC Number</label>
                      <input type="text" name="nic" value={editProfileForm.nic || ''} onChange={handleEditProfileChange} style={inputStyle} required />
                    </div>
                    <div style={{ gridColumn: 'span 2' }}>
                      <label style={labelStyle}>Address</label>
                      <input type="text" name="address" value={editProfileForm.address || ''} onChange={handleEditProfileChange} style={inputStyle} required />
                    </div>
                    <div>
                      <label style={labelStyle}>District</label>
                      <input type="text" name="district" value={editProfileForm.district || ''} onChange={handleEditProfileChange} style={inputStyle} required />
                    </div>
                    <div>
                      <label style={labelStyle}>Experience (Years)</label>
                      <input type="number" name="experienceYears" value={editProfileForm.experienceYears || ''} readOnly style={{...inputStyle, backgroundColor: 'var(--bg-secondary)', cursor: 'not-allowed', color: 'var(--text-secondary)'}} />
                    </div>
                    <div style={{ gridColumn: 'span 2' }}>
                      <label style={labelStyle}>Highest Qualification</label>
                      <input type="text" name="highestQualification" value={editProfileForm.highestQualification || ''} onChange={handleEditProfileChange} style={inputStyle} required />
                    </div>
                    <div>
                      <label style={labelStyle}>Specialization</label>
                      <input type="text" name="specialization" value={editProfileForm.specialization || ''} onChange={handleEditProfileChange} style={inputStyle} required />
                    </div>
                    <div>
                      <label style={labelStyle}>University</label>
                      <input type="text" name="university" value={editProfileForm.university || ''} onChange={handleEditProfileChange} style={inputStyle} required />
                    </div>
                  </div>
                  
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '25px', paddingTop: '15px', borderTop: '1px solid var(--border-color)' }}>
                    <button type="button" onClick={() => setIsEditProfileOpen(false)} style={{ background: 'var(--bg-secondary)', color: 'var(--text-secondary)', border: 'none', padding: '10px 20px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}>Cancel</button>
                    <button type="submit" style={{ background: '#4c1d95', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}>Save Changes</button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      );
    }

    else if (activeMenu === 'leaveRequests') {
      return (
        <div style={contentStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '25px' }}>
            <h2 style={{ color: '#4c1d95', margin: 0 }}>My Leave Requests</h2>
            <button onClick={() => setIsLeaveModalOpen(true)} style={{...primaryBtnStyle, backgroundColor: '#0ea5e9'}}>
              <i className="fas fa-plus"></i> Request Leave / Reschedule
            </button>
          </div>

          <div style={{ background: 'var(--card-bg)', borderRadius: '12px', boxShadow: 'var(--shadow-sm)', overflow: 'hidden' }}>
            {leaveRequests.length === 0 ? (
              <div style={{ padding: '30px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                <i className="fas fa-calendar-times" style={{ fontSize: '3rem', color: '#cbd5e1', marginBottom: '15px' }}></i>
                <p>You have not submitted any leave requests.</p>
              </div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead style={{ background: 'var(--bg-primary)', borderBottom: '2px solid var(--border-color)' }}>
                  <tr>
                    <th style={{ padding: '15px', color: 'var(--text-secondary)' }}>Date</th>
                    <th style={{ padding: '15px', color: 'var(--text-secondary)' }}>Department</th>
                    <th style={{ padding: '15px', color: 'var(--text-secondary)' }}>Subject</th>
                    <th style={{ padding: '15px', color: 'var(--text-secondary)' }}>Reason</th>
                    <th style={{ padding: '15px', color: 'var(--text-secondary)' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {leaveRequests.map(req => (
                    <tr key={req._id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td style={{ padding: '15px', color: 'var(--text-primary)', fontWeight: 'bold' }}>{req.date}</td>
                      <td style={{ padding: '15px', color: 'var(--text-primary)', fontWeight: 'bold' }}>{req.department || 'N/A'}</td>
                      <td style={{ padding: '15px', color: 'var(--text-primary)' }}>{req.subject}</td>
                      <td style={{ padding: '15px', color: 'var(--text-secondary)' }}>{req.reason}</td>
                      <td style={{ padding: '15px' }}>
                        <span style={{
                          padding: '5px 12px', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 'bold',
                          backgroundColor: req.status === 'Pending' ? '#fef08a' : req.status === 'Approved' ? '#dcfce7' : '#fee2e2',
                          color: req.status === 'Pending' ? '#a16207' : req.status === 'Approved' ? '#15803d' : '#b91c1c'
                        }}>
                          {req.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Leave Request Modal */}
          {isLeaveModalOpen && (
            <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(15, 23, 42, 0.7)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
              <div style={{ backgroundColor: 'var(--card-bg)', padding: '30px', borderRadius: '12px', width: '500px', maxWidth: '90%', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid var(--border-color)', paddingBottom: '15px', marginBottom: '20px' }}>
                  <h2 style={{ color: '#4c1d95', margin: 0 }}>Request Leave</h2>
                  <button onClick={() => setIsLeaveModalOpen(false)} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-secondary)' }}>&times;</button>
                </div>
                
                <form onSubmit={handleLeaveSubmit}>
                  <div style={{ marginBottom: '15px' }}>
                    <label style={labelStyle}>Date</label>
                    <input type="date" value={leaveForm.date} onChange={(e) => setLeaveForm({...leaveForm, date: e.target.value})} style={inputStyle} required />
                  </div>
                  <div style={{ marginBottom: '15px' }}>
                    <label style={labelStyle}>Subject to Reschedule</label>
                    <input type="text" placeholder="e.g. CS101 - Web Development" value={leaveForm.subject} onChange={(e) => setLeaveForm({...leaveForm, subject: e.target.value})} style={inputStyle} required />
                  </div>
                  <div style={{ marginBottom: '15px' }}>
                    <label style={labelStyle}>Reason</label>
                    <textarea placeholder="Please provide a reason..." value={leaveForm.reason} onChange={(e) => setLeaveForm({...leaveForm, reason: e.target.value})} style={{...inputStyle, height: '100px', resize: 'vertical'}} required></textarea>
                  </div>
                  
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '25px' }}>
                    <button type="button" onClick={() => setIsLeaveModalOpen(false)} style={{ background: 'var(--bg-secondary)', color: 'var(--text-secondary)', border: 'none', padding: '10px 20px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}>Cancel</button>
                    <button type="submit" style={{ background: '#4c1d95', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}>Submit Request</button>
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
      
      {/* ---------------- SIDEBAR (Purple Theme) ---------------- */}
      <aside className="admin-sidebar" style={{ backgroundColor: '#4c1d95' }}>
        <div className="sidebar-header" style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
          <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 'bold' }}>SLIATE</h2>
        </div>
        
        <ul className="sidebar-menu">
          <li className={activeMenu === 'dashboard' ? 'active' : ''} onClick={() => setActiveMenu('dashboard')}>
            <i className="fas fa-home"></i> Dashboard
          </li>
          <li className={activeMenu === 'timetable' ? 'active' : ''} onClick={() => setActiveMenu('timetable')}>
            <i className="fas fa-calendar-alt"></i> Timetable
          </li>
          <li className={activeMenu === 'manageMarks' ? 'active' : ''} onClick={() => setActiveMenu('manageMarks')}>
            <i className="fas fa-star"></i> Student Marks
          </li>
          <li className={activeMenu === 'uploadNotes' ? 'active' : ''} onClick={() => setActiveMenu('uploadNotes')}>
            <i className="fas fa-cloud-upload-alt"></i> Upload Notes
          </li>
          
          {/* අලුතින් දාපු Sidebar Menu Items 2 👇 */}
          <li className={activeMenu === 'submitAttendance' ? 'active' : ''} onClick={() => setActiveMenu('submitAttendance')}>
            <i className="fas fa-clock"></i> Lecturer Work Hours
          </li>
          <li className={activeMenu === 'studentAttendance' ? 'active' : ''} onClick={() => setActiveMenu('studentAttendance')}>
            <i className="fas fa-users-slash"></i> Student Attendance
          </li>
          <li className={activeMenu === 'examApprovals' ? 'active' : ''} onClick={() => setActiveMenu('examApprovals')}>
            <i className="fas fa-clipboard-check"></i> Exam Eligibility
          </li>
          <li className={activeMenu === 'dailyAttendanceLog' ? 'active' : ''} onClick={() => setActiveMenu('dailyAttendanceLog')}>
            <i className="fas fa-list-alt"></i> Daily Logs
          </li>
          {/* -------------------------------------- */}
          
          <li className={activeMenu === 'attendanceHistory' ? 'active' : ''} onClick={() => setActiveMenu('attendanceHistory')}>
            <i className="fas fa-history"></i> Attendance History
          </li>
          <li className={activeMenu === 'leaveRequests' ? 'active' : ''} onClick={() => setActiveMenu('leaveRequests')}>
            <i className="fas fa-calendar-times"></i> Leave Requests
          </li>
          <li className={activeMenu === 'paymentHistory' ? 'active' : ''} onClick={() => setActiveMenu('paymentHistory')}>
            <i className="fas fa-wallet"></i> Payment History
          </li>
        </ul>

        <div className="sidebar-footer" onClick={handleLogout}>
          <i className="fas fa-sign-out-alt"></i> Logout
        </div>
      </aside>

      {/* ---------------- MAIN CONTENT ---------------- */}
      <main className="admin-main">
        <header className="admin-topbar">
          <div className="topbar-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flex: 1, paddingRight: '20px' }}>
            <div>
              <h1 style={{ margin: 0, fontSize: '1.4rem', color: 'var(--text-primary)' }}>
                {/* අලුත් Title එක Render වෙන විදිහ 👇 */}
                {activeMenu === 'dashboard' ? 'My Dashboard' : activeMenu === 'timetable' ? 'My Assigned Timetable' : activeMenu === 'submitAttendance' ? 'Submit Work Hours' : activeMenu === 'studentAttendance' ? 'Mark Student Attendance' : activeMenu === 'examApprovals' ? 'Exam Eligibility & Medicals' : activeMenu === 'dailyAttendanceLog' ? 'Daily Attendance Logs' : activeMenu === 'attendanceHistory' ? 'Attendance History' : activeMenu === 'manageMarks' ? 'Manage Student Marks' : activeMenu === 'uploadNotes' ? 'Upload Study Materials' : activeMenu === 'profile' ? 'My Profile' : activeMenu === 'leaveRequests' ? 'My Leave Requests' : 'Payment History'}
              </h1>
              <p style={{ margin: 0, color: 'var(--text-secondary)' }}>Lecturer Portal</p>
            </div>
            
            {/* Live Date and Time Bar */}
            <div className="no-print" style={{ background: 'var(--bg-primary)', padding: '8px 15px', borderRadius: '8px', border: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '10px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
              <i className="far fa-clock" style={{ color: '#0ea5e9', fontSize: '1.2rem' }}></i>
              <span style={{ fontWeight: 'bold', color: 'var(--text-primary)', fontSize: '0.95rem' }}>
                {currentTime.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} | {currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
            </div>
          </div>
          
          <div className="topbar-profile" style={{ color: 'var(--text-secondary)', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '15px' }}>
            {hasMultipleDepts && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: 'var(--bg-secondary)', padding: '5px 15px', borderRadius: '20px', border: '1px solid var(--border-color)' }}>
                <i className="fas fa-building" style={{ color: '#0ea5e9' }}></i>
                <select 
                  value={activeDepartment}
                  onChange={(e) => setActiveDepartment(e.target.value)}
                  style={{ background: 'transparent', border: 'none', color: 'var(--text-primary)', fontWeight: 'bold', outline: 'none', cursor: 'pointer' }}
                >
                  {user.departments.map(d => (
                    <option key={d} value={d} style={{ color: 'black' }}>{d}</option>
                  ))}
                </select>
              </div>
            )}
            <ThemeToggle />
            <div style={{ textAlign: 'right' }}>
              <div>{user.name} ({user.ati})</div>
              <div style={{ fontSize: '0.8rem', fontWeight: 'normal' }}>{department} Dept</div>
            </div>
            <div 
              className="profile-circle" 
              onClick={() => setActiveMenu('profile')}
              style={{ 
                backgroundColor: '#4c1d95', 
                color: 'white',
                cursor: 'pointer',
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
    </div>
  );
}

// ---- STYLES ----
const contentStyle = { padding: '30px', overflowY: 'auto' };

const statCardStyle = {
  backgroundColor: 'var(--card-bg)', padding: '25px', borderRadius: '10px',
  boxShadow: '0 4px 6px rgba(0,0,0,0.05)', textAlign: 'center'
};

const labelStyle = { display: 'block', fontWeight: 'bold', marginBottom: '8px', color: 'var(--text-primary)' };
const inputStyle = { width: '100%', padding: '12px', borderRadius: '6px', border: '1px solid var(--border-color)', outline: 'none', boxSizing: 'border-box' };
const primaryBtnStyle = { backgroundColor: '#7c3aed', color: 'white', border: 'none', padding: '12px 20px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '1rem' };

const thStyle = { padding: '15px', color: 'var(--text-secondary)', fontWeight: 'bold' };
const tdStyle = { padding: '15px', color: 'var(--text-primary)' };

const statusBadgeStyle = (status) => {
  let bg = 'var(--bg-secondary)', color = '#64748b';
  if (status === 'Pending') { bg = '#fef08a'; color = '#a16207'; }
  if (status === 'HOD_Approved') { bg = '#dbeafe'; color = '#1d4ed8'; }
  if (status === 'Paid') { bg = '#dcfce7'; color = '#15803d'; }
  return { padding: '5px 12px', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 'bold', backgroundColor: bg, color: color };
};

export default LecturerDash;