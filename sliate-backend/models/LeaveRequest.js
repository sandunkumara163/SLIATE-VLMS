const mongoose = require('mongoose');

const leaveRequestSchema = new mongoose.Schema({
  lecturerId: { type: String, required: true },
  lecturerName: { type: String, required: true },
  subject: { type: String, required: true },
  date: { type: String, required: true },
  reason: { type: String, required: true },
  department: { type: String, required: true },
  ati: { type: String, required: true },
  status: { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Pending' }
}, { timestamps: true });

module.exports = mongoose.model('LeaveRequest', leaveRequestSchema);
