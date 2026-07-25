const mongoose = require('mongoose');

const timetableSchema = new mongoose.Schema({
  lecturerId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  year: { 
    type: String, 
    required: true,
    enum: ['1st Year', '2nd Year', '3rd Year', '4th Year']
  },
  subject: { 
    type: String, 
    required: true 
  },
  day: { 
    type: String, 
    required: true,
    enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
  },
  startTime: { 
    type: String, 
    required: true 
  },
  endTime: { 
    type: String, 
    required: true 
  },
  department: { 
    type: String, 
    required: true 
  },
  ati: { 
    type: String, 
    required: true 
  }
}, { timestamps: true });

module.exports = mongoose.model('Timetable', timetableSchema);
