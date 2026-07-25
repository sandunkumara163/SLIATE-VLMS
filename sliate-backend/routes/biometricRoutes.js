const express = require('express');
const router = express.Router();
const BiometricLog = require('../models/BiometricLog');

// POST: Upload multiple biometric records from CSV
router.post('/upload', async (req, res) => {
    try {
        const logs = req.body.logs;
        if (!logs || !Array.isArray(logs) || logs.length === 0) {
            return res.status(400).json({ message: "Invalid or empty logs array provided." });
        }

        // Filter out empty rows or invalid dates
        const validLogs = logs.filter(log => log.lecturerId && log.date && !isNaN(new Date(log.date).getTime()));

        if (validLogs.length === 0) {
            return res.status(400).json({ message: "No valid logs found to upload. Please check the date formats." });
        }

        const bulkOps = validLogs.map(log => {
            // Some CSV parsers might pass Date in DD/MM/YYYY format, we try to handle standard formats here
            // new Date() works fine for MM/DD/YYYY and YYYY-MM-DD
            return {
                updateOne: {
                    filter: { lecturerId: log.lecturerId, date: new Date(log.date) },
                    update: { $set: { punchInTime: log.punchInTime, punchOutTime: log.punchOutTime } },
                    upsert: true
                }
            };
        });

        await BiometricLog.bulkWrite(bulkOps);

        res.status(201).json({ message: "Biometric logs successfully uploaded and saved." });
    } catch (error) {
        console.error("Error uploading biometric logs:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
});

// GET: Fetch biometric logs
router.get('/', async (req, res) => {
    try {
        const logs = await BiometricLog.find().lean();
        res.status(200).json(logs);
    } catch (error) {
        console.error("Error fetching biometric logs:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
});

module.exports = router;
