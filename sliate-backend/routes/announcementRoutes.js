const express = require('express');
const router = express.Router();
const Announcement = require('../models/Announcement');
const Notification = require('../models/Notification');

// POST: Create a new announcement
router.post('/', async (req, res) => {
  try {
    const { title, message, targetRoles, expiresAt, postedBy, authorRole, targetDepartment } = req.body;
    
    const announcement = new Announcement({
      title,
      message,
      targetRoles,
      expiresAt: expiresAt || null,
      postedBy: postedBy || 'System',
      authorRole: authorRole || 'Admin',
      targetDepartment: targetDepartment || 'All'
    });

    await announcement.save();

    await Notification.create({
      role: 'admin',
      message: `New announcement created: "${title}" for ${targetRoles.join(', ')}`,
      type: 'info'
    });

    res.status(201).json({ message: 'Announcement created successfully', announcement });
  } catch (error) {
    console.error('Error creating announcement:', error);
    res.status(500).json({ message: 'Failed to create announcement', error: error.message });
  }
});

// GET: Fetch all announcements (for Admin)
router.get('/', async (req, res) => {
  try {
    const announcements = await Announcement.find().sort({ createdAt: -1 });
    res.status(200).json(announcements);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch announcements', error: error.message });
  }
});

// GET: Fetch active announcements by role (for Dashboards)
router.get('/active', async (req, res) => {
  try {
    const { role, department } = req.query;
    if (!role) {
      return res.status(400).json({ message: 'Role parameter is required' });
    }

    const currentDate = new Date();

    const query = {
      isActive: true,
      targetRoles: { $in: [role] },
      $or: [
        { expiresAt: null },
        { expiresAt: { $gt: currentDate } }
      ]
    };

    if (department) {
      query.targetDepartment = { $in: ['All', department] };
    }

    const announcements = await Announcement.find(query).sort({ createdAt: -1 });

    res.status(200).json(announcements);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch active announcements', error: error.message });
  }
});

// GET: Fetch announcements by department (for HOD to manage what they posted)
router.get('/department/:dept', async (req, res) => {
  try {
    const announcements = await Announcement.find({
      targetDepartment: req.params.dept
    }).sort({ createdAt: -1 });
    res.status(200).json(announcements);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch department announcements', error: error.message });
  }
});

// DELETE: Delete an announcement
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await Announcement.findByIdAndDelete(id);
    res.status(200).json({ message: 'Announcement deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete announcement', error: error.message });
  }
});

module.exports = router;
