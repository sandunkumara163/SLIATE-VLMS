const express = require('express');
const router = express.Router();
const Notification = require('../models/Notification');

// Get all notifications for a role
router.get('/:role', async (req, res) => {
    try {
        const notifications = await Notification.find({ role: req.params.role }).sort({ createdAt: -1 });
        res.json(notifications);
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
});

// Get unread count
router.get('/:role/unread-count', async (req, res) => {
    try {
        const count = await Notification.countDocuments({ role: req.params.role, isRead: false });
        res.json({ count });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
});

// Mark all as read
router.put('/:role/mark-read', async (req, res) => {
    try {
        await Notification.updateMany({ role: req.params.role, isRead: false }, { isRead: true });
        res.json({ message: "Marked as read" });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
});
// Delete a specific notification
router.delete('/:id', async (req, res) => {
    try {
        await Notification.findByIdAndDelete(req.params.id);
        res.json({ message: "Notification deleted" });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
});

// Clear all notifications for a role
router.delete('/clear/:role', async (req, res) => {
    try {
        await Notification.deleteMany({ role: req.params.role });
        res.json({ message: "All notifications cleared" });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
});
module.exports = router;
