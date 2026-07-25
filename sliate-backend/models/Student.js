const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema({
  studentIndex: { type: String, required: false, unique: true, sparse: true }, // Legacy
  indexNo: { type: String, required: true, unique: true }, // New primary identifier
  name: { type: String, required: true },
  department: { type: String, required: false, default: 'General' },
  year: { type: String, required: false, default: '1st Year' },
  semester: { type: String, required: false, default: 'Semester 1' },
  ati: { type: String, required: false, default: 'General' },
  enrolledSubjects: [{ type: String }], // Array of subject codes
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Student', studentSchema);
