const express = require('express');
const router = express.Router();
const Timetable = require('../models/Timetable');
const User = require('../models/User'); // to populate lecturer details

// Create a new timetable entry
router.post('/', async (req, res) => {
  try {
    const { lecturerId, year, subject, day, startTime, endTime, department, ati } = req.body;
    
    if (!lecturerId || !year || !subject || !day || !startTime || !endTime || !department || !ati) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    // Clash Detection (Global across departments)
    const existingSlots = await Timetable.find({ lecturerId, day });
    const clashingSlot = existingSlots.find(slot => {
      return (startTime < slot.endTime) && (endTime > slot.startTime);
    });

    if (clashingSlot) {
      return res.status(400).json({ message: `Clash Detected: Lecturer already has a class assigned by ${clashingSlot.department} department at this time.` });
    }

    // ALUTH: Batch/Year Clash Detection
    const existingYearSlots = await Timetable.find({ department, ati, year, day });
    const yearClashingSlot = existingYearSlots.find(slot => {
      return (startTime < slot.endTime) && (endTime > slot.startTime);
    });

    if (yearClashingSlot) {
      return res.status(400).json({ message: `Batch Clash Detected: The ${year} students already have a class (${yearClashingSlot.subject}) at this time.` });
    }

    // 12-Hour Global Limit Check
    const getDuration = (start, end) => {
      const [h1, m1] = start.split(':').map(Number);
      const [h2, m2] = end.split(':').map(Number);
      return (h2 + m2/60) - (h1 + m1/60);
    };

    const allSlotsForLecturer = await Timetable.find({ lecturerId });
    let totalHours = 0;
    allSlotsForLecturer.forEach(slot => {
        totalHours += getDuration(slot.startTime, slot.endTime);
    });
    
    const newSlotDuration = getDuration(startTime, endTime);
    if (totalHours + newSlotDuration > 12) {
        return res.status(400).json({ message: `Global Limit Exceeded: Lecturer is already assigned ${totalHours.toFixed(1)} hours globally. Adding this slot would exceed the 12-hour maximum.` });
    }

    const newTimetable = new Timetable({
      lecturerId,
      year,
      subject,
      day,
      startTime,
      endTime,
      department,
      ati
    });

    await newTimetable.save();
    res.status(201).json({ message: 'Timetable entry created successfully', timetable: newTimetable });
  } catch (error) {
    console.error('Error creating timetable:', error);
    res.status(500).json({ message: 'Server error creating timetable' });
  }
});

// Get timetable entries with filters
router.get('/', async (req, res) => {
  try {
    const { department, ati, lecturerId, year } = req.query;
    
    // Build query object
    let query = {};
    if (department) query.department = department;
    if (ati) query.ati = ati;
    if (lecturerId) query.lecturerId = lecturerId;
    if (year) query.year = year;

    const timetables = await Timetable.find(query).populate('lecturerId', 'name email');
    res.status(200).json(timetables);
  } catch (error) {
    console.error('Error fetching timetables:', error);
    res.status(500).json({ message: 'Server error fetching timetables' });
  }
});

// Delete a timetable entry
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await Timetable.findByIdAndDelete(id);
    res.status(200).json({ message: 'Timetable entry deleted successfully' });
  } catch (error) {
    console.error('Error deleting timetable:', error);
    res.status(500).json({ message: 'Server error deleting timetable' });
  }
});

module.exports = router;
