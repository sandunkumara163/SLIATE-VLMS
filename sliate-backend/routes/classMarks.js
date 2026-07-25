const express = require('express');
const router = express.Router();
const ClassMark = require('../models/ClassMark');

// GET /api/class-marks
router.get('/', async (req, res) => {
  try {
    const { lecturerId, subject, year, department, ati } = req.query;
    const filter = {};
    if (lecturerId) filter.lecturerId = lecturerId;
    if (subject) filter.subject = subject;
    if (year) filter.year = year;
    if (department) filter.department = department;
    if (ati) filter.ati = ati;

    const classMarks = await ClassMark.find(filter).sort({ createdAt: -1 });
    res.json(classMarks);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/class-marks
router.post('/', async (req, res) => {
  try {
    const { lecturerId, lecturerName, subject, year, department, ati, students } = req.body;

    if (!lecturerId || !subject || !year) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    // Upsert logic: if class mark document exists for this lecturer, subject, year -> update.
    // Else -> create new
    const filter = { lecturerId, subject, year };
    const update = {
      lecturerName,
      department,
      ati,
      students,
      createdAt: Date.now()
    };

    const options = { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true };
    const savedClassMark = await ClassMark.findOneAndUpdate(filter, update, options);

    res.json(savedClassMark);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
