const User = require('../models/User');
const Timetable = require('../models/Timetable');
const LeaveRequest = require('../models/LeaveRequest');
const Attendance = require('../models/Attendance');
const AttendanceSession = require('../models/AttendanceSession');
const Subject = require('../models/Subject');
const Student = require('../models/Student');

exports.getDashboardSummary = async (req, res) => {
    try {
        const { department } = req.query;
        if (!department) return res.status(400).json({ error: "Department is required" });

        // 1. Top Stat Cards
        const activeLecturers = await User.countDocuments({ role: 'lecturer', department, isActive: true });
        
        const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const currentDay = days[new Date().getDay()];
        
        const todaysLecturesCount = await Timetable.countDocuments({ department, day: currentDay });
        const pendingLeaves = await LeaveRequest.countDocuments({ department, status: 'Pending' });
        const pendingLogs = await Attendance.countDocuments({ department, hodStatus: { $in: ['Pending', 'Pending Special Approval'] } });

        // 2. Syllabus Coverage Progress
        const subjects = await Subject.find({ department });
        const attendanceSums = await Attendance.aggregate([
            { $match: { department, hodStatus: 'Approved' } },
            { $group: { _id: "$subject", totalCoveredHours: { $sum: "$hoursWorked" } } }
        ]);

        const syllabusProgress = subjects.map(sub => {
            const att = attendanceSums.find(a => a._id === sub.subjectCode || a._id === sub.subjectName);
            const covered = att ? att.totalCoveredHours : 0;
            const percentage = sub.totalSemesterHours > 0 ? Math.min(100, Math.round((covered / sub.totalSemesterHours) * 100)) : 0;
            return {
                subject: sub.subjectCode,
                name: sub.subjectName,
                percentage,
                covered,
                total: sub.totalSemesterHours
            };
        }).sort((a, b) => b.percentage - a.percentage).slice(0, 5); // Top 5 subjects

        // 3. Weekly Work Hours Overview
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
        sevenDaysAgo.setHours(0,0,0,0);

        const weeklyLogs = await Attendance.aggregate([
            { $match: { department, hodStatus: 'Approved', date: { $gte: sevenDaysAgo } } },
            { $group: { 
                _id: { $dateToString: { format: "%Y-%m-%d", date: "$date" } },
                hours: { $sum: "$hoursWorked" }
            }},
            { $sort: { _id: 1 } }
        ]);

        // Fill missing days with 0
        const weeklyWorkHours = [];
        for(let i = 0; i < 7; i++) {
            const d = new Date(sevenDaysAgo);
            d.setDate(d.getDate() + i);
            const dateStr = d.toISOString().split('T')[0];
            
            const log = weeklyLogs.find(l => l._id === dateStr);
            weeklyWorkHours.push({
                date: d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
                hours: log ? log.hours : 0
            });
        }

        // 4. Today's Timetable List
        const todaysTimetable = await Timetable.find({ department, day: currentDay })
            .populate('lecturerId', 'name empId')
            .sort({ startTime: 1 });

        const formattedTimetable = todaysTimetable.map(t => ({
            id: t._id,
            time: `${t.startTime} - ${t.endTime}`,
            subject: t.subject,
            lecturer: t.lecturerId ? t.lecturerId.name : 'Unknown',
            year: t.year
        }));

        // 5. Low Attendance Alerts
        // Get all sessions for this department's subjects
        const subjectCodes = subjects.map(s => s.subjectCode);
        const sessions = await AttendanceSession.find({ subjectCode: { $in: subjectCodes } });
        
        const lowAttendanceAlerts = [];
        
        for (const sub of subjects) {
            const subSessions = sessions.filter(s => s.subjectCode === sub.subjectCode);
            if (subSessions.length === 0) continue;

            const totalPresent = subSessions.reduce((acc, s) => acc + (s.presentStudents ? s.presentStudents.length : 0), 0);
            const totalStudents = await Student.countDocuments({ 
                $or: [
                    { department, year: sub.year },
                    { enrolledSubjects: sub.subjectCode }
                ]
            });

            if (totalStudents > 0) {
                const totalPossible = totalStudents * subSessions.length;
                const percentage = Math.round((totalPresent / totalPossible) * 100);
                if (percentage < 80) {
                    lowAttendanceAlerts.push({
                        subject: sub.subjectCode,
                        name: sub.subjectName,
                        percentage,
                        sessions: subSessions.length
                    });
                }
            }
        }

        res.json({
            topCards: {
                activeLecturers,
                todaysLecturesCount,
                pendingLeaves,
                pendingLogs
            },
            syllabusProgress,
            weeklyWorkHours,
            todaysTimetable: formattedTimetable,
            lowAttendanceAlerts
        });

    } catch (error) {
        console.error("Dashboard Summary Error:", error);
        res.status(500).json({ error: "Failed to fetch dashboard summary" });
    }
};
