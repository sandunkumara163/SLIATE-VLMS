const User = require('../models/User');
const Timetable = require('../models/Timetable');
const Payment = require('../models/Payment');
const Attendance = require('../models/Attendance');

exports.getMobileLecturerDashboard = async (req, res) => {
    try {
        // Authorization check
        if (req.user.role !== 'lecturer') {
            return res.status(403).json({ success: false, message: "Forbidden: Access denied" });
        }

        const lecturerId = req.user.id || req.user._id;

        // Fetch User to get hourly rate
        const user = await User.findById(lecturerId);
        if (!user) {
            return res.status(404).json({ success: false, message: "Lecturer not found" });
        }
        const hourlyRate = user.hourlyRate || 0;

        // Calculate Pending Hours from Attendance
        const pendingAttendance = await Attendance.aggregate([
            { $match: { lecturerId: user._id, hodStatus: 'Pending' } },
            { $group: { _id: null, totalHours: { $sum: "$hoursWorked" } } }
        ]);
        const pendingHours = pendingAttendance.length > 0 ? pendingAttendance[0].totalHours : 0;

        // Calculate Total Earned and Ready for Payment from Payments
        const payments = await Payment.aggregate([
            { $match: { lecturerId: user._id, status: { $in: ['Paid', 'Ready for Payment'] } } },
            { $group: { _id: "$status", totalAmount: { $sum: "$total" } } }
        ]);

        let totalEarned = 0;
        let readyForPayment = 0;

        payments.forEach(p => {
            if (p._id === 'Paid') {
                totalEarned = p.totalAmount;
            } else if (p._id === 'Ready for Payment') {
                readyForPayment = p.totalAmount;
            }
        });

        // Weekly Schedule
        const timetableData = await Timetable.find({ lecturerId: user._id }).sort({ day: 1, startTime: 1 });
        const weeklySchedule = timetableData.map(t => ({
            id: t._id,
            subject: t.subject,
            day: t.day,
            time: `${t.startTime} - ${t.endTime}`,
            year: t.year,
            department: t.department
        }));

        res.json({
            success: true,
            data: {
                stats: {
                    totalEarned,
                    readyForPayment,
                    pendingHours,
                    hourlyRate
                },
                weeklySchedule
            }
        });

    } catch (error) {
        console.error("Mobile Lecturer Dashboard Error:", error);
        res.status(500).json({ success: false, error: "Failed to fetch dashboard summary" });
    }
};

exports.submitMobileAttendance = async (req, res) => {
    try {
        if (req.user.role !== 'lecturer') {
            return res.status(403).json({ success: false, message: "Forbidden: Access denied" });
        }

        const lecturerId = req.user.id || req.user._id;
        const user = await User.findById(lecturerId);
        if (!user) {
            return res.status(404).json({ success: false, message: "Lecturer not found" });
        }

        const { subject, date, hoursWorked } = req.body;

        if (!subject || !date || !hoursWorked) {
            return res.status(400).json({ success: false, message: "Missing required fields" });
        }

        const newAttendance = new Attendance({
            lecturerId: user._id,
            lecturerName: user.name,
            ati: user.ati || 'Unknown',
            department: user.department || 'Unknown',
            subject: subject,
            date: new Date(date),
            timeRange: 'N/A', // Defaulted as per plan
            workDone: 'Mobile Submission', // Defaulted
            hoursWorked: Number(hoursWorked),
            hodStatus: 'Pending',
            registrarStatus: 'Pending'
        });

        await newAttendance.save();

        res.json({ success: true, message: "Attendance submitted successfully" });

    } catch (error) {
        console.error("Mobile Submit Attendance Error:", error);
        res.status(500).json({ success: false, error: "Failed to submit attendance" });
    }
};
