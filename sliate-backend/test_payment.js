const mongoose = require('mongoose');
const Attendance = require('./models/Attendance');
const Payment = require('./models/Payment');
const User = require('./models/User');

mongoose.connect('mongodb://localhost:27017/sliate-vlms')
  .then(async () => {
    try {
      const attendance = await Attendance.findOne();
      console.log('Found attendance:', attendance._id);
      
      const weekStr = "Jun 1 - Jun 7, 2026";
      const assignedRate = 350;

      let payment = await Payment.findOne({ 
          lecturerId: attendance.lecturerId, 
          week: weekStr,
          ati: attendance.ati,
          department: attendance.department
      });

      if (payment) {
          console.log('Found existing payment', payment._id);
          const newHours = payment.hours + attendance.hoursWorked;
          payment.hours = newHours; 
          payment.total = newHours * assignedRate;
          payment.rate = assignedRate;
          payment.status = 'Ready for Payment';
          await payment.save();
      } else {
          payment = new Payment({
              lecturerId: attendance.lecturerId,
              lecturerName: attendance.lecturerName,
              department: attendance.department,
              ati: attendance.ati,
              week: weekStr,
              hours: attendance.hoursWorked,
              rate: assignedRate,
              total: attendance.hoursWorked * assignedRate,
              status: 'Ready for Payment'
          });
          await payment.save();
      }

      console.log('Saved payment successfully');
    } catch (e) {
      console.error('Validation Error:', e.message);
    }
    mongoose.connection.close();
  });
