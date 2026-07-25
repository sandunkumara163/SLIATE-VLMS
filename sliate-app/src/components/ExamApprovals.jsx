import React, { useState, useEffect } from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const ExamApprovals = ({ department, semester, uniqueSubjects = [], allSubjectsMap = {} }) => {
  const [selectedSubject, setSelectedSubject] = useState('');
  const [students, setStudents] = useState([]);
  const [requiredPercentage, setRequiredPercentage] = useState(75);
  const [loading, setLoading] = useState(false);



  // Fetch Eligibility Data when subject changes
  useEffect(() => {
    if (!selectedSubject) {
      setStudents([]);
      return;
    }

    const fetchEligibility = async () => {
      setLoading(true);
      try {
        const url = department
          ? `http://localhost:5000/api/attendance/eligibility/${selectedSubject}?department=${department}`
          : `http://localhost:5000/api/attendance/eligibility/${selectedSubject}`;
        const res = await fetch(url);
        if (res.ok) {
          setStudents(await res.json());
        }
      } catch (error) {
        console.error("Error fetching eligibility:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchEligibility();
  }, [selectedSubject, department]);

  // Calculate dynamic percentage
  const calculatePercentage = (attended, total, medicals) => {
    const effectiveTotal = total - medicals;
    if (effectiveTotal <= 0) return 100; // If all classes were medical or 0 classes, default to 100%
    return ((attended / effectiveTotal) * 100).toFixed(1);
  };

  // Generate PDF
  const downloadPDF = () => {
    if (!selectedSubject || students.length === 0) return;
    
    const doc = new jsPDF();
    const subjectName = allSubjectsMap[selectedSubject] || allSubjectsMap[selectedSubject?.replace(/\s+/g, '').toLowerCase()] || '';

    doc.setFontSize(16);
    doc.text(`Exam Eligibility Report - ${selectedSubject}`, 14, 15);
    doc.setFontSize(11);
    doc.text(`Subject: ${subjectName}`, 14, 22);
    doc.text(`Required Attendance: ${requiredPercentage}%`, 14, 28);
    
    const tableColumn = ["Index No", "Name", "Total", "Attended", "Medical", "Percentage", "Status"];
    const tableRows = [];

    students.forEach(student => {
      const pct = calculatePercentage(student.attendedClasses, student.totalClassesCount, student.approvedMedicalDays);
      const isEligible = parseFloat(pct) >= requiredPercentage;
      
      const studentData = [
        student.studentIndex,
        student.name,
        student.totalClassesCount,
        student.attendedClasses,
        student.approvedMedicalDays,
        `${pct}%`,
        isEligible ? 'Eligible' : 'Not Eligible'
      ];
      tableRows.push(studentData);
    });

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 35,
      styles: { fontSize: 9 },
      headStyles: { fillColor: [13, 148, 136] }, // Tailwind Teal-600
    });

    doc.save(`Exam_Eligibility_${selectedSubject}.pdf`);
  };

  return (
    <div className="tw-bg-white tw-p-6 tw-rounded-lg tw-shadow tw-max-w-6xl tw-mx-auto tw-my-6">
      <div className="tw-flex tw-flex-col md:tw-flex-row tw-justify-between tw-items-center tw-mb-6 tw-border-b tw-pb-4">
        <h2 className="tw-text-2xl tw-font-bold tw-text-gray-800">Exam Eligibility & Medicals</h2>
        
        <button 
          onClick={downloadPDF}
          disabled={!selectedSubject || students.length === 0}
          className="tw-bg-teal-600 hover:tw-bg-teal-700 tw-text-white tw-px-4 tw-py-2 tw-rounded tw-shadow tw-font-medium tw-transition-colors disabled:tw-opacity-50 tw-mt-4 md:tw-mt-0"
        >
          📄 Download PDF Report
        </button>
      </div>

      <div className="tw-grid tw-grid-cols-1 md:tw-grid-cols-2 tw-gap-6 tw-mb-6">
        <div>
          <label className="tw-block tw-text-sm tw-font-medium tw-text-gray-700 tw-mb-1">Select Subject</label>
          <select 
            className="tw-w-full tw-p-2 tw-border tw-border-gray-300 tw-rounded focus:tw-ring-teal-500 focus:tw-border-teal-500"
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

        <div>
          <label className="tw-block tw-text-sm tw-font-bold tw-text-teal-800 tw-mb-1">
            Required Attendance Percentage (%)
          </label>
          <input 
            type="number" 
            min="0" 
            max="100"
            className="tw-w-full tw-p-2 tw-border tw-border-teal-300 tw-bg-teal-50 tw-rounded focus:tw-ring-teal-500 focus:tw-border-teal-500 tw-text-lg tw-font-semibold tw-text-teal-900"
            value={requiredPercentage}
            onChange={(e) => setRequiredPercentage(Number(e.target.value))}
          />
        </div>
      </div>

      {loading ? (
        <div className="tw-text-center tw-py-12 tw-text-gray-500 tw-animate-pulse">Loading attendance data...</div>
      ) : selectedSubject ? (
        <div className="tw-overflow-x-auto tw-border tw-border-gray-200 tw-rounded-lg">
          <table className="tw-min-w-full tw-divide-y tw-divide-gray-200">
            <thead className="tw-bg-gray-50">
              <tr>
                <th scope="col" className="tw-px-6 tw-py-3 tw-text-left tw-text-xs tw-font-medium tw-text-gray-500 tw-uppercase tw-tracking-wider">Index No</th>
                <th scope="col" className="tw-px-6 tw-py-3 tw-text-left tw-text-xs tw-font-medium tw-text-gray-500 tw-uppercase tw-tracking-wider">Name</th>
                <th scope="col" className="tw-px-6 tw-py-3 tw-text-center tw-text-xs tw-font-medium tw-text-gray-500 tw-uppercase tw-tracking-wider">Total Classes</th>
                <th scope="col" className="tw-px-6 tw-py-3 tw-text-center tw-text-xs tw-font-medium tw-text-gray-500 tw-uppercase tw-tracking-wider">Attended</th>
                <th scope="col" className="tw-px-6 tw-py-3 tw-text-center tw-text-xs tw-font-medium tw-text-gray-500 tw-uppercase tw-tracking-wider">Medicals</th>
                <th scope="col" className="tw-px-6 tw-py-3 tw-text-center tw-text-xs tw-font-medium tw-text-gray-500 tw-uppercase tw-tracking-wider">Percentage</th>
                <th scope="col" className="tw-px-6 tw-py-3 tw-text-center tw-text-xs tw-font-medium tw-text-gray-500 tw-uppercase tw-tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="tw-bg-white tw-divide-y tw-divide-gray-200">
              {students.length > 0 ? students.map((student, idx) => {
                const pct = calculatePercentage(student.attendedClasses, student.totalClassesCount, student.approvedMedicalDays);
                const isEligible = parseFloat(pct) >= requiredPercentage;
                
                return (
                  <tr key={idx} className="hover:tw-bg-gray-50 tw-transition-colors">
                    <td className="tw-px-6 tw-py-4 tw-whitespace-nowrap tw-text-sm tw-text-gray-900 tw-font-medium">{student.studentIndex}</td>
                    <td className="tw-px-6 tw-py-4 tw-whitespace-nowrap tw-text-sm tw-text-gray-700">{student.name}</td>
                    <td className="tw-px-6 tw-py-4 tw-whitespace-nowrap tw-text-sm tw-text-center tw-text-gray-500">{student.totalClassesCount}</td>
                    <td className="tw-px-6 tw-py-4 tw-whitespace-nowrap tw-text-sm tw-text-center tw-text-green-600 tw-font-semibold">{student.attendedClasses}</td>
                    <td className="tw-px-6 tw-py-4 tw-whitespace-nowrap tw-text-sm tw-text-center tw-text-yellow-600 tw-font-semibold">{student.approvedMedicalDays}</td>
                    <td className="tw-px-6 tw-py-4 tw-whitespace-nowrap tw-text-sm tw-text-center tw-font-bold tw-text-gray-800">
                      {pct}%
                    </td>
                    <td className="tw-px-6 tw-py-4 tw-whitespace-nowrap tw-text-center">
                      {isEligible ? (
                        <span className="tw-px-3 tw-py-1 tw-inline-flex tw-text-xs tw-leading-5 tw-font-semibold tw-rounded-full tw-bg-green-100 tw-text-green-800">
                          Eligible ✅
                        </span>
                      ) : (
                        <span className="tw-px-3 tw-py-1 tw-inline-flex tw-text-xs tw-leading-5 tw-font-semibold tw-rounded-full tw-bg-red-100 tw-text-red-800">
                          Not Eligible ❌
                        </span>
                      )}
                    </td>
                  </tr>
                );
              }) : (
                <tr>
                  <td colSpan="7" className="tw-px-6 tw-py-8 tw-text-center tw-text-gray-500">
                    No students found or no attendance data recorded for this subject.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="tw-text-center tw-py-12 tw-text-gray-500 tw-bg-gray-50 tw-rounded-lg tw-border tw-border-dashed tw-border-gray-300">
          Please select a subject to view exam eligibility.
        </div>
      )}
    </div>
  );
};

export default ExamApprovals;
