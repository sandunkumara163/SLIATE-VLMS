const mongoose = require('mongoose');

const announcementSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  message: {
    type: String,
    required: true
  },
  targetRoles: {
    type: [String], // Array of roles, e.g., ['lecturer', 'registrar', 'hod']
    required: true,
    default: []
  },
  expiresAt: {
    type: Date, // Optional expiration date
    default: null
  },
  isActive: {
    type: Boolean,
    default: true
  },
  postedBy: {
    type: String, // User ID
    default: 'System'
  },
  authorRole: {
    type: String,
    enum: ['Admin', 'HOD'],
    default: 'Admin'
  },
  targetDepartment: {
    type: String,
    default: 'All'
  }
}, { timestamps: true });

module.exports = mongoose.model('Announcement', announcementSchema);
