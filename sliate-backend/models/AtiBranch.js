const mongoose = require('mongoose');

const atiBranchSchema = new mongoose.Schema({
    name: { type: String, required: true, unique: true }, // e.g., "ATI Kandy"
    address: { type: String, required: false },
    contactNumber: { type: String, required: false },
    directorName: { type: String, required: false },
    departments: [{ type: String }], // e.g., ["HNDIT", "HNDA", "HNDM"]
    isActive: { type: Boolean, default: true } // Campus eka dan active da kiyala
}, { timestamps: true });

module.exports = mongoose.model('AtiBranch', atiBranchSchema);