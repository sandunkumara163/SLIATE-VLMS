// models/User.js (hari User.js hari)
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  empId: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, required: true }, 
  department: { type: String, required: false },
  departments: [{ type: String }],
  ati: { type: String, required: false },
  // --- ALUTH: Account eka active da nadda kiyala balana eka ---
  isActive: { type: Boolean, default: true },
  suspendReason: { type: String, default: '' },
  profilePicture: { type: String, default: '' },
  
  // Dynamic Hourly Rate fields
  highestQualification: { type: String, default: '' },
  experienceYears: { type: Number, default: 0 },
  experienceMonths: { type: Number, default: 0 },
  qualificationCategory: { type: String, default: '' },
  hourlyRate: { type: Number, default: 0 },
  rateChangeHistory: [{
    previousRate: { type: Number },
    newRate: { type: Number },
    reason: { type: String },
    changedBy: { type: String },
    changedAt: { type: Date, default: Date.now }
  }]
});
module.exports = mongoose.model('User', userSchema);