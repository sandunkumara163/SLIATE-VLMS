const User = require('../models/User');
const Timetable = require('../models/Timetable');
const LeaveRequest = require('../models/LeaveRequest');
const Attendance = require('../models/Attendance');
const AttendanceSession = require('../models/AttendanceSession');
const Subject = require('../models/Subject');
const Student = require('../models/Student');

exports.getMobileHodDashboard = async (req, res) => {
    try {
        // Authorization check
        if (req.user.role !== 'hod' && req.user.role !== 'admin') {
            return res.status(403).json({ success: false, message: "Forbidden: Access denied" });
        }

        // Get department from user or query
        const department = req.user.department || req.query.department;
        if (!department && req.user.role !== 'admin') {
            return res.status(400).json({ success: false, error: "Department is required" });
        }

        // 1. Stats
        // For admin we might want to skip department filter, but let's stick to the query logic if not provided
        const queryFilter = department ? { department } : {};
        
        const activeLecturers = await User.countDocuments({ role: 'lecturer', ...queryFilter, isActive: true });
        
        const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const currentDay = days[new Date().getDay()];
        
        const todaysLectures = await Timetable.countDocuments({ ...queryFilter, day: currentDay });
        const pendingLeaves = await LeaveRequest.countDocuments({ ...queryFilter, status: 'Pending' });
        const pendingDailyLogs = await Attendance.countDocuments({ ...queryFilter, hodStatus: { $in: ['Pending', 'Pending Special Approval'] } });

        // 2. Today's Timetable List
        const todaysTimetableData = await Timetable.find({ ...queryFilter, day: currentDay })
            .populate('lecturerId', 'name empId')
            .sort({ startTime: 1 });

        const todaysTimetable = todaysTimetableData.map(t => ({
            id: t._id,
            time: `${t.startTime} - ${t.endTime}`,
            subject: t.subject,
            lecturerName: t.lecturerId ? t.lecturerId.name : 'Unknown'
        }));

        // 3. Low Attendance Alerts
        const subjects = await Subject.find(queryFilter);
        const subjectCodes = subjects.map(s => s.subjectCode);
        const sessions = await AttendanceSession.find({ subjectCode: { $in: subjectCodes } });
        
        const lowAttendanceAlerts = [];
        
        for (const sub of subjects) {
            const subSessions = sessions.filter(s => s.subjectCode === sub.subjectCode);
            if (subSessions.length === 0) continue;

            const totalPresent = subSessions.reduce((acc, s) => acc + (s.presentStudents ? s.presentStudents.length : 0), 0);
            
            const studentQuery = {
                $or: [
                    { enrolledSubjects: sub.subjectCode }
                ]
            };
            if (sub.department && sub.year) {
                studentQuery.$or.push({ department: sub.department, year: sub.year });
            } else if (department && sub.year) {
                studentQuery.$or.push({ department: department, year: sub.year });
            }

            const totalStudents = await Student.countDocuments(studentQuery);

            if (totalStudents > 0) {
                const totalPossible = totalStudents * subSessions.length;
                const percentage = Math.round((totalPresent / totalPossible) * 100);
                if (percentage < 80) {
                    lowAttendanceAlerts.push({
                        subject: sub.subjectCode,
                        sessions: subSessions.length,
                        avgAttendance: percentage
                    });
                }
            }
        }

        res.json({
            success: true,
            data: {
                stats: {
                    activeLecturers,
                    todaysLectures,
                    pendingLeaves,
                    pendingDailyLogs
                },
                todaysTimetable,
                lowAttendanceAlerts
            }
        });

    } catch (error) {
        console.error("Mobile HOD Dashboard Error:", error);
        res.status(500).json({ success: false, error: "Failed to fetch dashboard summary" });
    }
};

exports.getPendingLogs = async (req, res) => {
    try {
        if (req.user.role !== 'hod' && req.user.role !== 'admin') {
            return res.status(403).json({ success: false, message: "Forbidden: Access denied" });
        }

        const department = req.user.department || req.query.department;
        if (!department && req.user.role !== 'admin') {
            return res.status(400).json({ success: false, error: "Department is required" });
        }

        const queryFilter = department ? { department } : {};
        queryFilter.hodStatus = { $in: ['Pending', 'Pending Special Approval'] };

        const pendingLogs = await Attendance.find(queryFilter).sort({ date: -1 });

        res.json({ success: true, data: pendingLogs });
    } catch (error) {
        console.error("Mobile HOD Get Pending Logs Error:", error);
        res.status(500).json({ success: false, error: "Failed to fetch pending logs" });
    }
};

exports.approveLog = async (req, res) => {
    try {
        if (req.user.role !== 'hod' && req.user.role !== 'admin') {
            return res.status(403).json({ success: false, message: "Forbidden: Access denied" });
        }

        const logId = req.params.id;
        const { status } = req.body; // e.g., 'Approved' or 'Rejected'

        if (!status || !['Approved', 'Rejected'].includes(status)) {
            return res.status(400).json({ success: false, message: "Valid status ('Approved' or 'Rejected') is required" });
        }

        const log = await Attendance.findById(logId);

        if (!log) {
            return res.status(404).json({ success: false, message: "Attendance log not found" });
        }

        // Optional: Check if HOD is authorized to approve this department's log
        if (req.user.role !== 'admin' && req.user.department !== log.department) {
            return res.status(403).json({ success: false, message: "Not authorized to approve logs for this department" });
        }

        log.hodStatus = status;
        
        // If rejected, you could optionally require a rejectionReason, but we'll keep it simple for the mobile flow.
        
        await log.save();

        res.json({ success: true, message: `Log successfully ${status.toLowerCase()}`, data: log });
    } catch (error) {
        console.error("Mobile HOD Approve Log Error:", error);
        res.status(500).json({ success: false, error: "Failed to update log status" });
    }
};
