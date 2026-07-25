const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();

// Import Models
const Application = require('../models/Application');
const LoginHistory = require('../models/LoginHistory');
const Notification = require('../models/Notification');
const Timetable = require('../models/Timetable');
const Payment = require('../models/Payment');
const Attendance = require('../models/Attendance');
const AttendanceSession = require('../models/AttendanceSession');
const ClassMark = require('../models/ClassMark');

router.get('/health', (req, res) => {
    try {
        const dbStatus = mongoose.connection.readyState === 1 ? 'Online' : 'Offline';
        const uptimeSeconds = process.uptime();
        
        // Format uptime (e.g., "1d 2h 30m 15s")
        const d = Math.floor(uptimeSeconds / (3600*24));
        const h = Math.floor(uptimeSeconds % (3600*24) / 3600);
        const m = Math.floor(uptimeSeconds % 3600 / 60);
        const s = Math.floor(uptimeSeconds % 60);

        let uptimeStr = '';
        if (d > 0) uptimeStr += `${d}d `;
        if (h > 0) uptimeStr += `${h}h `;
        if (m > 0) uptimeStr += `${m}m `;
        uptimeStr += `${s}s`;

        res.json({
            database: dbStatus,
            uptime: uptimeStr
        });
    } catch (error) {
        res.status(500).json({ message: "Error fetching system health", error: error.message });
    }
});

// Clear Data Route (Semester End Clearance)
router.post('/clear-data', async (req, res) => {
    try {
        const { dataTypes } = req.body;
        
        if (!dataTypes || !Array.isArray(dataTypes) || dataTypes.length === 0) {
            return res.status(400).json({ message: "No data types specified for clearing." });
        }

        const results = [];

        for (const type of dataTypes) {
            switch (type) {
                case 'applications':
                    await Application.deleteMany({});
                    results.push('Applications and Interviews');
                    break;
                case 'loginLogs':
                    await LoginHistory.deleteMany({});
                    results.push('Login Logs');
                    break;
                case 'notifications':
                    await Notification.deleteMany({});
                    results.push('Notifications');
                    break;
                case 'timetables':
                    await Timetable.deleteMany({});
                    results.push('Timetables');
                    break;
                case 'payments':
                    await Payment.deleteMany({});
                    results.push('Payments');
                    break;
                case 'attendance':
                    await Attendance.deleteMany({});
                    await AttendanceSession.deleteMany({});
                    results.push('Attendance Records');
                    break;
                case 'classMarks':
                    await ClassMark.deleteMany({});
                    results.push('Class Marks');
                    break;
            }
        }

        res.json({ message: `Successfully cleared data for: ${results.join(', ')}` });
    } catch (error) {
        console.error("Error clearing data:", error);
        res.status(500).json({ message: "An error occurred while clearing data.", error: error.message });
    }
});

module.exports = router;
