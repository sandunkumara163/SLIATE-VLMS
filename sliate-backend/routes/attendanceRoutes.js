const express = require('express');
const router = express.Router();
const Attendance = require('../models/Attendance');
const Payment = require('../models/Payment');
const Notification = require('../models/Notification');

// Utility to get current week string (e.g. "May 10 - May 16, 2026")
const getWeekString = (date) => {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is sunday
    const monday = new Date(d.setDate(diff));
    const sunday = new Date(d.setDate(diff + 6));
    const options = { month: 'short', day: 'numeric' };
    return `${monday.toLocaleDateString('en-US', options)} - ${sunday.toLocaleDateString('en-US', options)}, ${sunday.getFullYear()}`;
};

// Lecturer submits attendance
router.post('/submit', async (req, res) => {
    try {
        const { lecturerId, lecturerName, ati, department, subject, date, timeRange, workDone, hoursWorked, isAdditionalClass, coverUpWeek } = req.body;
        
        // Calculate week boundaries for the submitted date
        const d = new Date(date);
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1);
        const startOfWeek = new Date(d.setDate(diff));
        startOfWeek.setHours(0,0,0,0);
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 6);
        endOfWeek.setHours(23,59,59,999);

        // Fetch all attendances for this lecturer in this week
        const weeklyAttendances = await Attendance.find({
            lecturerId,
            date: { $gte: startOfWeek, $lte: endOfWeek }
        });

        const currentWeekSum = weeklyAttendances.reduce((acc, curr) => acc + curr.hoursWorked, 0);

        let hodStatus = 'Pending';

        if (isAdditionalClass) {
            hodStatus = 'Pending Special Approval';
        } else if (currentWeekSum + hoursWorked > 12) {
            return res.status(400).json({ message: "Weekly limit of 12 hours exceeded." });
        }

        const newAttendance = new Attendance({
            lecturerId, lecturerName, ati, department, subject, date, timeRange, workDone, hoursWorked, isAdditionalClass, coverUpWeek, hodStatus
        });
        await newAttendance.save();
        res.status(201).json({ message: "Attendance submitted successfully", attendance: newAttendance });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
});

// Fetch attendance records (Admin sees all, HOD sees their ATI/Dept, Registrar sees all HOD approved)
router.get('/', async (req, res) => {
    try {
        const attendances = await Attendance.find().populate('lecturerId', 'hourlyRate name empId').sort({ date: -1 }).lean();
        res.json(attendances);
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
});

// HOD Approve/Modify
router.put('/:id/hod-approve', async (req, res) => {
    try {
        const { status, hoursWorked, modifiedReason, rejectionReason } = req.body;
        const attendance = await Attendance.findById(req.params.id);
        if (!attendance) return res.status(404).json({ message: "Not found" });

        attendance.hodStatus = status;
        
        if (status === 'Rejected' && rejectionReason) {
            attendance.rejectionReason = rejectionReason;
            const newNotif = new Notification({
                role: 'admin',
                message: `HOD rejected attendance for ${attendance.lecturerName}. Reason: ${rejectionReason}`,
                type: 'warning'
            });
            await newNotif.save();
        }

        if (hoursWorked !== undefined && hoursWorked !== attendance.hoursWorked) {
            attendance.hoursWorked = hoursWorked;
            attendance.modifiedBy = "HOD";
            attendance.modifiedReason = modifiedReason;

            // Notify Admin
            const newNotif = new Notification({
                role: 'admin',
                message: `HOD modified hours for ${attendance.lecturerName}. Reason: ${modifiedReason}`,
                type: 'warning'
            });
            await newNotif.save();
        }

        await attendance.save();
        res.json({ message: "HOD approval updated", attendance });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
});

// Registrar Approve/Modify
router.put('/:id/registrar-approve', async (req, res) => {
    try {
        const { status, hoursWorked, modifiedReason, penaltyAmount } = req.body; 
        const attendance = await Attendance.findById(req.params.id);
        if (!attendance) return res.status(404).json({ message: "Not found" });

        attendance.registrarStatus = status;
        let hoursChanged = false;

        if (hoursWorked !== undefined && hoursWorked !== attendance.hoursWorked) {
            attendance.hoursWorked = hoursWorked;
            attendance.modifiedBy = "Registrar";
            attendance.modifiedReason = modifiedReason;
            hoursChanged = true;

            // Notify Admin
            const newNotif = new Notification({
                role: 'admin',
                message: `Registrar modified hours for ${attendance.lecturerName}. Reason: ${modifiedReason}`,
                type: 'warning'
            });
            await newNotif.save();
        }

        await attendance.save();

        // If approved, add to Payment
        if (status === 'Approved') {
            const weekStr = getWeekString(attendance.date);
            const User = require('../models/User');
            const lecturer = await User.findById(attendance.lecturerId);
            const assignedRate = lecturer && lecturer.hourlyRate ? lecturer.hourlyRate : 0;

            await Payment.findOneAndUpdate(
                { 
                    lecturerId: attendance.lecturerId, 
                    week: weekStr,
                    ati: attendance.ati,
                    department: attendance.department,
                    status: { $ne: 'Paid' }
                },
                {
                    $inc: { 
                        hours: attendance.hoursWorked, 
                        additionalHours: attendance.isAdditionalClass ? attendance.hoursWorked : 0,
                        total: (attendance.hoursWorked * assignedRate) - (penaltyAmount || 0),
                        penaltyAmount: penaltyAmount || 0
                    },
                    $set: {
                        lecturerName: attendance.lecturerName,
                        rate: assignedRate,
                        status: 'Ready for Payment'
                    }
                },
                { returnDocument: 'after', upsert: true }
            );
        }

        res.json({ message: "Registrar approval updated", attendance });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
});

// Registrar Revert Status
router.put('/:id/registrar-revert', async (req, res) => {
    try {
        const { reason } = req.body;
        const attendance = await Attendance.findById(req.params.id);
        if (!attendance) return res.status(404).json({ message: "Not found" });

        if (!reason) {
            return res.status(400).json({ message: "Reason is required to revert status" });
        }

        const previousStatus = attendance.registrarStatus;
        attendance.registrarStatus = 'Pending';
        attendance.modifiedBy = "Registrar";
        attendance.modifiedReason = reason;

        // Notify Admin
        const newNotif = new Notification({
            role: 'admin',
            message: `Registrar reverted attendance status for ${attendance.lecturerName}. Reason: ${reason}`,
            type: 'warning'
        });
        await newNotif.save();

        await attendance.save();

        // If it was previously Approved, revert the payment hours
        if (previousStatus === 'Approved') {
            const weekStr = getWeekString(attendance.date);
            const payment = await Payment.findOneAndUpdate(
                { 
                    lecturerId: attendance.lecturerId, 
                    week: weekStr,
                    ati: attendance.ati,
                    department: attendance.department,
                    status: { $ne: 'Paid' }
                },
                {
                    $inc: { 
                        hours: -attendance.hoursWorked,
                        additionalHours: attendance.isAdditionalClass ? -attendance.hoursWorked : 0
                    }
                },
                { returnDocument: 'after' }
            );

            if (payment) {
                if (payment.hours <= 0) {
                    await Payment.findByIdAndDelete(payment._id);
                } else {
                    payment.total = payment.hours * payment.rate;
                    await payment.save();
                }
            }
        }

        res.json({ message: "Registrar approval reverted", attendance });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
});

// Get Subject Coverage Progress for Lecturer
router.get('/progress/:lecturerId', async (req, res) => {
    try {
        const { lecturerId } = req.params;
        const Subject = require('../models/Subject');

        // Fetch all approved attendance records for this lecturer
        const attendances = await Attendance.find({ 
            lecturerId, 
            hodStatus: 'Approved' 
        });

        const progressMap = {};

        // Aggregate hours by subject
        attendances.forEach(att => {
            if (!progressMap[att.subject]) {
                progressMap[att.subject] = { completedHours: 0, totalSemesterHours: 0 };
            }
            progressMap[att.subject].completedHours += att.hoursWorked;
        });

        // Fetch all subjects to handle case and spacing inconsistencies
        const subjects = await Subject.find({});

        subjects.forEach(sub => {
            if (!sub.subjectCode) return;
            const normalizedDbCode = sub.subjectCode.replace(/\s+/g, '').toLowerCase();
            
            const mapKey = Object.keys(progressMap).find(k => 
                k && k.replace(/\s+/g, '').toLowerCase() === normalizedDbCode
            );
            
            if (mapKey) {
                progressMap[mapKey].totalSemesterHours = sub.totalSemesterHours || 0;
            }
        });

        res.json(progressMap);
    } catch (error) {
        console.error("Progress fetch error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
});

// POST: Submit Student Attendance Session
router.post('/submit-session', async (req, res) => {
    try {
        const { subjectCode, date, workDone, lecturerId, absentStudents, medicalStudents, specialStudents } = req.body;
        const Student = require('../models/Student');
        const Subject = require('../models/Subject');
        const AttendanceSession = require('../models/AttendanceSession');

        // 1. Fetch the subject details for Hybrid Logic
        const subject = await Subject.findOne({ subjectCode });
        let query = { enrolledSubjects: subjectCode };

        if (subject) {
            query = {
                $or: [
                    { year: subject.year, department: subject.department },
                    { enrolledSubjects: subjectCode }
                ]
            };
        }

        // 2. Fetch all students enrolled via Hybrid Logic
        const enrolledStudents = await Student.find(query);

        // 3. Convert all enrolled student IDs to an array of strings
        const allStudentIds = enrolledStudents.map(student => student._id.toString());

        // 4. Convert incoming absent/medical/special student IDs to arrays of strings safely
        const absentIds = (absentStudents || []).map(id => id.toString());
        const medicalIds = (medicalStudents || []).map(id => id.toString());
        const specialIds = (specialStudents || []).map(id => id.toString());

        // 5. The Magic Logic: Filter out all non-present IDs to find who is present
        const nonPresentIds = new Set([...absentIds, ...medicalIds, ...specialIds]);
        const presentIds = allStudentIds.filter(id => !nonPresentIds.has(id));

        // 6. Create and save the new attendance session
        const newSession = new AttendanceSession({
            subjectCode,
            date,
            workDone,
            lecturerId,
            absentStudents: absentIds,
            medicalStudents: medicalIds,
            specialReasonStudents: specialIds,
            presentStudents: presentIds
        });

        await newSession.save();
        res.status(201).json({ message: 'Attendance marked successfully', session: newSession });

    } catch (error) {
        console.error("Error saving attendance:", error);
        res.status(500).json({ message: 'Internal server error', error: error.message });
    }
});

// GET: Calculate Exam Eligibility Metrics
router.get('/eligibility/:subjectCode', async (req, res) => {
    try {
        const { subjectCode } = req.params;
        const Student = require('../models/Student');
        const Subject = require('../models/Subject');
        const AttendanceSession = require('../models/AttendanceSession');

        // 1. Find all AttendanceSession records for the given subject
        const sessions = await AttendanceSession.find({ subjectCode });
        const totalClassesCount = sessions.length;

        // 2. Fetch all enrolled students using Hybrid logic
        const subject = await Subject.findOne({ subjectCode });
        let query = { enrolledSubjects: subjectCode };

        if (subject) {
            query = {
                $or: [
                    { year: subject.year, department: subject.department },
                    { enrolledSubjects: subjectCode }
                ]
            };
        }
        const students = await Student.find(query).sort({ name: 1 });

        // 3. Process metrics per student
        const eligibilityData = students.map(student => {
            let attendedClasses = 0;
            let approvedMedicalDays = 0;
            const studentIdStr = student._id.toString();

            sessions.forEach(session => {
                // Check if present
                if (session.presentStudents && session.presentStudents.some(id => id.toString() === studentIdStr)) {
                    attendedClasses++;
                }
                // Check if medical
                if (session.medicalStudents && session.medicalStudents.some(id => id.toString() === studentIdStr)) {
                    approvedMedicalDays++;
                }
            });

            return {
                studentIndex: student.indexNo || student.studentIndex || 'N/A',
                name: student.name,
                attendedClasses,
                approvedMedicalDays,
                totalClassesCount
            };
        });

        res.status(200).json(eligibilityData);
    } catch (error) {
        console.error("Error fetching eligibility:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
});

// GET: Daily Attendance Log for a specific subject
router.get('/daily-log/:subjectCode', async (req, res) => {
    try {
        const { subjectCode } = req.params;
        const Student = require('../models/Student');
        const Subject = require('../models/Subject');
        const AttendanceSession = require('../models/AttendanceSession');

        // 1. Fetch all AttendanceSession documents sorted by date descending
        const sessions = await AttendanceSession.find({ subjectCode }).sort({ date: -1 });

        // 2. Fetch all enrolled students using Hybrid logic
        const subject = await Subject.findOne({ subjectCode });
        let query = { enrolledSubjects: subjectCode };

        if (subject) {
            query = {
                $or: [
                    { year: subject.year, department: subject.department },
                    { enrolledSubjects: subjectCode }
                ]
            };
        }
        const students = await Student.find(query).sort({ name: 1 });

        // 3. Map statuses per session
        const dailyLogs = sessions.map(session => {
            const absentIds = (session.absentStudents || []).map(id => id.toString());
            const medicalIds = (session.medicalStudents || []).map(id => id.toString());
            const specialIds = (session.specialReasonStudents || []).map(id => id.toString());

            const studentLogs = students.map(student => {
                const sid = student._id.toString();
                let status = 'Present';

                if (absentIds.includes(sid)) status = 'Absent';
                else if (medicalIds.includes(sid)) status = 'Medical';
                else if (specialIds.includes(sid)) status = 'Special';

                return {
                    studentIndex: student.indexNo || student.studentIndex || 'N/A',
                    name: student.name,
                    status
                };
            });

            return {
                sessionId: session._id,
                date: session.date,
                workDone: session.workDone,
                students: studentLogs
            };
        });

        res.status(200).json(dailyLogs);
    } catch (error) {
        console.error("Error fetching daily logs:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
});

module.exports = router;
