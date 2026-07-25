const mongoose = require('mongoose');

const subjectSchema = new mongoose.Schema({
    subjectName: { type: String, required: true },
    subjectCode: { type: String, required: true },
    year: { type: String, required: true }, // Store as string like "1st Year" to match frontend, or Number if they prefer. Let's use String since the frontend uses "1st Year", "2nd Year" etc.
    semester: { type: String, required: true }, // 'Semester 1' or 'Semester 2'
    requiredLecturers: { type: Number, required: true, min: 1 },
    totalSemesterHours: { type: Number, required: true, default: 60 },
    assignedLecturers: { type: Number, default: 0 },
    coveredByPermanent: { type: Boolean, default: false },
    department: { type: String, required: true }, // Associate with department
    ati: { type: String, required: true }         // Associate with ATI branch
}, { timestamps: true });

// Ensure subjectCode is unique within the same ATI and Department
subjectSchema.index({ subjectCode: 1, department: 1, ati: 1 }, { unique: true });

module.exports = mongoose.model('Subject', subjectSchema);
