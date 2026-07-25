const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
    lecturerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    lecturerName: { type: String, required: true },
    ati: { type: String, required: true },
    department: { type: String, required: true },
    subject: { type: String, default: 'General' },
    date: { type: Date, required: true },
    timeRange: { type: String, required: true }, // e.g., "08:00 AM - 12:00 PM"
    workDone: { type: String, required: true },
    hoursWorked: { type: Number, required: true },
    
    isAdditionalClass: { type: Boolean, default: false },
    coverUpWeek: { type: String, default: null },
    hodStatus: { type: String, enum: ['Pending', 'Approved', 'Rejected', 'Modified', 'Pending Special Approval'], default: 'Pending' },
    registrarStatus: { type: String, enum: ['Pending', 'Approved', 'Rejected', 'Modified'], default: 'Pending' },
    
    modifiedBy: { type: String, default: null }, // User name or role who modified
    modifiedReason: { type: String, default: null },
    rejectionReason: { type: String, default: null }
}, { timestamps: true });

module.exports = mongoose.model('Attendance', attendanceSchema);