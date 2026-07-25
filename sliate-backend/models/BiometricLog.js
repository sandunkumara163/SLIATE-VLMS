const mongoose = require('mongoose');

const biometricLogSchema = new mongoose.Schema({
    lecturerId: { type: String, required: true },
    date: { type: Date, required: true },
    punchInTime: { type: String, required: true },
    punchOutTime: { type: String, required: true }
}, { timestamps: true });

module.exports = mongoose.model('BiometricLog', biometricLogSchema);
