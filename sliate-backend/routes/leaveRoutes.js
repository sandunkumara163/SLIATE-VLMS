const express = require('express');
const router = express.Router();
const LeaveRequest = require('../models/LeaveRequest');

// POST /api/leaves/request - Lecturer submits a new leave request
router.post('/request', async (req, res) => {
  try {
    const { lecturerId, lecturerName, subject, date, reason, department, ati } = req.body;
    
    if (!lecturerId || !lecturerName || !subject || !date || !reason || !department || !ati) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    const newRequest = new LeaveRequest({
      lecturerId, lecturerName, subject, date, reason, department, ati
    });

    await newRequest.save();
    res.status(201).json({ message: 'Leave request submitted successfully', request: newRequest });
  } catch (error) {
    console.error('Error submitting leave request:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/leaves/lecturer/:id - Fetch all leave requests for a specific lecturer
router.get('/lecturer/:id', async (req, res) => {
  try {
    const requests = await LeaveRequest.find({ lecturerId: req.params.id }).sort({ createdAt: -1 });
    res.json(requests);
  } catch (error) {
    console.error('Error fetching lecturer leave requests:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/leaves/hod - Fetch all pending leave requests for a specific ATI and Department
router.get('/hod', async (req, res) => {
  try {
    const { ati, department } = req.query;
    
    if (!ati || !department) {
      return res.status(400).json({ message: 'ATI and department query parameters are required' });
    }

    const requests = await LeaveRequest.find({ 
      ati, 
      department,
      status: 'Pending'
    }).sort({ createdAt: -1 });
    
    res.json(requests);
  } catch (error) {
    console.error('Error fetching HOD leave requests:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT /api/leaves/update/:id - Update leave request status (Approve/Reject)
router.put('/update/:id', async (req, res) => {
  try {
    const { status } = req.body;
    
    if (!['Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const updatedRequest = await LeaveRequest.findByIdAndUpdate(
      req.params.id,
      { status },
      { returnDocument: 'after' }
    );

    if (!updatedRequest) {
      return res.status(404).json({ message: 'Leave request not found' });
    }

    res.json({ message: `Leave request ${status.toLowerCase()} successfully`, request: updatedRequest });
  } catch (error) {
    console.error('Error updating leave request:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
