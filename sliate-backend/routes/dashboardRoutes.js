const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');

// GET /api/hod/dashboard-summary
router.get('/dashboard-summary', dashboardController.getDashboardSummary);

module.exports = router;
