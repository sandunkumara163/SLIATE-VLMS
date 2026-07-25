const express = require('express');
const router = express.Router();
const subjectController = require('../controllers/subjectController');

// GET /api/subjects
router.get('/', subjectController.getSubjects);

// POST /api/subjects
router.post('/', subjectController.addSubject);

// PUT /api/subjects/:id
router.put('/:id', subjectController.updateSubject);

// PUT /api/subjects/:id/toggle-permanent
router.put('/:id/toggle-permanent', subjectController.togglePermanent);

// DELETE /api/subjects/:id
router.delete('/:id', subjectController.deleteSubject);

module.exports = router;
