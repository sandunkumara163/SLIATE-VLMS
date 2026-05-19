const mongoose = require('mongoose');

const paymentRateSchema = new mongoose.Schema({
    criteria: { type: String },
    rate: { type: String }
});

const globalSettingsSchema = new mongoose.Schema({
    year: { type: String, default: '2025' },
    semester: { type: String, default: '2nd Semester' },
    closingDate: { type: String, default: '28th February 2026' }, // ALUTH
    pdfUrl: { type: String, default: '/Visiting-Lecturer-SLIATE.pdf' },
    paymentRates: { type: [paymentRateSchema], default: [] } // ALUTH
}, { timestamps: true });

module.exports = mongoose.model('GlobalSettings', globalSettingsSchema);