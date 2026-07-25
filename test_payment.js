const mongoose = require('mongoose');
const Attendance = require('./sliate-backend/models/Attendance');
const Payment = require('./sliate-backend/models/Payment');

mongoose.connect('mongodb://localhost:27017/sliate-vlms', { useNewUrlParser: true, useUnifiedTopology: true })
  .then(async () => {
    try {
      const attendance = await Attendance.findOne();
      console.log('Found attendance:', attendance);
      const weekStr = "Jun 1 - Jun 7, 2026"; // Example
      const payment = new Payment({
          lecturerId: attendance.lecturerId,
          lecturerName: attendance.lecturerName,
          department: attendance.department,
          ati: attendance.ati,
          week: weekStr,
          hours: attendance.hoursWorked,
          rate: 350,
          total: attendance.hoursWorked * 350,
          status: 'Ready for Payment'
      });
      await payment.save();
      console.log('Saved payment successfully');
    } catch (e) {
      console.error('Error:', e.message);
    }
    mongoose.connection.close();
  });
