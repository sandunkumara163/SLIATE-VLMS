const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/authMiddleware');
const mobileHodController = require('../controllers/mobileHodController');
const mobileLecturerController = require('../controllers/mobileLecturerController');
const mobileRegistrarController = require('../controllers/mobileRegistrarController');

// HOD Routes for Mobile App
router.get('/hod/dashboard', verifyToken, mobileHodController.getMobileHodDashboard);
router.get('/hod/pending-logs', verifyToken, mobileHodController.getPendingLogs);
router.put('/hod/approve-log/:id', verifyToken, mobileHodController.approveLog);

// Lecturer Dashboard Route for Mobile App
router.get('/lecturer/dashboard', verifyToken, mobileLecturerController.getMobileLecturerDashboard);
router.post('/lecturer/attendance', verifyToken, mobileLecturerController.submitMobileAttendance);

// Registrar Dashboard Route for Mobile App
router.get('/registrar/dashboard', verifyToken, mobileRegistrarController.getMobileRegistrarDashboard);

module.exports = router;
