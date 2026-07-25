import React, { useState, useEffect } from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const DailyAttendanceLog = ({ department, semester, uniqueSubjects = [], allSubjectsMap = {} }) => {
  const [selectedSubject, setSelectedSubject] = useState('');
  const [dailyLogs, setDailyLogs] = useState([]);
  const [loading, setLoading] = useState(false);



  // Fetch Daily Logs when subject changes
  useEffect(() => {
    if (!selectedSubject) {
      setDailyLogs([]);
      return;
    }

    const fetchLogs = async () => {
      setLoading(true);
      try {
        const url = department 
          ? `http://localhost:5000/api/attendance/daily-log/${selectedSubject}?department=${department}`
          : `http://localhost:5000/api/attendance/daily-log/${selectedSubject}`;
        const res = await fetch(url);
        if (res.ok) {
          setDailyLogs(await res.json());
        }
      } catch (error) {
        console.error("Error fetching daily logs:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchLogs();
  }, [selectedSubject, department]);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Present': return <span className="tw-bg-green-100 tw-text-green-800 tw-font-bold tw-px-2 tw-py-1 tw-rounded tw-text-xs">P</span>;
      case 'Absent': return <span className="tw-bg-red-100 tw-text-red-800 tw-font-bold tw-px-2 tw-py-1 tw-rounded tw-text-xs">A</span>;
      case 'Medical': return <span className="tw-bg-yellow-100 tw-text-yellow-800 tw-font-bold tw-px-2 tw-py-1 tw-rounded tw-text-xs">M</span>;
      case 'Special': return <span className="tw-bg-blue-100 tw-text-blue-800 tw-font-bold tw-px-2 tw-py-1 tw-rounded tw-text-xs">S</span>;
      default: return <span className="tw-text-gray-400 tw-text-xs">-</span>;
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'Present': return 'P';
      case 'Absent': return 'A';
      case 'Medical': return 'M';
      case 'Special': return 'S';
      default: return '-';
    }
  };

  const downloadMasterPDF = () => {
    if (!dailyLogs || dailyLogs.length === 0) return;

    const doc = new jsPDF('landscape'); // Landscape for wide tables
    
    // Sort logs oldest to newest for chronological columns
    const chronologicalLogs = [...dailyLogs].reverse();
    const studentsList = chronologicalLogs[0]?.students || [];

    doc.setFontSize(16);
    doc.text(`Master Attendance Log - ${selectedSubject}`, 14, 15);
    doc.setFontSize(10);
    doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 22);
    
    // Build Headers
    const tableColumn = ["Index No", "Name", ...chronologicalLogs.map(log => new Date(log.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }))];
    
    // Build Rows
    const tableRows = studentsList.map(student => {
      const row = [student.studentIndex, student.name];
      chronologicalLogs.forEach(log => {
        const studentLog = log.students.find(s => s.studentIndex === student.studentIndex);
        row.push(studentLog ? getStatusText(studentLog.status) : '-');
      });
      return row;
    });

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 28,
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [13, 148, 136] }, // Tailwind Teal-600
      columnStyles: {
        0: { cellWidth: 30 }, // Index
        1: { cellWidth: 40 }, // Name
      },
      margin: { top: 28, left: 10, right: 10 },
      horizontalPageBreak: true // Ensure very wide tables span multiple pages horizontally
    });

    doc.save(`Master_Attendance_${selectedSubject}.pdf`);
  };

  // Sort logs oldest to newest for chronological columns
  const chronologicalLogs = [...dailyLogs].reverse();
  const studentsList = chronologicalLogs[0]?.students || [];

  return (
    <div className="tw-bg-white tw-p-6 tw-rounded-lg tw-shadow tw-max-w-7xl tw-mx-auto tw-my-6">
      <div className="tw-flex tw-flex-col md:tw-flex-row tw-justify-between tw-items-center tw-mb-6 tw-border-b tw-pb-4">
        <div>
          <h2 className="tw-text-2xl tw-font-bold tw-text-gray-800">Master Attendance Grid</h2>
          <p className="tw-text-gray-500 tw-text-sm tw-mt-1">Semester overview of all students and sessions.</p>
        </div>
        <button 
          onClick={downloadMasterPDF}
          disabled={!selectedSubject || dailyLogs.length === 0}
          className="tw-bg-teal-600 hover:tw-bg-teal-700 tw-text-white tw-px-4 tw-py-2 tw-rounded tw-shadow tw-font-medium tw-transition-colors disabled:tw-opacity-50 tw-mt-4 md:tw-mt-0"
        >
          📄 Download Master PDF
        </button>
      </div>

      <div className="tw-mb-6">
        <label className="tw-block tw-text-sm tw-font-medium tw-text-gray-700 tw-mb-1">Select Subject</label>
        <select 
          className="tw-w-full md:tw-w-1/3 tw-p-2 tw-border tw-border-gray-300 tw-rounded focus:tw-ring-teal-500 focus:tw-border-teal-500"
          value={selectedSubject}
          onChange={(e) => setSelectedSubject(e.target.value)}
        >
          <option value="">-- Select Subject --</option>
          {uniqueSubjects.map(sub => (
            <option key={sub.subject} value={sub.subject}>
              {sub.subject} - {allSubjectsMap[sub.subject] || allSubjectsMap[sub.subject.replace(/\s+/g, '').toLowerCase()]}
            </option>
          ))}
        </select>
      </div>

      {/* Legend */}
      {selectedSubject && dailyLogs.length > 0 && (
        <div className="tw-flex tw-gap-4 tw-mb-4 tw-text-sm tw-bg-gray-50 tw-p-3 tw-rounded tw-border tw-border-gray-200">
          <span className="tw-font-medium tw-text-gray-700">Legend:</span>
          <span className="tw-flex tw-items-center"><span className="tw-bg-green-100 tw-text-green-800 tw-font-bold tw-px-2 tw-py-0.5 tw-rounded tw-text-xs tw-mr-2">P</span> Present</span>
          <span className="tw-flex tw-items-center"><span className="tw-bg-red-100 tw-text-red-800 tw-font-bold tw-px-2 tw-py-0.5 tw-rounded tw-text-xs tw-mr-2">A</span> Absent</span>
          <span className="tw-flex tw-items-center"><span className="tw-bg-yellow-100 tw-text-yellow-800 tw-font-bold tw-px-2 tw-py-0.5 tw-rounded tw-text-xs tw-mr-2">M</span> Medical</span>
          <span className="tw-flex tw-items-center"><span className="tw-bg-blue-100 tw-text-blue-800 tw-font-bold tw-px-2 tw-py-0.5 tw-rounded tw-text-xs tw-mr-2">S</span> Special</span>
        </div>
      )}

      {loading ? (
        <div className="tw-text-center tw-py-12 tw-text-gray-500 tw-animate-pulse">Loading master grid...</div>
      ) : selectedSubject ? (
        <div className="tw-overflow-x-auto tw-border tw-border-gray-200 tw-rounded-lg tw-shadow-inner">
          {chronologicalLogs.length > 0 ? (
            <table className="tw-min-w-full tw-divide-y tw-divide-gray-300">
              <thead className="tw-bg-gray-100">
                <tr>
                  <th scope="col" className="tw-px-4 tw-py-3 tw-text-left tw-text-xs tw-font-bold tw-text-gray-700 tw-uppercase tw-tracking-wider tw-sticky tw-left-0 tw-bg-gray-100 tw-z-10 tw-border-r tw-border-gray-300">Index No</th>
                  <th scope="col" className="tw-px-4 tw-py-3 tw-text-left tw-text-xs tw-font-bold tw-text-gray-700 tw-uppercase tw-tracking-wider tw-sticky tw-left-[120px] md:tw-left-[140px] tw-bg-gray-100 tw-z-10 tw-border-r tw-border-gray-300">Name</th>
                  
                  {/* Dynamic Date Columns */}
                  {chronologicalLogs.map((log) => (
                    <th key={log.sessionId} scope="col" className="tw-px-2 tw-py-3 tw-text-center tw-text-xs tw-font-semibold tw-text-gray-600 tw-whitespace-nowrap tw-border-r tw-border-gray-200" title={log.workDone}>
                      {new Date(log.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="tw-bg-white tw-divide-y tw-divide-gray-200">
                {studentsList.map((student, idx) => (
                  <tr key={idx} className="hover:tw-bg-gray-50">
                    <td className="tw-px-4 tw-py-2 tw-whitespace-nowrap tw-text-sm tw-font-medium tw-text-gray-900 tw-sticky tw-left-0 tw-bg-white hover:tw-bg-gray-50 tw-border-r tw-border-gray-200 tw-z-10">{student.studentIndex}</td>
                    <td className="tw-px-4 tw-py-2 tw-whitespace-nowrap tw-text-sm tw-text-gray-700 tw-sticky tw-left-[120px] md:tw-left-[140px] tw-bg-white hover:tw-bg-gray-50 tw-border-r tw-border-gray-200 tw-z-10">{student.name}</td>
                    
                    {/* Dynamic Status Cells */}
                    {chronologicalLogs.map((log) => {
                      const studentLog = log.students.find(s => s.studentIndex === student.studentIndex);
                      return (
                        <td key={log.sessionId} className="tw-px-2 tw-py-2 tw-whitespace-nowrap tw-text-center tw-border-r tw-border-gray-100">
                          {studentLog ? getStatusBadge(studentLog.status) : <span className="tw-text-gray-300">-</span>}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="tw-text-center tw-py-12 tw-text-gray-500 tw-bg-white">
              No attendance sessions recorded for this subject yet.
            </div>
          )}
        </div>
      ) : (
        <div className="tw-text-center tw-py-12 tw-text-gray-500 tw-bg-gray-50 tw-rounded-lg tw-border tw-border-dashed tw-border-gray-300">
          Please select a subject to view the master attendance grid.
        </div>
      )}
    </div>
  );
};

export default DailyAttendanceLog;
