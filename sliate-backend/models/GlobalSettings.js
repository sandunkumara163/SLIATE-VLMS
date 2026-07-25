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
    paymentRates: { type: [paymentRateSchema], default: [] }, // ALUTH
    penalty15Min: { type: Number, default: 250 },
    penalty30Min: { type: Number, default: 300 },
    currentActiveSemester: { type: String, default: 'Semester 1' },
    enableAutomatedEmails: { type: Boolean, default: true },
    approvalEmailTemplate: { type: String, default: 'Congratulations! Your application has been officially approved. Welcome to the SLIATE academic staff!' },
    rejectionEmailTemplate: { type: String, default: 'Unfortunately, your application was not successful at this time.' },
    isMaintenanceMode: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('GlobalSettings', globalSettingsSchema);