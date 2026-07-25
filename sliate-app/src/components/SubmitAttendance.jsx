import React, { useState, useEffect } from 'react';
import Swal from 'sweetalert2';

const SubmitAttendance = ({ lecturerId, department, ati, semester, uniqueSubjects = [], allSubjectsMap = {} }) => {
  const [selectedSubject, setSelectedSubject] = useState('');
  const [students, setStudents] = useState([]);
  const [filteredStudents, setFilteredStudents] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [absentList, setAbsentList] = useState([]);
  const [medicalList, setMedicalList] = useState([]);
  const [specialList, setSpecialList] = useState([]);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [workDone, setWorkDone] = useState('');
  
  // Quick Add Modal State
  const [showModal, setShowModal] = useState(false);
  const [newStudent, setNewStudent] = useState({ name: '', indexNo: '' });
  const [allSystemStudents, setAllSystemStudents] = useState([]);
  
  // Fetch All Students
  useEffect(() => {
    const fetchData = async () => {
      try {
        const stuRes = await fetch('http://localhost:5000/api/students');
        if (stuRes.ok) setAllSystemStudents(await stuRes.json());
      } catch (error) {
        console.error("Error fetching initial data:", error);
      }
    };
    fetchData();
  }, []);

  // Fetch Students when subject changes
  useEffect(() => {
    if (!selectedSubject) {
      setStudents([]);
      setFilteredStudents([]);
      return;
    }
    const fetchStudents = async () => {
      try {
        const res = await fetch(`http://localhost:5000/api/students/subject/${selectedSubject}`);
        if (res.ok) {
          const data = await res.json();
          setStudents(data);
          setFilteredStudents(data);
          setAbsentList([]);
          setMedicalList([]);
          setSpecialList([]);
        }
      } catch (error) {
        console.error("Error fetching students:", error);
      }
    };
    fetchStudents();
  }, [selectedSubject]);

  // Handle Search
  useEffect(() => {
    const filtered = students.filter(s => 
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      s.indexNo.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setFilteredStudents(filtered);
  }, [searchQuery, students]);

  const handleStatusChange = (studentId, status) => {
    setAbsentList(prev => prev.filter(id => id !== studentId));
    setMedicalList(prev => prev.filter(id => id !== studentId));
    setSpecialList(prev => prev.filter(id => id !== studentId));

    if (status === 'absent') setAbsentList(prev => [...prev, studentId]);
    if (status === 'medical') setMedicalList(prev => [...prev, studentId]);
    if (status === 'special') setSpecialList(prev => [...prev, studentId]);
  };

  const handleQuickAdd = async (e) => {
    e.preventDefault();
    if (!newStudent.name || !newStudent.indexNo || !selectedSubject) return;

    try {
      const res = await fetch('http://localhost:5000/api/students/quick-add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newStudent.name,
          indexNo: newStudent.indexNo,
          enrolledSubjects: [selectedSubject]
        })
      });

      if (res.ok) {
        const data = await res.json();
        // Add to local state to reflect immediately
        setStudents(prev => [...prev, data.student]);
        setNewStudent({ name: '', indexNo: '' });
        setShowModal(false);
        Swal.fire({ title: 'Success!', text: 'Student added to subject.', icon: 'success', toast: true, position: 'top-end', timer: 2000, showConfirmButton: false });
      } else {
        Swal.fire({ title: 'Error!', text: 'Failed to quick add student', icon: 'error', toast: true, position: 'top-end', timer: 3000, showConfirmButton: false });
      }
    } catch (error) {
      console.error("Error quick adding student:", error);
    }
  };

  const handleSubmitAttendance = async (e) => {
    e.preventDefault();
    if (!selectedSubject || !workDone) {
      Swal.fire({ title: 'Missing Info', text: 'Please select a subject and describe the work done.', icon: 'warning', toast: true, position: 'top-end', timer: 3000, showConfirmButton: false });
      return;
    }

    const storedUser = JSON.parse(localStorage.getItem('user') || '{}');

    try {
      const res = await fetch('http://localhost:5000/api/attendance/submit-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjectCode: selectedSubject,
          date,
          workDone,
          lecturerId: storedUser.id || storedUser._id,
          absentStudents: absentList,
          medicalStudents: medicalList,
          specialStudents: specialList
        })
      });

      if (res.ok) {
        Swal.fire({ title: 'Success!', text: 'Attendance submitted successfully!', icon: 'success', toast: true, position: 'top-end', timer: 3000, showConfirmButton: false });
        setAbsentList([]);
        setMedicalList([]);
        setSpecialList([]);
        setWorkDone('');
      } else {
        Swal.fire({ title: 'Error!', text: 'Failed to submit attendance', icon: 'error', toast: true, position: 'top-end', timer: 3000, showConfirmButton: false });
      }
    } catch (error) {
      console.error("Error submitting attendance:", error);
    }
  };

  return (
    <div className="tw-bg-white tw-p-6 tw-rounded-lg tw-shadow tw-max-w-4xl tw-mx-auto tw-my-6">
      <h2 className="tw-text-2xl tw-font-bold tw-text-gray-800 tw-mb-6">Student Attendance Marking</h2>

      <div className="tw-grid tw-grid-cols-1 md:tw-grid-cols-2 tw-gap-4 tw-mb-6">
        <div>
          <label className="tw-block tw-text-sm tw-font-medium tw-text-gray-700 tw-mb-1">Subject</label>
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
          <label className="tw-block tw-text-sm tw-font-medium tw-text-gray-700 tw-mb-1">Date</label>
          <input 
            type="date" 
            className="tw-w-full tw-p-2 tw-border tw-border-gray-300 tw-rounded focus:tw-ring-teal-500 focus:tw-border-teal-500"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
      </div>

      <div className="tw-mb-6">
        <label className="tw-block tw-text-sm tw-font-medium tw-text-gray-700 tw-mb-1">Work Done (Topics Covered)</label>
        <textarea 
          className="tw-w-full tw-p-2 tw-border tw-border-gray-300 tw-rounded focus:tw-ring-teal-500 focus:tw-border-teal-500"
          rows="2"
          placeholder="e.g., Introduction to React hooks"
          value={workDone}
          onChange={(e) => setWorkDone(e.target.value)}
        ></textarea>
      </div>

      <div className="tw-border-t tw-border-gray-200 tw-pt-6">
        <div className="tw-flex tw-justify-between tw-items-center tw-mb-4">
          <h3 className="tw-text-lg tw-font-semibold tw-text-gray-800">Enrolled Students ({students.length})</h3>
          
          <div className="tw-flex tw-gap-2">
            <input 
              type="text" 
              placeholder="Search by Name or Index..." 
              className="tw-p-2 tw-border tw-border-gray-300 tw-rounded tw-text-sm tw-w-64 focus:tw-ring-teal-500 focus:tw-border-teal-500"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              disabled={!selectedSubject}
            />
            <button 
              onClick={() => setShowModal(true)}
              disabled={!selectedSubject}
              className="tw-bg-teal-600 hover:tw-bg-teal-700 tw-text-white tw-px-4 tw-py-2 tw-rounded tw-text-sm tw-font-medium tw-transition-colors disabled:tw-opacity-50"
            >
              + Quick Add
            </button>
          </div>
        </div>

        {selectedSubject ? (
          <div className="tw-bg-gray-50 tw-rounded tw-border tw-border-gray-200 tw-max-h-96 tw-overflow-y-auto tw-p-4">
            {filteredStudents.length > 0 ? (
              <div className="tw-grid tw-grid-cols-1 sm:tw-grid-cols-2 md:tw-grid-cols-3 tw-gap-4">
                {filteredStudents.map(student => {
                  const isAbsent = absentList.includes(student._id);
                  const isMedical = medicalList.includes(student._id);
                  const isSpecial = specialList.includes(student._id);
                  const isPresent = !isAbsent && !isMedical && !isSpecial;
                  
                  let cardBg = 'tw-bg-white tw-border-gray-200';
                  if (isAbsent) cardBg = 'tw-bg-red-50 tw-border-red-200';
                  if (isMedical) cardBg = 'tw-bg-yellow-50 tw-border-yellow-200';
                  if (isSpecial) cardBg = 'tw-bg-blue-50 tw-border-blue-200';

                  return (
                  <div key={student._id} className={`tw-flex tw-flex-col tw-justify-between tw-p-3 tw-border tw-rounded-lg tw-transition-colors ${cardBg}`}>
                    <div className="tw-mb-3">
                      <span className={`tw-block tw-text-sm tw-font-bold ${isAbsent ? 'tw-text-red-800' : isMedical ? 'tw-text-yellow-800' : isSpecial ? 'tw-text-blue-800' : 'tw-text-gray-900'}`}>{student.name}</span>
                      <span className="tw-block tw-text-xs tw-text-gray-500">{student.indexNo || student.studentIndex}</span>
                    </div>
                    
                    <div className="tw-flex tw-rounded-md tw-shadow-sm tw-w-full" role="group">
                      <button type="button" onClick={() => handleStatusChange(student._id, 'present')} className={`tw-flex-1 tw-py-1 tw-text-[10px] tw-font-bold tw-border tw-rounded-l-md ${isPresent ? 'tw-bg-green-600 tw-text-white tw-border-green-600' : 'tw-bg-white tw-text-gray-600 tw-border-gray-300 hover:tw-bg-gray-50'}`}>P</button>
                      <button type="button" onClick={() => handleStatusChange(student._id, 'absent')} className={`tw-flex-1 tw-py-1 tw-text-[10px] tw-font-bold tw-border-t tw-border-b tw-border-r ${isAbsent ? 'tw-bg-red-600 tw-text-white tw-border-red-600' : 'tw-bg-white tw-text-gray-600 tw-border-gray-300 hover:tw-bg-gray-50'}`}>A</button>
                      <button type="button" onClick={() => handleStatusChange(student._id, 'medical')} className={`tw-flex-1 tw-py-1 tw-text-[10px] tw-font-bold tw-border-t tw-border-b tw-border-r ${isMedical ? 'tw-bg-yellow-500 tw-text-white tw-border-yellow-500' : 'tw-bg-white tw-text-gray-600 tw-border-gray-300 hover:tw-bg-gray-50'}`}>M</button>
                      <button type="button" onClick={() => handleStatusChange(student._id, 'special')} className={`tw-flex-1 tw-py-1 tw-text-[10px] tw-font-bold tw-border-t tw-border-b tw-border-r tw-rounded-r-md ${isSpecial ? 'tw-bg-blue-600 tw-text-white tw-border-blue-600' : 'tw-bg-white tw-text-gray-600 tw-border-gray-300 hover:tw-bg-gray-50'}`}>S</button>
                    </div>
                  </div>
                )})}
              </div>
            ) : (
              <p className="tw-text-gray-500 tw-text-center tw-py-8">No students found. Use "Quick Add" to enroll students.</p>
            )}
          </div>
        ) : (
          <p className="tw-text-gray-500 tw-italic">Please select a subject to load students.</p>
        )}
      </div>

      <div className="tw-mt-8 tw-flex tw-justify-end">
        <button 
          onClick={handleSubmitAttendance}
          disabled={!selectedSubject || students.length === 0}
          className="tw-bg-green-600 hover:tw-bg-green-700 tw-text-white tw-px-6 tw-py-3 tw-rounded-lg tw-font-bold tw-shadow-lg tw-transition-colors disabled:tw-opacity-50"
        >
          Submit Attendance ({students.length - absentList.length - medicalList.length - specialList.length} P, {absentList.length} A, {medicalList.length} M, {specialList.length} S)
        </button>
      </div>

      {/* Quick Add Modal */}
      {showModal && (
        <div className="tw-fixed tw-inset-0 tw-bg-black tw-bg-opacity-50 tw-flex tw-items-center tw-justify-center tw-z-50">
          <div className="tw-bg-white tw-p-6 tw-rounded-lg tw-w-96 tw-shadow-2xl">
            <h3 className="tw-text-lg tw-font-bold tw-text-gray-800 tw-mb-4">Quick Add Student</h3>
            <p className="tw-text-xs tw-text-gray-500 tw-mb-4">
              Enrolling into: <strong className="tw-text-teal-700">{selectedSubject}</strong>
            </p>
            <form onSubmit={handleQuickAdd}>
              
              <div className="tw-mb-4">
                <label className="tw-block tw-text-sm tw-font-medium tw-text-gray-700 tw-mb-1">Select Existing System Student</label>
                <select 
                  className="tw-w-full tw-p-2 tw-border tw-border-gray-300 tw-rounded focus:tw-ring-teal-500 focus:tw-border-teal-500"
                  onChange={(e) => {
                    const selected = allSystemStudents.find(s => (s.indexNo || s.studentIndex) === e.target.value);
                    if (selected) {
                      setNewStudent({ name: selected.name, indexNo: selected.indexNo || selected.studentIndex });
                    }
                  }}
                  defaultValue=""
                >
                  <option value="" disabled>-- Select registered student --</option>
                  {allSystemStudents.filter(s => s.name).map(s => (
                    <option key={s._id} value={s.indexNo || s.studentIndex}>{s.name} ({s.indexNo || s.studentIndex})</option>
                  ))}
                </select>
              </div>

              <div className="tw-flex tw-items-center tw-my-4">
                <div className="tw-flex-1 tw-border-t tw-border-gray-200"></div>
                <span className="tw-px-3 tw-text-gray-400 tw-text-xs tw-font-semibold">OR ADD MANUALLY</span>
                <div className="tw-flex-1 tw-border-t tw-border-gray-200"></div>
              </div>

              <div className="tw-mb-4">
                <label className="tw-block tw-text-sm tw-font-medium tw-text-gray-700 tw-mb-1">Student Name</label>
                <input 
                  type="text" 
                  required
                  className="tw-w-full tw-p-2 tw-border tw-border-gray-300 tw-rounded focus:tw-ring-teal-500 focus:tw-border-teal-500"
                  value={newStudent.name}
                  onChange={(e) => setNewStudent({...newStudent, name: e.target.value})}
                />
              </div>
              <div className="tw-mb-6">
                <label className="tw-block tw-text-sm tw-font-medium tw-text-gray-700 tw-mb-1">Index Number</label>
                <input 
                  type="text" 
                  required
                  className="tw-w-full tw-p-2 tw-border tw-border-gray-300 tw-rounded focus:tw-ring-teal-500 focus:tw-border-teal-500"
                  value={newStudent.indexNo}
                  onChange={(e) => setNewStudent({...newStudent, indexNo: e.target.value})}
                />
              </div>
              <div className="tw-flex tw-justify-end tw-gap-2">
                <button 
                  type="button" 
                  onClick={() => setShowModal(false)}
                  className="tw-bg-gray-200 hover:tw-bg-gray-300 tw-text-gray-800 tw-px-4 tw-py-2 tw-rounded tw-text-sm tw-font-medium tw-transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="tw-bg-teal-600 hover:tw-bg-teal-700 tw-text-white tw-px-4 tw-py-2 tw-rounded tw-text-sm tw-font-medium tw-transition-colors"
                >
                  Add & Enroll
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SubmitAttendance;
