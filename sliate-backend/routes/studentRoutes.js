const express = require('express');
const router = express.Router();
const Student = require('../models/Student');

// POST: Add a new student
router.post('/', async (req, res) => {
  try {
    let { studentIndex, name, department, year, semester, ati } = req.body;
    
    // Check if student exists
    const existingStudent = await Student.findOne({ studentIndex });
    if (existingStudent) {
      return res.status(400).json({ message: 'Student index already exists' });
    }

    const student = new Student({
      studentIndex,
      indexNo: studentIndex,
      name,
      department,
      year,
      semester,
      ati
    });

    await student.save();
    res.status(201).json({ message: 'Student added successfully', student });
  } catch (error) {
    console.error('Error adding student:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// POST: Bulk add students
router.post('/bulk', async (req, res) => {
  try {
    const { students } = req.body;
    if (!students || !Array.isArray(students)) {
      return res.status(400).json({ message: 'Invalid data format' });
    }

    const addedStudents = [];
    const skippedStudents = [];

    for (let s of students) {
      const existing = await Student.findOne({ studentIndex: s.studentIndex });
      if (existing) {
        skippedStudents.push(s.studentIndex);
      } else {
        s.indexNo = s.studentIndex; // Ensure new primary identifier is set
        const newStudent = new Student(s);
        await newStudent.save();
        addedStudents.push(newStudent);
      }
    }

    res.status(201).json({
      message: 'Bulk import completed',
      addedCount: addedStudents.length,
      skippedCount: skippedStudents.length,
      skippedIndexes: skippedStudents
    });
  } catch (error) {
    console.error('Error in bulk import:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// GET: Fetch students (optionally filter by ATI)
router.get('/', async (req, res) => {
  try {
    const { ati } = req.query;
    const filter = ati ? { ati } : {};
    const students = await Student.find(filter).sort({ createdAt: -1 });
    res.status(200).json(students);
  } catch (error) {
    console.error('Error fetching students:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// DELETE: Remove a student
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await Student.findByIdAndDelete(id);
    res.status(200).json({ message: 'Student deleted successfully' });
  } catch (error) {
    console.error('Error deleting student:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// PUT: Update a student
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    let { studentIndex, name, department, year, semester } = req.body;
    
    const existingStudent = await Student.findOne({ studentIndex, _id: { $ne: id } });
    if (existingStudent) {
      return res.status(400).json({ message: 'Student index already exists for another student' });
    }

    const updatedStudent = await Student.findByIdAndUpdate(
      id, 
      { studentIndex, indexNo: studentIndex, name, department, year, semester }, 
      { returnDocument: 'after' }
    );
    
    if (!updatedStudent) return res.status(404).json({ message: 'Student not found' });
    
    res.status(200).json({ message: 'Student updated successfully', student: updatedStudent });
  } catch (error) {
    console.error('Error updating student:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// GET: Fetch students enrolled in a specific subject
router.get('/subject/:subjectCode', async (req, res) => {
  try {
    const { subjectCode } = req.params;
    const Subject = require('../models/Subject');
    
    // Find the subject details
    const subject = await Subject.findOne({ subjectCode });
    let query = { enrolledSubjects: subjectCode }; // Fallback query

    if (subject) {
      // Hybrid logic: Match strict Year/Dept OR manually enrolled
      query = {
        $or: [
          { year: subject.year, department: subject.department },
          { enrolledSubjects: subjectCode }
        ]
      };
    }

    const students = await Student.find(query).sort({ name: 1 });
    res.status(200).json(students);
  } catch (error) {
    console.error('Error fetching students by subject:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// POST: Quick add a student from the lecturer dashboard
router.post('/quick-add', async (req, res) => {
  try {
    const { name, indexNo, enrolledSubjects } = req.body;
    
    // Check if student exists by indexNo OR studentIndex
    let student = await Student.findOne({ 
      $or: [
        { indexNo: indexNo },
        { studentIndex: indexNo }
      ]
    });

    if (student) {
      // If student exists, update their enrolledSubjects (add uniquely)
      if (enrolledSubjects && enrolledSubjects.length > 0) {
        const uniqueSubjects = new Set([...(student.enrolledSubjects || []), ...enrolledSubjects]);
        student.enrolledSubjects = Array.from(uniqueSubjects);
      }
      
      // Modernize legacy records
      if (!student.indexNo) {
        student.indexNo = indexNo;
      }
      
      await student.save();
      return res.status(200).json({ message: 'Student updated successfully', student });
    }

    // If new student, create them
    student = new Student({
      indexNo,
      studentIndex: indexNo, // Set legacy field to prevent duplicate null key errors
      name,
      enrolledSubjects: enrolledSubjects || []
    });
    await student.save();
    
    res.status(201).json({ message: 'Student added successfully', student });
  } catch (error) {
    console.error('Error in quick add:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
