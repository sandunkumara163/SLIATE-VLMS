const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
    lecturerId: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'Lecturer', // Meken kiyanne me attendance eka kalin hadapu Lecturer model ekata link wela thiyenne kiyala
        required: true 
    },
    date: { type: Date, required: true },
    hoursWorked: { type: Number, required: true },
    status: { type: String, enum: ['Present', 'Absent'], default: 'Present' }
}, { timestamps: true });

module.exports = mongoose.model('Attendance', attendanceSchema);