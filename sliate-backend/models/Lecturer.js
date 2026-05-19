// models/Lecturer.js (hari User.js hari)
const mongoose = require('mongoose');

const lecturerSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, required: true }, 
  department: { type: String, required: false },
  ati: { type: String, required: false },
  // --- ALUTH: Account eka active da nadda kiyala balana eka ---
  isActive: { type: Boolean, default: true } 
});
module.exports = mongoose.model('Lecturer', lecturerSchema);