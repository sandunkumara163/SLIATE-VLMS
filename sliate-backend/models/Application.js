const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema({
    // Personal Details (Source: application.html)
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    address: { type: String, required: true },
    district: { type: String, required: true },
    nic: { type: String, required: true },
    dob: { type: Date, required: true },
    gender: { type: String, required: true },

    // Educational Details (Source: educationalDetails.html)
    university: { type: String, required: true },
    highestQualification: { type: String, required: true }, // Min: Management Special Degree
    specialization: { type: String, required: true },
    experienceYears: { type: Number, required: true },
    
    subjects: { type: String, required: true },
    departments: [{ type: String }], // HNDIT, HNDA, etc.
    cvFile: { type: String, required: true }, 

    // --- ALUTH: Apply karana Campus eka ---
    targetATI: { type: String, required: true }, 

    appliedDate: { type: Date, default: Date.now },

    status: {
        type: String,
        default: 'Pending'
    },
    
    // ALUTH: Rejection reason eka save wenna meka danna oni
    rejectionReason: {
        type: String,
        default: ''
    }
    
}, { timestamps: true }); // <-- Bracket eka hariyata close kala

module.exports = mongoose.model('Application', applicationSchema);