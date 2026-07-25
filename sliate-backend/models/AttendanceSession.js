const mongoose = require('mongoose');

const attendanceSessionSchema = new mongoose.Schema({
  subjectCode: { type: String, required: true },
  date: { type: Date, required: true },
  workDone: { type: String, required: true },
  lecturerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  absentStudents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Student' }],
  medicalStudents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Student' }],
  specialReasonStudents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Student' }],
  presentStudents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Student' }],
}, { timestamps: true });

module.exports = mongoose.model('AttendanceSession', attendanceSessionSchema);
