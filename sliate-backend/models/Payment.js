// backend/models/Payment.js
const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  lecturerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  lecturerName: { type: String, required: true },
  department: { type: String, required: true },
  ati: { type: String, required: true },
  week: { type: String, required: true }, // e.g. "May 10 - May 16, 2026"
  
  hours: { 
    type: Number, 
    required: true
  },
  additionalHours: { type: Number, default: 0 },
  rate: { type: Number, required: true },
  total: { type: Number, required: true },
  penaltyAmount: { type: Number, default: 0 },
  
  status: { 
    type: String, 
    enum: ['Pending', 'HOD_Approved', 'Ready for Payment', 'Paid'], 
    default: 'Pending' 
  },
  
  paymentDate: { type: Date },
  
  // Admin Override kaloth hethuwa liyana field eka
  notes: { type: String, default: '' } 
  
}, { timestamps: true });

module.exports = mongoose.model('Payment', paymentSchema);