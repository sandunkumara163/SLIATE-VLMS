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
    experienceMonths: { type: Number, default: 0 },
    
    subjects: { type: String, required: false }, // Backward compatibility
    departments: [{ type: String }], // HNDIT, HNDA, etc.
    departmentSubjects: [{
        department: { type: String, required: true },
        subjects: [{ type: String }],
        status: { type: String, default: 'Pending' }, // Pending, Shortlisted, Approved, Rejected
        rejectionReason: { type: String, default: '' },
        interviewMarks: { type: Number, default: 0 },
        interviewStatus: { type: String, default: 'Pending' }, // Pending, Passed, Failed
        interviewFailReason: { type: String, default: '' },
        interviewDate: { type: Date }
    }],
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
    },

    // ALUTH: Interview Features
    interviewMarks: {
        type: Number,
        default: 0
    },
    interviewStatus: {
        type: String,
        default: 'Pending' // Pending, Passed, Failed
    },
    interviewFailReason: {
        type: String,
        default: ''
    },
    referenceNumber: {
        type: String,
        default: ''
    }
    
}, { timestamps: true }); // <-- Bracket eka hariyata close kala

module.exports = mongoose.model('Application', applicationSchema);