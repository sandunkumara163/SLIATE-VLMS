const mongoose = require('mongoose');

const classMarkSchema = new mongoose.Schema({
  lecturerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  lecturerName: { type: String },
  subject: { type: String, required: true },
  year: { type: String, required: true },
  department: { type: String },
  ati: { type: String },
  students: [{
    studentIndex: { type: String, required: true },
    assignmentMark: { type: Number, default: 0 },
    subjectMark: { type: Number, default: 0 },
    totalMark: { type: Number, default: 0 }
  }],
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('ClassMark', classMarkSchema);
