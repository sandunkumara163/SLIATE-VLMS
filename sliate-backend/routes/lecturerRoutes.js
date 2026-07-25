const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Notification = require('../models/Notification');
const { verifyToken } = require('../middleware/authMiddleware');

// Get all lecturers (HOD can filter by department)
router.get('/', verifyToken, async (req, res) => {
    try {
        const { department, ati } = req.query;
        let query = { role: 'lecturer' };
        
        if (department) {
            query.$or = [
                { department: department },
                { departments: { $in: [department] } }
            ];
        }
        if (ati) query.ati = ati;

        const lecturers = await User.find(query).select('-password');
        res.json(lecturers);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error fetching lecturers' });
    }
});

// Update hourly rate and history
router.put('/assign-rate/:id', verifyToken, async (req, res) => {
    try {
        const { highestQualification, experienceYears, experienceMonths, qualificationCategory, hourlyRate, reason } = req.body;
        
        const lecturer = await User.findById(req.params.id);
        if (!lecturer) {
            return res.status(404).json({ message: 'Lecturer not found' });
        }

        // If rate is changing and it's not the first time, require a reason
        if (lecturer.hourlyRate && lecturer.hourlyRate !== hourlyRate && !reason) {
             return res.status(400).json({ message: 'Reason is required for rate change' });
        }

        const previousRate = lecturer.hourlyRate || 0;
        
        // Push to history if the rate is different from previous or if it's the first assignment
        if (previousRate !== hourlyRate || (previousRate === 0 && hourlyRate > 0)) {
            lecturer.rateChangeHistory.push({
                previousRate,
                newRate: hourlyRate,
                reason: reason || 'Initial Rate Assignment',
                changedBy: req.user.id || req.user._id || 'Admin', // verifyToken adds req.user
                changedAt: new Date()
            });
        }

        let notificationMsg = '';
        const detailsChanged = (lecturer.highestQualification !== highestQualification) || 
                               (lecturer.experienceYears != experienceYears) ||
                               (lecturer.experienceMonths != experienceMonths) ||
                               (lecturer.qualificationCategory !== qualificationCategory);

        if (previousRate === 0 && hourlyRate > 0) {
            notificationMsg = `Initial rate (Rs.${hourlyRate}) assigned for Lecturer: ${lecturer.name} (${lecturer.department}).`;
        } else if (previousRate !== hourlyRate) {
            notificationMsg = `Rate updated (Rs.${previousRate} -> Rs.${hourlyRate}) for Lecturer: ${lecturer.name}. Reason: ${reason}`;
        } else if (detailsChanged) {
            notificationMsg = `Qualifications/Experience updated for Lecturer: ${lecturer.name} (${lecturer.department}).`;
        }

        // Update fields
        lecturer.highestQualification = highestQualification;
        lecturer.experienceYears = experienceYears;
        lecturer.experienceMonths = experienceMonths;
        lecturer.qualificationCategory = qualificationCategory;
        lecturer.hourlyRate = hourlyRate;

        await lecturer.save();

        if (notificationMsg) {
            try {
                await Notification.create({
                    role: 'admin',
                    message: notificationMsg,
                    type: 'info'
                });
            } catch (notifyErr) {
                console.error('Failed to create notification:', notifyErr);
            }
        }

        res.json({ message: 'Lecturer rate updated successfully', lecturer });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error updating rate' });
    }
});

module.exports = router;
