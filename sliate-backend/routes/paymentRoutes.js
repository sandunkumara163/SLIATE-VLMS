// backend/routes/paymentRoutes.js
const express = require('express');
const router = express.Router();
const Payment = require('../models/Payment');

// 1. Get all payments (Admin dashboard ekata data ganna)
router.get('/', async (req, res) => {
  try {
    const payments = await Payment.find().sort({ createdAt: -1 });
    res.json(payments);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// 2. Submit new hours (Lecturer submit karaddi)
router.post('/submit', async (req, res) => {
  try {
    const { lecturerId, lecturerName, department, ati, week, hours, rate } = req.body;
    
    // Backend validation eka (Peya 12ta wada danna baha)
    if (hours > 12) {
      return res.status(400).json({ message: "Maximum 12 hours allowed per week!" });
    }

    const total = hours * rate; // Padi eka hadenawa

    const newPayment = new Payment({
      lecturerId, lecturerName, department, ati, week, hours, rate, total
    });

    await newPayment.save();
    res.status(201).json({ message: "Hours submitted successfully", payment: newPayment });
  } catch (error) {
    res.status(500).json({ message: "Submission failed", error: error.message });
  }
});

// 3. Update Status (HOD Approve karaddi hari Paid karaddi hari)
router.put('/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    const updateData = { status };
    if (status === 'Paid') {
      updateData.paymentDate = new Date();
    }
    
    // අලුත් විදිහ (warning එන්නේ නැහැ)
    const payment = await Payment.findByIdAndUpdate(
      req.params.id, 
      updateData, 
      { returnDocument: 'after', runValidators: true } 
    );
    res.json({ message: `Status updated to ${status}`, payment });
  } catch (error) {
    res.status(500).json({ message: "Status update failed", error: error.message });
  }
});

// 4. Admin Override (Admin paya gaana wenas karaddi)
router.put('/:id/override', async (req, res) => {
  try {
    const { hours, reason } = req.body;
    
    if (hours > 12) return res.status(400).json({ message: "Cannot exceed 12 hours!" });
    if (!reason) return res.status(400).json({ message: "Override reason is strictly required!" });

    const payment = await Payment.findById(req.params.id);
    if (!payment) return res.status(404).json({ message: "Payment record not found" });

    // Aluth total eka hadanawa
    payment.hours = hours;
    payment.total = hours * payment.rate;
    payment.notes = reason; // Admin ge reason eka save karanawa

    await payment.save();
    res.json({ message: "Payment overridden successfully", payment });
  } catch (error) {
    res.status(500).json({ message: "Override failed", error: error.message });
  }
});

module.exports = router;